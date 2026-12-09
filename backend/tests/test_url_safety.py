"""SSRF guard tests for outbound requests (REST ingestion + alert webhooks) and upload path safety."""
import asyncio
import socket
import httpx
import pytest
from fastapi import HTTPException

from app.core import url_safety
from app.core.url_safety import UnsafeURLError, is_public_ip, safe_request, validate_outbound_url


def fake_dns(mapping):
    def getaddrinfo(host, port, *args, **kwargs):
        if host not in mapping:
            raise socket.gaierror("unknown host")
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, port)) for ip in mapping[host]]
    return getaddrinfo


@pytest.fixture(autouse=True)
def no_private_override(monkeypatch):
    monkeypatch.setattr(url_safety.config, "ALLOW_PRIVATE_NETWORK_FETCH", False)


@pytest.mark.parametrize("ip,expected", [
    ("8.8.8.8", True),
    ("1.1.1.1", True),
    ("127.0.0.1", False),
    ("10.0.0.5", False),
    ("172.16.3.4", False),
    ("192.168.1.1", False),
    ("169.254.169.254", False),   # cloud metadata
    ("100.64.0.1", False),        # CGNAT
    ("0.0.0.0", False),
    ("224.0.0.1", False),
    ("::1", False),
    ("fe80::1", False),
    ("fd00::1", False),
    ("::ffff:127.0.0.1", False),  # IPv4-mapped loopback
    ("2606:4700:4700::1111", True),
])
def test_is_public_ip(ip, expected):
    assert is_public_ip(ip) is expected


@pytest.mark.parametrize("url", [
    "http://127.0.0.1/admin",
    "http://localhost:8000/api/users",
    "http://169.254.169.254/latest/meta-data/",
    "http://10.1.2.3/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://2130706433/",            # decimal-encoded 127.0.0.1
    "ftp://example.com/file.csv",
    "file:///etc/passwd",
    "http://user:pass@example.com/",
    "http:///nohost",
])
def test_blocked_urls(url):
    with pytest.raises(UnsafeURLError):
        validate_outbound_url(url)


def test_hostname_resolving_to_private_ip_is_blocked(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", fake_dns({"internal.example.com": ["10.0.0.7"]}))
    with pytest.raises(UnsafeURLError, match="private"):
        validate_outbound_url("https://internal.example.com/data")


def test_mixed_public_and_private_resolution_is_blocked(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", fake_dns({"tricky.example.com": ["93.184.216.34", "127.0.0.1"]}))
    with pytest.raises(UnsafeURLError):
        validate_outbound_url("https://tricky.example.com/")


def test_public_hostname_is_allowed(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", fake_dns({"api.example.com": ["93.184.216.34"]}))
    validate_outbound_url("https://api.example.com/v1/items")


def test_private_override_for_local_development(monkeypatch):
    monkeypatch.setattr(url_safety.config, "ALLOW_PRIVATE_NETWORK_FETCH", True)
    validate_outbound_url("http://localhost:9000/data")
    with pytest.raises(UnsafeURLError):  # scheme rules still apply
        validate_outbound_url("file:///etc/passwd")


def test_redirect_to_private_address_is_blocked(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", fake_dns({"api.example.com": ["93.184.216.34"]}))

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"location": "http://169.254.169.254/latest/meta-data/"})

    with pytest.raises(UnsafeURLError):
        asyncio.run(safe_request("GET", "https://api.example.com/data", transport=httpx.MockTransport(handler)))


def test_safe_request_returns_body_and_caps_size(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", fake_dns({"api.example.com": ["93.184.216.34"]}))
    transport = httpx.MockTransport(lambda r: httpx.Response(200, json=[{"a": 1}, {"a": 2}]))
    resp = asyncio.run(safe_request("GET", "https://api.example.com/data", transport=transport))
    assert resp.status_code == 200
    assert resp.json() == [{"a": 1}, {"a": 2}]

    big = httpx.MockTransport(lambda r: httpx.Response(200, content=b"x" * 2048))
    with pytest.raises(ValueError, match="size limit"):
        asyncio.run(safe_request("GET", "https://api.example.com/big", transport=big, max_bytes=1024))


def test_webhook_dispatch_to_internal_address_fails_closed():
    from app.services.alert_dispatcher import dispatch_generic_webhook
    res = asyncio.run(dispatch_generic_webhook("http://127.0.0.1:8000/api/tables/all", {"x": 1}))
    assert res["success"] is False
    assert "blocked" in res["error"]


def test_api_ingestion_rejects_internal_url():
    from app.services.api_fetcher import fetch_and_ingest_api_data
    with pytest.raises(ValueError, match="blocked"):
        asyncio.run(fetch_and_ingest_api_data(url="http://169.254.169.254/latest/meta-data/"))


# ---------------------------------------------------------------------------
# Upload path traversal
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("raw,expected", [
    ("../../app/main.py", "main.py"),
    ("..\\..\\windows\\evil.csv", "evil.csv"),
    ("/etc/passwd", "passwd"),
    ("sales 2026.csv", "sales 2026.csv"),
    ("", "dataset.csv"),
    ("..", "dataset.csv"),
])
def test_safe_upload_filename(raw, expected):
    from app.routers.upload import safe_upload_filename
    assert safe_upload_filename(raw) == expected


@pytest.mark.parametrize("bad", ["../../etc", "a/b", "..", "x" * 65, ""])
def test_safe_upload_id_rejects_traversal(bad):
    from app.routers.upload import safe_upload_id
    with pytest.raises(HTTPException):
        safe_upload_id(bad)

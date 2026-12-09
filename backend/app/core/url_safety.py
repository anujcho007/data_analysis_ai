"""
Outbound request guard (SSRF protection) for user-supplied URLs:
REST API ingestion and alert webhooks.

Defences:
1. Only http/https URLs, no embedded credentials.
2. The hostname is resolved and EVERY resulting address must be public
   (blocks localhost, RFC1918, link-local/cloud metadata 169.254.169.254,
   CGNAT, multicast, reserved, IPv4-mapped IPv6 tricks, etc.).
3. Redirects are followed manually, re-validating every hop.
4. After connecting, the actual peer IP is checked again, so DNS rebinding
   (resolve public, then connect private) cannot leak a response.
5. TLS certificates are always verified, and response bodies are size-capped.
"""
import asyncio
import ipaddress
import socket
from typing import Any, Dict, Optional
from urllib.parse import urljoin, urlsplit

import httpx

from app import config

MAX_REDIRECTS = 5
DEFAULT_MAX_BYTES = 100 * 1024 * 1024  # 100 MB


class UnsafeURLError(ValueError):
    """Raised when a URL targets a non-public network location or is otherwise disallowed."""


def is_public_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str.split("%", 1)[0])  # strip IPv6 zone id
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address):
        mapped = ip.ipv4_mapped or ip.sixtofour
        if mapped is not None:
            ip = mapped
    return ip.is_global and not ip.is_multicast


def _private_allowed() -> bool:
    return config.ALLOW_PRIVATE_NETWORK_FETCH


def validate_outbound_url(url: str) -> None:
    """Synchronously validate scheme and resolve the host; raise UnsafeURLError if not public."""
    if not url or not isinstance(url, str):
        raise UnsafeURLError("A URL is required.")
    parts = urlsplit(url.strip())
    if parts.scheme not in ("http", "https"):
        raise UnsafeURLError("Only http:// and https:// URLs are allowed.")
    if parts.username or parts.password:
        raise UnsafeURLError("URLs with embedded credentials are not allowed; use the API key field instead.")
    host = parts.hostname
    if not host:
        raise UnsafeURLError("The URL has no hostname.")

    if _private_allowed():
        return

    try:
        port = parts.port or (443 if parts.scheme == "https" else 80)
    except ValueError:
        raise UnsafeURLError("The URL has an invalid port.")
    try:
        infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    except socket.gaierror:
        raise UnsafeURLError(f"Could not resolve host '{host}'.")

    addresses = {info[4][0] for info in infos}
    if not addresses or not all(is_public_ip(a) for a in addresses):
        raise UnsafeURLError(
            f"Requests to '{host}' are blocked: it resolves to a private, loopback or reserved network address."
        )


def _check_peer(resp: httpx.Response, url: str) -> None:
    if _private_allowed():
        return
    stream = resp.extensions.get("network_stream")
    peer = stream.get_extra_info("server_addr") if stream is not None else None
    if peer and not is_public_ip(str(peer[0])):
        raise UnsafeURLError(f"Request to '{urlsplit(url).hostname}' was blocked: it connected to a non-public address.")


async def safe_request(
    method: str,
    url: str,
    *,
    headers: Optional[Dict[str, str]] = None,
    json: Any = None,
    timeout: float = 30.0,
    max_bytes: int = DEFAULT_MAX_BYTES,
    follow_redirects: bool = True,
    transport: Optional[httpx.AsyncBaseTransport] = None,  # tests only
) -> httpx.Response:
    """
    Perform an HTTP request to a user-supplied URL with SSRF protection.
    Returns a fully-read httpx.Response (so .json(), .text, .headers work as usual).
    """
    current_url = url.strip()
    method = method.upper()
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=False, verify=True, transport=transport) as client:
        for _ in range(MAX_REDIRECTS + 1):
            await asyncio.to_thread(validate_outbound_url, current_url)

            async with client.stream(method, current_url, headers=headers, json=json) as resp:
                _check_peer(resp, current_url)

                location = resp.headers.get("location")
                if follow_redirects and resp.is_redirect and location and method in ("GET", "HEAD"):
                    current_url = urljoin(current_url, location)
                    continue

                body = bytearray()
                async for chunk in resp.aiter_bytes():
                    body.extend(chunk)
                    if len(body) > max_bytes:
                        raise ValueError(f"Response exceeds the {max_bytes // (1024 * 1024)} MB size limit.")

                # Body is already decompressed: drop encoding/length headers so it isn't decoded twice
                clean_headers = [
                    (k, v) for k, v in resp.headers.multi_items()
                    if k.lower() not in ("content-encoding", "content-length", "transfer-encoding")
                ]
                return httpx.Response(
                    status_code=resp.status_code,
                    headers=clean_headers,
                    content=bytes(body),
                    request=resp.request,
                )

    raise ValueError(f"Too many redirects (more than {MAX_REDIRECTS}).")

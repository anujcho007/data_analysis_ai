"""
Security regression tests for the API surface:
- every data endpoint requires a bearer token
- destructive warehouse reset is admin-only
- logout never destroys data
- copilot SQL goes through the full guardrail and a read-only connection
- secret key handling and credential encryption at rest
"""
import sqlite3
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core import security
from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password, encrypt_secret, decrypt_secret
from app.models.user import User
from app.routers import (
    auth, users, upload, tables, predictive, reports, alerts,
    workspaces, connectors, copilot, customers, campaigns,
)


@pytest.fixture
def client():
    """Test app with every router mounted on an isolated in-memory DB (never touches warehouse.db)."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    seed = TestingSession()
    seed.add_all([
        User(username="admin", email="a@x.io", hashed_password=hash_password("pw-admin"), role="admin", is_active=True),
        User(username="analyst", email="b@x.io", hashed_password=hash_password("pw-analyst"), role="analyst", is_active=True),
    ])
    seed.commit()
    seed.close()

    app = FastAPI()
    for r in (auth, users, upload, tables, predictive, reports, alerts,
              workspaces, connectors, copilot, customers, campaigns):
        app.include_router(r.router)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c


def bearer(username: str, role: str) -> dict:
    return {"Authorization": f"Bearer {create_access_token({'sub': username, 'role': role})}"}


PROTECTED_ENDPOINTS = [
    ("get", "/api/tables"),
    ("get", "/api/tables/stats"),
    ("post", "/api/tables/query"),
    ("delete", "/api/tables/all"),
    ("delete", "/api/tables/orders"),
    ("post", "/api/copilot/execute-sql"),
    ("post", "/api/copilot/chat"),
    ("get", "/api/connectors"),
    ("post", "/api/connectors/sync"),
    ("get", "/api/workspaces"),
    ("get", "/api/alerts/rules"),
    ("post", "/api/upload/fetch-api"),
    ("post", "/api/reports/deck/export-pptx"),
    ("get", "/api/customers/candidates/orders"),
    ("get", "/api/predictive/candidates/orders"),
    ("get", "/api/campaigns/candidates"),
    ("get", "/api/users"),
]


@pytest.mark.parametrize("method,path", PROTECTED_ENDPOINTS)
def test_endpoints_reject_anonymous_requests(client, method, path):
    res = getattr(client, method)(path)
    assert res.status_code == 401, f"{method.upper()} {path} should require auth, got {res.status_code}"


@pytest.mark.parametrize("method,path", PROTECTED_ENDPOINTS[:3])
def test_endpoints_reject_forged_tokens(client, method, path):
    res = getattr(client, method)(path, headers={"Authorization": "Bearer forged.signature"})
    assert res.status_code == 401


def test_authenticated_user_can_reach_data_endpoints(client):
    res = client.get("/api/tables", headers=bearer("analyst", "analyst"))
    assert res.status_code == 200


def test_warehouse_reset_is_admin_only(client, monkeypatch):
    calls = []
    monkeypatch.setattr(tables, "drop_all_warehouse_tables", lambda db: calls.append(True))

    res = client.delete("/api/tables/all", headers=bearer("analyst", "analyst"))
    assert res.status_code == 403
    assert calls == []

    res = client.delete("/api/tables/all", headers=bearer("admin", "admin"))
    assert res.status_code == 200
    assert calls == [True]


def test_logout_never_drops_warehouse_tables(client, monkeypatch):
    from app.services import schema_builder

    def boom(*args, **kwargs):
        raise AssertionError("logout must not drop warehouse tables")

    monkeypatch.setattr(schema_builder, "drop_all_warehouse_tables", boom)
    res = client.post("/api/auth/logout")
    assert res.status_code == 200
    assert res.json()["success"] is True


# ---------------------------------------------------------------------------
# Copilot SQL guardrail
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("sql", [
    "SELECT username, hashed_password FROM users",
    "SELECT * FROM sqlite_master",
    "SELECT * FROM database_connections",
    "DELETE FROM orders",
    "SELECT 1; DROP TABLE orders",
])
def test_copilot_sql_uses_full_guardrail(in_memory_db, sql):
    from app.services.copilot_engine import execute_safe_sql
    with pytest.raises(ValueError, match="Security Violation"):
        execute_safe_sql(in_memory_db, sql)


def test_copilot_execute_sql_endpoint_blocks_user_table(client):
    res = client.post(
        "/api/copilot/execute-sql",
        json={"sql": "SELECT username, hashed_password FROM users"},
        headers=bearer("analyst", "analyst"),
    )
    assert res.status_code == 400
    assert "internal system table" in res.json()["detail"]


@pytest.fixture
def temp_warehouse(tmp_path, monkeypatch):
    from app.services import sql_security
    db_file = tmp_path / "warehouse.db"
    with sqlite3.connect(db_file) as conn:
        conn.execute("CREATE TABLE orders (id INTEGER, amount REAL)")
        conn.executemany("INSERT INTO orders VALUES (?, ?)", [(1, 10.0), (2, 20.0), (3, 30.0)])
    monkeypatch.setattr(sql_security, "DB_PATH", db_file)
    return db_file


def test_readonly_executor_reads(temp_warehouse):
    from app.services.sql_security import execute_readonly_query
    columns, rows = execute_readonly_query("SELECT id, amount FROM orders ORDER BY id", max_rows=2)
    assert columns == ["id", "amount"]
    assert rows == [{"id": 1, "amount": 10.0}, {"id": 2, "amount": 20.0}]


def test_readonly_executor_refuses_writes_at_engine_level(temp_warehouse):
    """Layer 5: even a statement that bypasses the textual checks cannot write."""
    from app.services.sql_security import execute_readonly_query
    with pytest.raises(sqlite3.OperationalError, match="readonly"):
        execute_readonly_query("INSERT INTO orders VALUES (4, 40.0)")


def test_run_sql_query_uses_readonly_connection(temp_warehouse):
    from app.services.schema_builder import run_sql_query
    res = run_sql_query("SELECT COUNT(*) AS n FROM orders")
    assert res["rows"] == [{"n": 3}]
    with pytest.raises(Exception, match="readonly"):
        run_sql_query("WITH x AS (SELECT 1) INSERT INTO orders VALUES (9, 9.0)")


# ---------------------------------------------------------------------------
# Secret key + credential encryption
# ---------------------------------------------------------------------------

def test_production_requires_secret_key(monkeypatch):
    monkeypatch.setattr(security, "IS_PRODUCTION", True)
    monkeypatch.delenv("SECRET_KEY", raising=False)
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        security._load_secret_key()


def test_short_secret_key_rejected(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "too-short")
    with pytest.raises(RuntimeError, match="at least"):
        security._load_secret_key()


def test_dev_secret_key_is_generated_and_persisted(monkeypatch, tmp_path):
    key_file = tmp_path / ".secret_key"
    monkeypatch.setattr(security, "IS_PRODUCTION", False)
    monkeypatch.setattr(security, "SECRET_KEY_FILE", key_file)
    monkeypatch.delenv("SECRET_KEY", raising=False)

    first = security._load_secret_key()
    assert len(first) >= 32
    assert key_file.read_text(encoding="utf-8").strip() == first
    assert security._load_secret_key() == first  # stable across restarts


def test_connector_password_encryption_roundtrip():
    stored = encrypt_secret("db-P@ssw0rd")
    assert stored.startswith("enc:v1:")
    assert "db-P@ssw0rd" not in stored
    assert decrypt_secret(stored) == "db-P@ssw0rd"
    assert encrypt_secret(stored) == stored  # idempotent


def test_legacy_plaintext_and_empty_passwords_pass_through():
    assert decrypt_secret("legacy-plain") == "legacy-plain"
    assert encrypt_secret(None) is None
    assert decrypt_secret(None) is None
    assert encrypt_secret("") == ""

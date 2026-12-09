"""
End-to-end workspace (tenant) isolation tests against a real temporary SQLite warehouse
(conftest points DATAFORGE_STORAGE_DIR at a temp folder, so the dev warehouse is never touched).
"""
import io
import uuid
import pytest
from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import create_access_token, hash_password
from app.models.user import User


CSV = b"order_id,customer_id,amount,order_date\n1,10,100.5,2026-01-01\n2,11,200.0,2026-01-02\n3,12,50.25,2026-01-03\n"


@pytest.fixture(scope="module")
def env():
    from app.main import app  # runs migrations + seeding inside the temp storage dir
    client = TestClient(app)

    suffix = uuid.uuid4().hex[:6]
    names = {"alice": f"alice_{suffix}", "bob": f"bob_{suffix}"}
    with SessionLocal() as s:
        for key, username in names.items():
            s.add(User(username=username, email=f"{username}@x.io", hashed_password=hash_password("pw123456"),
                       role="analyst", is_active=True))
        s.commit()

    def tok(username, role="analyst"):
        return {"Authorization": f"Bearer {create_access_token({'sub': username, 'role': role})}"}

    alice, bob, admin = tok(names["alice"]), tok(names["bob"]), tok("admin", "admin")

    ws_a = client.post("/api/workspaces", json={"name": f"Alpha {suffix}"}, headers=alice).json()["id"]
    ws_b = client.post("/api/workspaces", json={"name": f"Beta {suffix}"}, headers=bob).json()["id"]

    def h(headers, ws):
        return {**headers, "X-Workspace-Id": str(ws)}

    table = f"sales_{suffix}"
    res = client.post(
        "/api/upload/csv",
        files={"files": (f"{table}.csv", io.BytesIO(CSV), "text/csv")},
        data={"clear_existing": "false"},
        headers=h(alice, ws_a),
    )
    assert res.status_code == 200, res.text
    assert res.json()["datasets"][0]["table_name"] == table

    return dict(client=client, alice=alice, bob=bob, admin=admin, ws_a=ws_a, ws_b=ws_b, h=h, table=table, names=names)


def table_names(env, headers, ws):
    res = env["client"].get("/api/tables", headers=env["h"](headers, ws))
    assert res.status_code == 200, res.text
    return {t["table_name"] for t in res.json()}


def test_owner_sees_table_in_own_workspace(env):
    assert env["table"] in table_names(env, env["alice"], env["ws_a"])


def test_table_invisible_from_other_workspace(env):
    assert env["table"] not in table_names(env, env["bob"], env["ws_b"])
    # ...and from the shared default workspace
    assert env["table"] not in table_names(env, env["bob"], 1)


def test_non_member_cannot_select_foreign_workspace(env):
    res = env["client"].get("/api/tables", headers=env["h"](env["bob"], env["ws_a"]))
    assert res.status_code == 403


def test_workspace_list_only_shows_accessible(env):
    ids = {w["id"] for w in env["client"].get("/api/workspaces", headers=env["bob"]).json()}
    assert env["ws_b"] in ids and 1 in ids
    assert env["ws_a"] not in ids
    admin_ids = {w["id"] for w in env["client"].get("/api/workspaces", headers=env["admin"]).json()}
    assert {env["ws_a"], env["ws_b"]} <= admin_ids


@pytest.mark.parametrize("method,path,body", [
    ("get", "/api/tables/{t}/preview", None),
    ("get", "/api/tables/{t}/analytics", None),
    ("delete", "/api/tables/{t}", None),
    ("get", "/api/predictive/candidates/{t}", None),
    ("post", "/api/predictive/forecast", {"table_name": "{t}"}),
    ("get", "/api/customers/candidates/{t}", None),
    ("post", "/api/customers/rfm", {"table_name": "{t}"}),
    ("post", "/api/campaigns/analytics", {"table_name": "{t}"}),
    ("get", "/api/alerts/scan/{t}", None),
    ("post", "/api/alerts/rules", {"name": "r", "table_name": "{t}", "metric_column": "amount"}),
])
def test_foreign_table_endpoints_return_404(env, method, path, body):
    t = env["table"]
    kwargs = {"headers": env["h"](env["bob"], env["ws_b"])}
    if body is not None:
        kwargs["json"] = {k: (v.format(t=t) if isinstance(v, str) else v) for k, v in body.items()}
    res = getattr(env["client"], method)(path.format(t=t), **kwargs)
    assert res.status_code == 404, f"{method.upper()} {path}: {res.status_code} {res.text[:200]}"


@pytest.mark.parametrize("path,key", [
    ("/api/tables/query", "query"),
    ("/api/copilot/execute-sql", "sql"),
])
def test_free_form_sql_cannot_read_foreign_tables(env, path, key):
    t = env["table"]
    for sql in (
        f"SELECT * FROM {t}",
        f"SELECT COUNT(*) FROM {t}",
        f"WITH x AS (SELECT * FROM {t}) SELECT * FROM x",
        f"SELECT (SELECT MAX(amount) FROM {t})",
    ):
        res = env["client"].post(path, json={key: sql}, headers=env["h"](env["bob"], env["ws_b"]))
        assert res.status_code == 400, f"{sql}: {res.status_code} {res.text[:200]}"


def test_free_form_sql_works_inside_own_workspace(env):
    res = env["client"].post(
        "/api/tables/query",
        json={"query": f"SELECT COUNT(*) AS n FROM {env['table']}"},
        headers=env["h"](env["alice"], env["ws_a"]),
    )
    assert res.status_code == 200, res.text
    assert res.json()["rows"] == [{"n": 3}]


def test_table_name_injection_is_rejected(env):
    evil = 'x" UNION SELECT username, hashed_password, 1, 1 FROM users --'
    res = env["client"].get(f"/api/predictive/candidates/{evil}", headers=env["h"](env["bob"], env["ws_b"]))
    assert res.status_code == 404


def test_same_name_upload_in_other_workspace_does_not_overwrite(env):
    t = env["table"]
    res = env["client"].post(
        "/api/upload/csv",
        files={"files": (f"{t}.csv", io.BytesIO(b"order_id,amount\n99,1.0\n"), "text/csv")},
        data={"clear_existing": "true"},  # also proves clear_existing only clears the caller's workspace
        headers=env["h"](env["bob"], env["ws_b"]),
    )
    assert res.status_code == 200, res.text
    bob_table = res.json()["datasets"][0]["table_name"]
    assert bob_table == f"{t}_ws{env['ws_b']}"

    # Alice's data is intact
    res = env["client"].post(
        "/api/tables/query",
        json={"query": f"SELECT COUNT(*) AS n FROM {t}"},
        headers=env["h"](env["alice"], env["ws_a"]),
    )
    assert res.json()["rows"] == [{"n": 3}]
    assert bob_table not in table_names(env, env["alice"], env["ws_a"])


def test_alert_rules_are_scoped(env):
    c, h = env["client"], env["h"]
    res = c.post("/api/alerts/rules", json={"name": "drop", "table_name": env["table"], "metric_column": "amount"},
                 headers=h(env["alice"], env["ws_a"]))
    assert res.status_code == 201, res.text
    rule_id = res.json()["id"]
    assert rule_id not in {r["id"] for r in c.get("/api/alerts/rules", headers=h(env["bob"], env["ws_b"])).json()}
    assert c.delete(f"/api/alerts/rules/{rule_id}", headers=h(env["bob"], env["ws_b"])).status_code == 404


def test_non_manager_cannot_manage_foreign_workspace(env):
    c = env["client"]
    res = c.post(f"/api/workspaces/{env['ws_a']}/members", json={"username": env["names"]["bob"]}, headers=env["bob"])
    assert res.status_code == 403
    assert c.delete(f"/api/workspaces/{env['ws_a']}", headers=env["bob"]).status_code == 403
    assert c.get(f"/api/workspaces/{env['ws_a']}/members", headers=env["bob"]).status_code == 403


def test_workspace_with_tables_cannot_be_deleted(env):
    res = env["client"].delete(f"/api/workspaces/{env['ws_a']}", headers=env["alice"])
    assert res.status_code == 409


def test_admin_reset_only_clears_active_workspace(env):
    c, h = env["client"], env["h"]
    res = c.delete("/api/tables/all", headers=h(env["admin"], env["ws_b"]))
    assert res.status_code == 200
    assert table_names(env, env["admin"], env["ws_b"]) == set()
    assert env["table"] in table_names(env, env["alice"], env["ws_a"])


def test_invalid_workspace_header(env):
    c = env["client"]
    assert c.get("/api/tables", headers={**env["alice"], "X-Workspace-Id": "abc"}).status_code == 400
    assert c.get("/api/tables", headers={**env["alice"], "X-Workspace-Id": "999999"}).status_code == 404


def test_prune_orphaned_metadata_removes_only_missing_tables(env):
    from app.models.dataset import DatasetMetadata
    from app.services.schema_builder import prune_orphaned_dataset_metadata

    ghost = f"ghost_{uuid.uuid4().hex[:6]}"
    with SessionLocal() as s:
        s.add(DatasetMetadata(table_name=ghost, original_filename="ghost.csv", workspace_id=env["ws_a"]))
        s.commit()

    pruned = prune_orphaned_dataset_metadata()
    assert ghost in pruned
    assert env["table"] not in pruned  # real table untouched
    assert env["table"] in table_names(env, env["alice"], env["ws_a"])
    with SessionLocal() as s:
        assert s.query(DatasetMetadata).filter(DatasetMetadata.table_name == ghost).first() is None

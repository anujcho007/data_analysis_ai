"""
Workspace (tenant) isolation.

How it works:
- Every data request carries an `X-Workspace-Id` header. `get_active_workspace`
  verifies the user may access that workspace and binds it to the request
  (on the DB session's `info` and in a ContextVar, so sessions opened later in
  the same request/thread, e.g. by ingestion workers, inherit it).
- A SQLAlchemy `do_orm_execute` hook adds `workspace_id = <active>` to every ORM
  SELECT/UPDATE/DELETE touching a workspace-scoped model, so services that call
  `db.query(DatasetMetadata)` are scoped automatically.
- A `before_flush` hook stamps new scoped rows with the active workspace.
- Physical warehouse tables share one SQLite file, so `claim_table_name` makes
  sure a workspace can never overwrite a table owned by another workspace, and
  free-form SQL is limited to the workspace's tables by a SQLite authorizer
  (see `sql_security.execute_readonly_query`).

Access rules:
- Workspace 1 ("Default Workspace") is shared by every authenticated user.
- Other workspaces: members only. Global admins can access every workspace.
"""
import re
from contextvars import ContextVar
from typing import Optional, Set

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import event
from sqlalchemy.orm import Session, with_loader_criteria

from app.core.database import get_db, SessionLocal
from app.core.security import get_current_user

DEFAULT_WORKSPACE_ID = 1
SKIP_SCOPE_OPTION = "skip_workspace_scope"
MANAGER_ROLES = {"owner", "admin"}

_current_workspace: ContextVar[Optional[int]] = ContextVar("dataforge_workspace_id", default=None)


def _scoped_models():
    from app.models.dataset import DatasetMetadata
    from app.models.alert import AlertRule, AlertHistory
    from app.models.connector import DatabaseConnection
    return (DatasetMetadata, AlertRule, AlertHistory, DatabaseConnection)


def current_workspace_id(session: Optional[Session] = None) -> Optional[int]:
    if session is not None and session.info.get("workspace_id") is not None:
        return session.info["workspace_id"]
    return _current_workspace.get()


def bind_workspace(session: Optional[Session], workspace_id: int) -> None:
    """Bind a workspace to a session and to the current execution context."""
    if session is not None:
        session.info["workspace_id"] = workspace_id
    _current_workspace.set(workspace_id)


@event.listens_for(Session, "do_orm_execute")
def _apply_workspace_scope(state):
    if state.execution_options.get(SKIP_SCOPE_OPTION):
        return
    if not (state.is_select or state.is_update or state.is_delete):
        return
    ws_id = current_workspace_id(state.session)
    if ws_id is None:
        return
    for model in _scoped_models():
        state.statement = state.statement.options(
            with_loader_criteria(model, lambda cls: cls.workspace_id == ws_id, include_aliases=True)
        )


@event.listens_for(Session, "before_flush")
def _stamp_new_rows(session, flush_context, instances):
    ws_id = current_workspace_id(session)
    if ws_id is None:
        return
    scoped = _scoped_models()
    for obj in session.new:
        if isinstance(obj, scoped) and getattr(obj, "workspace_id", None) is None:
            obj.workspace_id = ws_id


# ---------------------------------------------------------------------------
# Access control
# ---------------------------------------------------------------------------

def workspace_role(db: Session, user, workspace_id: int) -> Optional[str]:
    """The user's role in a workspace, or None if they have no access."""
    from app.models.workspace import WorkspaceMember
    member = db.query(WorkspaceMember).filter(
        WorkspaceMember.workspace_id == workspace_id,
        WorkspaceMember.user_id == user.id,
    ).first()
    if member:
        return member.role
    if user.role == "admin":
        return "admin"
    if workspace_id == DEFAULT_WORKSPACE_ID:
        return "analyst"
    return None


def can_manage_workspace(db: Session, user, workspace_id: int) -> bool:
    return user.role == "admin" or workspace_role(db, user, workspace_id) in MANAGER_ROLES


async def get_active_workspace(
    x_workspace_id: Optional[str] = Header(None, alias="X-Workspace-Id"),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> int:
    """
    Router dependency: resolve + authorize the active workspace and scope this request to it.
    (async so the ContextVar is set in the request's own context and reaches the endpoint.)
    """
    from app.models.workspace import Workspace

    raw = (x_workspace_id or "").strip()
    if not raw:
        ws_id = DEFAULT_WORKSPACE_ID
    elif raw.isdigit():
        ws_id = int(raw)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid X-Workspace-Id header.")

    if ws_id != DEFAULT_WORKSPACE_ID and not db.query(Workspace.id).filter(Workspace.id == ws_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found.")
    if workspace_role(db, current_user, ws_id) is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this workspace.")

    bind_workspace(db, ws_id)
    return ws_id


# ---------------------------------------------------------------------------
# Table helpers
# ---------------------------------------------------------------------------

def workspace_table_names(db: Session) -> Set[str]:
    from app.models.dataset import DatasetMetadata
    return {name for (name,) in db.query(DatasetMetadata.table_name).all()}


def require_workspace_table(db: Session, table_name: Optional[str]):
    """Return the table's metadata if it belongs to the active workspace, else 404."""
    from app.models.dataset import DatasetMetadata
    meta = None
    if table_name:
        meta = db.query(DatasetMetadata).filter(DatasetMetadata.table_name == table_name).first()
    if not meta:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Table '{table_name}' was not found in this workspace.",
        )
    return meta


def claim_table_name(desired: str, session: Optional[Session] = None) -> str:
    """
    Physical tables share one database, so a name owned by another workspace must never
    be overwritten. Returns `desired` if it is free or already owned by the active workspace,
    otherwise a suffixed name (orders -> orders_ws3, orders_ws3_2, ...).
    """
    from app.models.dataset import DatasetMetadata

    ws_id = current_workspace_id(session)
    if ws_id is None:
        return desired

    with SessionLocal() as s:
        owners = dict(
            s.query(DatasetMetadata.table_name, DatasetMetadata.workspace_id)
            .execution_options(**{SKIP_SCOPE_OPTION: True})
            .all()
        )

    def free(name: str) -> bool:
        owner = owners.get(name)
        return owner is None or owner == ws_id

    if free(desired):
        return desired
    base = re.sub(r"[^a-zA-Z0-9_]", "", f"{desired}_ws{ws_id}")
    candidate, n = base, 2
    while not free(candidate):
        candidate = f"{base}_{n}"
        n += 1
    return candidate

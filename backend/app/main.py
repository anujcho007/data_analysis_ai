import logging
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import CORS_ORIGINS, IS_PRODUCTION
from app.core.database import Base, engine, SessionLocal
from app.core.security import hash_password, encrypt_secret, is_encrypted_secret
from app.models.user import User
from app.models.dataset import DatasetMetadata
from app.models.alert import AlertRule, AlertHistory
from app.models.workspace import Workspace, WorkspaceMember
from app.models.connector import DatabaseConnection
from app.routers import users, upload, tables, auth, predictive, reports, alerts, workspaces, connectors, copilot, customers, campaigns

# Initialize database tables
Base.metadata.create_all(bind=engine)

logger = logging.getLogger("dataforge.startup")

def seed_initial_users():
    """
    Production: never seeds demo accounts. If ADMIN_PASSWORD is set and no 'admin'
    user exists, creates one with that password.
    Development: seeds the demo accounts used by the login page's quick-login buttons.
    """
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()

        if IS_PRODUCTION:
            admin_password = os.getenv("ADMIN_PASSWORD", "")
            if not admin_user and admin_password:
                if len(admin_password) < 12:
                    raise RuntimeError("ADMIN_PASSWORD must be at least 12 characters in production.")
                db.add(User(
                    username="admin",
                    email=os.getenv("ADMIN_EMAIL", "admin@dataforge.ai"),
                    full_name="System Administrator",
                    hashed_password=hash_password(admin_password),
                    role="admin",
                    is_active=True
                ))
                db.commit()
            elif not admin_user:
                logger.warning("No admin user exists. Set ADMIN_PASSWORD to create one on startup.")
            return

        logger.warning("Development mode: seeding demo accounts (admin/admin123, analyst_jane/analyst123).")
        if not admin_user:
            default_admin = User(
                username="admin",
                email="admin@dataforge.ai",
                full_name="System Administrator",
                hashed_password=hash_password("admin123"),
                role="admin",
                is_active=True
            )
            db.add(default_admin)
        
        analyst_user = db.query(User).filter(User.username == "analyst_jane").first()
        if not analyst_user:
            default_analyst = User(
                username="analyst_jane",
                email="jane@dataforge.ai",
                full_name="Jane Doe",
                hashed_password=hash_password("analyst123"),
                role="analyst",
                is_active=True
            )
            db.add(default_analyst)
        db.commit()
    finally:
        db.close()

def encrypt_legacy_connector_passwords():
    """One-time migration: encrypt any connector passwords stored before encryption at rest existed."""
    db = SessionLocal()
    try:
        changed = 0
        for conn in db.query(DatabaseConnection).filter(DatabaseConnection.password.isnot(None)).all():
            if conn.password and not is_encrypted_secret(conn.password):
                conn.password = encrypt_secret(conn.password)
                changed += 1
        if changed:
            db.commit()
            logger.info("Encrypted %d legacy plaintext connector password(s).", changed)
    finally:
        db.close()

def migrate_workspace_columns():
    """
    Lightweight schema migration (no Alembic): add workspace_id to tables created before
    workspace isolation existed, and assign legacy rows to the default workspace.
    """
    from sqlalchemy import inspect, text
    from app.routers.workspaces import seed_default_workspace

    insp = inspect(engine)
    with engine.begin() as conn:
        for table in ("dataset_metadata", "alert_rules", "alert_history", "database_connections"):
            if not insp.has_table(table):
                continue
            cols = {c["name"] for c in insp.get_columns(table)}
            if "workspace_id" not in cols:
                conn.execute(text(f'ALTER TABLE "{table}" ADD COLUMN workspace_id INTEGER REFERENCES workspaces(id)'))
                logger.info("Added workspace_id column to %s", table)
            conn.execute(text(f'UPDATE "{table}" SET workspace_id = 1 WHERE workspace_id IS NULL'))
            conn.execute(text(f'CREATE INDEX IF NOT EXISTS "ix_{table}_workspace_id" ON "{table}" (workspace_id)'))

    db = SessionLocal()
    try:
        seed_default_workspace(db)
    finally:
        db.close()

def prune_orphaned_tables():
    from app.services.schema_builder import prune_orphaned_dataset_metadata
    pruned = prune_orphaned_dataset_metadata()
    if pruned:
        logger.warning("Removed metadata for %d table(s) with no data behind them: %s", len(pruned), ", ".join(pruned))

migrate_workspace_columns()
prune_orphaned_tables()
seed_initial_users()
encrypt_legacy_connector_passwords()

app = FastAPI(
    title="DataForge AI - Smart Warehouse & Data Analysis API",
    description="Automated multi-CSV cleaning, Star Schema warehouse generator, and User Management API",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(upload.router)
app.include_router(tables.router)
app.include_router(predictive.router)
app.include_router(reports.router)
app.include_router(alerts.router)
app.include_router(workspaces.router)
app.include_router(connectors.router)
app.include_router(copilot.router)
app.include_router(customers.router)
app.include_router(campaigns.router)

@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": "DataForge AI Engine",
        "database": "SQLite Warehouse"
    }

@app.get("/", tags=["System"])
def root():
    return {
        "message": "Welcome to DataForge AI Analytics Engine",
        "docs": "/docs",
        "version": "1.0.0"
    }

import os
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
# DATAFORGE_STORAGE_DIR lets tests / deployments relocate the warehouse + uploads
STORAGE_DIR = Path(os.getenv("DATAFORGE_STORAGE_DIR") or (BASE_DIR / "storage"))
UPLOAD_DIR = STORAGE_DIR / "raw_uploads"
DB_PATH = STORAGE_DIR / "warehouse.db"

# Ensure directories exist
STORAGE_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Runtime environment: "development" (default) or "production".
# Production refuses to start without SECRET_KEY and never seeds demo accounts.
APP_ENV = os.getenv("DATAFORGE_ENV", "development").strip().lower()
IS_PRODUCTION = APP_ENV in ("production", "prod")

# Outbound HTTP (REST ingestion, alert webhooks) may only reach public internet addresses.
# Set to "true" only for local development against an API running on localhost/LAN.
ALLOW_PRIVATE_NETWORK_FETCH = os.getenv("ALLOW_PRIVATE_NETWORK_FETCH", "false").strip().lower() in ("1", "true", "yes")

# Dev-only fallback location for an auto-generated signing key (gitignored)
SECRET_KEY_FILE = STORAGE_DIR / ".secret_key"

# Database
DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"

# CORS
CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

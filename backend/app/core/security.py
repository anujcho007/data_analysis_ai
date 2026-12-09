import hashlib
import hmac
import json
import base64
import os
import time
import logging
import secrets
from typing import Optional
from cryptography.fernet import Fernet, InvalidToken
from fastapi import Security, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.config import IS_PRODUCTION, SECRET_KEY_FILE
from app.core.database import get_db

logger = logging.getLogger("dataforge.security")

MIN_SECRET_KEY_LENGTH = 32


def _load_secret_key() -> str:
    """
    Resolve the token-signing key.
    - SECRET_KEY env var always wins (must be >= 32 chars).
    - Production: a missing SECRET_KEY is a hard startup error.
    - Development: a random key is generated once and persisted to storage/.secret_key,
      so sessions survive restarts without a hardcoded key living in source control.
    """
    env_key = os.getenv("SECRET_KEY", "").strip()
    if env_key:
        if len(env_key) < MIN_SECRET_KEY_LENGTH:
            raise RuntimeError(f"SECRET_KEY must be at least {MIN_SECRET_KEY_LENGTH} characters long.")
        return env_key

    if IS_PRODUCTION:
        raise RuntimeError(
            "SECRET_KEY environment variable is required when DATAFORGE_ENV=production. "
            "Generate one with: python -c \"import secrets; print(secrets.token_urlsafe(48))\""
        )

    if SECRET_KEY_FILE.exists():
        file_key = SECRET_KEY_FILE.read_text(encoding="utf-8").strip()
        if len(file_key) >= MIN_SECRET_KEY_LENGTH:
            return file_key

    new_key = secrets.token_urlsafe(48)
    SECRET_KEY_FILE.write_text(new_key, encoding="utf-8")
    logger.warning("SECRET_KEY not set; generated a development key at %s", SECRET_KEY_FILE)
    return new_key


SECRET_KEY = _load_secret_key()
security_bearer = HTTPBearer(auto_error=False)

# ---------------------------------------------------------------------------
# Encryption at rest for stored credentials (e.g. remote database passwords)
# ---------------------------------------------------------------------------
_ENCRYPTED_PREFIX = "enc:v1:"
_fernet = Fernet(base64.urlsafe_b64encode(
    hashlib.sha256(f"dataforge-credential-encryption:{SECRET_KEY}".encode("utf-8")).digest()
))


def is_encrypted_secret(value: Optional[str]) -> bool:
    return bool(value) and value.startswith(_ENCRYPTED_PREFIX)


def encrypt_secret(plain: Optional[str]) -> Optional[str]:
    """Encrypt a credential for storage. Empty values and already-encrypted values pass through."""
    if not plain or is_encrypted_secret(plain):
        return plain
    return _ENCRYPTED_PREFIX + _fernet.encrypt(plain.encode("utf-8")).decode("utf-8")


def decrypt_secret(stored: Optional[str]) -> Optional[str]:
    """Decrypt a stored credential. Legacy plaintext values (no prefix) are returned unchanged."""
    if not is_encrypted_secret(stored):
        return stored
    try:
        return _fernet.decrypt(stored[len(_ENCRYPTED_PREFIX):].encode("utf-8")).decode("utf-8")
    except InvalidToken:
        raise ValueError(
            "Stored credential could not be decrypted (SECRET_KEY changed?). Please re-save this connection."
        )

def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with a unique salt."""
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt.encode('utf-8'),
        iterations=100000
    )
    return f"{salt}${key.hex()}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against the stored salt$hash string."""
    try:
        salt, key_hex = hashed_password.split('$')
        new_key = hashlib.pbkdf2_hmac(
            'sha256',
            plain_password.encode('utf-8'),
            salt.encode('utf-8'),
            iterations=100000
        )
        return secrets.compare_digest(new_key.hex(), key_hex)
    except Exception:
        return False

def create_access_token(data: dict, expires_in_seconds: int = 86400 * 7) -> str:
    """Create a tamper-proof HMAC-SHA256 access token."""
    payload = {
        **data,
        "exp": int(time.time()) + expires_in_seconds,
        "iat": int(time.time())
    }
    payload_bytes = json.dumps(payload, sort_keys=True).encode('utf-8')
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode('utf-8').rstrip('=')
    sig = hmac.new(SECRET_KEY.encode('utf-8'), payload_b64.encode('utf-8'), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode('utf-8').rstrip('=')
    return f"{payload_b64}.{sig_b64}"

def decode_access_token(token: str) -> Optional[dict]:
    """Decode and verify signature and expiry of an access token."""
    try:
        parts = token.split('.')
        if len(parts) != 2:
            return None
        payload_b64, sig_b64 = parts
        expected_sig = hmac.new(SECRET_KEY.encode('utf-8'), payload_b64.encode('utf-8'), hashlib.sha256).digest()
        expected_sig_b64 = base64.urlsafe_b64encode(expected_sig).decode('utf-8').rstrip('=')
        if not hmac.compare_digest(sig_b64, expected_sig_b64):
            return None
        
        # Add base64 padding back
        padded = payload_b64 + '=' * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode('utf-8')).decode('utf-8'))
        if payload.get("exp", 0) < time.time():
            return None
        return payload
    except Exception:
        return None

def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security_bearer),
    db: Session = Depends(get_db)
):
    """Dependency: Extract and validate user from Authorization Bearer token."""
    from app.models.user import User  # Local import to prevent circular dependencies

    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalid. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db.query(User).filter(User.username == payload["sub"], User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account no longer exists or has been deactivated.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user

def require_admin(current_user = Depends(get_current_user)):
    """Dependency: Ensure the current authenticated user has 'admin' privileges."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied. Only administrators have authority to add or delete users."
        )
    return current_user

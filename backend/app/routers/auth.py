from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import (
    verify_password,
    hash_password,
    create_access_token, 
    get_current_user
)
from app.models.user import User
from app.models.schema import LoginRequest, RegisterRequest, AuthResponse, UserResponse
from app.models.workspace import WorkspaceMember
from app.routers.workspaces import seed_default_workspace

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(reg_req: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new user account (public) and return signed access token for immediate login."""
    username = reg_req.username.strip()
    email = reg_req.email.strip().lower()

    if len(username) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username must be at least 3 characters long."
        )

    if not username.replace("_", "").isalnum():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username may only contain letters, numbers, and underscores."
        )

    if len(reg_req.password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 6 characters long."
        )

    # Check for existing username or email
    if db.query(User).filter(User.username == username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Username '{username}' is already taken."
        )

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email '{email}' is already registered."
        )

    # Create new user with safe default role 'analyst'
    new_user = User(
        username=username,
        email=email,
        full_name=reg_req.full_name.strip() if reg_req.full_name else None,
        hashed_password=hash_password(reg_req.password),
        role="analyst",
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Associate new user with default organization workspace
    try:
        default_ws = seed_default_workspace(db)
        member = db.query(WorkspaceMember).filter(
            WorkspaceMember.workspace_id == default_ws.id,
            WorkspaceMember.user_id == new_user.id
        ).first()
        if not member:
            db.add(WorkspaceMember(
                workspace_id=default_ws.id,
                user_id=new_user.id,
                role="analyst"
            ))
            db.commit()
    except Exception:
        pass

    token = create_access_token({
        "sub": new_user.username,
        "role": new_user.role,
        "id": new_user.id,
        "email": new_user.email
    })

    return {
        "token": token,
        "user": new_user
    }

@router.post("/login", response_model=AuthResponse)
def login(login_req: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user credentials and return signed access token."""
    username = login_req.username.strip()
    user = db.query(User).filter(User.username == username).first()
    
    if not user or not verify_password(login_req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact the administrator."
        )

    token = create_access_token({
        "sub": user.username,
        "role": user.role,
        "id": user.id,
        "email": user.email
    })

    return {
        "token": token,
        "user": user
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Retrieve profile of currently authenticated user."""
    return current_user

@router.post("/logout")
def logout():
    """
    Logout acknowledgement. Tokens are stateless, so the client discards its token.
    Warehouse data is intentionally left untouched: logging out must never destroy shared data.
    (Admins can still wipe the warehouse explicitly via DELETE /api/tables/all.)
    """
    return {
        "success": True,
        "message": "Logged out successfully."
    }

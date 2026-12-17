from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.gmail_service import get_oauth_url, exchange_code_for_tokens
from app.core.config import settings

router = APIRouter(prefix="/api/gmail", tags=["Gmail OAuth"])


@router.get("/oauth/url")
def get_auth_url(current_user: User = Depends(get_current_user)):
    if not settings.GMAIL_CLIENT_ID or not settings.GMAIL_CLIENT_SECRET:
        raise HTTPException(
            status_code=503,
            detail="Gmail OAuth not configured. Add GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET to your .env file."
        )
    url = get_oauth_url(state=str(current_user.id))
    return {"url": url}


@router.get("/oauth/callback")
def oauth_callback(
    code: str,
    state: str = "",
    db: Session = Depends(get_db),
):
    if not code:
        raise HTTPException(status_code=400, detail="Authorization code missing")

    tokens = exchange_code_for_tokens(code)
    if not tokens:
        raise HTTPException(status_code=500, detail="Failed to exchange code for tokens")

    # Find user from state (user_id)
    user_id = int(state) if state.isdigit() else None
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid state parameter")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.gmail_access_token = tokens["access_token"]
    user.gmail_refresh_token = tokens["refresh_token"]
    user.gmail_token_expiry = tokens["expiry"]
    user.gmail_email = tokens["gmail_email"]
    db.commit()

    return RedirectResponse(url=f"{settings.FRONTEND_URL}/settings?gmail=connected")


@router.get("/status")
def gmail_status(current_user: User = Depends(get_current_user)):
    return {
        "connected": bool(current_user.gmail_access_token),
        "gmail_email": current_user.gmail_email,
        "configured": bool(settings.GMAIL_CLIENT_ID and settings.GMAIL_CLIENT_SECRET),
    }


@router.post("/disconnect")
def disconnect_gmail(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    current_user.gmail_access_token = None
    current_user.gmail_refresh_token = None
    current_user.gmail_token_expiry = None
    current_user.gmail_email = None
    db.commit()
    return {"message": "Gmail disconnected"}

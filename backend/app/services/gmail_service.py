"""
Gmail Service – OAuth 2.0 integration for sending personalized campaign emails.

Requires GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET to be set in .env.
No emails are sent without explicit user confirmation.
"""
import base64
import os
import re
import time
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from datetime import datetime
from typing import Optional, List
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.campaign import Campaign
from app.models.email_log import EmailLog
from app.models.lead import Lead
from app.models.user import User


GMAIL_SCOPES = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/userinfo.email",
]


def get_oauth_url(state: str = "") -> Optional[str]:
    """Generate the Gmail OAuth authorization URL."""
    if not settings.GMAIL_CLIENT_ID or not settings.GMAIL_CLIENT_SECRET:
        return None

    from google_auth_oauthlib.flow import Flow
    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": settings.GMAIL_CLIENT_ID,
                "client_secret": settings.GMAIL_CLIENT_SECRET,
                "redirect_uris": [settings.GMAIL_REDIRECT_URI],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=GMAIL_SCOPES,
    )
    flow.redirect_uri = settings.GMAIL_REDIRECT_URI
    auth_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        state=state,
        prompt="consent",
    )
    return auth_url


def exchange_code_for_tokens(code: str) -> Optional[dict]:
    """Exchange OAuth code for access + refresh tokens."""
    if not settings.GMAIL_CLIENT_ID or not settings.GMAIL_CLIENT_SECRET:
        return None

    from google_auth_oauthlib.flow import Flow
    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": settings.GMAIL_CLIENT_ID,
                "client_secret": settings.GMAIL_CLIENT_SECRET,
                "redirect_uris": [settings.GMAIL_REDIRECT_URI],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=GMAIL_SCOPES,
    )
    flow.redirect_uri = settings.GMAIL_REDIRECT_URI
    flow.fetch_token(code=code)
    creds = flow.credentials

    # Get user's Gmail address
    import httpx
    resp = httpx.get(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        headers={"Authorization": f"Bearer {creds.token}"},
    )
    gmail_email = resp.json().get("email") if resp.status_code == 200 else None

    return {
        "access_token": creds.token,
        "refresh_token": creds.refresh_token,
        "expiry": creds.expiry,
        "gmail_email": gmail_email,
    }


def _get_credentials(user: User):
    """Build Google credentials object from stored tokens."""
    if not user.gmail_access_token:
        return None
    try:
        from google.oauth2.credentials import Credentials
        from google.auth.transport.requests import Request as GoogleRequest

        creds = Credentials(
            token=user.gmail_access_token,
            refresh_token=user.gmail_refresh_token,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=settings.GMAIL_CLIENT_ID,
            client_secret=settings.GMAIL_CLIENT_SECRET,
            scopes=GMAIL_SCOPES,
        )
        # Refresh if expired
        if creds.expired and creds.refresh_token:
            creds.refresh(GoogleRequest())
        return creds
    except Exception:
        return None


def _apply_placeholders(text: str, lead: Lead, product_name: str) -> str:
    """Replace personalization placeholders with actual lead values."""
    replacements = {
        "{{contact_name}}": lead.contact_name or "Sir/Madam",
        "{{company_name}}": lead.company_name or "",
        "{{product_name}}": product_name or "",
        "{{country}}": lead.country or "",
    }
    for placeholder, value in replacements.items():
        text = text.replace(placeholder, value)
    return text


def _build_message(
    sender: str,
    recipient: str,
    subject: str,
    body: str,
    attachment_path: Optional[str] = None,
) -> dict:
    """Build a base64-encoded Gmail API message."""
    if attachment_path and os.path.exists(attachment_path):
        msg = MIMEMultipart()
        msg["To"] = recipient
        msg["From"] = sender
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "plain"))

        with open(attachment_path, "rb") as f:
            part = MIMEBase("application", "octet-stream")
            part.set_payload(f.read())
        encoders.encode_base64(part)
        part.add_header(
            "Content-Disposition",
            f"attachment; filename={os.path.basename(attachment_path)}",
        )
        msg.attach(part)
    else:
        msg = MIMEMultipart("alternative")
        msg["To"] = recipient
        msg["From"] = sender
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "plain"))

    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
    return {"raw": raw}


def send_campaign(
    db: Session,
    campaign: Campaign,
    user: User,
    lead_ids: List[int],
    rate_limit_per_second: float = 1.0,
) -> dict:
    """
    Send campaign emails to specified leads.
    Returns summary of sent/failed counts.
    """
    if not user.gmail_access_token:
        return {"error": "Gmail not connected. Please complete OAuth flow first."}

    creds = _get_credentials(user)
    if not creds:
        return {"error": "Gmail credentials invalid or expired. Please reconnect Gmail."}

    try:
        from googleapiclient.discovery import build as google_build
        service = google_build("gmail", "v1", credentials=creds)
    except Exception as e:
        return {"error": f"Failed to build Gmail service: {str(e)}"}

    sender_email = user.gmail_email or "me"
    sent = 0
    failed = 0

    for lead_id in lead_ids:
        lead = db.query(Lead).filter(Lead.id == lead_id).first()
        if not lead or not lead.email:
            # Log as failed
            log = EmailLog(
                campaign_id=campaign.id,
                lead_id=lead_id,
                recipient_email="unknown",
                status="failed",
                error_message="Lead not found or has no email address",
            )
            db.add(log)
            failed += 1
            continue

        if lead.is_unsubscribed == "yes":
            log = EmailLog(
                campaign_id=campaign.id,
                lead_id=lead_id,
                recipient_email=lead.email,
                status="failed",
                error_message="Contact is unsubscribed",
            )
            db.add(log)
            failed += 1
            continue

        subject = _apply_placeholders(campaign.subject, lead, campaign.product_name or "")
        body = _apply_placeholders(campaign.email_body, lead, campaign.product_name or "")

        try:
            message = _build_message(
                sender=sender_email,
                recipient=lead.email,
                subject=subject,
                body=body,
                attachment_path=campaign.attachment_path,
            )
            service.users().messages().send(userId="me", body=message).execute()

            log = EmailLog(
                campaign_id=campaign.id,
                lead_id=lead_id,
                recipient_email=lead.email,
                status="sent",
                sent_at=datetime.utcnow(),
            )
            db.add(log)
            sent += 1

        except Exception as e:
            log = EmailLog(
                campaign_id=campaign.id,
                lead_id=lead_id,
                recipient_email=lead.email,
                status="failed",
                error_message=str(e),
            )
            db.add(log)
            failed += 1

        db.commit()
        # Respect rate limit
        time.sleep(1.0 / rate_limit_per_second)

    # Update campaign totals
    campaign.sent_count = sent
    campaign.failed_count = failed
    campaign.status = "completed"
    campaign.sent_at = datetime.utcnow()
    db.commit()

    return {"sent": sent, "failed": failed, "total": sent + failed}

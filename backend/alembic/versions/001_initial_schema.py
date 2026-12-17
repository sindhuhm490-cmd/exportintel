"""Initial schema

Revision ID: 001
Revises:
Create Date: 2024-01-01 00:00:00
"""
from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("email", sa.String(255), unique=True, nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("is_active", sa.Boolean, default=True),
        sa.Column("gmail_access_token", sa.String(2048), nullable=True),
        sa.Column("gmail_refresh_token", sa.String(2048), nullable=True),
        sa.Column("gmail_token_expiry", sa.DateTime, nullable=True),
        sa.Column("gmail_email", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
    )

    op.create_table(
        "searches",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("product_name", sa.String(255), nullable=False),
        sa.Column("exporting_country", sa.String(100), nullable=False),
        sa.Column("target_country", sa.String(100), nullable=False),
        sa.Column("buyer_category", sa.String(255), nullable=True),
        sa.Column("target_city", sa.String(255), nullable=True),
        sa.Column("search_keywords", sa.Text, nullable=True),
        sa.Column("results_count", sa.Integer, default=0),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
    )

    op.create_table(
        "leads",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("company_name", sa.String(255), nullable=False),
        sa.Column("contact_name", sa.String(255), nullable=True),
        sa.Column("designation", sa.String(255), nullable=True),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("phone", sa.String(100), nullable=True),
        sa.Column("website", sa.String(500), nullable=True),
        sa.Column("country", sa.String(100), nullable=True),
        sa.Column("state", sa.String(100), nullable=True),
        sa.Column("city", sa.String(100), nullable=True),
        sa.Column("category", sa.String(255), nullable=True),
        sa.Column("source_url", sa.Text, nullable=True),
        sa.Column("email_status", sa.String(50), default="unknown"),
        sa.Column("email_validated_at", sa.DateTime, nullable=True),
        sa.Column("normalized_company_name", sa.String(255), nullable=True),
        sa.Column("domain", sa.String(255), nullable=True),
        sa.Column("search_id", sa.Integer, sa.ForeignKey("searches.id"), nullable=True),
        sa.Column("is_unsubscribed", sa.String(10), default="no"),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now()),
    )

    op.create_index("ix_leads_company_name", "leads", ["company_name"])
    op.create_index("ix_leads_email", "leads", ["email"])
    op.create_index("ix_leads_country", "leads", ["country"])
    op.create_index("ix_leads_category", "leads", ["category"])
    op.create_index("ix_leads_normalized_company_name", "leads", ["normalized_company_name"])
    op.create_index("ix_leads_domain", "leads", ["domain"])

    op.create_table(
        "ai_classifications",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("lead_id", sa.Integer, sa.ForeignKey("leads.id"), nullable=False, unique=True),
        sa.Column("classification", sa.String(100), nullable=False),
        sa.Column("buyer_category", sa.String(255), nullable=True),
        sa.Column("relevance_score", sa.Float, nullable=True),
        sa.Column("explanation", sa.Text, nullable=True),
        sa.Column("classified_at", sa.DateTime, server_default=sa.func.now()),
    )

    op.create_table(
        "campaigns",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("campaign_name", sa.String(255), nullable=False),
        sa.Column("subject", sa.String(500), nullable=False),
        sa.Column("email_body", sa.Text, nullable=False),
        sa.Column("attachment_path", sa.String(500), nullable=True),
        sa.Column("product_name", sa.String(255), nullable=True),
        sa.Column("status", sa.String(50), default="draft"),
        sa.Column("total_recipients", sa.Integer, default=0),
        sa.Column("sent_count", sa.Integer, default=0),
        sa.Column("failed_count", sa.Integer, default=0),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
        sa.Column("sent_at", sa.DateTime, nullable=True),
    )

    op.create_table(
        "email_logs",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("campaign_id", sa.Integer, sa.ForeignKey("campaigns.id"), nullable=False),
        sa.Column("lead_id", sa.Integer, sa.ForeignKey("leads.id"), nullable=False),
        sa.Column("recipient_email", sa.String(255), nullable=False),
        sa.Column("status", sa.String(50), default="pending"),
        sa.Column("error_message", sa.Text, nullable=True),
        sa.Column("sent_at", sa.DateTime, nullable=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("email_logs")
    op.drop_table("campaigns")
    op.drop_table("ai_classifications")
    op.drop_table("leads")
    op.drop_table("searches")
    op.drop_table("users")

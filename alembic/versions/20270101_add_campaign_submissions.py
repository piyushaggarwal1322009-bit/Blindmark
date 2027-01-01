"""Add campaign submission metadata table.

Revision ID: 20270101subm
Revises: 6308acbf037e
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20270101subm"
down_revision: Union[str, Sequence[str], None] = "6308acbf037e"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "campaign_submissions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("campaign_id", sa.String(length=36), nullable=False),
        sa.Column("report_id", sa.String(length=128), nullable=False),
        sa.Column("token_nullifier", sa.String(length=64), nullable=False),
        sa.Column("state", sa.String(length=24), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["campaign_id"], ["campaigns.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("campaign_id", "report_id", name="uq_campaign_submission_report"),
    )
    op.create_index("ix_campaign_submissions_campaign_id", "campaign_submissions", ["campaign_id"])
    op.create_index("ix_campaign_submissions_token_nullifier", "campaign_submissions", ["token_nullifier"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_campaign_submissions_token_nullifier", table_name="campaign_submissions")
    op.drop_index("ix_campaign_submissions_campaign_id", table_name="campaign_submissions")
    op.drop_table("campaign_submissions")

"""Add lawyer directory filters."""

from alembic import op
import sqlalchemy as sa

revision = "c53dfb6a80e2"
down_revision = "b726cd0bc16b"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("lawyers", sa.Column("languages", sa.JSON(), server_default=sa.text("'[]'"), nullable=False))
    op.add_column("lawyers", sa.Column("free_consultation", sa.Boolean(), server_default=sa.false(), nullable=False))


def downgrade() -> None:
    op.drop_column("lawyers", "free_consultation")
    op.drop_column("lawyers", "languages")

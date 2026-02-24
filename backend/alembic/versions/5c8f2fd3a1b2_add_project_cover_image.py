"""Add project cover image

Revision ID: 5c8f2fd3a1b2
Revises: a39d95d83ef0
Create Date: 2026-02-24 14:22:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5c8f2fd3a1b2'
down_revision: Union[str, Sequence[str], None] = 'a39d95d83ef0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('projects', sa.Column('cover_image', sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('projects', 'cover_image')

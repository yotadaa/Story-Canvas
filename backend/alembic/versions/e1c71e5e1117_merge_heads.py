"""merge heads

Revision ID: e1c71e5e1117
Revises: 5c8f2fd3a1b2, 61ca4471e3bf
Create Date: 2026-02-24 19:18:08.238520

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e1c71e5e1117'
down_revision: Union[str, Sequence[str], None] = ('5c8f2fd3a1b2', '61ca4471e3bf')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

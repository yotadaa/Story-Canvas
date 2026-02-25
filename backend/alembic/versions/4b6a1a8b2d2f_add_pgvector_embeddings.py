\"\"\"add pgvector embeddings

Revision ID: 4b6a1a8b2d2f
Revises: 3929399d4eea
Create Date: 2026-02-25 21:58:00.000000
\"\"\"

from alembic import op
import sqlalchemy as sa
from pgvector.sqlalchemy import Vector


# revision identifiers, used by Alembic.
revision = "4b6a1a8b2d2f"
down_revision = "3929399d4eea"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    op.add_column("story_nodes", sa.Column("embedding_vector", Vector(1536), nullable=True))

    op.drop_column("file_paragraphs", "embedding_vector")
    op.add_column("file_paragraphs", sa.Column("embedding_vector", Vector(1536), nullable=True))


def downgrade():
    op.drop_column("file_paragraphs", "embedding_vector")
    op.add_column("file_paragraphs", sa.Column("embedding_vector", sa.JSON(), nullable=True))

    op.drop_column("story_nodes", "embedding_vector")

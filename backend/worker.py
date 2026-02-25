import os
import sys

# Ensure the backend directory is in the path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from celery import Celery
from dotenv import load_dotenv

load_dotenv()

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery("writing_assistant_worker", broker=REDIS_URL, backend=REDIS_URL)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)


@celery_app.task(name="tasks.process_project_file")
def process_project_file_task(file_id: int):
    from databases.database import SessionLocal
    from databases.models import ProjectFile, FileProcessedStatus

    db = SessionLocal()
    try:
        file_record = db.query(ProjectFile).filter(ProjectFile.id == file_id).first()
        if not file_record:
            return f"File {file_id} not found."

        file_record.processed_status = FileProcessedStatus.processing
        db.commit()

        # In the future: Extract text (PDF/DOCX), chunk into paragraphs, and compute embeddings.
        # This is the groundwork for file processing pipeline.

        file_record.processed_status = FileProcessedStatus.done
        db.commit()
        return f"File {file_id} processed successfully."
    except Exception as e:
        db.rollback()
        file_record = db.query(ProjectFile).filter(ProjectFile.id == file_id).first()
        if file_record:
            file_record.processed_status = FileProcessedStatus.error
            db.commit()
        raise e
    finally:
        db.close()


@celery_app.task(name="tasks.generate_node_embedding")
def generate_node_embedding_task(node_id: int):
    from databases.database import SessionLocal
    from databases.models import StoryNode
    from services.ai import _get_embedding

    db = SessionLocal()
    try:
        node = db.query(StoryNode).filter(StoryNode.id == node_id).first()
        if not node:
            return f"Node {node_id} not found."

        text = node.content or node.title or ""
        if not text:
            return f"Node {node_id} has no text."

        embedding = _get_embedding(text)
        if embedding:
            node.embedding_vector = embedding
            db.commit()
            return f"Embedding for Node {node_id} generated."
        return f"Failed to generate embedding for Node {node_id}."
    except Exception as e:
        db.rollback()
        raise e
    finally:
        db.close()

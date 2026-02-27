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


@celery_app.task(name="tasks.generate_node_graph")
def generate_node_graph_task(node_id: int):
    from databases.database import SessionLocal
    from databases.models import StoryNode, StoryEntity, StoryRelation
    from services.rag_extractor import extract_svo_triplets

    db = SessionLocal()
    try:
        node = db.query(StoryNode).filter(StoryNode.id == node_id).first()
        if not node:
            return f"Node {node_id} not found."

        text = node.content or node.title or ""
        if not text:
            return f"Node {node_id} has no text to extract."

        extracted_data = extract_svo_triplets(text)
        if not extracted_data:
            return (
                f"Failed to extract SVO data or LLM returned empty for Node {node_id}."
            )

        entities_list = extracted_data.get("entities", [])
        relations_list = extracted_data.get("relations", [])

        # Cache entity names to DB instances within this run
        entity_map = {}

        # 1. Upsert Entities
        for e_data in entities_list:
            name_key = e_data.get("name", "").strip().lower()
            if not name_key:
                continue

            # See if entity exists in this project
            existing_entity = (
                db.query(StoryEntity)
                .filter(
                    StoryEntity.project_id == node.project_id,
                    StoryEntity.name.ilike(e_data["name"]),
                )
                .first()
            )

            if existing_entity:
                entity_map[name_key] = existing_entity
            else:
                new_entity = StoryEntity(
                    project_id=node.project_id,
                    name=e_data.get("name"),
                    type=e_data.get("type", "unknown"),
                    description=e_data.get("description", ""),
                )
                db.add(new_entity)
                db.flush()  # get ID
                entity_map[name_key] = new_entity

        # 2. Insert Relations
        for r_data in relations_list:
            subj_name = r_data.get("subject", "").strip().lower()
            obj_name = r_data.get("object", "").strip().lower()
            verb = r_data.get("verb", "").strip().lower()

            subj_entity = entity_map.get(subj_name)
            obj_entity = entity_map.get(obj_name)

            if subj_entity and obj_entity and verb:
                new_relation = StoryRelation(
                    project_id=node.project_id,
                    subject_id=subj_entity.id,
                    verb=verb,
                    object_id=obj_entity.id,
                    metadata_json=r_data.get("metadata", {}),
                    source_node_id=node.id,
                )
                db.add(new_relation)

        db.commit()
        return f"Graph extraction for Node {node_id} completed successfully."
    except Exception as e:
        db.rollback()
        raise e
    finally:
        db.close()

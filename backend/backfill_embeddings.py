import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from databases.database import SessionLocal
from databases.models import StoryNode, FileParagraph
from services.ai import _get_embeddings

BATCH_SIZE = 50


def backfill():
    db = SessionLocal()
    try:
        # Backfill StoryNodes
        print("Backfilling StoryNodes...")
        while True:
            nodes = (
                db.query(StoryNode)
                .filter(StoryNode.embedding_vector == None)
                .limit(BATCH_SIZE)
                .all()
            )
            if not nodes:
                break

            texts = [node.content or node.title or "" for node in nodes]
            print(f"Fetching embeddings for {len(nodes)} StoryNodes...")
            embeddings = _get_embeddings(texts)
            for node, emb in zip(nodes, embeddings):
                if emb:
                    node.embedding_vector = emb
            db.commit()
            print(f"Processed and committed batch of {len(nodes)} StoryNodes.")

        # Backfill FileParagraphs
        print("Backfilling FileParagraphs...")
        while True:
            paragraphs = (
                db.query(FileParagraph)
                .filter(FileParagraph.embedding_vector == None)
                .limit(BATCH_SIZE)
                .all()
            )
            if not paragraphs:
                break

            texts = [p.paragraph_text or "" for p in paragraphs]
            print(f"Fetching embeddings for {len(paragraphs)} FileParagraphs...")
            embeddings = _get_embeddings(texts)
            for p, emb in zip(paragraphs, embeddings):
                if emb:
                    p.embedding_vector = emb
            db.commit()
            print(f"Processed and committed batch of {len(paragraphs)} FileParagraphs.")

        print("Backfill completed successfully.")
    except Exception as e:
        print(f"Error during backfill: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    backfill()

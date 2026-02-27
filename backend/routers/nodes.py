from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..databases import models
from ..databases import schemas
from ..databases.database import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/nodes", tags=["Story Nodes"])


def verify_project_ownership(project_id: int, current_user: models.User, db: Session):
    project = (
        db.query(models.Project)
        .filter(
            models.Project.id == project_id, models.Project.user_id == current_user.id
        )
        .first()
    )
    if not project:
        raise HTTPException(
            status_code=404, detail="Project not found or you don't have access"
        )
    return project


@router.post("/", response_model=schemas.StoryNodeResponse)
def create_node(
    node: schemas.StoryNodeCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(node.project_id, current_user, db)

    new_node = models.StoryNode(**node.model_dump())
    db.add(new_node)
    db.commit()
    db.refresh(new_node)

    # Trigger Async Tasks globally
    try:
        from ..worker import generate_node_graph_task, generate_node_embedding_task

        if new_node.content or new_node.title:
            generate_node_embedding_task.delay(new_node.id)
            generate_node_graph_task.delay(new_node.id)
    except Exception as e:
        print(f"Warning: Failed to queue creation tasks for node {new_node.id}: {e}")

    return new_node


@router.get("/project/{project_id}", response_model=List[schemas.StoryNodeResponse])
def get_nodes_by_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)

    nodes = (
        db.query(models.StoryNode)
        .filter(models.StoryNode.project_id == project_id)
        .all()
    )
    return nodes


@router.put("/{node_id}", response_model=schemas.StoryNodeResponse)
def update_node(
    node_id: int,
    node_update: schemas.StoryNodeUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    verify_project_ownership(node.project_id, current_user, db)

    update_data = node_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(node, key, value)

    db.commit()
    db.refresh(node)

    # Trigger tasks if content/title changed
    if "content" in update_data or "title" in update_data:
        try:
            from ..worker import generate_node_embedding_task, generate_node_graph_task

            # Trigger embedding regeneration conditionally if it was previously generated
            # OR we just want it generated fresh. We will try pushing both tasks.
            generate_node_embedding_task.delay(node.id)
            generate_node_graph_task.delay(node.id)
        except Exception as e:
            print(
                f"Warning: Failed to queue async generation tasks for node {node.id}: {e}"
            )

    return node


@router.delete("/{node_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_node(
    node_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    verify_project_ownership(node.project_id, current_user, db)

    # Delete connected edges first to avoid foreign key constraint violations
    db.query(models.StoryEdge).filter(
        (models.StoryEdge.from_node_id == node_id)
        | (models.StoryEdge.to_node_id == node_id)
    ).delete(synchronize_session=False)

    db.delete(node)
    db.commit()
    return None

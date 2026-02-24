from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..databases import models
from ..databases import schemas
from ..databases.database import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/edges", tags=["Story Edges"])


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


@router.post("/", response_model=schemas.StoryEdgeResponse)
def create_edge(
    edge: schemas.StoryEdgeCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(edge.project_id, current_user, db)

    # Verify nodes belong to the project
    for node_id in [edge.from_node_id, edge.to_node_id]:
        node = (
            db.query(models.StoryNode)
            .filter(
                models.StoryNode.id == node_id,
                models.StoryNode.project_id == edge.project_id,
            )
            .first()
        )
        if not node:
            raise HTTPException(
                status_code=400, detail=f"Node {node_id} does not exist in this project"
            )

    new_edge = models.StoryEdge(**edge.model_dump())
    db.add(new_edge)
    db.commit()
    db.refresh(new_edge)
    return new_edge


@router.get("/project/{project_id}", response_model=List[schemas.StoryEdgeResponse])
def get_edges_by_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)

    edges = (
        db.query(models.StoryEdge)
        .filter(models.StoryEdge.project_id == project_id)
        .all()
    )
    return edges


@router.put("/{edge_id}", response_model=schemas.StoryEdgeResponse)
def update_edge(
    edge_id: int,
    edge_update: schemas.StoryEdgeUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    edge = db.query(models.StoryEdge).filter(models.StoryEdge.id == edge_id).first()
    if not edge:
        raise HTTPException(status_code=404, detail="Edge not found")

    verify_project_ownership(edge.project_id, current_user, db)

    update_data = edge_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(edge, key, value)

    db.commit()
    db.refresh(edge)
    return edge


@router.delete("/{edge_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_edge(
    edge_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    edge = db.query(models.StoryEdge).filter(models.StoryEdge.id == edge_id).first()
    if not edge:
        raise HTTPException(status_code=404, detail="Edge not found")

    verify_project_ownership(edge.project_id, current_user, db)

    db.delete(edge)
    db.commit()
    return None

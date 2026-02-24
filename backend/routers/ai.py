from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..databases.database import get_db
from ..databases import models, schemas
from ..auth import get_current_user
from .projects import verify_project_ownership
from ..services.ai import enhance_text, suggest_next, build_story_context

router = APIRouter(prefix="/ai", tags=["AI Integration"])


@router.post("/enhance/{node_id}", response_model=schemas.AIEnhanceResponse)
def enhance_node(
    node_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    verify_project_ownership(node.project_id, current_user, db)

    context = build_story_context(node_id, db)
    enhanced = enhance_text(node.content or node.title or "", context)

    return {"original": node.content or "", "enhanced": enhanced}


@router.post("/suggest/{node_id}", response_model=schemas.AISuggestResponse)
def suggest_node(
    node_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    verify_project_ownership(node.project_id, current_user, db)

    context = build_story_context(node_id, db)
    options = suggest_next(context)

    return {"options": options}

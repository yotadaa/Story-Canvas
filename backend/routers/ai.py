from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..databases.database import get_db
from ..databases import models, schemas
from ..auth import get_current_user
from .projects import verify_project_ownership
from ..services.ai import (
    enhance_text,
    suggest_next,
    build_story_context,
    fetch_related_paragraphs,
    fetch_related_story_paragraphs,
    fetch_recent_paragraphs,
    gather_characters_summary,
    gather_locations_summary,
)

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

    project = verify_project_ownership(node.project_id, current_user, db)

    context = build_story_context(node_id, db)
    recent_paragraphs = fetch_recent_paragraphs(node_id, db)
    rag_paragraphs = fetch_related_paragraphs(project.id, context, db)
    story_paragraphs = fetch_related_story_paragraphs(node_id, db)
    characters = gather_characters_summary(project.id, db, base_text=context, node_id=node_id)
    locations = gather_locations_summary(project.id, db, base_text=context)

    options = suggest_next(
        context=context,
        recent_paragraphs=recent_paragraphs,
        rag_paragraphs=rag_paragraphs,
        story_paragraphs=story_paragraphs,
        characters=characters,
        locations=locations,
    )

    suggestion_record = models.AISuggestion(
        node_id=node.id,
        mode=models.AISuggestionMode.next,
        prompt=context,
        rag_paragraph_ids=[p["paragraph_id"] for p in rag_paragraphs],
        result="\n".join(options),
    )
    db.add(suggestion_record)
    db.commit()

    return {
        "options": options,
        "rag_context": rag_paragraphs,
        "story_context": story_paragraphs,
        "recent_paragraphs": recent_paragraphs,
        "related_characters": characters,
        "related_locations": locations,
    }

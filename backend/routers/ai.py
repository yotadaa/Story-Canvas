from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import json

from ..databases.database import get_db
from ..databases import models, schemas
from ..auth import get_current_user
from .projects import verify_project_ownership
from ..services.ai import (
    enhance_text,
    suggest_next,
    suggest_chapter_start,
    suggest_next_thinking,
    suggest_chapter_start_thinking,
    suggest_next_complex,
    suggest_chapter_start_complex,
    build_story_context,
    fetch_related_paragraphs,
    fetch_related_story_paragraphs,
    fetch_recent_paragraphs,
    gather_characters_summary,
    gather_locations_summary,
    detect_characters,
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
    request: Optional[schemas.AISuggestRequest] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    project = verify_project_ownership(node.project_id, current_user, db)

    context = build_story_context(node_id, db)
    recent_paragraphs = fetch_recent_paragraphs(node_id, db)

    # RAG Focus Adjustment for Lore/Files Retrieval
    rag_base_text = context
    if not rag_base_text and recent_paragraphs:
        rag_base_text = recent_paragraphs[-1].get("excerpt", "")

    rag_paragraphs = fetch_related_paragraphs(project.id, rag_base_text, db)
    story_paragraphs = fetch_related_story_paragraphs(node_id, db)
    characters = gather_characters_summary(
        project.id,
        db,
        base_text=context,
        node_id=node_id,
        project_title=project.title,
        project_description=project.description,
    )
    locations = gather_locations_summary(project.id, db, base_text=context)

    print("=== AI Suggestion Context Debug ===")
    print(f"node_id={node_id} project_id={project.id}")
    print("--- Current Paragraph ---")
    print(context or "[empty]")
    print("--- Recent Paragraphs ---")
    for item in recent_paragraphs:
        print(f"- {item.get('excerpt')}")
    print("--- Related RAG Paragraphs ---")
    for item in rag_paragraphs:
        print(
            f"- [{item.get('source')}] score={item.get('score')}: {item.get('excerpt')}"
        )
    print("--- Related Story Paragraphs ---")
    for item in story_paragraphs:
        print(f"- score={item.get('score')}: {item.get('excerpt')}")
    print("--- Related Characters ---")
    for entry in characters:
        print(f"- {entry}")
    print("--- Related Locations ---")
    for entry in locations:
        print(f"- {entry}")

    instruction = request.instruction if request else None

    options = suggest_next(
        context=context,
        recent_paragraphs=recent_paragraphs,
        rag_paragraphs=rag_paragraphs,
        story_paragraphs=story_paragraphs,
        characters=characters,
        locations=locations,
        instruction=instruction,
        project_title=project.title,
        project_description=project.description,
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


@router.post("/suggest-chapter/{chapter_id}", response_model=schemas.AISuggestResponse)
def suggest_new_chapter(
    chapter_id: int,
    request: Optional[schemas.AISuggestRequest] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    project = verify_project_ownership(chapter.project_id, current_user, db)

    # Context gathering for a new chapter
    previous_chapter = (
        db.query(models.Chapter)
        .filter(
            models.Chapter.project_id == project.id,
            models.Chapter.order_index < chapter.order_index,
        )
        .order_by(models.Chapter.order_index.desc())
        .first()
    )

    recent_paragraphs = []
    base_text = chapter.title if chapter.title != "Untitled Chapter" else ""
    if previous_chapter:
        # Get the last 3 nodes of the previous chapter
        last_nodes = (
            db.query(models.StoryNode)
            .filter(models.StoryNode.chapter_id == previous_chapter.id)
            .order_by(models.StoryNode.pos_y.desc(), models.StoryNode.created_at.desc())
            .limit(3)
            .all()
        )
        last_nodes.reverse()
        for i, _node in enumerate(last_nodes):
            text = _node.content or _node.title or ""
            recent_paragraphs.append(
                {
                    "node_id": _node.id,
                    "excerpt": text,
                    "chapter_title": previous_chapter.title,
                    "chapter_order": previous_chapter.order_index,
                    "paragraph_index": -len(last_nodes) + i,
                }
            )
            if i == len(last_nodes) - 1:
                base_text = text

    rag_paragraphs = fetch_related_paragraphs(project.id, base_text, db)
    story_paragraphs = []  # No current story paragraphs since empty chapter
    characters = gather_characters_summary(
        project.id,
        db,
        base_text=base_text,
        project_title=project.title,
        project_description=project.description,
    )
    locations = gather_locations_summary(project.id, db, base_text=base_text)

    instruction = request.instruction if request else None

    options = suggest_chapter_start(
        chapter_title=chapter.title or "Untitled Chapter",
        recent_paragraphs=recent_paragraphs,
        rag_paragraphs=rag_paragraphs,
        story_paragraphs=story_paragraphs,
        characters=characters,
        locations=locations,
        instruction=instruction,
        project_title=project.title,
        project_description=project.description,
    )

    return {
        "options": options,
        "rag_context": rag_paragraphs,
        "story_context": [],
        "recent_paragraphs": recent_paragraphs,
        "related_characters": characters,
        "related_locations": locations,
    }


@router.post("/suggest/{node_id}/thinking")
def suggest_node_thinking(
    node_id: int,
    request: Optional[schemas.AISuggestRequest] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """SSE endpoint: streams thinking steps for paragraph suggestion."""
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    project = verify_project_ownership(node.project_id, current_user, db)

    context = build_story_context(node_id, db)
    recent_paragraphs = fetch_recent_paragraphs(node_id, db)

    # RAG Focus Adjustment for Lore/Files Retrieval
    rag_base_text = context
    if not rag_base_text and recent_paragraphs:
        rag_base_text = recent_paragraphs[-1].get("excerpt", "")

    rag_paragraphs = fetch_related_paragraphs(project.id, rag_base_text, db)
    story_paragraphs = fetch_related_story_paragraphs(node_id, db)
    characters = gather_characters_summary(
        project.id,
        db,
        base_text=context,
        node_id=node_id,
        project_title=project.title,
        project_description=project.description,
    )
    locations = gather_locations_summary(project.id, db, base_text=context)
    instruction = request.instruction if request else None

    # Capture rag_context snapshot for saving
    rag_ids = [p["paragraph_id"] for p in rag_paragraphs]

    def event_stream():
        collected_output = []
        mode = request.mode if request else "fast"
        interactive = request.interactive if request else False
        generator_func = (
            suggest_next_complex if mode == "complex" else suggest_next_thinking
        )

        for step_data in generator_func(
            context=context,
            recent_paragraphs=recent_paragraphs,
            rag_paragraphs=rag_paragraphs,
            story_paragraphs=story_paragraphs,
            characters=characters,
            locations=locations,
            instruction=instruction,
            project_title=project.title,
            project_description=project.description,
            interactive=interactive,
        ):
            if step_data["step"] == "output" and step_data["content"]:
                collected_output = step_data["content"].split("\n")
            yield f"data: {json.dumps(step_data)}\n\n"

        # Save suggestion record
        try:
            from ..databases.database import SessionLocal

            save_db = SessionLocal()
            record = models.AISuggestion(
                node_id=node.id,
                mode=models.AISuggestionMode.next,
                prompt=context,
                rag_paragraph_ids=rag_ids,
                result="\n".join(collected_output),
            )
            save_db.add(record)
            save_db.commit()
            save_db.close()
        except Exception as e:
            print(f"Error saving thinking suggestion record: {e}")

        yield f"data: {json.dumps({'step': 'done', 'rag_context': rag_paragraphs, 'story_context': story_paragraphs, 'recent_paragraphs': recent_paragraphs, 'related_characters': characters, 'related_locations': locations})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/suggest/{node_id}/thinking-continue")
def suggest_node_thinking_continue(
    node_id: int,
    request: schemas.AISuggestContinueRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """SSE endpoint: resumes thinking steps for paragraph suggestion from a steered path."""
    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    project = verify_project_ownership(node.project_id, current_user, db)

    context = build_story_context(node_id, db)
    recent_paragraphs = fetch_recent_paragraphs(node_id, db)

    # RAG Focus Adjustment for Lore/Files Retrieval
    rag_base_text = context
    if not rag_base_text and recent_paragraphs:
        rag_base_text = recent_paragraphs[-1].get("excerpt", "")

    rag_paragraphs = fetch_related_paragraphs(project.id, rag_base_text, db)
    story_paragraphs = fetch_related_story_paragraphs(node_id, db)
    characters = gather_characters_summary(
        project.id,
        db,
        base_text=context,
        node_id=node_id,
        project_title=project.title,
        project_description=project.description,
    )
    locations = gather_locations_summary(project.id, db, base_text=context)

    rag_ids = [p["paragraph_id"] for p in rag_paragraphs]

    def event_stream():
        collected_output = []
        mode = request.mode if request else "fast"
        generator_func = (
            suggest_next_complex if mode == "complex" else suggest_next_thinking
        )

        for step_data in generator_func(
            context=context,
            recent_paragraphs=recent_paragraphs,
            rag_paragraphs=rag_paragraphs,
            story_paragraphs=story_paragraphs,
            characters=characters,
            locations=locations,
            instruction=request.instruction,
            project_title=project.title,
            project_description=project.description,
            interactive=False,
            steered_path=request.steered_path,
            intent_text_override=request.intent_text,
            before_state_override=request.before_state,
        ):
            if step_data["step"] == "output" and step_data["content"]:
                collected_output = step_data["content"].split("\n")
            yield f"data: {json.dumps(step_data)}\n\n"

        # Save suggestion record
        try:
            from ..databases.database import SessionLocal

            save_db = SessionLocal()
            record = models.AISuggestion(
                node_id=node.id,
                mode=models.AISuggestionMode.next,
                prompt=context,
                rag_paragraph_ids=rag_ids,
                result="\n".join(collected_output),
            )
            save_db.add(record)
            save_db.commit()
            save_db.close()
        except Exception as e:
            print(f"Error saving thinking suggestion record: {e}")

        yield f"data: {json.dumps({'step': 'done', 'rag_context': rag_paragraphs, 'story_context': story_paragraphs, 'recent_paragraphs': recent_paragraphs, 'related_characters': characters, 'related_locations': locations})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/suggest-chapter/{chapter_id}/thinking")
def suggest_chapter_thinking(
    chapter_id: int,
    request: Optional[schemas.AISuggestRequest] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """SSE endpoint: streams thinking steps for chapter start suggestion."""
    chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    project = verify_project_ownership(chapter.project_id, current_user, db)

    previous_chapter = (
        db.query(models.Chapter)
        .filter(
            models.Chapter.project_id == project.id,
            models.Chapter.order_index < chapter.order_index,
        )
        .order_by(models.Chapter.order_index.desc())
        .first()
    )

    recent_paragraphs = []
    base_text = chapter.title if chapter.title != "Untitled Chapter" else ""
    if previous_chapter:
        last_nodes = (
            db.query(models.StoryNode)
            .filter(models.StoryNode.chapter_id == previous_chapter.id)
            .order_by(models.StoryNode.pos_y.desc(), models.StoryNode.created_at.desc())
            .limit(3)
            .all()
        )
        last_nodes.reverse()
        for i, _node in enumerate(last_nodes):
            text = _node.content or _node.title or ""
            recent_paragraphs.append(
                {
                    "node_id": _node.id,
                    "excerpt": text,
                    "chapter_title": previous_chapter.title,
                    "chapter_order": previous_chapter.order_index,
                    "paragraph_index": -len(last_nodes) + i,
                }
            )
            if i == len(last_nodes) - 1:
                base_text = text

    rag_paragraphs = fetch_related_paragraphs(project.id, base_text, db)
    characters = gather_characters_summary(
        project.id,
        db,
        base_text=base_text,
        project_title=project.title,
        project_description=project.description,
    )
    locations = gather_locations_summary(project.id, db, base_text=base_text)
    instruction = request.instruction if request else None

    # Fetch story paragraphs context (e.g. from previous chapter end)
    story_paragraphs = []
    if previous_chapter and last_nodes:
        story_paragraphs = fetch_related_story_paragraphs(last_nodes[-1].id, db)

    def event_stream():
        mode = request.mode if request else "fast"
        interactive = request.interactive if request else False
        generator_func = (
            suggest_chapter_start_complex
            if mode == "complex"
            else suggest_chapter_start_thinking
        )

        for step_data in generator_func(
            chapter_title=chapter.title or "Untitled Chapter",
            recent_paragraphs=recent_paragraphs,
            rag_paragraphs=rag_paragraphs,
            story_paragraphs=story_paragraphs,
            characters=characters,
            locations=locations,
            instruction=instruction,
            project_title=project.title,
            project_description=project.description,
            interactive=interactive,
        ):
            yield f"data: {json.dumps(step_data)}\n\n"

        yield f"data: {json.dumps({'step': 'done', 'rag_context': rag_paragraphs, 'story_context': story_paragraphs, 'recent_paragraphs': recent_paragraphs, 'related_characters': characters, 'related_locations': locations})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/suggest-chapter/{chapter_id}/thinking-continue")
def suggest_chapter_thinking_continue(
    chapter_id: int,
    request: schemas.AISuggestContinueRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """SSE endpoint: resumes thinking steps for chapter start suggestion from a steered path."""
    chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    project = verify_project_ownership(chapter.project_id, current_user, db)

    previous_chapter = (
        db.query(models.Chapter)
        .filter(
            models.Chapter.project_id == project.id,
            models.Chapter.order_index < chapter.order_index,
        )
        .order_by(models.Chapter.order_index.desc())
        .first()
    )

    recent_paragraphs = []
    base_text = chapter.title if chapter.title != "Untitled Chapter" else ""
    if previous_chapter:
        last_nodes = (
            db.query(models.StoryNode)
            .filter(models.StoryNode.chapter_id == previous_chapter.id)
            .order_by(models.StoryNode.pos_y.desc(), models.StoryNode.created_at.desc())
            .limit(3)
            .all()
        )
        last_nodes.reverse()
        for i, _node in enumerate(last_nodes):
            text = _node.content or _node.title or ""
            recent_paragraphs.append(
                {
                    "node_id": _node.id,
                    "excerpt": text,
                    "chapter_title": previous_chapter.title,
                    "chapter_order": previous_chapter.order_index,
                    "paragraph_index": -len(last_nodes) + i,
                }
            )
            if i == len(last_nodes) - 1:
                base_text = text

    rag_paragraphs = fetch_related_paragraphs(project.id, base_text, db)
    characters = gather_characters_summary(
        project.id,
        db,
        base_text=base_text,
        project_title=project.title,
        project_description=project.description,
    )
    locations = gather_locations_summary(project.id, db, base_text=base_text)

    def event_stream():
        mode = request.mode if request else "fast"
        generator_func = (
            suggest_chapter_start_complex
            if mode == "complex"
            else suggest_chapter_start_thinking
        )

        for step_data in generator_func(
            chapter_title=chapter.title or "Untitled Chapter",
            recent_paragraphs=recent_paragraphs,
            rag_paragraphs=rag_paragraphs,
            story_paragraphs=[],
            characters=characters,
            locations=locations,
            instruction=request.instruction,
            project_title=project.title,
            project_description=project.description,
            interactive=False,
            steered_path=request.steered_path,
            intent_text_override=request.intent_text,
            before_state_override=request.before_state,
        ):
            yield f"data: {json.dumps(step_data)}\n\n"

        yield f"data: {json.dumps({'step': 'done', 'rag_context': rag_paragraphs, 'story_context': [], 'recent_paragraphs': recent_paragraphs, 'related_characters': characters, 'related_locations': locations})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/onboarding/question", response_model=schemas.OnboardingQuestionResponse)
def get_onboarding_question(
    request: schemas.OnboardingRequest,
    current_user: models.User = Depends(get_current_user),
):
    """
    Generates the next question for the project onboarding flow based on previous answers.
    """
    from ..services.ai import generate_onboarding_question

    question_data = generate_onboarding_question(request.previous_qa)
    return question_data


@router.post("/onboarding/summary", response_model=schemas.OnboardingSummaryResponse)
def get_onboarding_summary(
    request: schemas.OnboardingRequest,
    current_user: models.User = Depends(get_current_user),
):
    """
    Generates a final summary (title, description, and characters) based on the onboarding Q&A.
    """
    from ..services.ai import generate_onboarding_summary

    summary_data = generate_onboarding_summary(request.previous_qa)
    return summary_data


@router.post("/detect-characters/{project_id}", response_model=List[dict])
def detect_new_characters(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    project = verify_project_ownership(project_id, current_user, db)

    # Gather existing characters
    existing_chars = (
        db.query(models.Character.name)
        .filter(models.Character.project_id == project_id)
        .all()
    )
    existing_names = [c[0] for c in existing_chars]

    # Gather story content (last 100 nodes for context)
    nodes = (
        db.query(models.StoryNode)
        .filter(models.StoryNode.project_id == project_id)
        .order_by(models.StoryNode.id.desc())
        .limit(100)
        .all()
    )

    story_text = "\n\n".join([n.content for n in nodes if n.content])

    detected = detect_characters(story_text, existing_names)

    return detected

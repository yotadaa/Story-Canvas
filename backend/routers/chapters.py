from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..databases import models
from ..databases import schemas
from ..databases.database import get_db
from ..auth import get_current_user
from .projects import verify_project_ownership
from ..services.ai import (
    detect_characters,
    detect_locations,
    compare_entities,
)

router = APIRouter(prefix="/chapters", tags=["Chapters"])


@router.post("/", response_model=schemas.ChapterResponse)
def create_chapter(
    chapter: schemas.ChapterCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(chapter.project_id, current_user, db)
    new_chapter = models.Chapter(
        project_id=chapter.project_id,
        title=chapter.title,
        order_index=chapter.order_index,
    )
    db.add(new_chapter)
    db.commit()
    db.refresh(new_chapter)
    return new_chapter


@router.get("/project/{project_id}", response_model=List[schemas.ChapterResponse])
def get_chapters_by_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)
    chapters = (
        db.query(models.Chapter)
        .filter(models.Chapter.project_id == project_id)
        .order_by(models.Chapter.order_index)
        .all()
    )
    return chapters


@router.put("/{chapter_id}", response_model=schemas.ChapterResponse)
def update_chapter(
    chapter_id: int,
    chapter_update: schemas.ChapterUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    verify_project_ownership(chapter.project_id, current_user, db)

    if chapter_update.title is not None:
        chapter.title = chapter_update.title
    if chapter_update.order_index is not None:
        chapter.order_index = chapter_update.order_index

    db.commit()
    db.refresh(chapter)
    return chapter


@router.delete("/{chapter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chapter(
    chapter_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    verify_project_ownership(chapter.project_id, current_user, db)

    db.delete(chapter)
    db.commit()
    return None


@router.post("/{chapter_id}/import", response_model=schemas.ChapterImportResponse)
def import_chapter_content(
    chapter_id: int,
    request: schemas.ChapterImportRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    project = verify_project_ownership(chapter.project_id, current_user, db)

    # 1. Clear existing nodes/edges in this chapter
    node_ids = [n.id for n in chapter.nodes]
    if node_ids:
        db.query(models.StoryEdge).filter(
            (models.StoryEdge.from_node_id.in_(node_ids))
            | (models.StoryEdge.to_node_id.in_(node_ids))
        ).delete(synchronize_session=False)

        db.query(models.StoryNode).filter(models.StoryNode.id.in_(node_ids)).delete(
            synchronize_session=False
        )

    # 2. Split text into paragraphs and create nodes
    paragraphs = [p.strip() for p in request.text.split("\n\n") if p.strip()]
    created_nodes = []
    for i, p_text in enumerate(paragraphs):
        new_node = models.StoryNode(
            project_id=project.id,
            chapter_id=chapter_id,
            type=models.NodeType.narration,
            content=p_text,
            pos_x=100 + (i * 300),
            pos_y=200,
        )
        db.add(new_node)
        created_nodes.append(new_node)

    db.flush()  # To get node IDs

    # 3. Create edges between nodes
    for i in range(len(created_nodes) - 1):
        edge = models.StoryEdge(
            project_id=project.id,
            from_node_id=created_nodes[i].id,
            to_node_id=created_nodes[i + 1].id,
        )
        db.add(edge)

    # 4. Entity Detection
    existing_chars = [
        {"id": c.id, "name": c.name}
        for c in db.query(models.Character)
        .filter(models.Character.project_id == project.id)
        .all()
    ]
    existing_locs = [
        {"id": l.id, "name": l.name}
        for l in db.query(models.Location)
        .filter(models.Location.project_id == project.id)
        .all()
    ]

    detected_chars_raw = detect_characters(
        request.text, [c["name"] for c in existing_chars]
    )
    detected_locs_raw = detect_locations(
        request.text, [l["name"] for l in existing_locs]
    )

    processed_chars = []
    for char in detected_chars_raw:
        similar = compare_entities(char["name"], existing_chars, type="character")
        processed_chars.append(
            schemas.DetectedEntity(
                name=char["name"],
                description=char["description"],
                is_new=char.get("is_new", True),
                similar_to=similar,
            )
        )

    processed_locs = []
    for loc in detected_locs_raw:
        similar = compare_entities(loc["name"], existing_locs, type="location")
        processed_locs.append(
            schemas.DetectedEntity(
                name=loc["name"],
                description=loc["description"],
                is_new=loc.get("is_new", True),
                similar_to=similar,
            )
        )

    db.commit()

    return schemas.ChapterImportResponse(
        nodes_created=len(created_nodes),
        characters=processed_chars,
        locations=processed_locs,
    )

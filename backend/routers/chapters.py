from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..databases import models
from ..databases import schemas
from ..databases.database import get_db
from ..auth import get_current_user
from .projects import verify_project_ownership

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

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import shutil
import uuid
import os
from pathlib import Path

from ..databases import models, schemas
from ..databases.database import get_db
from ..auth import get_current_user
from ..worker import process_project_file_task

router = APIRouter(prefix="/files", tags=["Reference Files"])

BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOADS_DIR = BASE_DIR / "outputs" / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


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


@router.post("/upload/{project_id}", response_model=schemas.ProjectFileResponse)
async def upload_reference_file(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)

    allowed_extensions = {".txt", ".md", ".markdown"}
    file_ext = os.path.splitext(file.filename)[1].lower()

    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Supported: {', '.join(allowed_extensions)}",
        )

    try:
        # Save file to disk
        ext = file_ext.lstrip(".")
        unique_filename = f"{uuid.uuid4().hex}.{ext}"
        file_path = UPLOADS_DIR / unique_filename

        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Create record in DB
        new_file = models.ProjectFile(
            project_id=project_id,
            name=file.filename,
            type="text",
            raw_path=str(file_path),
            processed_status=models.FileProcessedStatus.pending,
        )
        db.add(new_file)
        db.commit()
        db.refresh(new_file)

        # Trigger background processing
        process_project_file_task.delay(new_file.id)

        return new_file
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500, detail=f"Failed to upload reference: {str(e)}"
        )


@router.get("/project/{project_id}", response_model=List[schemas.ProjectFileResponse])
def list_project_files(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)
    return (
        db.query(models.ProjectFile)
        .filter(models.ProjectFile.project_id == project_id)
        .all()
    )


@router.get("/{file_id}/paragraphs", response_model=List[schemas.FileParagraphResponse])
def get_file_paragraphs(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    file_record = (
        db.query(models.ProjectFile).filter(models.ProjectFile.id == file_id).first()
    )
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")

    verify_project_ownership(file_record.project_id, current_user, db)

    return (
        db.query(models.FileParagraph)
        .filter(models.FileParagraph.file_id == file_id)
        .order_by(models.FileParagraph.paragraph_index)
        .all()
    )


@router.delete("/{file_id}")
def delete_reference_file(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    file_record = (
        db.query(models.ProjectFile).filter(models.ProjectFile.id == file_id).first()
    )
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")

    verify_project_ownership(file_record.project_id, current_user, db)

    try:
        # Delete from disk
        if file_record.raw_path and os.path.exists(file_record.raw_path):
            os.remove(file_record.raw_path)

        # Delete from DB (cascades to paragraphs if configured, but let's be explicit if not)
        db.query(models.FileParagraph).filter(
            models.FileParagraph.file_id == file_id
        ).delete()
        db.delete(file_record)
        db.commit()

        return {"detail": "File deleted successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete file: {str(e)}")

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import Dict, Any
import shutil
import uuid
from pathlib import Path

from ..databases.database import get_db
from ..auth import get_current_user
from ..databases import models

router = APIRouter(prefix="/upload", tags=["Uploads"])

BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOADS_DIR = BASE_DIR / "outputs" / "uploads"

# Ensure uploads directory exists
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/", response_model=Dict[str, str])
async def upload_file(
    file: UploadFile = File(...), current_user: models.User = Depends(get_current_user)
):
    try:
        # Generate safe unique filename
        ext = file.filename.split(".")[-1] if "." in file.filename else ""
        filename = f"{uuid.uuid4().hex}.{ext}" if ext else uuid.uuid4().hex

        file_path = UPLOADS_DIR / filename

        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Return URL relative to mounted outputs dir
        return {"url": f"/api/outputs/uploads/{filename}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

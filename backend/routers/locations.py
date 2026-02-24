from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..databases import models
from ..databases import schemas
from ..databases.database import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/locations", tags=["Locations"])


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


@router.post("/", response_model=schemas.LocationResponse)
def create_location(
    location: schemas.LocationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(location.project_id, current_user, db)

    new_location = models.Location(**location.model_dump())
    db.add(new_location)
    db.commit()
    db.refresh(new_location)
    return new_location


@router.get("/project/{project_id}", response_model=List[schemas.LocationResponse])
def get_locations_by_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)

    locations = (
        db.query(models.Location).filter(models.Location.project_id == project_id).all()
    )
    return locations


@router.put("/{location_id}", response_model=schemas.LocationResponse)
def update_location(
    location_id: int,
    location_update: schemas.LocationUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    location = (
        db.query(models.Location).filter(models.Location.id == location_id).first()
    )
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")

    verify_project_ownership(location.project_id, current_user, db)

    update_data = location_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(location, key, value)

    db.commit()
    db.refresh(location)
    return location


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_location(
    location_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    location = (
        db.query(models.Location).filter(models.Location.id == location_id).first()
    )
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")

    verify_project_ownership(location.project_id, current_user, db)

    db.delete(location)
    db.commit()
    return None

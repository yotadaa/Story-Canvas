from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..databases import models
from ..databases import schemas
from ..databases.database import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/characters", tags=["Characters"])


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


@router.post("/", response_model=schemas.CharacterResponse)
def create_character(
    character: schemas.CharacterCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(character.project_id, current_user, db)

    new_character = models.Character(**character.model_dump())
    db.add(new_character)
    db.commit()
    db.refresh(new_character)
    return new_character


@router.get("/project/{project_id}", response_model=List[schemas.CharacterResponse])
def get_characters_by_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    verify_project_ownership(project_id, current_user, db)

    characters = (
        db.query(models.Character)
        .filter(models.Character.project_id == project_id)
        .all()
    )
    return characters


@router.put("/{character_id}", response_model=schemas.CharacterResponse)
def update_character(
    character_id: int,
    character_update: schemas.CharacterUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    character = (
        db.query(models.Character).filter(models.Character.id == character_id).first()
    )
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")

    verify_project_ownership(character.project_id, current_user, db)

    update_data = character_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(character, key, value)

    db.commit()
    db.refresh(character)
    return character


@router.delete("/{character_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_character(
    character_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    character = (
        db.query(models.Character).filter(models.Character.id == character_id).first()
    )
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")

    verify_project_ownership(character.project_id, current_user, db)

    db.delete(character)
    db.commit()
    return None


@router.put(
    "/project/{project_id}/randomize-colors",
    response_model=List[schemas.CharacterResponse],
)
def randomize_character_colors(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    import random

    def random_color():
        return "#{:06x}".format(random.randint(0, 0xFFFFFF))

    verify_project_ownership(project_id, current_user, db)

    characters = (
        db.query(models.Character)
        .filter(models.Character.project_id == project_id)
        .all()
    )

    for character in characters:
        character.color = random_color()

    db.commit()

    # Re-fetch or refresh to return updated instances
    for character in characters:
        db.refresh(character)

    return characters

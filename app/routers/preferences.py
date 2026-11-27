
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user_preference import UserPreference
from app.models.genre import Genre
from app.models.user import User
from app.schemas.preference import PreferenceCreate, PreferenceResponse
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/preferences",
    tags=["User Preferences"]
)


# CREATE PREFERENCES
@router.post("/", response_model=PreferenceResponse,
             status_code=status.HTTP_201_CREATED)
def create_preferences(
    preference_data: PreferenceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing = db.query(UserPreference).filter(
        UserPreference.user_id == current_user.id
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Preferences already exist. Use PUT to update."
        )

    if preference_data.favorite_genre_id is not None:
        genre = db.query(Genre).filter(
            Genre.id == preference_data.favorite_genre_id
        ).first()

        if not genre:
            raise HTTPException(
                status_code=404,
                detail="Genre not found"
            )

    new_preference = UserPreference(
        user_id=current_user.id,
        **preference_data.model_dump()
    )

    db.add(new_preference)
    db.commit()
    db.refresh(new_preference)

    return new_preference


# GET CURRENT USER PREFERENCES
@router.get("/me", response_model=PreferenceResponse)
def get_my_preferences(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    preference = db.query(UserPreference).filter(
        UserPreference.user_id == current_user.id
    ).first()

    if not preference:
        raise HTTPException(
            status_code=404,
            detail="Preferences not found"
        )

    return preference


# UPDATE CURRENT USER PREFERENCES
@router.put("/me", response_model=PreferenceResponse)
def update_my_preferences(
    preference_data: PreferenceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    preference = db.query(UserPreference).filter(
        UserPreference.user_id == current_user.id
    ).first()

    if not preference:
        raise HTTPException(
            status_code=404,
            detail="Preferences not found. Create them first."
        )

    if preference_data.favorite_genre_id is not None:
        genre = db.query(Genre).filter(
            Genre.id == preference_data.favorite_genre_id
        ).first()

        if not genre:
            raise HTTPException(
                status_code=404,
                detail="Genre not found"
            )

    for key, value in preference_data.model_dump().items():
        setattr(preference, key, value)

    db.commit()
    db.refresh(preference)

    return preference

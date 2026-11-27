
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.recommendation import RecommendedSongResponse
from app.services.recommendation import recommend_similar_songs
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.services.recommendation import recommend_for_user

router = APIRouter(
    prefix="/recommendations",
    tags=["Music Recommendations"]
)


@router.get(
    "/similar/{song_id}",
    response_model=list[RecommendedSongResponse]
)
def get_similar_songs(
    song_id: int,
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    recommendations = recommend_similar_songs(
        db=db,
        song_id=song_id,
        limit=limit
    )

    if recommendations is None:
        raise HTTPException(
            status_code=404,
            detail="Song not found"
        )

    return recommendations

@router.get("/for-me", response_model=list[RecommendedSongResponse])
def get_personalized_recommendations(
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    recommendations = recommend_for_user(
        db=db,
        user_id=current_user.id,
        limit=limit
    )

    return recommendations
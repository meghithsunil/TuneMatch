
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.like import Like
from app.models.rating import Rating
from app.models.song import Song
from app.models.user import User
from app.models.external_like import ExternalLike
from app.schemas.external_track import ExternalTrackCreate
from app.schemas.interaction import (
    LikeResponse,
    RatingCreate,
    RatingResponse
)
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/interactions",
    tags=["Likes and Ratings"]
)


# LIKE A SONG
@router.post(
    "/likes/{song_id}",
    response_model=LikeResponse,
    status_code=status.HTTP_201_CREATED
)
def like_song(
    song_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    song = db.query(Song).filter(Song.id == song_id).first()

    if not song:
        raise HTTPException(status_code=404, detail="Song not found")

    existing_like = db.query(Like).filter(
        Like.user_id == current_user.id,
        Like.song_id == song_id
    ).first()

    if existing_like:
        raise HTTPException(status_code=400, detail="Song already liked")

    new_like = Like(
        user_id=current_user.id,
        song_id=song_id
    )

    db.add(new_like)
    db.commit()
    db.refresh(new_like)

    return new_like


# UNLIKE A SONG
@router.delete("/likes/{song_id}")
def unlike_song(
    song_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_like = db.query(Like).filter(
        Like.user_id == current_user.id,
        Like.song_id == song_id
    ).first()

    if not existing_like:
        raise HTTPException(status_code=404, detail="Like not found")

    db.delete(existing_like)
    db.commit()

    return {"message": "Song unliked successfully"}


# RATE A SONG
@router.post(
    "/ratings/",
    response_model=RatingResponse,
    status_code=status.HTTP_201_CREATED
)
def rate_song(
    rating_data: RatingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    song = db.query(Song).filter(
        Song.id == rating_data.song_id
    ).first()

    if not song:
        raise HTTPException(status_code=404, detail="Song not found")

    existing_rating = db.query(Rating).filter(
        Rating.user_id == current_user.id,
        Rating.song_id == rating_data.song_id
    ).first()

    if existing_rating:
        raise HTTPException(
            status_code=400,
            detail="You have already rated this song. Use PUT to update."
        )

    new_rating = Rating(
        user_id=current_user.id,
        song_id=rating_data.song_id,
        rating=rating_data.rating
    )

    db.add(new_rating)
    db.commit()
    db.refresh(new_rating)

    return new_rating


# UPDATE A RATING
@router.put(
    "/ratings/{song_id}",
    response_model=RatingResponse
)
def update_rating(
    song_id: int,
    rating_data: RatingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if rating_data.song_id != song_id:
        raise HTTPException(
            status_code=400,
            detail="Song ID in URL and request body must match"
        )

    existing_rating = db.query(Rating).filter(
        Rating.user_id == current_user.id,
        Rating.song_id == song_id
    ).first()

    if not existing_rating:
        raise HTTPException(status_code=404, detail="Rating not found")

    existing_rating.rating = rating_data.rating

    db.commit()
    db.refresh(existing_rating)

    return existing_rating


# GET MY LIKED SONGS
@router.get("/likes/", response_model=list[LikeResponse])
def get_my_likes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Like).filter(
        Like.user_id == current_user.id
    ).order_by(Like.created_at.desc()).all()


# GET MY RATINGS
@router.get("/ratings/", response_model=list[RatingResponse])
def get_my_ratings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Rating).filter(
        Rating.user_id == current_user.id
    ).order_by(Rating.created_at.desc()).all()


# ==========================================
# JAMENDO - ADD TO FAVOURITES
# ==========================================

@router.post("/external-likes", status_code=201)
def like_external_song(
    song_data: ExternalTrackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    track_id = song_data.external_track_id.strip()

    existing = db.query(ExternalLike).filter(
        ExternalLike.user_id == current_user.id,
        ExternalLike.external_track_id == track_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Track already in favourites"
        )

    entry = ExternalLike(
        user_id=current_user.id,
        external_track_id=track_id,
        title=song_data.title,
        artist=song_data.artist,
        album=song_data.album,
        image_url=song_data.image_url,
        audio_url=song_data.audio_url
    )

    db.add(entry)
    db.commit()
    db.refresh(entry)

    return {
        "message": "Jamendo track added to favourites",
        "track": entry
    }


# ==========================================
# JAMENDO - GET FAVOURITES
# ==========================================

@router.get("/external-likes")
def get_external_likes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(ExternalLike).filter(
        ExternalLike.user_id == current_user.id
    ).order_by(
        ExternalLike.created_at.desc()
    ).all()


# ==========================================
# JAMENDO - REMOVE FAVOURITE
# ==========================================

@router.delete("/external-likes/{track_id}")
def unlike_external_song(
    track_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = db.query(ExternalLike).filter(
        ExternalLike.user_id == current_user.id,
        ExternalLike.external_track_id == track_id
    ).first()

    if not entry:
        raise HTTPException(
            status_code=404,
            detail="Favourite track not found"
        )

    db.delete(entry)
    db.commit()

    return {
        "message": "Jamendo favourite removed successfully"
    }

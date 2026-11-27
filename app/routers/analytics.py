
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.user import User
from app.models.song import Song
from app.models.artist import Artist
from app.models.genre import Genre
from app.models.like import Like
from app.models.listening_history import ListeningHistory


router = APIRouter(
    prefix="/analytics",
    tags=["Music Analytics"]
)


# --------------------------------------------------
# 1. OVERALL MUSIC LIBRARY STATISTICS
# --------------------------------------------------

@router.get("/overview")
def get_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    total_songs = db.query(func.count(Song.id)).scalar()
    total_artists = db.query(func.count(Artist.id)).scalar()
    total_genres = db.query(func.count(Genre.id)).scalar()
    total_users = db.query(func.count(User.id)).scalar()

    return {
        "total_songs": total_songs,
        "total_artists": total_artists,
        "total_genres": total_genres,
        "total_users": total_users
    }


# --------------------------------------------------
# 2. MOST POPULAR SONGS
# --------------------------------------------------

@router.get("/popular-songs")
def get_popular_songs(
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    songs = (
        db.query(Song)
        .order_by(Song.popularity.desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "song_id": song.id,
            "title": song.title,
            "language": song.language,
            "popularity": song.popularity
        }
        for song in songs
    ]


# --------------------------------------------------
# 3. MOST LIKED SONGS
# --------------------------------------------------

@router.get("/most-liked")
def get_most_liked_songs(
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    results = (
        db.query(
            Song.id,
            Song.title,
            func.count(Like.id).label("like_count")
        )
        .join(Like, Like.song_id == Song.id)
        .group_by(Song.id, Song.title)
        .order_by(func.count(Like.id).desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "song_id": row.id,
            "title": row.title,
            "like_count": row.like_count
        }
        for row in results
    ]


# --------------------------------------------------
# 4. MOST LISTENED SONGS
# --------------------------------------------------

@router.get("/most-listened")
def get_most_listened_songs(
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    results = (
        db.query(
            Song.id,
            Song.title,
            func.count(ListeningHistory.id).label("listen_count")
        )
        .join(
            ListeningHistory,
            ListeningHistory.song_id == Song.id
        )
        .group_by(Song.id, Song.title)
        .order_by(func.count(ListeningHistory.id).desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "song_id": row.id,
            "title": row.title,
            "listen_count": row.listen_count
        }
        for row in results
    ]


# --------------------------------------------------
# 5. GENRE-WISE SONG DISTRIBUTION
# --------------------------------------------------

@router.get("/genre-distribution")
def get_genre_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    results = (
        db.query(
            Genre.genre_name,
            func.count(Song.id).label("song_count")
        )
        .outerjoin(Song, Song.genre_id == Genre.id)
        .group_by(Genre.id, Genre.genre_name)
        .order_by(func.count(Song.id).desc())
        .all()
    )

    return [
        {
            "genre": row.genre_name,
            "song_count": row.song_count
        }
        for row in results
    ]

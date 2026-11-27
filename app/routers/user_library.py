
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.user_library import UserLibrary
from app.models.song import Song
from app.models.user import User
from app.routers.auth import get_current_user

router = APIRouter(
    prefix="/my-music",
    tags=["My Music"]
)


# Add a song to personal collection
@router.post("/{song_id}")
def add_to_my_music(
    song_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    song = db.query(Song).filter(Song.id == song_id).first()

    if not song:
        raise HTTPException(
            status_code=404,
            detail="Song not found"
        )

    existing = db.query(UserLibrary).filter(
        UserLibrary.user_id == current_user.id,
        UserLibrary.song_id == song_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Song already exists in your music collection"
        )

    entry = UserLibrary(
        user_id=current_user.id,
        song_id=song_id
    )

    db.add(entry)
    db.commit()
    db.refresh(entry)

    return {
        "message": "Song added to My Music successfully",
        "song_id": song_id
    }


# View personal music collection
@router.get("/")
def get_my_music(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection = (
        db.query(UserLibrary)
        .options(
            joinedload(UserLibrary.song).joinedload(Song.artist),
            joinedload(UserLibrary.song).joinedload(Song.genre)
        )
        .filter(UserLibrary.user_id == current_user.id)
        .order_by(UserLibrary.added_at.desc())
        .all()
    )

    return [
        {
            "id": item.id,
            "song_id": item.song.id,
            "title": item.song.title,
            "album": item.song.album,
            "artist": item.song.artist.artist_name,
            "genre": item.song.genre.genre_name,
            "language": item.song.language,
            "mood": item.song.mood,
            "duration": item.song.duration,
            "added_at": item.added_at
        }
        for item in collection
    ]


# Remove a song from personal collection
@router.delete("/{song_id}")
def remove_from_my_music(
    song_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = db.query(UserLibrary).filter(
        UserLibrary.user_id == current_user.id,
        UserLibrary.song_id == song_id
    ).first()

    if not entry:
        raise HTTPException(
            status_code=404,
            detail="Song not found in your music collection"
        )

    db.delete(entry)
    db.commit()

    return {
        "message": "Song removed from My Music successfully"
    }

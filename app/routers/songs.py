
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from typing import Optional

from app.database import get_db
from app.models.song import Song
from app.models.artist import Artist
from app.models.genre import Genre
from app.schemas.music import SongCreate, SongResponse
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/songs", tags=["Songs"])


# CREATE SONG
@router.post(
    "/",
    response_model=SongResponse,
    status_code=status.HTTP_201_CREATED
)
def create_song(
    song_data: SongCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    artist = db.query(Artist).filter(
        Artist.id == song_data.artist_id
    ).first()

    if not artist:
        raise HTTPException(
            status_code=404,
            detail="Artist not found"
        )

    genre = db.query(Genre).filter(
        Genre.id == song_data.genre_id
    ).first()

    if not genre:
        raise HTTPException(
            status_code=404,
            detail="Genre not found"
        )

    new_song = Song(**song_data.model_dump())

    db.add(new_song)
    db.commit()
    db.refresh(new_song)

    return new_song


# GET AND FILTER SONGS

@router.get("/", response_model=list[SongResponse])
def get_songs(
    title: Optional[str] = None,
    language: Optional[str] = None,
    artist_id: Optional[int] = None,
    genre_id: Optional[int] = None,
    mood: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Song)

    if title:
        query = query.filter(Song.title.ilike(f"%{title}%"))

    if language:
        query = query.filter(Song.language.ilike(language))

    if artist_id:
        query = query.filter(Song.artist_id == artist_id)

    if genre_id:
        query = query.filter(Song.genre_id == genre_id)

    if mood:
        query = query.filter(Song.mood.ilike(mood))

    offset = (page - 1) * limit

    songs = query.order_by(Song.id).offset(offset).limit(limit).all()

    return songs


@router.put("/{song_id}", response_model=SongResponse)
def update_song(
    song_id: int,
    song_data: SongCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    song = db.query(Song).filter(Song.id == song_id).first()

    if not song:
        raise HTTPException(
            status_code=404,
            detail="Song not found"
        )

    # Validate artist
    artist = db.query(Artist).filter(
        Artist.id == song_data.artist_id
    ).first()

    if not artist:
        raise HTTPException(
            status_code=404,
            detail="Artist not found"
        )

    # Validate genre
    genre = db.query(Genre).filter(
        Genre.id == song_data.genre_id
    ).first()

    if not genre:
        raise HTTPException(
            status_code=404,
            detail="Genre not found"
        )

    # Update all song fields
    for key, value in song_data.model_dump().items():
        setattr(song, key, value)

    db.commit()
    db.refresh(song)

    return song



@router.delete("/{song_id}")
def delete_song(
    song_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    song = db.query(Song).filter(Song.id == song_id).first()

    if not song:
        raise HTTPException(
            status_code=404,
            detail="Song not found"
        )

    db.delete(song)
    db.commit()

    return {
        "message": "Song deleted successfully",
        "song_id": song_id
    }


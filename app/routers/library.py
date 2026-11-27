
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.artist import Artist
from app.models.genre import Genre
from app.schemas.music import (
    ArtistCreate,
    ArtistResponse,
    GenreCreate,
    GenreResponse
)
from app.dependencies.auth import get_current_user

router = APIRouter(tags=["Music Library"])


# ---------------- ARTIST APIs ----------------

@router.post(
    "/artists/",
    response_model=ArtistResponse,
    status_code=status.HTTP_201_CREATED
)
def create_artist(
    artist_data: ArtistCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    existing_artist = db.query(Artist).filter(
        Artist.artist_name == artist_data.artist_name
    ).first()

    if existing_artist:
        raise HTTPException(
            status_code=400,
            detail="Artist already exists"
        )

    new_artist = Artist(artist_name=artist_data.artist_name)

    db.add(new_artist)
    db.commit()
    db.refresh(new_artist)

    return new_artist


@router.get("/artists/", response_model=list[ArtistResponse])
def get_artists(db: Session = Depends(get_db)):
    return db.query(Artist).order_by(Artist.artist_name).all()


# ---------------- GENRE APIs ----------------

@router.post(
    "/genres/",
    response_model=GenreResponse,
    status_code=status.HTTP_201_CREATED
)
def create_genre(
    genre_data: GenreCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    existing_genre = db.query(Genre).filter(
        Genre.genre_name == genre_data.genre_name
    ).first()

    if existing_genre:
        raise HTTPException(
            status_code=400,
            detail="Genre already exists"
        )

    new_genre = Genre(genre_name=genre_data.genre_name)

    db.add(new_genre)
    db.commit()
    db.refresh(new_genre)

    return new_genre


@router.get("/genres/", response_model=list[GenreResponse])
def get_genres(db: Session = Depends(get_db)):
    return db.query(Genre).order_by(Genre.genre_name).all()

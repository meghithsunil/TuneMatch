from pydantic import BaseModel, Field, ConfigDict
from typing import Optional


# Artist Schemas
class ArtistCreate(BaseModel):
    artist_name: str = Field(min_length=2, max_length=150)


class ArtistResponse(BaseModel):
    id: int
    artist_name: str

    model_config = ConfigDict(from_attributes=True)


# Genre Schemas
class GenreCreate(BaseModel):
    genre_name: str = Field(min_length=2, max_length=100)


class GenreResponse(BaseModel):
    id: int
    genre_name: str

    model_config = ConfigDict(from_attributes=True)


# Song Schemas
class SongCreate(BaseModel):
    title: str
    album: Optional[str] = None
    artist_id: int
    genre_id: int
    language: str
    mood: Optional[str] = None
    release_year: Optional[int] = None
    duration: Optional[int] = None
    popularity: float = 0.0
    tags: Optional[str] = None


class SongResponse(BaseModel):
    id: int
    title: str
    album: Optional[str]
    artist_id: int
    genre_id: int
    language: str
    mood: Optional[str]
    release_year: Optional[int]
    duration: Optional[int]
    popularity: float
    tags: Optional[str]

    model_config = ConfigDict(from_attributes=True)
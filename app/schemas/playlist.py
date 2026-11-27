
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional
from datetime import datetime

from app.schemas.music import SongResponse


# Create Playlist
class PlaylistCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: Optional[str] = Field(
        default=None,
        max_length=500
    )


# Add Song to Playlist
class PlaylistSongAdd(BaseModel):
    song_id: int


# Basic Playlist Response
class PlaylistResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Playlist with its Songs
class PlaylistDetailResponse(PlaylistResponse):
    songs: list[SongResponse] = []

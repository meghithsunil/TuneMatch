
from pydantic import BaseModel, Field
from typing import Optional


class ExternalTrackCreate(BaseModel):
    external_track_id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=300)
    artist: Optional[str] = None
    album: Optional[str] = None
    image_url: Optional[str] = None
    audio_url: Optional[str] = None

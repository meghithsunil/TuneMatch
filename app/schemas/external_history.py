
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class ExternalHistoryCreate(BaseModel):
    external_track_id: str
    title: str
    artist: Optional[str] = None
    album: Optional[str] = None
    image_url: Optional[str] = None
    audio_url: Optional[str] = None


class ExternalHistoryResponse(BaseModel):
    id: int
    user_id: int
    external_track_id: str
    title: str
    artist: Optional[str] = None
    album: Optional[str] = None
    image_url: Optional[str] = None
    audio_url: Optional[str] = None
    listened_at: datetime

    model_config = ConfigDict(from_attributes=True)

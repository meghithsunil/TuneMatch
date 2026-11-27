
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime


class LikeResponse(BaseModel):
    id: int
    user_id: int
    song_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RatingCreate(BaseModel):
    song_id: int
    rating: int = Field(ge=1, le=5)


class RatingResponse(BaseModel):
    id: int
    user_id: int
    song_id: int
    rating: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

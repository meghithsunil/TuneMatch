
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional


class PreferenceCreate(BaseModel):
    preferred_language: Optional[str] = Field(
        default=None,
        max_length=100
    )

    preferred_mood: Optional[str] = Field(
        default=None,
        max_length=100
    )

    favorite_genre_id: Optional[int] = None


class PreferenceResponse(BaseModel):
    id: int
    user_id: int
    preferred_language: Optional[str]
    preferred_mood: Optional[str]
    favorite_genre_id: Optional[int]

    model_config = ConfigDict(from_attributes=True)


from pydantic import BaseModel
from datetime import datetime


class UserLibraryResponse(BaseModel):
    id: int
    user_id: int
    song_id: int
    added_at: datetime

    class Config:
        from_attributes = True

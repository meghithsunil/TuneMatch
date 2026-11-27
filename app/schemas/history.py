
from pydantic import BaseModel, ConfigDict
from datetime import datetime


class HistoryResponse(BaseModel):
    id: int
    user_id: int
    song_id: int
    listened_at: datetime

    model_config = ConfigDict(from_attributes=True)

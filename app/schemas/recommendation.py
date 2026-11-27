
from pydantic import BaseModel
from app.schemas.music import SongResponse


class RecommendedSongResponse(BaseModel):
    song: SongResponse
    similarity_score: float
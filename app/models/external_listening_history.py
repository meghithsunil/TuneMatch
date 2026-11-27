
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.database import Base


class ExternalListeningHistory(Base):
    __tablename__ = "external_listening_history"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    external_track_id = Column(String(100), nullable=False)
    title = Column(String(300), nullable=False)
    artist = Column(String(300), nullable=True)
    album = Column(String(300), nullable=True)

    image_url = Column(Text, nullable=True)
    audio_url = Column(Text, nullable=True)

    listened_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True
    )


from sqlalchemy import (
    Column, Integer, String, Text, DateTime,
    ForeignKey, UniqueConstraint
)
from sqlalchemy.sql import func

from app.database import Base


class ExternalUserLibrary(Base):
    __tablename__ = "external_user_library"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    external_track_id = Column(String(100), nullable=False)
    title = Column(String(300), nullable=False)
    artist = Column(String(300), nullable=True)
    album = Column(String(300), nullable=True)
    image_url = Column(Text, nullable=True)
    audio_url = Column(Text, nullable=True)

    added_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "external_track_id",
            name="unique_external_user_library"
        ),
    )


from sqlalchemy import (
    Column,
    Integer,
    ForeignKey,
    DateTime,
    UniqueConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class UserLibrary(Base):
    __tablename__ = "user_library"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    song_id = Column(
        Integer,
        ForeignKey("songs.id", ondelete="CASCADE"),
        nullable=False
    )

    added_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    song = relationship("Song")

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "song_id",
            name="unique_user_library_song"
        ),
    )

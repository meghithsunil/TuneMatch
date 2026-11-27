
from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Artist(Base):
    __tablename__ = "artists"

    id = Column(Integer, primary_key=True, index=True)

    artist_name = Column(
        String(150),
        unique=True,
        nullable=False
    )

    songs = relationship(
        "Song",
        back_populates="artist"
    )

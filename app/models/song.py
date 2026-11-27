
from sqlalchemy import (
    Column, Integer, String, ForeignKey,
    Text, Float
)
from sqlalchemy.orm import relationship

from app.database import Base


class Song(Base):
    __tablename__ = "songs"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(200), nullable=False)

    album = Column(String(200), nullable=True)

    artist_id = Column(
        Integer,
        ForeignKey("artists.id"),
        nullable=False
    )

    genre_id = Column(
        Integer,
        ForeignKey("genres.id"),
        nullable=False
    )

    language = Column(String(50), nullable=False)

    mood = Column(String(50), nullable=True)

    release_year = Column(Integer, nullable=True)

    duration = Column(Integer, nullable=True)

    popularity = Column(Float, default=0.0)

    tags = Column(Text, nullable=True)

    artist = relationship(
        "Artist",
        back_populates="songs"
    )

    genre = relationship(
        "Genre",
        back_populates="songs"
    )

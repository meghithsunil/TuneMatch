
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.playlist import Playlist
from app.models.song import Song
from app.models.user import User

from app.schemas.playlist import (
    PlaylistCreate,
    PlaylistSongAdd,
    PlaylistResponse,
    PlaylistDetailResponse
)

from app.dependencies.auth import get_current_user


router = APIRouter(
    prefix="/playlists",
    tags=["Playlists"]
)


# 1. CREATE PLAYLIST
@router.post(
    "/",
    response_model=PlaylistResponse,
    status_code=status.HTTP_201_CREATED
)
def create_playlist(
    playlist_data: PlaylistCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_playlist = Playlist(
        name=playlist_data.name,
        description=playlist_data.description,
        user_id=current_user.id
    )

    db.add(new_playlist)
    db.commit()
    db.refresh(new_playlist)

    return new_playlist


# 2. GET MY PLAYLISTS
@router.get("/", response_model=list[PlaylistResponse])
def get_my_playlists(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Playlist).filter(
        Playlist.user_id == current_user.id
    ).order_by(Playlist.created_at.desc()).all()


# 3. GET PLAYLIST DETAILS
@router.get(
    "/{playlist_id}",
    response_model=PlaylistDetailResponse
)
def get_playlist(
    playlist_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    playlist = db.query(Playlist).filter(
        Playlist.id == playlist_id,
        Playlist.user_id == current_user.id
    ).first()

    if not playlist:
        raise HTTPException(
            status_code=404,
            detail="Playlist not found"
        )

    return playlist


# 4. ADD SONG TO PLAYLIST
@router.post("/{playlist_id}/songs")
def add_song_to_playlist(
    playlist_id: int,
    song_data: PlaylistSongAdd,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    playlist = db.query(Playlist).filter(
        Playlist.id == playlist_id,
        Playlist.user_id == current_user.id
    ).first()

    if not playlist:
        raise HTTPException(
            status_code=404,
            detail="Playlist not found"
        )

    song = db.query(Song).filter(
        Song.id == song_data.song_id
    ).first()

    if not song:
        raise HTTPException(
            status_code=404,
            detail="Song not found"
        )

    if song in playlist.songs:
        raise HTTPException(
            status_code=400,
            detail="Song already exists in this playlist"
        )

    playlist.songs.append(song)

    db.commit()

    return {
        "message": "Song added to playlist successfully",
        "playlist_id": playlist_id,
        "song_id": song.id
    }


# 5. REMOVE SONG FROM PLAYLIST
@router.delete("/{playlist_id}/songs/{song_id}")
def remove_song_from_playlist(
    playlist_id: int,
    song_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    playlist = db.query(Playlist).filter(
        Playlist.id == playlist_id,
        Playlist.user_id == current_user.id
    ).first()

    if not playlist:
        raise HTTPException(
            status_code=404,
            detail="Playlist not found"
        )

    song = db.query(Song).filter(
        Song.id == song_id
    ).first()

    if not song or song not in playlist.songs:
        raise HTTPException(
            status_code=404,
            detail="Song not found in this playlist"
        )

    playlist.songs.remove(song)

    db.commit()

    return {
        "message": "Song removed from playlist successfully"
    }


# 6. DELETE PLAYLIST
@router.delete("/{playlist_id}")
def delete_playlist(
    playlist_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    playlist = db.query(Playlist).filter(
        Playlist.id == playlist_id,
        Playlist.user_id == current_user.id
    ).first()

    if not playlist:
        raise HTTPException(
            status_code=404,
            detail="Playlist not found"
        )

    db.delete(playlist)
    db.commit()

    return {
        "message": "Playlist deleted successfully",
        "playlist_id": playlist_id
    }

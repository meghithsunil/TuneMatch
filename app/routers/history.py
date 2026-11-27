
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.listening_history import ListeningHistory
from app.models.external_listening_history import ExternalListeningHistory
from app.models.song import Song
from app.models.user import User

from app.schemas.history import HistoryResponse
from app.schemas.external_history import (
    ExternalHistoryCreate,
    ExternalHistoryResponse
)

from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/history",
    tags=["Listening History"]
)


# ==========================================
# JAMENDO - RECORD EXTERNAL LISTENING EVENT
# ==========================================

@router.post(
    "/external",
    response_model=ExternalHistoryResponse,
    status_code=201
)
def record_external_listening(
    song_data: ExternalHistoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not song_data.external_track_id.strip():
        raise HTTPException(
            status_code=400,
            detail="External track ID is required"
        )

    if not song_data.title.strip():
        raise HTTPException(
            status_code=400,
            detail="Song title is required"
        )

    history = ExternalListeningHistory(
        user_id=current_user.id,
        external_track_id=song_data.external_track_id,
        title=song_data.title,
        artist=song_data.artist,
        album=song_data.album,
        image_url=song_data.image_url,
        audio_url=song_data.audio_url
    )

    db.add(history)
    db.commit()
    db.refresh(history)

    return history


# ==========================================
# GET JAMENDO LISTENING HISTORY
# ==========================================

@router.get(
    "/external/me",
    response_model=list[ExternalHistoryResponse]
)
def get_external_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(ExternalListeningHistory).filter(
        ExternalListeningHistory.user_id == current_user.id
    ).order_by(
        ExternalListeningHistory.listened_at.desc()
    ).limit(100).all()


# ==========================================
# CLEAR JAMENDO LISTENING HISTORY
# ==========================================

@router.delete("/external/me")
def clear_external_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(ExternalListeningHistory).filter(
        ExternalListeningHistory.user_id == current_user.id
    ).delete(synchronize_session=False)

    db.commit()

    return {
        "message": "Jamendo listening history cleared successfully"
    }


# ==========================================
# DATABASE SONG - RECORD LISTENING EVENT
# ==========================================

@router.post(
    "/{song_id}",
    response_model=HistoryResponse,
    status_code=201
)
def record_listening(
    song_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    song = db.query(Song).filter(
        Song.id == song_id
    ).first()

    if not song:
        raise HTTPException(
            status_code=404,
            detail="Song not found"
        )

    history = ListeningHistory(
        user_id=current_user.id,
        song_id=song_id
    )

    db.add(history)
    db.commit()
    db.refresh(history)

    return history


# ==========================================
# GET DATABASE SONG LISTENING HISTORY
# ==========================================

@router.get(
    "/me",
    response_model=list[HistoryResponse]
)
def get_my_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(ListeningHistory).filter(
        ListeningHistory.user_id == current_user.id
    ).order_by(
        ListeningHistory.listened_at.desc()
    ).all()


# ==========================================
# CLEAR DATABASE SONG HISTORY
# ==========================================

@router.delete("/me")
def clear_my_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(ListeningHistory).filter(
        ListeningHistory.user_id == current_user.id
    ).delete(synchronize_session=False)

    db.commit()

    return {
        "message": "Listening history cleared successfully"
    }

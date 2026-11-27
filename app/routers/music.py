
from fastapi import APIRouter, HTTPException,Query
from fastapi import Depends
import httpx
from sqlalchemy.orm import Session

from app.database import settings
from app.models.external_user_library import ExternalUserLibrary
from app.schemas.external_track import ExternalTrackCreate
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User

router = APIRouter(
    prefix="/music",
    tags=["Music Streaming"]
)

JAMENDO_API_URL = "https://api.jamendo.com/v3.0/tracks/"


@router.get("/search")
async def search_music(
    q: str = Query(..., min_length=2, max_length=100),
    limit: int = Query(20, ge=1, le=50)
):
    """
    Search Jamendo music catalogue.
    """

    if not settings.JAMENDO_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="Jamendo Client ID is not configured."
        )

    params = {
        "client_id": settings.JAMENDO_CLIENT_ID,
        "format": "json",
        "search": q,
        "limit": limit,
        "type": "single albumtrack",
        "audioformat": "mp32",
        "imagesize": 300,
        "include": "licenses"
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(
                JAMENDO_API_URL,
                params=params
            )

            response.raise_for_status()
            data = response.json()

        headers = data.get("headers", {})

        if headers.get("status") != "success":
            raise HTTPException(
                status_code=502,
                detail=headers.get(
                    "error_message",
                    "Jamendo API returned an error."
                )
            )

        tracks = data.get("results", [])

        songs = []

        for track in tracks:
            songs.append({
                "id": track.get("id"),
                "title": track.get("name"),
                "artist": track.get("artist_name"),
                "album": track.get("album_name"),
                "artwork": (
                    track.get("album_image")
                    or track.get("image")
                ),
                "duration": track.get("duration"),
                "audio_url": track.get("audio"),
                "license_url": track.get("license_ccurl"),
                "download_allowed": track.get(
                    "audiodownload_allowed", False
                )
            })

        return {
            "query": q,
            "total_results": headers.get("results_count", len(songs)),
            "songs": songs
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Jamendo API request timed out."
        )

    except httpx.HTTPStatusError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Jamendo API error: {error.response.status_code}"
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to Jamendo API."
        )

    except ValueError:
        raise HTTPException(
            status_code=502,
            detail="Invalid response received from Jamendo."
        )


# ==========================================
# JAMENDO - ADD TO MY MUSIC
# ==========================================

@router.post("/external", status_code=201)
def add_external_to_my_music(
    song_data: ExternalTrackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    track_id = song_data.external_track_id.strip()

    existing = db.query(ExternalUserLibrary).filter(
        ExternalUserLibrary.user_id == current_user.id,
        ExternalUserLibrary.external_track_id == track_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Track already exists in My Music"
        )

    entry = ExternalUserLibrary(
        user_id=current_user.id,
        external_track_id=track_id,
        title=song_data.title,
        artist=song_data.artist,
        album=song_data.album,
        image_url=song_data.image_url,
        audio_url=song_data.audio_url
    )

    db.add(entry)
    db.commit()
    db.refresh(entry)

    return {
        "message": "Jamendo track added to My Music",
        "track": entry
    }


# ==========================================
# JAMENDO - VIEW MY MUSIC
# ==========================================

@router.get("/external")
def get_external_my_music(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(ExternalUserLibrary).filter(
        ExternalUserLibrary.user_id == current_user.id
    ).order_by(
        ExternalUserLibrary.added_at.desc()
    ).all()


# ==========================================
# JAMENDO - REMOVE FROM MY MUSIC
# ==========================================

@router.delete("/external/{track_id}")
def remove_external_from_my_music(
    track_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = db.query(ExternalUserLibrary).filter(
        ExternalUserLibrary.user_id == current_user.id,
        ExternalUserLibrary.external_track_id == track_id
    ).first()

    if not entry:
        raise HTTPException(
            status_code=404,
            detail="Track not found in My Music"
        )

    db.delete(entry)
    db.commit()

    return {
        "message": "Jamendo track removed from My Music"
    }

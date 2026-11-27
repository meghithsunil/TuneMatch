
from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from pathlib import Path
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.database import engine, Base, get_db

from app.routers import songs,preferences,library,auth,interactions,history
from app.routers import playlists
from app.routers import recommendations
from app.routers import analytics
from app.routers import music
from app.routers import user_library

# Import models before creating tables
from app.models import (
    User,
    Artist,
    Genre,
    Song,
    UserPreference,
    Like,
    Rating,
    ListeningHistory,
    ExternalListeningHistory,
    Playlist,
    ExternalLike,
    ExternalUserLibrary,
    UserLibrary
)

# Create database tables
Base.metadata.create_all(bind=engine)


# Initialize FastAPI application
app = FastAPI(
    title="TuneMatch API",
    description="Smart Music Recommendation System",
    version="1.0.0"
)

app.include_router(library.router)
app.include_router(songs.router)
app.include_router(preferences.router)
app.include_router(interactions.router)
app.include_router(history.router)
app.include_router(playlists.router)
app.include_router(recommendations.router)
app.include_router(analytics.router)
app.include_router(music.router)
app.include_router(user_library.router)

# Register routers
app.include_router(auth.router)




@app.get("/", include_in_schema=False)
def home():
    return RedirectResponse(url="/login.html")


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.get("/db-check")
def database_check(db: Session = Depends(get_db)):

    db.execute(text("SELECT 1"))

    return {
        "message": "MySQL connection successful",
        "database": "tunematch_db",
        "status": "connected"
    }

# Serve TuneMatch frontend
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app.mount(
    "/",
    StaticFiles(directory=str(FRONTEND_DIR), html=True),
    name="frontend"
)

from collections import Counter

from sqlalchemy.orm import Session, joinedload
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.models.song import Song
from app.models.user_preference import UserPreference
from app.models.like import Like
from app.models.rating import Rating
from app.models.listening_history import ListeningHistory


# --------------------------------------------------
# CONTENT-BASED RECOMMENDATIONS
# --------------------------------------------------

def recommend_similar_songs(
    db: Session,
    song_id: int,
    limit: int = 10
):
    # Fetch songs with artist and genre information
    songs = (
        db.query(Song)
        .options(
            joinedload(Song.artist),
            joinedload(Song.genre)
        )
        .all()
    )

    if not songs:
        return []

    # Find the selected song
    selected_song = next(
        (song for song in songs if song.id == song_id),
        None
    )

    if not selected_song:
        return None

    # Convert song metadata into text features
    song_features = []

    for song in songs:
        features = " ".join([
            song.title or "",
            song.album or "",
            song.artist.artist_name if song.artist else "",
            song.genre.genre_name if song.genre else "",
            song.language or "",
            song.mood or "",
            song.tags or ""
        ])

        song_features.append(features.lower())

    # Convert text into TF-IDF vectors
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(song_features)

    # Calculate cosine similarity
    similarity_matrix = cosine_similarity(tfidf_matrix)

    # Get selected song index
    selected_index = next(
        index
        for index, song in enumerate(songs)
        if song.id == song_id
    )

    # Get similarity scores
    similarity_scores = list(
        enumerate(similarity_matrix[selected_index])
    )

    # Sort by similarity
    similarity_scores.sort(
        key=lambda item: item[1],
        reverse=True
    )

    recommendations = []

    for index, score in similarity_scores:

        # Exclude selected song
        if songs[index].id == song_id:
            continue

        # Include only similar songs
        if score > 0:
            recommendations.append({
                "song": songs[index],
                "similarity_score": round(float(score), 4)
            })

        if len(recommendations) >= limit:
            break

    return recommendations


# --------------------------------------------------
# PERSONALIZED RECOMMENDATIONS
# --------------------------------------------------

def recommend_for_user(
    db: Session,
    user_id: int,
    limit: int = 10
):

    # Get user preferences
    preference = (
        db.query(UserPreference)
        .filter(UserPreference.user_id == user_id)
        .first()
    )

    # Get user's liked songs
    liked_ids = {
        row[0]
        for row in db.query(Like.song_id)
        .filter(Like.user_id == user_id)
        .all()
    }

    # Get highly rated songs (4 or 5 stars)
    highly_rated_ids = {
        row[0]
        for row in db.query(Rating.song_id)
        .filter(
            Rating.user_id == user_id,
            Rating.rating >= 4
        )
        .all()
    }

    # Get listening history
    listened_ids = {
        row[0]
        for row in db.query(ListeningHistory.song_id)
        .filter(ListeningHistory.user_id == user_id)
        .all()
    }

    # Combine user interaction data
    seed_ids = liked_ids | highly_rated_ids | listened_ids

    # Fetch interacted songs
    seed_songs = (
        db.query(Song)
        .filter(Song.id.in_(seed_ids))
        .all()
        if seed_ids else []
    )

    # Count preferred genres and artists
    genre_counts = Counter(
        song.genre_id for song in seed_songs
    )

    artist_counts = Counter(
        song.artist_id for song in seed_songs
    )

    # Fetch candidate songs
    query = (
        db.query(Song)
        .options(
            joinedload(Song.artist),
            joinedload(Song.genre)
        )
    )

    # Exclude songs already interacted with
    if seed_ids:
        query = query.filter(~Song.id.in_(seed_ids))

    candidates = query.all()

    recommendations = []

    # Calculate recommendation scores
    for song in candidates:

        score = 0

        if preference:

            # Preferred language
            if (
                preference.preferred_language
                and song.language
                and song.language.lower()
                == preference.preferred_language.lower()
            ):
                score += 3

            # Preferred mood
            if (
                preference.preferred_mood
                and song.mood
                and song.mood.lower()
                == preference.preferred_mood.lower()
            ):
                score += 2

            # Favorite genre
            if (
                preference.favorite_genre_id
                and song.genre_id
                == preference.favorite_genre_id
            ):
                score += 4

        # Genre and artist preferences from user activity
        score += genre_counts.get(song.genre_id, 0) * 3
        score += artist_counts.get(song.artist_id, 0) * 2

        # Include only relevant recommendations
        if score > 0:
            recommendations.append({
                "song": song,
                "similarity_score": float(score)
            })

    # Sort personalized recommendations
    recommendations.sort(
        key=lambda item: (
            item["similarity_score"],
            item["song"].popularity or 0
        ),
        reverse=True
    )

    # Cold-start fallback
    if not recommendations:

        # Recommend popular songs
        popular_songs = sorted(
            candidates,
            key=lambda song: song.popularity or 0,
            reverse=True
        )

        recommendations = [
            {
                "song": song,
                "similarity_score": 0.0
            }
            for song in popular_songs[:limit]
        ]

    return recommendations[:limit]

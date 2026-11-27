
# TuneMatch – Smart Music Recommendation System

TuneMatch is a smart music recommendation application designed to improve music discovery through personalized recommendations and intelligent song matching.

Built using Python and FastAPI, the system combines content-based filtering and user preference analysis to recommend music based on listening activity, ratings, likes, genres, artists, language, and mood.

It also integrates the Jamendo API to search and discover external music.

## Features

### Authentication and User Management
- User registration and login
- JWT-based authentication
- Secure password hashing
- Protected API endpoints

### Music Discovery
- Search music through Jamendo API
- Retrieve track information and artwork
- Access external music information
- Add and remove tracks from personal music library

### Intelligent Recommendation Engine

**Content-Based Filtering**
- TF-IDF vectorization
- Cosine similarity calculation
- Song matching using title, artist, album, genre, language, mood, and tags

**Personalized Recommendations**
- User listening history
- Liked songs and ratings
- Preferred genres and artists
- Language and mood preferences
- Popularity-based fallback recommendations

### Music Management
- Personal music library
- Playlists
- Listening history
- Likes and ratings
- User preferences
- Music analytics

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Database | MySQL |
| ORM | SQLAlchemy |
| Data Validation | Pydantic |
| Authentication | JWT |
| Password Security | Argon2 |
| Machine Learning | Scikit-learn |
| Recommendation Algorithm | TF-IDF, Cosine Similarity |
| Data Processing | NumPy, Pandas |
| External API | Jamendo API |
| HTTP Client | HTTPX |
| Frontend | HTML, CSS, JavaScript |
| API Documentation | Swagger UI |

## Project Structure

```text
TuneMatch/
│
├── app/
│   ├── dependencies/
│   ├── models/
│   ├── routers/
│   ├── schemas/
│   ├── services/
│   ├── utils/
│   ├── database.py
│   └── main.py
│
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   └── register.html
│
├── tests/
├── dataset/
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/TuneMatch.git
cd TuneMatch
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure MySQL

Create a MySQL database:

```sql
CREATE DATABASE tunematch_db;
```

### 5. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure:

- DATABASE_URL
- SECRET_KEY
- ALGORITHM
- JAMENDO_CLIENT_ID

Add your own database credentials and Jamendo API client ID.

### 6. Run the application

```bash
uvicorn app.main:app --reload
```

### 7. Access the application

Frontend:
http://127.0.0.1:8000

API documentation:
http://127.0.0.1:8000/docs

Health check:
http://127.0.0.1:8000/health

## Recommendation Methodology

TuneMatch implements two recommendation approaches.

**1. Content-Based Recommendation**

The system extracts song metadata and converts textual information into TF-IDF vectors. Cosine similarity is then used to identify songs with similar characteristics.

**2. Personalized Recommendation**

The system evaluates user preferences and interaction history, including likes, ratings, listening activity, genres, and artists, to calculate recommendation scores.

When personalized interaction data is unavailable or insufficient, the system uses song popularity as a fallback.

## External Music Integration

TuneMatch integrates with the Jamendo API for music discovery and external track information.

Users can search tracks and manage selected external tracks in their personal music library.

## API Documentation

TuneMatch uses FastAPI's automatic interactive API documentation.

After starting the application, visit:

`/docs`

## Future Enhancements

- Improved recommendation algorithms
- Advanced user preference analysis
- Enhanced recommendation performance
- Additional music discovery capabilities
- Expanded analytics

## Project Information

**Project:** TuneMatch – Smart Music Recommendation System

**Version:** 1.0.0

**Backend:** Python and FastAPI

**Database:** MySQL

**Machine Learning:** Scikit-learn

---

Developed as a project exploring backend development, database management, API integration, and machine learning-based music recommendations.

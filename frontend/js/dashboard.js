
document.addEventListener("DOMContentLoaded", async function () {
    const $ = id => document.getElementById(id);

    let databaseSongs = [];
    let genres = [];
    let myMusicIds = new Set();
    let favouriteIds = new Set();

    let externalMyMusicIds = new Set();
    let externalFavouriteIds = new Set();
    let selectedPlaylistId = null;
    let jamendoSongs = [];

    const token = localStorage.getItem("access_token");

    // ----------------------------------
    // AUTHENTICATION
    // ----------------------------------

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    try {
        const user = await apiRequest("/auth/me");

        $("userName").textContent = user.name || "User";
        $("profileAvatar").textContent =
            (user.name || "U").charAt(0).toUpperCase();

    } catch (error) {
        console.error("Authentication error:", error);
        localStorage.removeItem("access_token");
        window.location.href = "login.html";
        return;
    }

    // ----------------------------------
    // HELPERS
    // ----------------------------------

    function showMessage(id, message) {
        const element = $(id);
        if (element) element.textContent = message;
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;

        return element;
    }

    function getList(response, keys = []) {
        if (Array.isArray(response)) return response;

        for (const key of keys) {
            if (Array.isArray(response?.[key])) {
                return response[key];
            }
        }

        return [];
    }

    function getSongId(song) {
        const id = Number(song.song_id ?? song.id);

        return Number.isInteger(id) && id > 0 ? id : null;
    }

    function getArtistName(song) {
        if (typeof song.artist === "string") return song.artist;

        return song.artist_name ||
            song.artist?.artist_name ||
            "Unknown Artist";
    }
    function getExternalTrackId(song) {
    return String(
        song.external_track_id ||
        song.track_id ||
        song.id ||
        ""
    );
}

function getExternalTrackPayload(song) {
    return {
        external_track_id: getExternalTrackId(song),
        title: song.title || song.name || "Unknown Song",
        artist: song.artist || song.artist_name || "Unknown Artist",
        album: song.album || null,
        image_url: song.artwork || song.image || song.album_image || null,
        audio_url: song.audio_url || song.audio || null
    };
}

    function getSongDetails(song) {
        return `${song.language || "Unknown"} • ${song.mood || "Music"}`;
    }

    function formatDate(value) {
        if (!value) return "Date unavailable";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Date unavailable"
            : date.toLocaleString();
    }

    function validImageUrl(value) {
        if (!value || typeof value !== "string") return "";

        try {
            const url = new URL(value);

            return ["http:", "https:"].includes(url.protocol)
                ? url.href
                : "";
        } catch {
            return "";
        }
    }

    function createArtwork(url = "") {
        const artwork = createElement("div", "song-art", "♫");

        artwork.style.display = "grid";
        artwork.style.placeItems = "center";
        artwork.style.background =
            "linear-gradient(135deg,#39284f,#614065,#342b51)";
        artwork.style.color = "#e5c8ff";
        artwork.style.fontSize = "43px";

        const imageUrl = validImageUrl(url);

        if (imageUrl) {
            artwork.style.backgroundImage =
                `linear-gradient(rgba(0,0,0,.03),rgba(0,0,0,.03)),url("${imageUrl}")`;
            artwork.style.backgroundSize = "cover";
            artwork.style.backgroundPosition = "center";
            artwork.textContent = "";
        }

        return artwork;
    }

    function createSectionHeading(title, description) {
        const heading = createElement("div", "recommendation-heading");

        heading.style.gridColumn = "1 / -1";
        heading.style.margin = "12px 0 0";
        heading.style.padding = "15px 0 5px";

        const titleElement = createElement("h3", "", title);
        titleElement.style.fontFamily = "Outfit, sans-serif";
        titleElement.style.fontSize = "19px";
        titleElement.style.marginBottom = "6px";

        const descriptionElement = createElement("p", "", description);
        descriptionElement.style.color = "#9993a9";
        descriptionElement.style.fontSize = "12px";

        heading.append(titleElement, descriptionElement);

        return heading;
    }

    function createSongGrid() {
        const grid = createElement("div", "song-grid");
        grid.style.gridColumn = "1 / -1";
        grid.style.width = "100%";
        return grid;
    }

    // ----------------------------------
    // DATABASE SONG CARD
    // ----------------------------------

    function createSongCard(song, options = {}) {
        const card = createElement("article", "song-card");

        const artwork = createArtwork(
            song.artwork || song.image || song.album_image
        );

        const title = createElement(
            "h3",
            "",
            song.title || "Unknown Song"
        );

        const artist = createElement("p", "", getArtistName(song));

        const details = createElement("p", "", getSongDetails(song));

        card.append(artwork, title, artist, details);

        if (options.score !== undefined && options.score !== null) {
            card.appendChild(
                createElement(
                    "div",
                    "song-score",
                    `Match score: ${options.score}`
                )
            );

        } else if (song.popularity !== undefined) {
            card.appendChild(
                createElement(
                    "div",
                    "song-score",
                    `Popularity: ${song.popularity}`
                )
            );
        }

        const songId = getSongId(song);

        if (!songId) return card;

        // ADD TO MY MUSIC

        const musicButton = createElement(
            "button",
            "play-song-button",
            myMusicIds.has(songId)
                ? "✓ Added to My Music"
                : "Add to My Music"
        );

        musicButton.type = "button";
        musicButton.disabled = myMusicIds.has(songId);

        musicButton.addEventListener("click", async function () {
            musicButton.disabled = true;
            musicButton.textContent = "Adding...";

            try {
                await apiRequest(`/my-music/${songId}`, {
                    method: "POST"
                });

                myMusicIds.add(songId);
                musicButton.textContent = "✓ Added to My Music";

                await loadMyMusic();

            } catch (error) {
                console.error("My Music error:", error);

                musicButton.disabled = false;
                musicButton.textContent = "Add to My Music";

                alert(error.message || "Unable to add song.");
            }
        });

        card.appendChild(musicButton);

        // FAVOURITES

        const favouriteButton = createElement(
            "button",
            "play-song-button",
            favouriteIds.has(songId)
                ? "♥ Liked"
                : "♡ Add to Favourites"
        );

        favouriteButton.type = "button";

        favouriteButton.addEventListener("click", async function () {
            favouriteButton.disabled = true;

            try {
                if (favouriteIds.has(songId)) {
                    await apiRequest(
                        `/interactions/likes/${songId}`,
                        { method: "DELETE" }
                    );

                    favouriteIds.delete(songId);
                    favouriteButton.textContent = "♡ Add to Favourites";

                } else {
                    await apiRequest(
                        `/interactions/likes/${songId}`,
                        { method: "POST" }
                    );

                    favouriteIds.add(songId);
                    favouriteButton.textContent = "♥ Liked";
                }

                await loadFavourites();

            } catch (error) {
                console.error("Favourite error:", error);
                alert(error.message || "Unable to update favourite.");

            } finally {
                favouriteButton.disabled = false;
            }
        });

        card.appendChild(favouriteButton);

        return card;
    }

    // ----------------------------------
    // LOAD DATABASE SONGS
    // ----------------------------------

    async function loadDatabaseSongs() {
        try {
            const response = await apiRequest("/songs/");

            databaseSongs = getList(
                response,
                ["items", "songs", "results"]
            );

        } catch (error) {
            console.error("Database songs error:", error);
            databaseSongs = [];
        }
    }

    // ----------------------------------
    // ANALYTICS
    // ----------------------------------

    async function loadAnalytics() {
        try {
            const stats = await apiRequest("/analytics/overview");

            $("totalSongs").textContent = stats.total_songs ?? 0;
            $("totalArtists").textContent = stats.total_artists ?? 0;
            $("totalGenres").textContent = stats.total_genres ?? 0;
            $("totalUsers").textContent = stats.total_users ?? 0;

        } catch (error) {
            console.error("Analytics error:", error);
        }
    }

    // ----------------------------------
    // MY MUSIC IDS
    // ----------------------------------
     async function loadMyMusicIds() {
    try {
        const [databaseResponse, externalResponse] = await Promise.all([
            apiRequest("/my-music/"),
            apiRequest("/my-music/external")
        ]);

        const databaseCollection = getList(
            databaseResponse,
            ["items", "songs", "results"]
        );

        const externalCollection = getList(
            externalResponse,
            ["items", "songs", "results"]
        );

        myMusicIds = new Set(
            databaseCollection
                .map(item => Number(item.song_id ?? item.id))
                .filter(id => Number.isInteger(id) && id > 0)
        );

        externalMyMusicIds = new Set(
            externalCollection.map(item =>
                String(item.external_track_id)
            )
        );

    } catch (error) {
        console.error("My Music IDs error:", error);
    }
}
    

    // ----------------------------------
    // FAVOURITE IDS
    // ----------------------------------
    async function loadFavouriteIds() {
    try {
        const [databaseResponse, externalResponse] = await Promise.all([
            apiRequest("/interactions/likes/"),
            apiRequest("/interactions/external-likes")
        ]);

        const likes = getList(
            databaseResponse,
            ["items", "likes", "results"]
        );

        const externalLikes = getList(
            externalResponse,
            ["items", "likes", "results"]
        );

        favouriteIds = new Set(
            likes
                .map(item => Number(item.song_id ?? item.id))
                .filter(id => Number.isInteger(id) && id > 0)
        );

        externalFavouriteIds = new Set(
            externalLikes.map(item =>
                String(item.external_track_id)
            )
        );

    } catch (error) {
        console.error("Favourite IDs error:", error);
    }
}
   
async function loadJamendoSongs() {
    let searchQuery = "popular music";

    try {
        const preferences = await apiRequest("/preferences/me");

        const parts = [
            preferences.preferred_language,
            preferences.preferred_mood
        ].filter(Boolean);

        try {
            const response = await apiRequest("/genres/");

            const genreList = getList(response, [
                "items",
                "genres"
            ]);

            const selectedGenre = genreList.find(
                genre =>
                    Number(genre.id) ===
                    Number(preferences.favorite_genre_id)
            );

            if (selectedGenre?.genre_name) {
                parts.push(selectedGenre.genre_name);
            }
        } catch (error) {
            console.warn("Genre lookup error:", error);
        }

        if (parts.length) {
            searchQuery = parts.join(" ");
        }

    } catch (error) {
        console.warn("Using default Jamendo search:", error);
    }

    const response = await apiRequest(
        `/music/search?q=${encodeURIComponent(searchQuery)}&limit=20`
    );

    const songs = getList(response, [
        "results",
        "songs",
        "tracks",
        "data"
    ]);

    // Remove duplicate tracks
    const seen = new Set();

    return songs.filter(song => {
        const id = String(song.id || song.track_id || "").trim();

        const audio = String(
            song.audio_url || song.audio || ""
        ).trim();

        const title = String(song.title || "").trim().toLowerCase();
        const artist = String(
            song.artist || song.artist_name || ""
        ).trim().toLowerCase();

        const key = id
            ? `id:${id}`
            : audio
                ? `audio:${audio}`
                : `track:${title}|${artist}`;

        if (seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

    // ----------------------------------
    // JAMENDO CARD
    // ----------------------------------

    function createJamendoSongCard(song, index) {
        const card = createElement("article", "external-song-card");

        const artworkUrl = validImageUrl(
            song.artwork ||
            song.image ||
            song.album_image
        );

        const artwork = createArtwork(artworkUrl);

        artwork.className = "external-song-artwork";

        const title = createElement(
            "h3",
            "",
            song.title || "Unknown Song"
        );

        const artist = createElement(
            "p",
            "",
            song.artist || song.artist_name || "Unknown Artist"
        );

        card.append(artwork, title, artist);

        if (song.album) {
            card.appendChild(createElement("p", "", song.album));
        }

        if (song.duration) {
            const duration = Number(song.duration);

            if (Number.isFinite(duration) && duration > 0) {
                const minutes = Math.floor(duration / 60);
                const seconds = String(
                    Math.floor(duration % 60)
                ).padStart(2, "0");

                card.appendChild(
                    createElement("p", "", `${minutes}:${seconds}`)
                );
            }
        }

        card.appendChild(
            createElement("div", "song-score", "Jamendo · External API")
        );

        const playButton = createElement(
            "button",
            "play-song-button",
            song.audio_url || song.audio
                ? "▶ Play"
                : "Audio Unavailable"
        );

        playButton.type = "button";
        playButton.disabled = !(song.audio_url || song.audio);

        playButton.addEventListener("click", async function () {
            if (!window.TuneMatchPlayer) {
                alert("Music player is not ready. Refresh the page.");
                return;
            }

            playButton.disabled = true;
            playButton.textContent = "Loading...";

            try {
                await window.TuneMatchPlayer.playExternal(
                    song,
                    jamendoSongs,
                    index
                );

            } catch (error) {
                console.error("Jamendo playback error:", error);
                alert("Unable to play this track.");

            } finally {
                playButton.disabled = false;
                playButton.textContent = "▶ Play";
            }
        });

        card.appendChild(playButton);
        // Add to Favourites
const favouriteButton = createElement(
    "button",
    "play-song-button",
    "♥ Favourite"
);

favouriteButton.type = "button";

const trackId = getExternalTrackId(song);

if (externalFavouriteIds.has(trackId)) {
    favouriteButton.textContent = "♥ Favourited";
}

favouriteButton.addEventListener("click", async function () {
    if (!trackId) {
        alert("Track ID is missing.");
        return;
    }

    favouriteButton.disabled = true;

    try {
        if (externalFavouriteIds.has(trackId)) {
            await apiRequest(
                `/interactions/external-likes/${encodeURIComponent(trackId)}`,
                { method: "DELETE" }
            );

            externalFavouriteIds.delete(trackId);
            favouriteButton.textContent = "♥ Favourite";

        } else {
            await apiRequest("/interactions/external-likes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(getExternalTrackPayload(song))
            });

            externalFavouriteIds.add(trackId);
            favouriteButton.textContent = "♥ Favourited";
        }

    } catch (error) {
        console.error("Jamendo favourite error:", error);
        alert(error.message || "Unable to update favourite.");

    } finally {
        favouriteButton.disabled = false;
    }
});

// Add to My Music
const myMusicButton = createElement(
    "button",
    "play-song-button",
    "＋ Add to My Music"
);

myMusicButton.type = "button";

if (externalMyMusicIds.has(trackId)) {
    myMusicButton.textContent = "✓ Added to My Music";
}

myMusicButton.addEventListener("click", async function () {
    if (!trackId) {
        alert("Track ID is missing.");
        return;
    }

    myMusicButton.disabled = true;

    try {
        if (externalMyMusicIds.has(trackId)) {
            alert("This track is already in My Music.");
            return;
        }

        await apiRequest("/my-music/external", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(getExternalTrackPayload(song))
        });

        externalMyMusicIds.add(trackId);
        myMusicButton.textContent = "✓ Added to My Music";

    } catch (error) {
        console.error("Add to My Music error:", error);
        alert(error.message || "Unable to add track.");

    } finally {
        myMusicButton.disabled = false;
    }
});

card.append(favouriteButton, myMusicButton);

        if (song.license_url) {
            const licenseLink = document.createElement("a");

            licenseLink.href = song.license_url;
            licenseLink.target = "_blank";
            licenseLink.rel = "noopener noreferrer";
            licenseLink.textContent = "View License";

            licenseLink.style.display = "inline-block";
            licenseLink.style.marginTop = "10px";
            licenseLink.style.fontSize = "11px";
            licenseLink.style.color = "#c9a7ff";

            card.appendChild(licenseLink);
        }

        return card;
    }

    // ----------------------------------
    // RECOMMENDATIONS
    // ----------------------------------

    async function loadRecommendations() {
        const container = $("recommendationList");

        if (!container) return;

        container.replaceChildren();

        // DATABASE RECOMMENDATIONS

        container.appendChild(
            createSectionHeading(
                "Recommended from Your Music Library",
                "Music selected based on your listening preferences."
            )
        );

        const databaseGrid = createSongGrid();
        container.appendChild(databaseGrid);

        try {
            const response = await apiRequest(
                "/recommendations/for-me?limit=8"
            );

            const recommendations = getList(
                response,
                ["recommendations", "results", "items"]
            );

            let count = 0;

            recommendations.forEach(item => {
                const song = item.song || item;

                if (!song || !getSongId(song)) return;

                databaseGrid.appendChild(
                    createSongCard(song, {
                        score: item.similarity_score ??
                            item.score ??
                            null
                    })
                );

                count++;
            });

            if (!count) {
                databaseGrid.appendChild(
                    createElement(
                        "p",
                        "loading-text",
                        "No database recommendations available yet."
                    )
                );
            }

        } catch (error) {
            console.error("Database recommendations error:", error);

            databaseGrid.appendChild(
                createElement(
                    "p",
                    "loading-text",
                    "Unable to load database recommendations."
                )
            );
        }

        // JAMENDO DISCOVERY

        container.appendChild(
            createSectionHeading(
                "Discover More Music · Jamendo",
                "Explore additional tracks from the external music service."
            )
        );

        const jamendoGrid = createSongGrid();
        container.appendChild(jamendoGrid);

        const status = createElement(
            "p",
            "loading-text",
            "Discovering music based on your preferences..."
        );

        jamendoGrid.appendChild(status);

        try {
            jamendoSongs = await loadJamendoSongs();
            status.remove();

            if (!jamendoSongs.length) {
                jamendoGrid.appendChild(
                    createElement(
                        "p",
                        "loading-text",
                        "No Jamendo songs found. Try updating your preferences."
                    )
                );

                return;
            }

            jamendoSongs.forEach((song, index) => {
                jamendoGrid.appendChild(
                    createJamendoSongCard(song, index)
                );
            });

        } catch (error) {
            console.error("Jamendo error:", error);

            status.textContent =
                error.message || "Unable to load Jamendo music.";
        }
    }

    // ----------------------------------
    // TRENDING
    // ----------------------------------

    async function loadTrendingSongs() {
        const container = $("popularList");

        if (!container) return;

        container.replaceChildren();

        try {
            const response = await apiRequest(
                "/analytics/popular-songs?limit=8"
            );

            const popularSongs = getList(
                response,
                ["items", "songs", "results"]
            );

            if (!popularSongs.length) {
                container.textContent = "No popular songs available.";
                return;
            }

            popularSongs.forEach(item => {
                const songId = Number(item.song_id ?? item.id);

                const song = databaseSongs.find(
                    s => Number(s.id) === songId
                );

                const displaySong = song
                    ? { ...song, popularity: item.popularity }
                    : item;

                container.appendChild(createSongCard(displaySong));
            });

        } catch (error) {
            console.error("Trending songs error:", error);
            container.textContent = "Unable to load trending songs.";
        }
    }

    // ----------------------------------
    // MY MUSIC
    // ----------------------------------
    async function loadMyMusic() {
    const container = $("myMusicList");

    if (!container) return;

    container.replaceChildren();
    showMessage("myMusicMessage", "Loading your collection...");

    try {
        const [databaseResponse, externalResponse] = await Promise.all([
            apiRequest("/my-music/"),
            apiRequest("/my-music/external")
        ]);

        const collection = getList(
            databaseResponse,
            ["items", "songs", "results"]
        );

        const externalCollection = getList(
            externalResponse,
            ["items", "songs", "results"]
        );

        let count = 0;

        // Database songs
        collection.forEach(item => {
            const songId = Number(item.song_id ?? item.id);

            const song = databaseSongs.find(
                s => Number(s.id) === songId
            );

            if (!song) return;

            const card = createElement("article", "song-card");

            card.append(
                createArtwork(song.artwork || song.image),
                createElement("h3", "", song.title || "Unknown Song"),
                createElement("p", "", getArtistName(song)),
                createElement("p", "", getSongDetails(song))
            );

            const removeButton = createElement(
                "button",
                "play-song-button",
                "Remove from My Music"
            );

            removeButton.type = "button";

            removeButton.addEventListener("click", async function () {
                removeButton.disabled = true;

                try {
                    await apiRequest(`/my-music/${songId}`, {
                        method: "DELETE"
                    });

                    myMusicIds.delete(songId);
                    await loadMyMusic();

                } catch (error) {
                    alert(error.message || "Unable to remove song.");
                    removeButton.disabled = false;
                }
            });

            card.appendChild(removeButton);
            container.appendChild(card);
            count++;
        });

        // Jamendo songs
        externalCollection.forEach(song => {
            const trackId = String(song.external_track_id);

            const card = createElement("article", "song-card");

            card.append(
                createArtwork(song.image_url),
                createElement("h3", "", song.title || "Unknown Song"),
                createElement("p", "", song.artist || "Unknown Artist"),
                createElement("p", "", "Jamendo · External Track")
            );

            const playButton = createElement(
                "button",
                "play-song-button",
                "▶ Play"
            );

            playButton.type = "button";
            playButton.disabled = !song.audio_url;

            playButton.addEventListener("click", async function () {
                if (!window.TuneMatchPlayer) return;

                try {
                    await window.TuneMatchPlayer.playExternal({
                        id: trackId,
                        external_track_id: trackId,
                        title: song.title,
                        artist: song.artist,
                        album: song.album,
                        artwork: song.image_url,
                        audio_url: song.audio_url
                    });
                } catch (error) {
                    alert("Unable to play this track.");
                }
            });

            const removeButton = createElement(
                "button",
                "play-song-button",
                "Remove from My Music"
            );

            removeButton.type = "button";

            removeButton.addEventListener("click", async function () {
                removeButton.disabled = true;

                try {
                    await apiRequest(
                        `/my-music/external/${encodeURIComponent(trackId)}`,
                        { method: "DELETE" }
                    );

                    externalMyMusicIds.delete(trackId);
                    await loadMyMusic();

                } catch (error) {
                    alert(error.message || "Unable to remove track.");
                    removeButton.disabled = false;
                }
            });

            card.append(playButton, removeButton);
            container.appendChild(card);
            count++;
        });

        showMessage(
            "myMusicMessage",
            count
                ? `${count} songs in your collection.`
                : "Your collection is empty. Add songs to My Music."
        );

    } catch (error) {
        console.error("My Music error:", error);
        showMessage("myMusicMessage", "Unable to load your collection.");
    }
}
    // ----------------------------------
    // FAVOURITES
    // ----------------------------------

     async function loadFavourites() {
    const container = $("favouritesList");

    if (!container) return;

    container.replaceChildren();

    try {
        const [databaseResponse, externalResponse] = await Promise.all([
            apiRequest("/interactions/likes/"),
            apiRequest("/interactions/external-likes")
        ]);

        const likes = getList(
            databaseResponse,
            ["items", "likes", "results"]
        );

        const externalLikes = getList(
            externalResponse,
            ["items", "likes", "results"]
        );

        let count = 0;

        // Database favourites
        likes.forEach(item => {
            const songId = Number(item.song_id ?? item.id);

            const song = databaseSongs.find(
                s => Number(s.id) === songId
            );

            if (!song) return;

            const card = createElement("article", "song-card");

            card.append(
                createArtwork(song.artwork || song.image),
                createElement("h3", "", song.title || "Unknown Song"),
                createElement("p", "", getArtistName(song)),
                createElement("p", "", getSongDetails(song))
            );

            const removeButton = createElement(
                "button",
                "play-song-button",
                "♥ Remove Favourite"
            );

            removeButton.type = "button";

            removeButton.addEventListener("click", async function () {
                try {
                    await apiRequest(
                        `/interactions/likes/${songId}`,
                        { method: "DELETE" }
                    );

                    favouriteIds.delete(songId);
                    await loadFavourites();

                } catch (error) {
                    alert(error.message || "Unable to remove favourite.");
                }
            });

            card.appendChild(removeButton);
            container.appendChild(card);
            count++;
        });

        // Jamendo favourites
        externalLikes.forEach(song => {
            const trackId = String(song.external_track_id);

            const card = createElement("article", "song-card");

            card.append(
                createArtwork(song.image_url),
                createElement("h3", "", song.title || "Unknown Song"),
                createElement("p", "", song.artist || "Unknown Artist"),
                createElement("p", "", "Jamendo · External Track")
            );

            const playButton = createElement(
                "button",
                "play-song-button",
                "▶ Play"
            );

            playButton.type = "button";
            playButton.disabled = !song.audio_url;

            playButton.addEventListener("click", async function () {
                if (!window.TuneMatchPlayer) return;

                try {
                    await window.TuneMatchPlayer.playExternal({
                        id: trackId,
                        external_track_id: trackId,
                        title: song.title,
                        artist: song.artist,
                        album: song.album,
                        artwork: song.image_url,
                        audio_url: song.audio_url
                    });
                } catch (error) {
                    alert("Unable to play this track.");
                }
            });

            const removeButton = createElement(
                "button",
                "play-song-button",
                "♥ Remove Favourite"
            );

            removeButton.type = "button";

            removeButton.addEventListener("click", async function () {
                removeButton.disabled = true;

                try {
                    await apiRequest(
                        `/interactions/external-likes/${encodeURIComponent(trackId)}`,
                        { method: "DELETE" }
                    );

                    externalFavouriteIds.delete(trackId);
                    await loadFavourites();

                } catch (error) {
                    alert(error.message || "Unable to remove favourite.");
                    removeButton.disabled = false;
                }
            });

            card.append(playButton, removeButton);
            container.appendChild(card);
            count++;
        });

        showMessage(
            "favouritesMessage",
            count
                ? `${count} favourite songs.`
                : "You haven't added any favourites yet."
        );

    } catch (error) {
        console.error("Favourites error:", error);
        showMessage("favouritesMessage", "Unable to load favourites.");
    }
}

    // ----------------------------------
    // PLAYLISTS
    // ----------------------------------

    async function loadPlaylists() {
        const container = $("playlistList");

        if (!container) return;

        container.replaceChildren();

        showMessage("playlistMessage", "Loading playlists...");

        try {
            const response = await apiRequest("/playlists/");
            const playlists = getList(
                response,
                ["items", "playlists", "results"]
            );

            if (!playlists.length) {
                showMessage(
                    "playlistMessage",
                    "You haven't created any playlists yet."
                );
                return;
            }

            playlists.forEach(playlist => {
                const card = createElement("article", "song-card");

                card.append(
                    createArtwork(),
                    createElement("h3", "", playlist.name),
                    createElement(
                        "p",
                        "",
                        playlist.description || "Your personal playlist"
                    )
                );

                const viewButton = createElement(
                    "button",
                    "play-song-button",
                    "View Playlist"
                );

                viewButton.type = "button";

                viewButton.addEventListener("click", function () {
                    viewPlaylist(playlist.id);
                });

                const deleteButton = createElement(
                    "button",
                    "play-song-button",
                    "Delete Playlist"
                );

                deleteButton.type = "button";

                deleteButton.addEventListener("click", async function () {
                    if (!confirm(`Delete "${playlist.name}"?`)) return;

                    deleteButton.disabled = true;

                    try {
                        await apiRequest(`/playlists/${playlist.id}`, {
                            method: "DELETE"
                        });

                        if (selectedPlaylistId === Number(playlist.id)) {
                            selectedPlaylistId = null;
                            $("playlistDetails").hidden = true;
                        }

                        await loadPlaylists();

                    } catch (error) {
                        console.error("Delete playlist error:", error);

                        alert(error.message || "Unable to delete playlist.");
                        deleteButton.disabled = false;
                    }
                });

                card.append(viewButton, deleteButton);
                container.appendChild(card);
            });

            showMessage("playlistMessage", `${playlists.length} playlists`);

        } catch (error) {
            console.error("Playlist error:", error);

            showMessage(
                "playlistMessage",
                "Unable to load playlists."
            );
        }
    }

    // ----------------------------------
    // CREATE PLAYLIST
    // ----------------------------------

    $("createPlaylistForm").addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = $("playlistName").value.trim();
        const description = $("playlistDescription").value.trim();

        if (!name) return;

        const button = $("createPlaylistButton");

        button.disabled = true;
        button.textContent = "Creating...";

        try {
            await apiRequest("/playlists/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    description: description || null
                })
            });

            $("playlistName").value = "";
            $("playlistDescription").value = "";

            showMessage("playlistMessage", "Playlist created successfully.");

            await loadPlaylists();

        } catch (error) {
            console.error("Create playlist error:", error);
            alert(error.message || "Unable to create playlist.");

        } finally {
            button.disabled = false;
            button.textContent = "+ Create Playlist";
        }
    });

    // ----------------------------------
    // VIEW PLAYLIST
    // ----------------------------------

    async function viewPlaylist(playlistId) {
        selectedPlaylistId = Number(playlistId);

        $("playlistDetails").hidden = false;
        $("playlistSongsList").replaceChildren();

        showMessage(
            "playlistDetailsMessage",
            "Loading playlist..."
        );

        try {
            const playlist = await apiRequest(
                `/playlists/${playlistId}`
            );

            $("selectedPlaylistName").textContent = playlist.name;

            const songs = getList(
                playlist,
                ["songs", "items", "playlist_songs"]
            );

            showMessage(
                "playlistDetailsMessage",
                songs.length
                    ? `${songs.length} songs in this playlist.`
                    : "This playlist is empty. Add some songs."
            );

            songs.forEach(song => {
                const card = createElement("article", "song-card");

                card.append(
                    createArtwork(song.artwork || song.image),
                    createElement("h3", "", song.title || "Unknown Song"),
                    createElement("p", "", getArtistName(song)),
                    createElement("p", "", getSongDetails(song))
                );

                const removeButton = createElement(
                    "button",
                    "play-song-button",
                    "Remove from Playlist"
                );

                removeButton.type = "button";

                removeButton.addEventListener("click", async function () {
                    removeButton.disabled = true;

                    try {
                        await apiRequest(
                            `/playlists/${playlistId}/songs/${song.id}`,
                            { method: "DELETE" }
                        );

                        await viewPlaylist(playlistId);

                    } catch (error) {
                        console.error("Remove playlist song error:", error);

                        alert(error.message || "Unable to remove song.");
                        removeButton.disabled = false;
                    }
                });

                card.appendChild(removeButton);
                $("playlistSongsList").appendChild(card);
            });

            $("playlistDetails").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {
            console.error("View playlist error:", error);

            showMessage(
                "playlistDetailsMessage",
                "Unable to load playlist."
            );
        }
    }

    // ----------------------------------
    // PLAYLIST SONG DROPDOWN
    // ----------------------------------

    function populatePlaylistSongDropdown() {
        const select = $("playlistSongSelect");

        select.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select a database song";

        select.appendChild(defaultOption);

        databaseSongs.forEach(song => {
            const option = document.createElement("option");

            option.value = song.id;
            option.textContent = song.title || `Song ${song.id}`;

            select.appendChild(option);
        });
    }

    // ----------------------------------
    // ADD SONG TO PLAYLIST
    // ----------------------------------

    $("addPlaylistSongForm").addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!selectedPlaylistId) {
            alert("Please open a playlist first.");
            return;
        }

        const songId = Number($("playlistSongSelect").value);

        if (!songId) return;

        const button = $("addPlaylistSongButton");

        button.disabled = true;
        button.textContent = "Adding...";

        try {
            await apiRequest(
                `/playlists/${selectedPlaylistId}/songs`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        song_id: songId
                    })
                }
            );

            $("playlistSongSelect").value = "";
            await viewPlaylist(selectedPlaylistId);

        } catch (error) {
            console.error("Add playlist song error:", error);
            alert(error.message || "Unable to add song.");

        } finally {
            button.disabled = false;
            button.textContent = "Add Song";
        }
    });

    // ----------------------------------
    // LISTENING HISTORY
    // ----------------------------------
    
async function loadListeningHistory() {
    const container = $("historyList");

    container.replaceChildren();

    showMessage(
        "historyMessage",
        "Loading your listening history..."
    );

    try {
        // Fetch both types of listening history
        const [databaseResponse, externalResponse] = await Promise.all([
            apiRequest("/history/me"),
            apiRequest("/history/external/me")
        ]);

        const databaseHistory = getList(
            databaseResponse,
            ["items", "history", "results"]
        );

        const externalHistory = getList(
            externalResponse,
            ["items", "history", "results"]
        );

        // Combine both sources
        const combinedHistory = [
            ...databaseHistory.map(record => ({
                ...record,
                historyType: "database"
            })),

            ...externalHistory.map(record => ({
                ...record,
                historyType: "external"
            }))
        ];

        // Sort newest first
        combinedHistory.sort(
            (a, b) =>
                new Date(b.listened_at) -
                new Date(a.listened_at)
        );

        if (!combinedHistory.length) {
            showMessage(
                "historyMessage",
                "Your listening history is empty. Start playing music!"
            );
            return;
        }

        combinedHistory.forEach(record => {
            const isExternal = record.historyType === "external";

            const song = isExternal
                ? {
                    id: record.external_track_id,
                    title: record.title,
                    artist: record.artist,
                    album: record.album,
                    artwork: record.image_url,
                    audio_url: record.audio_url
                }
                : databaseSongs.find(
                    item =>
                        Number(item.id) === Number(record.song_id)
                );

            const card = createElement("article", "song-card");

            card.append(
                createArtwork(
                    isExternal
                        ? record.image_url
                        : song?.artwork || song?.image
                ),

                createElement(
                    "h3",
                    "",
                    song?.title ||
                    (isExternal
                        ? "Unknown Song"
                        : `Song #${record.song_id}`)
                ),

                createElement(
                    "p",
                    "",
                    isExternal
                        ? record.artist || "Unknown Artist"
                        : song
                            ? getArtistName(song)
                            : "Song details unavailable"
                ),

                createElement(
                    "div",
                    "song-score",
                    `${isExternal ? "Jamendo" : "TuneMatch Library"} · ${formatDate(record.listened_at)}`
                )
            );

            // Play external Jamendo history tracks
            if (isExternal && record.audio_url) {
                const playButton = createElement(
                    "button",
                    "play-song-button",
                    "▶ Play Again"
                );

                playButton.type = "button";

                playButton.addEventListener("click", async function () {
                    if (!window.TuneMatchPlayer) {
                        alert("Music player is not ready. Refresh the page.");
                        return;
                    }

                    playButton.disabled = true;
                    playButton.textContent = "Loading...";

                    try {
                        await window.TuneMatchPlayer.playExternal(
                            {
                                id: record.external_track_id,
                                title: record.title,
                                artist: record.artist,
                                album: record.album,
                                artwork: record.image_url,
                                audio_url: record.audio_url
                            },
                            [{
                                id: record.external_track_id,
                                title: record.title,
                                artist: record.artist,
                                album: record.album,
                                artwork: record.image_url,
                                audio_url: record.audio_url
                            }],
                            0
                        );

                    } catch (error) {
                        console.error("History playback error:", error);
                        alert("Unable to play this track.");

                    } finally {
                        playButton.disabled = false;
                        playButton.textContent = "▶ Play Again";
                    }
                });

                card.appendChild(playButton);
            }

            container.appendChild(card);
        });

        showMessage(
            "historyMessage",
            `${combinedHistory.length} listening history records`
        );

    } catch (error) {
        console.error("Listening history error:", error);

        showMessage(
            "historyMessage",
            "Unable to load listening history."
        );
    }
}

   

    // ----------------------------------
    // CLEAR HISTORY
    // ----------------------------------
     
$("clearHistoryButton").addEventListener("click", async function () {
    if (!confirm("Are you sure you want to clear all your listening history?")) {
        return;
    }

    const button = $("clearHistoryButton");

    button.disabled = true;
    button.textContent = "Clearing...";

    try {
        // Clear database song history
        await apiRequest("/history/me", {
            method: "DELETE"
        });

        // Clear Jamendo history
        await apiRequest("/history/external/me", {
            method: "DELETE"
        });

        await loadListeningHistory();

        alert("All listening history cleared successfully.");

    } catch (error) {
        console.error("Clear history error:", error);

        alert(
            error.message ||
            "Unable to clear all listening history."
        );

    } finally {
        button.disabled = false;
        button.textContent = "Clear History";
    }
});

    

    // ----------------------------------
    // LOAD GENRES
    // ----------------------------------

    async function loadGenres() {
        const select = $("favoriteGenre");

        try {
            const response = await apiRequest("/genres/");

            genres = getList(
                response,
                ["items", "genres", "results"]
            );

            select.replaceChildren();

            const defaultOption = document.createElement("option");
            defaultOption.value = "";
            defaultOption.textContent = "Choose your favourite genre";

            select.appendChild(defaultOption);

            genres.forEach(genre => {
                const option = document.createElement("option");

                option.value = genre.id;
                option.textContent = genre.genre_name;

                select.appendChild(option);
            });

        } catch (error) {
            console.error("Genre loading error:", error);

            showMessage(
                "preferencesMessage",
                "Unable to load genres."
            );
        }
    }

    // ----------------------------------
    // LOAD PREFERENCES
    // ----------------------------------

    async function loadPreferences() {
        showMessage(
            "preferencesMessage",
            "Loading your preferences..."
        );

        try {
            const preferences = await apiRequest("/preferences/me");

            $("preferredLanguage").value =
                preferences.preferred_language || "";

            $("preferredMood").value =
                preferences.preferred_mood || "";

            $("favoriteGenre").value =
                String(preferences.favorite_genre_id || "");

            $("savePreferencesButton").textContent =
                "Update Preferences";

            showMessage(
                "preferencesMessage",
                "Your preferences are loaded successfully."
            );

        } catch (error) {
            if (
                error.message &&
                error.message.toLowerCase().includes("not found")
            ) {
                showMessage(
                    "preferencesMessage",
                    "Choose your preferences and save them."
                );

                $("savePreferencesButton").textContent =
                    "Save Preferences";

            } else {
                console.error("Preferences loading error:", error);

                showMessage(
                    "preferencesMessage",
                    error.message || "Unable to load preferences."
                );
            }
        }
    }

    // ----------------------------------
    // SAVE PREFERENCES
    // ----------------------------------

    $("preferencesForm").addEventListener("submit", async function (event) {
        event.preventDefault();

        const preferredLanguage = $("preferredLanguage").value;
        const preferredMood = $("preferredMood").value;
        const favoriteGenreId = Number($("favoriteGenre").value);

        if (!preferredLanguage || !preferredMood || !favoriteGenreId) {
            alert("Please complete all preference fields.");
            return;
        }

        const preferenceData = {
            preferred_language: preferredLanguage,
            preferred_mood: preferredMood,
            favorite_genre_id: favoriteGenreId
        };

        const button = $("savePreferencesButton");

        button.disabled = true;
        button.textContent = "Saving...";

        try {
            let exists = false;

            try {
                await apiRequest("/preferences/me");
                exists = true;

            } catch (error) {
                if (
                    !error.message ||
                    !error.message.toLowerCase().includes("not found")
                ) {
                    throw error;
                }
            }

            if (exists) {
                await apiRequest("/preferences/me", {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(preferenceData)
                });

            } else {
                await apiRequest("/preferences/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(preferenceData)
                });
            }

            showMessage(
                "preferencesMessage",
                "Your preferences have been saved successfully!"
            );

            button.textContent = "Update Preferences";

            await loadRecommendations();

        } catch (error) {
            console.error("Save preferences error:", error);

            showMessage(
                "preferencesMessage",
                error.message || "Unable to save preferences."
            );

            alert(error.message || "Unable to save preferences.");

        } finally {
            button.disabled = false;

            if (button.textContent === "Saving...") {
                button.textContent = "Save Preferences";
            }
        }
    });

    // ----------------------------------
    // LOGOUT
    // ----------------------------------

    $("logoutButton").addEventListener("click", function () {
        localStorage.removeItem("access_token");
        window.location.href = "login.html";
    });

    // ----------------------------------
    // INITIALIZE DASHBOARD
    // ----------------------------------

    await loadDatabaseSongs();
    await loadMyMusicIds();
    await loadFavouriteIds();

    await loadAnalytics();
    await loadRecommendations();
    await loadTrendingSongs();

    await loadMyMusic();
    await loadFavourites();
    await loadPlaylists();

    await loadListeningHistory();

    await loadGenres();
    await loadPreferences();

    populatePlaylistSongDropdown();

});

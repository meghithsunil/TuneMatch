
document.addEventListener("DOMContentLoaded", function () {
    const $ = id => document.getElementById(id);

    const searchForm = $("musicSearchForm");
    const searchInput = $("musicSearchInput");
    const searchButton = $("musicSearchButton");
    const searchMessage = $("musicSearchMessage");
    const searchResults = $("musicSearchResults");

    const audio = $("audioElement");
    const playerArtwork = $("playerArtwork");
    const playerSongTitle = $("playerSongTitle");
    const playerArtistName = $("playerArtistName");

    const playPauseButton = $("playPauseButton");
    const previousButton = $("previousButton");
    const nextButton = $("nextButton");

    const progressBar = $("progressBar");
    const currentTime = $("currentTime");
    const totalDuration = $("totalDuration");
    const volumeControl = $("volumeControl");

    let currentQueue = [];
    let currentIndex = -1;
    let isSeeking = false;
    let lastRecordedSongId = null;
    let lastRecordedExternalTrackId = null;
    let externalMyMusicIds = new Set();
    let externalFavouriteIds = new Set();

    // ----------------------------------
    // INITIAL PLAYER STATE
    // ----------------------------------

    audio.volume = Number(volumeControl?.value ?? 0.7);
    loadExternalCollectionIds();

    if (playerArtwork) {
        playerArtwork.removeAttribute("src");
        playerArtwork.style.display = "none";
    }

    // ----------------------------------
    // HELPERS
    // ----------------------------------

    function formatTime(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) {
            return "0:00";
        }

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return `${minutes}:${String(remaining).padStart(2, "0")}`;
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

    function normalizeSong(song) {
        return {
            ...song,
            title: song.title || song.name || "Unknown Song",
            artist: song.artist || song.artist_name || "Unknown Artist",
            album: song.album || "Single",
            artwork: song.artwork || song.image ||
                song.album_image || song.album_art || "",
            audio_url: song.audio_url || song.audio || "",
            database_song_id: song.database_song_id || null
        };
    }
    function getExternalTrackId(song) {
    return String(
        song.external_track_id ||
        song.track_id ||
        song.id ||
        ""
    ).trim();
}

function getExternalTrackPayload(song) {
    return {
        external_track_id: getExternalTrackId(song),
        title: song.title || "Unknown Song",
        artist: song.artist || "Unknown Artist",
        album: song.album || null,
        image_url: song.artwork || null,
        audio_url: song.audio_url || null
    };
}

async function loadExternalCollectionIds() {
    try {
        const [musicResponse, favouriteResponse] = await Promise.all([
            apiRequest("/my-music/external"),
            apiRequest("/interactions/external-likes")
        ]);

        const musicList = Array.isArray(musicResponse)
            ? musicResponse
            : musicResponse.items || musicResponse.songs || [];

        const favouriteList = Array.isArray(favouriteResponse)
            ? favouriteResponse
            : favouriteResponse.items || favouriteResponse.likes || [];

        externalMyMusicIds = new Set(
            musicList.map(item => String(item.external_track_id))
        );

        externalFavouriteIds = new Set(
            favouriteList.map(item => String(item.external_track_id))
        );

    } catch (error) {
        console.error("Unable to load Jamendo collection status:", error);
    }
}

    function showArtworkFallback() {
        if (!playerArtwork) return;

        playerArtwork.removeAttribute("src");
        playerArtwork.style.display = "none";

        const wrapper = playerArtwork.parentElement;
        wrapper.style.display = "grid";
        wrapper.style.placeItems = "center";
        wrapper.style.background =
            "linear-gradient(135deg,#654b8d,#b66e9d)";
        wrapper.style.color = "#ffffff";
        wrapper.style.fontSize = "25px";
        wrapper.textContent = "♫";
    }

    function updateArtwork(url, title) {
        if (!playerArtwork) return;

        const wrapper = playerArtwork.parentElement;
        const imageUrl = validImageUrl(url);

        wrapper.style.background =
            "linear-gradient(135deg,#654b8d,#b66e9d)";

        if (!imageUrl) {
            showArtworkFallback();
            return;
        }

        if (!wrapper.contains(playerArtwork)) {
            wrapper.replaceChildren(playerArtwork);
        }

        playerArtwork.style.display = "block";
        playerArtwork.alt = `${title || "Song"} artwork`;

        playerArtwork.onerror = showArtworkFallback;
        playerArtwork.src = imageUrl;
    }

    // ----------------------------------
    // LISTENING HISTORY
    // ----------------------------------
      
async function recordListeningHistory(song) {

    // DATABASE SONG
    const songId = Number(song.database_song_id);

    if (Number.isInteger(songId) && songId > 0) {

        if (lastRecordedSongId === songId) {
            return;
        }

        lastRecordedSongId = songId;

        try {
            await apiRequest(`/history/${songId}`, {
                method: "POST"
            });

            console.log("Database song history saved:", songId);

        } catch (error) {
            console.error("Database history error:", error);
            lastRecordedSongId = null;
        }

        return;
    }

    // JAMENDO / EXTERNAL SONG
    const externalTrackId = String(
        song.external_track_id ||
        song.track_id ||
        song.id ||
        ""
    ).trim();

    if (!externalTrackId) {
        console.warn("External track ID unavailable.");
        return;
    }

    if (lastRecordedExternalTrackId === externalTrackId) {
        return;
    }

    lastRecordedExternalTrackId = externalTrackId;

    try {
        await apiRequest("/history/external", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                external_track_id: externalTrackId,
                title: song.title || song.name || "Unknown Song",
                artist: song.artist || song.artist_name || "Unknown Artist",
                album: song.album || null,
                image_url: song.artwork || song.image ||
                    song.album_image || null,
                audio_url: song.audio_url || song.audio || null
            })
        });

        console.log("Jamendo history saved:", externalTrackId);

    } catch (error) {
        console.error("Jamendo history error:", error);
        lastRecordedExternalTrackId = null;
    }
}


    // ----------------------------------
    // PLAYER DISPLAY
    // ----------------------------------

    function updatePlayer(song) {
        playerSongTitle.textContent = song.title;
        playerArtistName.textContent = song.artist;

        updateArtwork(song.artwork, song.title);

        playPauseButton.textContent = "▶";
        playPauseButton.title = "Play";
    }

    // ----------------------------------
    // PLAY SONG
    // ----------------------------------

    async function playSong(index) {
        if (index < 0 || index >= currentQueue.length) return;

        const song = normalizeSong(currentQueue[index]);

        if (!song.audio_url) {
            if (searchMessage) {
                searchMessage.textContent =
                    "Audio is unavailable for this track.";
            }
            return;
        }

         currentIndex = index;
         lastRecordedSongId = null;
         lastRecordedExternalTrackId = null;

        updatePlayer(song);

        audio.pause();
        audio.src = song.audio_url;
        audio.load();

        try {
            await audio.play();
            await recordListeningHistory(song);

        } catch (error) {
            console.error("Playback error:", error);

            if (searchMessage) {
                searchMessage.textContent =
                    "Unable to play this track. Try another song.";
            }
        }
    }

    // ----------------------------------
    // SHARED PLAYER FOR ALL JAMENDO SONGS
    // ----------------------------------

    window.TuneMatchPlayer = {
        playExternal(song, queue = [], index = 0) {
            currentQueue = queue.map(normalizeSong);
            return playSong(index);
        },

        playQueue(queue, index = 0) {
            currentQueue = queue.map(normalizeSong);
            return playSong(index);
        },

        pause() {
            audio.pause();
        },

        getCurrentSong() {
            return currentQueue[currentIndex] || null;
        }
    };

    // ----------------------------------
    // SONG CARD ARTWORK
    // ----------------------------------

    function createArtwork(song) {
        const artwork = document.createElement("div");
        artwork.className = "external-song-artwork";

        const imageUrl = validImageUrl(song.artwork);

        artwork.style.background =
            "linear-gradient(135deg,#39284f,#614065,#342b51)";

        artwork.style.display = "grid";
        artwork.style.placeItems = "center";
        artwork.style.fontSize = "42px";
        artwork.style.color = "#e5c8ff";
        artwork.textContent = "♫";

        if (imageUrl) {
            artwork.style.backgroundImage =
                `linear-gradient(rgba(0,0,0,.04),rgba(0,0,0,.04)),url("${imageUrl}")`;
            artwork.style.backgroundSize = "cover";
            artwork.style.backgroundPosition = "center";
            artwork.textContent = "";
        }

        return artwork;
    }

    // ----------------------------------
    // SEARCH MUSIC CARD
    // ----------------------------------
      
function createMusicCard(song, index) {
    song = normalizeSong(song);

    const card = document.createElement("article");
    card.className = "external-song-card";

    const title = document.createElement("h3");
    title.textContent = song.title;

    const artist = document.createElement("p");
    artist.textContent = song.artist;

    const album = document.createElement("p");
    album.textContent = song.album;

    const duration = document.createElement("p");
    duration.textContent = formatTime(Number(song.duration));

    // PLAY BUTTON
    const playButton = document.createElement("button");
    playButton.type = "button";
    playButton.className = "play-song-button";
    playButton.textContent = song.audio_url
        ? "▶ Play Song"
        : "Audio Unavailable";
    playButton.disabled = !song.audio_url;

    playButton.addEventListener("click", () => {
        playSong(index);
    });

    // TRACK ID
    const trackId = getExternalTrackId(song);

    // FAVOURITE BUTTON
    const favouriteButton = document.createElement("button");
    favouriteButton.type = "button";
    favouriteButton.className = "play-song-button";

    function updateFavouriteButton() {
        favouriteButton.textContent = externalFavouriteIds.has(trackId)
            ? "♥ Favourited"
            : "♡ Add to Favourites";
    }

    updateFavouriteButton();

    favouriteButton.addEventListener("click", async () => {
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
            } else {
                await apiRequest("/interactions/external-likes", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(getExternalTrackPayload(song))
                });

                externalFavouriteIds.add(trackId);
            }

            updateFavouriteButton();

        } catch (error) {
            console.error("Favourite error:", error);
            alert(error.message || "Unable to update favourite.");
        } finally {
            favouriteButton.disabled = false;
        }
    });

    // ADD TO MY MUSIC BUTTON
    const myMusicButton = document.createElement("button");
    myMusicButton.type = "button";
    myMusicButton.className = "play-song-button";

    function updateMyMusicButton() {
        myMusicButton.textContent = externalMyMusicIds.has(trackId)
            ? "✓ Added to My Music"
            : "＋ Add to My Music";
    }

    updateMyMusicButton();

    myMusicButton.addEventListener("click", async () => {
        if (!trackId) {
            alert("Track ID is missing.");
            return;
        }

        if (externalMyMusicIds.has(trackId)) {
            alert("This song is already in My Music.");
            return;
        }

        myMusicButton.disabled = true;

        try {
            await apiRequest("/my-music/external", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(getExternalTrackPayload(song))
            });

            externalMyMusicIds.add(trackId);
            updateMyMusicButton();

        } catch (error) {
            console.error("My Music error:", error);
            alert(error.message || "Unable to add song.");
        } finally {
            myMusicButton.disabled = false;
        }
    });

    card.append(
        createArtwork(song),
        title,
        artist,
        album,
        duration,
        playButton,
        favouriteButton,
        myMusicButton
    );

    return card;
}

    // ----------------------------------
    // MUSIC SEARCH
    // ----------------------------------

    if (searchForm) {
        searchForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const query = searchInput.value.trim();

            if (query.length < 2) {
                searchMessage.textContent =
                    "Please enter at least 2 characters.";
                return;
            }

            searchButton.disabled = true;
            searchButton.textContent = "Searching...";
            searchMessage.textContent = "Finding your music...";

            searchResults.replaceChildren();

            try {
                const data = await apiRequest(
                    `/music/search?q=${encodeURIComponent(query)}&limit=20`
                );
                  const rawSongs = Array.isArray(data)
    ? data
    : (
        data.songs ||
        data.results ||
        data.tracks ||
        data.data ||
        []
    );

// Remove duplicate search results
const seenTracks = new Set();

const songs = rawSongs.filter(song => {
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

    if (seenTracks.has(key)) return false;

    seenTracks.add(key);
    return true;
});

                currentQueue = songs.map(normalizeSong);
                currentIndex = -1;

                if (!songs.length) {
                    searchMessage.textContent =
                        "No songs found. Try another search.";
                    return;
                }

                searchMessage.textContent =
                    `Found ${songs.length} songs for "${query}".`;

                currentQueue.forEach((song, index) => {
                    searchResults.appendChild(
                        createMusicCard(song, index)
                    );
                });

            } catch (error) {
                console.error("Music search error:", error);

                searchMessage.textContent =
                    error.message || "Unable to search music.";

            } finally {
                searchButton.disabled = false;
                searchButton.textContent = "Search →";
            }
        });
    }

    // ----------------------------------
    // PLAY / PAUSE
    // ----------------------------------

    playPauseButton.addEventListener("click", async function () {
        if (!audio.src) {
            if (searchMessage) {
                searchMessage.textContent =
                    "Search and select a song first.";
            }
            return;
        }

        try {
            if (audio.paused) {
                await audio.play();
            } else {
                audio.pause();
            }
        } catch (error) {
            console.error("Player error:", error);
        }
    });

    // ----------------------------------
    // NEXT
    // ----------------------------------

    nextButton.addEventListener("click", function () {
        if (currentIndex < currentQueue.length - 1) {
            playSong(currentIndex + 1);
        }
    });

    // ----------------------------------
    // PREVIOUS
    // ----------------------------------

    previousButton.addEventListener("click", function () {
        if (currentIndex > 0) {
            playSong(currentIndex - 1);
        } else if (currentIndex === 0) {
            playSong(0);
        }
    });

    // ----------------------------------
    // AUDIO EVENTS
    // ----------------------------------

    audio.addEventListener("play", function () {
        playPauseButton.textContent = "⏸";
        playPauseButton.title = "Pause";
    });

    audio.addEventListener("pause", function () {
        playPauseButton.textContent = "▶";
        playPauseButton.title = "Play";
    });

    audio.addEventListener("loadedmetadata", function () {
        totalDuration.textContent = formatTime(audio.duration);
    });

    audio.addEventListener("timeupdate", function () {
        if (!isSeeking && Number.isFinite(audio.duration)) {
            progressBar.value =
                (audio.currentTime / audio.duration) * 100;

            currentTime.textContent = formatTime(audio.currentTime);
        }
    });

    audio.addEventListener("ended", function () {
        if (currentIndex < currentQueue.length - 1) {
            playSong(currentIndex + 1);
        } else {
            playPauseButton.textContent = "▶";
        }
    });

    audio.addEventListener("error", function () {
        if (audio.src && searchMessage) {
            searchMessage.textContent =
                "This track could not be played. Try another track.";
        }
    });

    // ----------------------------------
    // PROGRESS / SEEKING
    // ----------------------------------

    progressBar.addEventListener("input", function () {
        isSeeking = true;

        if (Number.isFinite(audio.duration)) {
            const seekTime =
                (Number(progressBar.value) / 100) * audio.duration;

            currentTime.textContent = formatTime(seekTime);
        }
    });

    progressBar.addEventListener("change", function () {
        if (Number.isFinite(audio.duration)) {
            audio.currentTime =
                (Number(progressBar.value) / 100) * audio.duration;
        }

        isSeeking = false;
    });

    // ----------------------------------
    // VOLUME
    // ----------------------------------

    volumeControl.addEventListener("input", function () {
        audio.volume = Number(volumeControl.value);
    });

});

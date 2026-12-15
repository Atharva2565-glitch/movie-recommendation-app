const axios = require("axios");

// Free-to-watch films streamed from the Internet Archive.
// Every entry is a public-domain or open-license film hosted by
// archive.org — the full film is played directly in this site's
// player (no downloads needed by the user). Poster thumbnails use
// archive.org's image service for the same identifier.

const CURATED_FILMS = [
    {
        archiveId: "BigBuckBunny_124",
        title: "Big Buck Bunny",
        year: 2008,
        durationMin: 10,
        genres: ["Animation", "Comedy", "Family"],
        moods: ["happy", "chill"],
        overview: "A gentle giant rabbit finally snaps after three bullying rodents ruin his forest games, and plots a comically elaborate revenge.",
    },
    {
        archiveId: "Sintel",
        title: "Sintel",
        year: 2010,
        durationMin: 15,
        genres: ["Animation", "Fantasy", "Adventure"],
        moods: ["think", "sad"],
        overview: "A lonely young woman crosses deserts and mountains searching for the baby dragon she once rescued, refusing to give up on finding it.",
    },
    {
        archiveId: "ElephantsDream",
        title: "Elephants Dream",
        year: 2006,
        durationMin: 11,
        genres: ["Animation", "Sci-Fi"],
        moods: ["think", "chill"],
        overview: "Two travelers explore a strange, infinite machine together — one sees wonder, the other sees danger. A surreal first-of-its-kind open movie.",
    },
    {
        archiveId: "Night.Of.The.Living.Dead_1080p",
        title: "Night of the Living Dead",
        year: 1968,
        durationMin: 96,
        genres: ["Horror"],
        moods: ["thrill"],
        overview: "After a corpse rises from its grave, a group of strangers barricades itself in a farmhouse while the dead walk outside.",
    },
    {
        archiveId: "plan-9-from-outer-space",
        title: "Plan 9 from Outer Space",
        year: 1959,
        durationMin: 79,
        genres: ["Sci-Fi", "Horror"],
        moods: ["thrill", "laugh"],
        overview: "Aliens resurrect Earth's dead to stop humans from developing a doomsday weapon — gloriously earnest 1950s sci-fi.",
    },
    {
        archiveId: "house_on_haunted_hill_ipod",
        title: "House on Haunted Hill",
        year: 1959,
        durationMin: 75,
        genres: ["Horror", "Mystery"],
        moods: ["thrill"],
        overview: "A eccentric millionaire offers $10,000 to anyone who can survive a night in a haunted mansion. Vincent Price hosts the terror.",
    },
    {
        archiveId: "his_girl_friday",
        title: "His Girl Friday",
        year: 1940,
        durationMin: 92,
        genres: ["Comedy", "Romance"],
        moods: ["laugh", "happy"],
        overview: "A fast-talking newspaper editor tries to stop his star reporter (also his ex-wife) from quitting by assigning her one last story.",
    },
    {
        archiveId: "Metropolis1927EnglishVersion",
        title: "Metropolis",
        year: 1927,
        durationMin: 153,
        genres: ["Sci-Fi", "Drama"],
        moods: ["think"],
        overview: "In a gleaming future city, the son of its master falls for a saintly worker — and a mad inventor plots to stir revolution. Landmark silent sci-fi.",
    },
    {
        archiveId: "Nosferatu1922",
        title: "Nosferatu",
        year: 1922,
        durationMin: 94,
        genres: ["Horror"],
        moods: ["thrill", "chill"],
        overview: "Count Orlok, a vampire from Transylvania, journeys to Germany and brings plague and terror with him. The original screen vampire.",
    },
    {
        archiveId: "TheLastManOnEarth_72",
        title: "The Last Man on Earth",
        year: 1964,
        durationMin: 86,
        genres: ["Horror", "Sci-Fi"],
        moods: ["thrill", "think"],
        overview: "A plague has turned humanity into nocturnal mutants. One man survives alone, hunting them by day and barricading himself by night.",
    },
    {
        archiveId: "CarnivalofSouls",
        title: "Carnival of Souls",
        year: 1962,
        durationMin: 83,
        genres: ["Horror", "Mystery"],
        moods: ["thrill", "think"],
        overview: "After surviving a car crash, a young woman is haunted by a pale figure and drawn to an abandoned carnival pavilion across the lake.",
    },
    {
        archiveId: "TheGreatTrainRobbery_555",
        title: "The Great Train Robbery",
        year: 1903,
        durationMin: 12,
        genres: ["Western", "Short"],
        moods: ["thrill", "happy"],
        overview: "Bandits stop a train, blow the safe, and flee on horseback — the 12-minute film that invented the western and the movie chase.",
    },
    {
        archiveId: "ATripToTheMoonGeorgeMelies",
        title: "A Trip to the Moon",
        year: 1902,
        durationMin: 13,
        genres: ["Sci-Fi", "Short", "Fantasy"],
        moods: ["happy", "think"],
        overview: "Astronomers blast off in a cannon-barrel rocket capsule to the moon, land in its eye, and meet the Moon Men. Cinema's first voyage into space.",
    },
];

function getFreeMovies() {
    return CURATED_FILMS.map((film) => ({ ...film }));
}

function normalizeTitle(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/^the\s+/, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/\s+/g, " ");
}

function findByTitle(title) {
    const wanted = normalizeTitle(title);
    if (!wanted) return null;
    return (
        CURATED_FILMS.find((film) => normalizeTitle(film.title) === wanted) || null
    );
}

function findByArchiveId(archiveId) {
    return CURATED_FILMS.find((film) => film.archiveId === archiveId) || null;
}

function posterUrl(archiveId) {
    return `https://archive.org/services/img/${encodeURIComponent(archiveId)}`;
}

// Pick the most stream-friendly video file from an Archive item:
// prefer the small 512kb encodes, then the smallest file that is
// still a decent size, so playback starts fast on any connection.
function pickStreamFile(files) {
    const videos = (files || []).filter((f) =>
        f && typeof f.name === "string" && /\.(mp4|webm)$/i.test(f.name)
    );
    const usable = videos
        .map((f) => ({ name: f.name, size: Number(f.size || 0) }))
        .filter((f) => f.size >= 5 * 1024 * 1024);
    if (!usable.length) return null;

    const rank = (f) => {
        if (/512kb/i.test(f.name)) return 0;
        if (f.size >= 40 * 1024 * 1024 && f.size <= 700 * 1024 * 1024) return 1;
        return 2;
    };
    usable.sort((a, b) => {
        const ra = rank(a), rb = rank(b);
        if (ra !== rb) return ra - rb;
        return a.size - b.size;
    });
    return usable[0].name;
}

async function resolveStream(archiveId) {
    const info = await getStreamInfo(archiveId);
    return info.url;
}

function parseRuntime(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === "number" && Number.isFinite(value)) return Math.round(value);
    const s = String(value).trim();
    if (!s) return null;
    const colon = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (colon) {
        if (colon[3] !== undefined) return Math.round(Number(colon[1]) * 60 + Number(colon[2]) + Number(colon[3]) / 60);
        return Math.round(Number(colon[1]) + Number(colon[2]) / 60);
    }
    const num = parseFloat(s.replace(/[^0-9.]/g, ""));
    return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
}

function toCardMovie(film) {
    return {
        id: film.archiveId,
        isFreeMovie: true,
        title: film.title,
        posterUrl: posterUrl(film.archiveId),
        poster_path: null,
        backdrop_path: null,
        release_date: film.year ? String(film.year) : "",
        vote_average: 0,
        overview: film.overview || "",
        genres: (film.genres || []).map((name) => ({ name })),
        runtime: film.durationMin || null,
    };
}

// Search the Internet Archive catalogue (no API key needed).
// Used as a fallback when TMDb search returns nothing.
async function searchArchive(query, rows) {
    try {
        const { data } = await axios.get("https://archive.org/advancedsearch.php", {
            timeout: 15000,
            headers: { "User-Agent": "MovieFlix/1.0 (archive search)" },
            params: {
                q: `title:("${String(query).replace(/"/g, "")}") AND mediatype:(movies)`,
                "fl[]": ["identifier", "title", "year", "date", "runtime", "downloads"],
                rows: rows || 12,
                "sort[]": "downloads desc",
                output: "json",
            },
            validateStatus: (s) => s >= 200 && s < 300,
        });
        const docs = (data && data.response && data.response.docs) || [];
        return docs
            .filter((d) => d && d.identifier)
            .map((d) => {
                const year = parseInt(d.year || String(d.date || "").slice(0, 4), 10);
                return {
                    id: d.identifier,
                    isFreeMovie: true,
                    title: String(d.title || d.identifier).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
                    posterUrl: posterUrl(d.identifier),
                    poster_path: null,
                    backdrop_path: null,
                    release_date: Number.isFinite(year) ? String(year) : "",
                    vote_average: 0,
                    overview: "",
                    genres: [],
                    runtime: parseRuntime(d.runtime),
                };
            });
    } catch (e) {
        console.log(`[freeMovies] archive search failed for "${query}": ${e.message}`);
        return [];
    }
}

// Fetch Archive metadata once and resolve a stream URL from it.
async function getStreamInfo(archiveId) {
    const { data } = await axios.get(
        `https://archive.org/metadata/${encodeURIComponent(archiveId)}`,
        {
            timeout: 15000,
            headers: { "User-Agent": "MovieFlix/1.0 (free-movie streamer)" },
            validateStatus: (s) => s >= 200 && s < 300,
        }
    );
    const fileName = pickStreamFile(data && data.files);
    if (!fileName) {
        throw new Error(`No playable video file found for ${archiveId}`);
    }
    const path = fileName.split("/").map(encodeURIComponent).join("/");
    return {
        url: `https://archive.org/download/${encodeURIComponent(archiveId)}/${path}`,
        metadata: (data && data.metadata) || {},
        fileName,
    };
}

module.exports = {
    CURATED_FILMS,
    getFreeMovies,
    findByTitle,
    findByArchiveId,
    posterUrl,
    resolveStream,
    pickStreamFile,
    normalizeTitle,
    parseRuntime,
    toCardMovie,
    searchArchive,
    getStreamInfo,
};

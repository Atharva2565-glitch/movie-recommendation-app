const movieService = require("../services/omdbService");
const freeMovies = require("../services/freeMovies");
const Review = require("../models/reviewModel");
const History = require("../models/historyModel");
const { getDemoStream } = require("../config/demoStreams");
let VideoProvider;
try {
  VideoProvider = require("../services/VideoProvider");
} catch (_) {
  VideoProvider = null;
}

function extractStreamUrl(manifest) {
  if (!manifest) return null;
  if (typeof manifest === "string" && manifest.startsWith("http")) return manifest;
  // common shapes: {url}, {source}, {file}, {m3u8}, {data:{url}}, {sources:[{file}]}
  if (manifest.url && typeof manifest.url === "string") return manifest.url;
  if (manifest.source && typeof manifest.source === "string") return manifest.source;
  if (manifest.file && typeof manifest.file === "string") return manifest.file;
  if (manifest.m3u8 && typeof manifest.m3u8 === "string") return manifest.m3u8;
  if (manifest.src && typeof manifest.src === "string") return manifest.src;
  if (manifest.data && typeof manifest.data.url === "string") return manifest.data.url;
  if (manifest.data && typeof manifest.data.source === "string") return manifest.data.source;
  if (Array.isArray(manifest.sources) && manifest.sources[0]?.file) return manifest.sources[0].file;
  if (Array.isArray(manifest.sources) && manifest.sources[0]?.url) return manifest.sources[0].url;
  if (Array.isArray(manifest) && manifest[0]?.file) return manifest[0].file;
  return null;
}

// ==============================
// Home Page
// ==============================

const searchMovies = async (req, res) => {

    try {

        const movieName = String(req.query.search || "").trim().slice(0, 120);
        let movies = [];

        if (movieName) {
            movies = await movieService.searchMovies(movieName);
            if (!movies.length && process.env.OMDB_API_KEY) {
                // TMDb unreachable/empty: try OMDb (needs OMDB_API_KEY).
                movies = await movieService.searchOmdbMovies(movieName);
            }
            if (!movies.length) {
                // Still empty: fall back to the Archive catalogue.
                movies = await freeMovies.searchArchive(movieName);
            }
        }

        const results = await Promise.allSettled([
            movieService.getTrendingMovies(),
            movieService.getTopRatedMovies(),
            movieService.getNowPlayingMovies(),
            movieService.getIndianMovies()
        ]);

        let trending =
            results[0].status === "fulfilled" ? results[0].value : [];

        let topRated =
            results[1].status === "fulfilled" ? results[1].value : [];

        let nowPlaying =
            results[2].status === "fulfilled" ? results[2].value : [];

        let indianMovies =
            results[3].status === "fulfilled" ? results[3].value : [];

        // TMDb down/empty: fill rows from OMDb collections when a key
        // is configured; otherwise Trending falls back to free films.
        if (process.env.OMDB_API_KEY) {
            if (!trending.length) {
                trending = await movieService.getOmdbCollection(["avengers", "batman", "harry potter", "spider-man"]);
            }
            if (!topRated.length) {
                topRated = await movieService.getOmdbCollection(["lord of the rings", "inception", "interstellar", "the dark knight"]);
            }
            if (!nowPlaying.length) {
                nowPlaying = await movieService.getOmdbCollection(["mission impossible", "john wick", "fast furious", "avatar"]);
            }
            if (!indianMovies.length) {
                indianMovies = await movieService.getOmdbCollection(["sholay", "lagaan", "dilwale dulhania", "3 idiots"]);
            }
        }
        if (!trending.length) {
            trending = freeMovies.getFreeMovies().map(freeMovies.toCardMovie);
        }

        res.render("index", {
            movies,
            trending,
            topRated,
            nowPlaying,
            indianMovies,
            freeMovies: freeMovies.getFreeMovies(),
            search: movieName,
            user: res.locals.user || null
        });

    } catch (error) {

        console.log(error);

        res.render("index", {
            movies: [],
            trending: freeMovies.getFreeMovies().map(freeMovies.toCardMovie),
            topRated: [],
            nowPlaying: [],
            indianMovies: [],
            freeMovies: freeMovies.getFreeMovies(),
            search: req.query.search || "",
            user: res.locals.user || null

        });

    }

};

// ==============================
// Movie Details
// ==============================

const getMovieDetails = async (req, res) => {

    try {

        // Fetch movie details (OMDb fallback ids start with "tt")
        const isOmdbId = /^tt\d+$/.test(req.params.id);
        const movie = (isOmdbId && process.env.OMDB_API_KEY)
            ? await movieService.getOmdbDetails(req.params.id)
            : await movieService.getMovieDetails(req.params.id);

        if (!movie) {

            return res.render("error", {
                message: "Movie details could not be loaded.",
                user: res.locals.user || null
            });

        }

        // ==============================
        // Save Watch History
        // ==============================

        if (res.locals.user) {

            try {

                await History.addMovie(
                    res.locals.user.id,
                    movie
                );

            } catch (historyError) {

                console.log("History Error:", historyError);

            }

        }

        // Similar Movies (TMDb-only; OMDb ids have no similar endpoint here)

        const similarMovies = isOmdbId ? [] : await movieService.getSimilarMovies(req.params.id);

        // Reviews
        const reviews = await Review.getReviews(movie.id);

        const averageRatingResult = await Review.getAverageRating(movie.id);

        const averageRating =
            averageRatingResult && averageRatingResult.averageRating
                ? averageRatingResult.averageRating
                : 0;

        const totalReviews =
            averageRatingResult && averageRatingResult.totalReviews
                ? averageRatingResult.totalReviews
                : 0;

        res.render("movie-details", {

            movie,

            freeMovie: freeMovies.findByTitle(movie.title),

            similarMovies,

            reviews,

            averageRating,

            totalReviews,

            user: res.locals.user || null

        });

    } catch (error) {

        console.log(error);

        res.render("error", {

            message: "Something went wrong while loading movie details.",

            user: res.locals.user || null

        });

    }

};

// ==============================
// Movie Trailer
// ==============================

const getMovieTrailer = async (req, res) => {

    try {

        const trailerUrl = await movieService.getMovieTrailer(req.params.id);

        if (!trailerUrl) {

            return res.status(404).json({
                error: "Trailer not available for this movie."
            });

        }

        const parsedUrl = new URL(trailerUrl);
        const videoKey = parsedUrl.searchParams.get("v");

        if (!videoKey || !/^[A-Za-z0-9_-]+$/.test(videoKey)) {

            return res.status(404).json({
                error: "Trailer not available for this movie."
            });

        }

        return res.json({
            embedUrl: `https://www.youtube-nocookie.com/embed/${videoKey}`
        });

    } catch (error) {

        console.log(error);

        return res.status(500).json({
            error: "Could not load the trailer."
        });

    }

};

// ==============================
// Watch Movie
// ==============================

const getMovieWatch = async (req, res) => {

    try {

        const isOmdbId = /^tt\d+$/.test(req.params.id);
        const movie = (isOmdbId && process.env.OMDB_API_KEY)
            ? await movieService.getOmdbDetails(req.params.id)
            : await movieService.getMovieDetails(req.params.id);

        if (!movie) {

            return res.render("error", {

                message: "Movie not found.",

                user: res.locals.user || null

            });

        }

        // Start with working demo fallback (mux sample)
        let demoSrc = getDemoStream(req.params.id);
        let manifestError = null;

        // Free public-domain / open-license films: if this title is in
        // the curated free list, stream the REAL film from the
        // Internet Archive right in this player.
        let usedArchive = false;
        const freeMatch = freeMovies.findByTitle(movie.title);
        if (freeMatch) {
            try {
                const streamUrl = await freeMovies.resolveStream(freeMatch.archiveId);
                demoSrc = {
                    url: streamUrl,
                    fallbackUrl: null,
                    title: freeMatch.title,
                    source: "archive",
                };
                usedArchive = true;
                console.log(`[watch] using Internet Archive stream ${freeMatch.archiveId} for "${movie.title}"`);
            } catch (e) {
                manifestError = e.message;
                console.log(`[watch] Archive resolve failed for ${freeMatch.archiveId}: ${e.message} -> falling back`);
            }
        }

        // If VIDEO_MANIFEST_BASE_URL is configured, try real provider
        if (!usedArchive && process.env.VIDEO_MANIFEST_BASE_URL && VideoProvider) {
            try {
                const manifest = await VideoProvider.getManifest({
                    movieId: req.params.id,
                    videoId: req.query.vid || req.query.videoId || req.params.id,
                });
                const streamUrl = extractStreamUrl(manifest);
                if (streamUrl && streamUrl.startsWith("http")) {
                    demoSrc = {
                        url: streamUrl,
                        fallbackUrl: null,
                        title: manifest.title || manifest.name || `Stream for ${movie.title}`,
                    };
                    console.log(`[watch] using provider stream for ${req.params.id}: ${streamUrl.slice(0,60)}...`);
                } else {
                    console.log(`[watch] provider returned no usable URL for ${req.params.id}, using demo. manifest:`, JSON.stringify(manifest).slice(0,300));
                    manifestError = "Provider returned no playable URL";
                }
            } catch (e) {
                manifestError = e.message;
                console.log(`[watch] VideoProvider failed for ${req.params.id}: ${e.message} -> falling back to demo`);
            }
        } else if (!usedArchive && !process.env.VIDEO_MANIFEST_BASE_URL) {
            console.log(`[watch] VIDEO_MANIFEST_BASE_URL not set, using demo stream for ${req.params.id}`);
        }

        res.render("watch", {

            movie,

            user: res.locals.user || null,

            demoSrc,
            manifestError,

        });

    } catch (error) {

        console.log(error);

        res.render("error", {

            message: "Something went wrong while loading the player.",

            user: res.locals.user || null

        });

    }

};

// ==============================
// Watch a free (public-domain / open-license) film
// ==============================

const getFreeMovieWatch = async (req, res) => {

    try {

        const curated = freeMovies.findByArchiveId(req.params.archiveId);

        let demoSrc = getDemoStream(req.params.archiveId);
        let manifestError = null;
        let streamInfo = null;

        try {
            streamInfo = await freeMovies.getStreamInfo(req.params.archiveId);
        } catch (e) {
            manifestError = e.message;
            console.log(`[watch-free] Archive resolve failed for ${req.params.archiveId}: ${e.message} -> demo fallback`);
        }

        if (!curated && !streamInfo) {

            return res.render("error", {
                message: "That free film could not be found.",
                user: res.locals.user || null
            });

        }

        let film = curated;
        if (!film) {
            const m = streamInfo.metadata || {};
            const yearRaw = m.year || (m.date ? String(m.date).slice(0, 4) : "");
            const genres = typeof m.genre === "string" ? m.genre.split(";").map((s) => s.trim()).filter(Boolean) : [];
            const desc = Array.isArray(m.description) ? m.description.join(" ") : (m.description || "");
            film = {
                title: m.title || req.params.archiveId,
                year: parseInt(yearRaw, 10) || null,
                durationMin: freeMovies.parseRuntime(m.runtime),
                genres: genres,
                overview: String(desc).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 600),
            };
        }

        if (streamInfo) {
            demoSrc = {
                url: streamInfo.url,
                fallbackUrl: null,
                title: film.title,
                source: "archive",
            };
            manifestError = null;
        }

        const movie = {
            id: req.params.archiveId,
            title: film.title,
            poster_path: null,
            posterUrl: freeMovies.posterUrl(req.params.archiveId),
            backdrop_path: null,
            release_date: film.year ? String(film.year) : "",
            vote_average: 0,
            overview: film.overview,
            genres: (film.genres || []).map((name) => ({ name })),
            runtime: film.durationMin || null,
            isFreeMovie: true,
        };

        return res.render("watch", {
            movie,
            user: res.locals.user || null,
            demoSrc,
            manifestError,
        });

    } catch (error) {

        console.log(error);

        return res.render("error", {
            message: "Something went wrong while loading the player.",
            user: res.locals.user || null
        });

    }

};

// ==============================
// Export
// ==============================

module.exports = {

    searchMovies,

    getMovieDetails,

    getMovieTrailer,

    getMovieWatch,

    getFreeMovieWatch

};
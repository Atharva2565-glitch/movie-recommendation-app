const axios = require("axios");

const BASE_URL = "https://api.themoviedb.org/3";

// Axios instance
const api = axios.create({
    baseURL: BASE_URL,
    timeout: 3000
});

// Always get latest API Key
function getApiKey() {
    return process.env.TMDB_API_KEY;
}

// Reusable request with retry
async function fetchData(url, params = {}) {

    for (let attempt = 1; attempt <= 2; attempt++) {

        try {

            const response = await api.get(url, {
                params: {
                    api_key: getApiKey(),
                    ...params
                }
            });

            return response.data;

        } catch (err) {

            console.log(`Attempt ${attempt} failed: ${url}`);

            if (attempt === 2) {
                console.log(err.response?.status || err.message);
                return null;
            }

            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }
}

// ================= SEARCH =================

const searchMovies = async (movieName) => {

    const data = await fetchData("/search/movie", {
        query: movieName,
        language: "en-US",
        include_adult: false
    });

    if (!data) return [];

    return data.results.map(movie => ({
        id: movie.id,
        title: movie.title,
        poster_path: movie.poster_path,
        vote_average: movie.vote_average,
        release_date: movie.release_date
    }));

};

// ================= MOVIE DETAILS =================

const getMovieDetails = async (id) => {

    const data = await fetchData(`/movie/${id}`);

    return data || null;

};

// ================= TRAILER =================

const getMovieTrailer = async (id) => {

    const data = await fetchData(`/movie/${id}/videos`);

    if (!data) return null;

    const trailer = data.results.find(video =>
        video.site === "YouTube" &&
        video.type === "Trailer"
    );

    return trailer
        ? `https://www.youtube.com/watch?v=${trailer.key}`
        : null;

};

// ================= SIMILAR MOVIES =================

const getSimilarMovies = async (id) => {

    const data = await fetchData(`/movie/${id}/similar`);

    return data ? data.results : [];

};

// ================= TRENDING =================

const getTrendingMovies = async () => {

    const data = await fetchData("/trending/movie/week");

    return data ? data.results : [];

};

// ================= TOP RATED =================

const getTopRatedMovies = async () => {

    const data = await fetchData("/movie/top_rated");

    return data ? data.results : [];

};

// ================= NOW PLAYING =================

const getNowPlayingMovies = async () => {

    const data = await fetchData("/movie/now_playing");

    return data ? data.results : [];

};

// ================= INDIAN MOVIES =================

const getIndianMovies = async () => {

    const data = await fetchData("/discover/movie", {
        with_origin_country: "IN",
        sort_by: "popularity.desc"
    });

    return data ? data.results : [];

};

// ================= MOVIES BY GENRE =================

const getMoviesByGenre = async (genreId) => {

    try {

        const response = await axios.get(`${BASE_URL}/discover/movie`, {

            params: {

                api_key: getApiKey(),

                with_genres: genreId,

                sort_by: "popularity.desc",

                language: "en-US",

                page: 1

            }

        });

        return response.data.results;

    } catch (error) {

        console.log("Genre Movies Error:", error.response?.status || error.message);

        return [];

    }

};

// ================= OMDb fallback (when TMDb is down / no key) =================
// OMDb (omdbapi.com) is a simple movie metadata API: search by title
// and details by IMDb id. Free key (1,000 req/day) from omdbapi.com/apikeys.
// Set OMDB_API_KEY in the environment to enable it. Results are
// normalized to the same shape the views already expect, plus a
// ready-to-use posterUrl (OMDb returns full poster URLs).

const OMDB_BASE = "https://www.omdbapi.com";

function normalizeOmdbItem(item) {
    if (!item || !item.imdbID) return null;
    return {
        id: item.imdbID,
        title: item.Title || "Untitled",
        poster_path: null,
        posterUrl: (item.Poster && item.Poster !== "N/A")
            ? String(item.Poster).replace("_SX300", "_SX500")
            : null,
        vote_average: 0,
        release_date: item.Year ? String(item.Year).slice(0, 4) + "-01-01" : "",
        overview: "",
        genres: [],
        runtime: null,
        backdrop_path: null,
    };
}

function normalizeOmdbDetails(d) {
    if (!d || d.Response === "False" || !d.imdbID) return null;
    const yearMatch = String(d.Year || "").match(/\d{4}/);
    const runtimeMatch = String(d.Runtime || "").match(/^\d+/);
    const rating = parseFloat(d.imdbRating);
    return {
        id: d.imdbID,
        title: d.Title || "Untitled",
        poster_path: null,
        posterUrl: (d.Poster && d.Poster !== "N/A") ? d.Poster : null,
        backdrop_path: null,
        vote_average: Number.isFinite(rating) ? rating : 0,
        vote_count: 0,
        release_date: yearMatch ? yearMatch[0] + "-01-01" : "",
        overview: (d.Plot && d.Plot !== "N/A") ? d.Plot : "",
        runtime: runtimeMatch ? parseInt(runtimeMatch[0], 10) : null,
        genres: (typeof d.Genre === "string" && d.Genre !== "N/A")
            ? d.Genre.split(",").map((name) => ({ name: name.trim() })).filter((g) => g.name)
            : [],
    };
}

async function omdbGet(params) {
    const key = process.env.OMDB_API_KEY;
    if (!key) return null;
    try {
        const { data } = await axios.get(OMDB_BASE, {
            params: { apikey: key, ...params },
            timeout: 8000,
            validateStatus: (s) => s >= 200 && s < 300,
        });
        return data || null;
    } catch (err) {
        console.log("OMDb error:", err.response?.status || err.message);
        return null;
    }
}

async function searchOmdbMovies(query) {
    const data = await omdbGet({ s: String(query || "").slice(0, 120), type: "movie", page: 1 });
    if (!data || !Array.isArray(data.Search)) return [];
    return data.Search.map(normalizeOmdbItem).filter(Boolean);
}

async function getOmdbDetails(imdbId) {
    const data = await omdbGet({ i: imdbId, plot: "full" });
    return normalizeOmdbDetails(data);
}

// Builds a home row from several OMDb title searches (OMDb has no
// trending endpoint), de-duplicated by IMDb id.
async function getOmdbCollection(terms) {
    const seen = {};
    const out = [];
    for (const term of terms) {
        const items = await searchOmdbMovies(term);
        for (const item of items) {
            if (!seen[item.id]) {
                seen[item.id] = true;
                out.push(item);
            }
        }
        if (out.length >= 20) break;
    }
    return out.slice(0, 20);
}

module.exports = {

    searchMovies,

    getMovieDetails,

    getMovieTrailer,

    getSimilarMovies,

    getTrendingMovies,

    getTopRatedMovies,

    getNowPlayingMovies,

    getIndianMovies,

    getMoviesByGenre,

    // OMDb fallback (see above)
    searchOmdbMovies,
    getOmdbDetails,
    getOmdbCollection,
    normalizeOmdbItem,
    normalizeOmdbDetails

};

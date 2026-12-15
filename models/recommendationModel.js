const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const movieService = require("../services/omdbService");

const Recommendation = {};

Recommendation.getFavoriteGenres = async (userId) => {
    // Get user's watch history to determine favorite genres
    const History = mongoose.model("History");

    const watchHistory = await History.find({ user_id: userId })
        .sort({ watched_at: -1 })
        .limit(20)
        .lean();

    if (watchHistory.length === 0) {
        return [];
    }

    // Count genre occurrences from watched movies
    const genreCount = {};

    for (const entry of watchHistory) {
        try {
            const movie = await movieService.getMovieDetails(entry.movie_id);
            if (movie && movie.genres) {
                movie.genres.forEach(genre => {
                    const genreKey = genre.id.toString() || genre;
                    if (!genreCount[genreKey]) {
                        genreCount[genreKey] = {
                            id: genreKey,
                            name: genre.name,
                            count: 1,
                        };
                    } else {
                        genreCount[genreKey].count += 1;
                    }
                });
            }
        } catch (err) {
            console.log("Error fetching movie details:", err);
        }
    }

    const favorites = Object.values(genreCount)
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

    return favorites;
};

Recommendation.getRecommendations = async (userId) => {
    const favoriteGenres = await Recommendation.getFavoriteGenres(userId);

    if (favoriteGenres.length === 0) {
        return [];
    }

    const genreId = favoriteGenres[0].id;

    // Get movies by genre from TMDB
    const movies = await movieService.getMoviesByGenre(genreId);

    return movies ? movies.slice(0, 12) : [];
};

module.exports = Recommendation;
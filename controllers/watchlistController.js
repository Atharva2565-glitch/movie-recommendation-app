const Watchlist = require("../models/watchlistModel");

// ==============================
// Add Movie
// ==============================

const addMovie = async (req, res) => {

    try {

        const userId = req.user.id;
        const { movie_id, movie_title, poster } = req.body;

        if (!movie_id || !movie_title) {
            return res.status(400).send("Missing movie details.");
        }

        const exists = await Watchlist.findOne({ user_id: userId, movie_id: movie_id });

        if (exists) {
            return res.redirect("/watchlist");
        }

        await Watchlist.create({
            user_id: userId,
            movie_id: String(movie_id),
            movie_title: String(movie_title),
            poster: poster || "",
        });

        return res.redirect("/watchlist");

    } catch (err) {

        console.error(err);
        return res.status(500).send("Failed to add movie.");

    }

};

// ==============================
// Get Watchlist
// ==============================

const getWatchlist = async (req, res) => {

    try {

        const found = await Watchlist.find({ user_id: req.user.id })
            .sort({ created_at: -1 })
            .lean();

        // Views use movie.id (the document id) — lean() has no virtual id.
        const movies = found.map((m) => ({ ...m, id: String(m._id) }));

        return res.render("watchlist", {
            movies,
            user: req.user
        });

    } catch (err) {

        console.error(err);
        return res.status(500).send("Database Error");

    }

};

// ==============================
// Remove Movie
// ==============================

const removeMovie = async (req, res) => {

    try {

        await Watchlist.findOneAndDelete({
            _id: req.params.id,
            user_id: req.user.id,
        });

        return res.redirect("/watchlist");

    } catch (err) {

        console.error(err);
        return res.redirect("/watchlist");

    }

};

module.exports = {
    addMovie,
    getWatchlist,
    removeMovie
};

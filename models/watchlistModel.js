const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const watchlistSchema = new Schema({
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    movie_id: {
        type: String,
        required: true,
    },
    movie_title: {
        type: String,
        required: true,
    },
    poster: {
        type: String,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

const Watchlist = mongoose.model("Watchlist", watchlistSchema);

module.exports = Watchlist;
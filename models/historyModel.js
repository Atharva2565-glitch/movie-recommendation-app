const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const historySchema = new Schema({
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    movie_id: {
        type: String,
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    poster: {
        type: String,
    },
    watched_at: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

const History = mongoose.model("History", historySchema);

// Add movie to history (avoid duplicates)
History.addMovie = async (userId, movie) => {
    const ObjectId = require("mongoose").Types.ObjectId;

    // Check if movie already exists in history for this user
    const existing = await History.findOne({
        user_id: userId,
        movie_id: movie.id,
    });

    if (existing) {
        // Update watched_at timestamp
        existing.watched_at = new Date();
        await existing.save();
        return existing;
    } else {
        // Insert new history record
        const newHistory = new History({
            user_id: userId,
            movie_id: movie.id,
            title: movie.title,
            poster: movie.poster_path,
        });
        await newHistory.save();
        return newHistory;
    }
};

// Get recently watched movies
History.getHistory = async (userId) => {
    return await History.find({ user_id: userId })
        .sort({ watched_at: -1 })
        .limit(20)
        .lean();
};

module.exports = History;
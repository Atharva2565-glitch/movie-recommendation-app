const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ratingSchema = new Schema({
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    movie_id: {
        type: String,
        required: true,
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true, indices: [{ user_id: 1, movie_id: 1 }, { movie_id: 1 }] });

const Rating = mongoose.model("Rating", ratingSchema);

module.exports = Rating;
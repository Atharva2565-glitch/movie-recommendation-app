const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const movieSchema = new Schema({
    id: {
        type: String,
        required: true,
        unique: true,
    },
    title: {
        type: String,
        required: true,
    },
    poster_path: {
        type: String,
    },
    vote_average: {
        type: Number,
        default: 0,
    },
    release_date: {
        type: String,
    },
    overview: {
        type: String,
    },
    genres: [
        {
            id: Number,
            name: String,
        },
    ],
    vote_count: {
        type: Number,
        default: 0,
    },
}, { timestamps: true });

const Movie = mongoose.model("Movie", movieSchema);

module.exports = Movie;
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        // Fail DB-backed queries fast instead of buffering for 10s.
        mongoose.set("bufferCommands", false);
        const conn = await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/movie_recommender", {
            serverSelectionTimeoutMS: 8000,
        });

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        // Do not crash the whole site: public pages and free-movie
        // playback do not need the database. Auth/watchlist/reviews
        // will error until MONGODB_URI points at a reachable cluster.
        console.error(`⚠️ MongoDB unavailable (${error.message}). Continuing WITHOUT database — browsing and free movies work; login/watchlist/reviews need a valid MONGODB_URI.`);
    }
};

module.exports = connectDB;
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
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
    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true,
    },
    review: {
        type: String,
        maxlength: 1000,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

const Review = mongoose.model("Review", reviewSchema);

// Add Review
Review.addReview = async (userId, movieId, movieTitle, rating, review) => {
    const newReview = new Review({
        user_id: userId,
        movie_id: movieId,
        movie_title: movieTitle,
        rating,
        review,
    });
    await newReview.save();
    return newReview;
};

// Get Reviews with User Name
Review.getReviews = async (movieId) => {
    const reviews = await mongoose.model("Review")
        .aggregate([
            {
                $lookup: {
                    from: "users",
                    localField: "user_id",
                    foreignField: "_id",
                    as: "user_details",
                },
            },
            { $unwind: "$user_details" },
            {
                $project: {
                    user_id: 1,
                    movie_id: 1,
                    movie_title: 1,
                    rating: 1,
                    review: 1,
                    fullname: "$user_details.fullname",
                    created_at: 1,
                },
            },
            { $sort: { created_at: -1 } },
        ])
        .lean();

    return reviews;
};

// Get Average Rating
Review.getAverageRating = async (movieId) => {
    const result = await mongoose.model("Review")
        .aggregate([
            { $match: { movie_id: movieId } },
            {
                $group: {
                    _id: "$movie_id",
                    averageRating: { $round: [{ $avg: "$rating" }, 1] },
                    totalReviews: { $sum: 1 },
                },
            },
        ])
        .lean();

    return result.length > 0 ? result[0] : {};
};

module.exports = Review;
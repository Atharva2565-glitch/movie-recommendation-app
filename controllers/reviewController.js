const Review = require("../models/reviewModel");

// ==========================
// Add Review
// ==========================

const addReview = (req, res) => {

    const userId = req.user.id;

    const movie_id = String(req.body.movie_id || "");
    const movie_title = String(req.body.movie_title || "").trim();
    const rating = Number(req.body.rating);
    const review = String(req.body.review || "").trim();

    if (!movie_id || !movie_title || !Number.isInteger(rating) || rating < 1 || rating > 5 || !review || review.length > 1000) {
        return res.status(400).send("Please provide a rating from 1 to 5 and a review up to 1,000 characters.");
    }

    Review.addReview(
        userId,
        movie_id,
        movie_title,
        rating,
        review,
        (err) => {

            if (err) {
                console.log(err);
                return res.status(500).send("Unable to add review.");
            }

            res.redirect("/movie/" + movie_id);

        }
    );

};

// ==========================
// Get Reviews
// ==========================

const getReviews = (req, res) => {

    Review.getReviews(req.params.movieId, (err, reviews) => {

        if (err) {
            console.log(err);
            return res.status(500).send("Database Error");
        }

        res.json(reviews);

    });

};

module.exports = {
    addReview,
    getReviews
};

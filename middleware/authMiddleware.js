const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

// Protects routes that need a logged-in user (sets req.user).
// Uses async/await — Mongoose 8 removed query callbacks, so the old
// findById(id, callback) version threw and redirected everyone to
// /login even with a valid cookie.
const authMiddleware = async (req, res, next) => {

    const token = req.cookies.token;

    if (!token) {
        return res.redirect("/login");
    }

    try {

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.redirect("/login");
        }

        req.user = user;
        res.locals.user = user;

        return next();

    } catch (error) {

        return res.redirect("/login");

    }

};

module.exports = authMiddleware;

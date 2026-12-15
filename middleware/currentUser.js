const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

// Exposes the logged-in user (if any) on res.locals.user for views.
// NOTE: Mongoose 8 removed query callbacks, so this must use
// async/await — the old findById(id, callback) style threw on every
// request and instantly "logged users out" (always redirected/null).
const currentUser = async (req, res, next) => {

    const token = req.cookies.token;

    if (!token) {
        res.locals.user = null;
        return next();
    }

    try {

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        res.locals.user = user || null;

    } catch (error) {

        res.locals.user = null;

    }

    return next();

};

module.exports = currentUser;

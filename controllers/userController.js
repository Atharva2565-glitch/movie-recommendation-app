const User = require("../models/userModel");
const Watchlist = require("../models/watchlistModel");

exports.getProfile = async (req, res) => {

    try {
        const user = await User.findById(req.user.id).lean();

        if (!user) {
            return res.redirect("/login");
        }

        const watchlist = await Watchlist.find({ user_id: req.user.id }).lean();

        res.render("profile", {
            user,
            watchlistCount: watchlist.length

        });

    } catch (err) {

        console.log(err);
        return res.redirect("/login");

    }

};
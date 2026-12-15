const User = require("../models/userModel");
const Watchlist = require("../models/watchlistModel");
const History = require("../models/historyModel");
const bcrypt = require("bcrypt");

// =======================================
// Show Profile
// =======================================

const showProfile = async (req, res) => {

    try {

        const user = req.user;

        const watchlist = await Watchlist.find({ user_id: user.id }).lean();

        const history = await History.find({ user_id: user.id })
            .sort({ watched_at: -1 })
            .limit(20)
            .lean();

        res.render("profile", {

            user,

            watchlistCount: watchlist.length,

            recentlyViewed: history

        });

    } catch (err) {

        console.log(err);

        res.redirect("/");

    }

};

// =======================================
// Edit Profile Page
// =======================================

const showEditProfile = (req, res) => {

    res.render("edit-profile", {

        user: req.user

    });

};

// =======================================
// Update Profile
// =======================================

const updateProfile = async (req, res) => {

    try {

        const { fullname, email, password } = req.body;

        // Update name and email
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,

            {
                fullname,
                email
            },

            { new: true, runValidators: true }
        );

        // Update password only if entered
        if (password && password.trim() !== "") {

            const hashedPassword = await bcrypt.hash(password, 10);

            await User.updateOne(
                { _id: req.user.id },

                { password: hashedPassword }
            );

        }

        return res.redirect("/profile");

    } catch (err) {

        console.log(err);

        res.redirect("/profile");

    }

};

// =======================================
// Export
// =======================================

module.exports = {

    showProfile,

    showEditProfile,

    updateProfile

};
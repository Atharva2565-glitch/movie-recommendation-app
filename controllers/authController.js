const User = require("../models/userModel");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

// ================= Register =================

exports.register = async (req, res) => {

    try {

        const fullname = String(req.body.fullname || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const password = String(req.body.password || "");

        if (!fullname || !email || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Enter your name, a valid email, and a password of at least 8 characters."
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: email }).lean();

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        const hash = await bcrypt.hash(password, 10);

        const newUser = new User({
            fullname,
            email,
            password: hash
        });

        await newUser.save();

        res.json({
            success: true,
            message: "Registration Successful"

        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Server Error"
        });

    }

};

// ================= Login =================

exports.login = async (req, res) => {

    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Enter your email and password."
        });
    }

    const user = await User.findOne({ email: email }).lean();

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "User not found"
        });
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
        return res.status(401).json({
            success: false,
            message: "Wrong Password"
        });
    }

    const token = jwt.sign(
        {
            id: user._id,
            fullname: user.fullname,
            email: user.email
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1d"
        }
    );

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000
    });

    return res.json({
        success: true,
        message: "Login Successful"

    });

};

// ================= Logout =================

exports.logout = (req, res) => {

    res.clearCookie("token");

    res.redirect("/login");

};
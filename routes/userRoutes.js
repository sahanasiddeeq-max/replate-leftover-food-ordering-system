const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const db = require("../db");
const { verifyToken, userOnly } = require("../middleware/authMiddleware");

// USER REGISTER
router.post("/register", (req, res) => {

    console.log("Register request body:", req.body);

    // Prevent crash if body missing
    if (!req.body) {
        return res.status(400).json({ message: "Request body missing" });
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email and password required" });
    }

    const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";

    bcrypt.hash(password, 10, (err, hash) => {
        if (err) return res.status(500).json({ message: "Error hashing password" });

        db.query(sql, [name, email, hash], (err, result) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ message: "Database error or user already exists" });
            }

            res.json({ message: "User registered successfully" });
        });
    });

});


// USER LOGIN
router.post("/login", (req, res) => {

    console.log("Login request body:", req.body);

    if (!req.body) {
        return res.status(400).json({ message: "Request body missing" });
    }

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password required" });
    }

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email], (err, result) => {

        if (err) {
            console.log(err);
            return res.status(500).json({ message: "Database error" });
        }

        if (result.length > 0) {
            const user = result[0];

            // Verify password
            bcrypt.compare(password, user.password, (err, isMatch) => {
                if (err) return res.status(500).json({ message: "Error verifying password" });

                if (!isMatch) {
                    return res.status(401).json({ message: "Invalid credentials" });
                }

                // Generate JWT token
                const token = jwt.sign(
                    {
                        id: user.id,
                        email: user.email,
                        role: "user",
                        permissions: ["order_food", "view_orders"]
                    },
                    process.env.JWT_SECRET || "your_secret_key",
                    { expiresIn: "7d" }
                );

                res.json({
                    message: "Login successful",
                    user: user,
                    token: token,
                    role: "user",
                    permissions: ["order_food", "view_orders"]
                });
            });
        } else {
            res.status(401).json({ message: "Invalid credentials" });
        }
    });
});

// Get User Profile (Protected)
router.get("/profile", verifyToken, userOnly, (req, res) => {
    const userId = req.user.id;

    const sql = "SELECT id, name, email FROM users WHERE id = ?";

    db.query(sql, [userId], (err, result) => {
        if (err) {
            console.log(err);
            return res.status(500).json({ message: "Database error" });
        }

        if (result.length > 0) {
            res.json({ message: "Profile retrieved", user: result[0] });
        } else {
            res.status(404).json({ message: "User not found" });
        }
    });
});

module.exports = router;
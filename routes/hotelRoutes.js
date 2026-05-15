const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const db = require("../db");
const { verifyToken, hotelOnly } = require("../middleware/authMiddleware");

// Register Hotel
router.post("/register", (req, res) => {

  console.log("Hotel register body:", req.body);

  if (!req.body || !req.body.hotel_name || !req.body.email || !req.body.password) {
    return res.status(400).json({ message: "Required fields missing" });
  }

  const { hotel_name, owner_name, email, password, address } = req.body;

  const sql = `
        INSERT INTO hotels (hotel_name, owner_name, email, password, address)
        VALUES (?, ?, ?, ?, ?)
    `;

  db.query(sql, [hotel_name, owner_name, email, password, address], (err) => {
    if (err) return res.status(400).json({ message: "Hotel already exists" });

    res.json({ message: "Hotel registered successfully" });
  });
});
// Login Hotel
router.post("/login", (req, res) => {

  console.log("Received body:", req.body);

  // Prevent crash if body is missing
  if (!req.body || !req.body.email || !req.body.password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  const { email, password } = req.body;

  const sql = "SELECT * FROM hotels WHERE email = ?";

  db.query(sql, [email], (err, result) => {
    if (err) return res.status(500).json({ message: "Server error" });

    if (result.length > 0) {
      const hotel = result[0];

      if (hotel.status !== 'approved') {
        return res.status(403).json({ message: "Your hotel account is pending approval or has been rejected by the admin." });
      }

      // Verify password
      bcrypt.compare(password, hotel.password, (err, isMatch) => {
        if (err) return res.status(500).json({ message: "Error verifying password" });

        if (!isMatch) {
          return res.status(401).json({ message: "Invalid credentials" });
        }

        // Generate JWT token for hotel
        const token = jwt.sign(
          {
            id: hotel.id,
            email: hotel.email,
            role: "hotel",
            permissions: ["add_food", "manage_food", "view_orders"]
          },
          process.env.JWT_SECRET || "your_secret_key",
          { expiresIn: "7d" }
        );

        res.json({
          message: "Login successful",
          hotel: hotel,
          token: token,
          role: "hotel",
          permissions: ["add_food", "manage_food", "view_orders"]
        });
      });
    } else {
      res.status(401).json({ message: "Invalid credentials" });
    }
  });
});
router.get("/", (req, res) => {

  const sql = "SELECT * FROM hotels";

  db.query(sql, (err, result) => {

    if (err) {
      return res.status(500).json(err);
    }

    res.json(result);

  });

});

module.exports = router;
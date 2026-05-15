const express = require("express");
const router = express.Router();
const db = require("../db");
const { verifyToken, hotelOnly } = require("../middleware/authMiddleware");


// -----------------------------
// Add Food Item (Hotel Admin Only)
// -----------------------------
router.post("/add", verifyToken, hotelOnly, (req, res) => {

  const { hotel_id, food_name, original_price, discounted_price, quantity } = req.body;

  // Verify hotel can only add food for their own hotel
  if (req.user.id !== parseInt(hotel_id)) {
    return res.status(403).json({ message: "Can only add food to your own hotel" });
  }

  // Check if food already exists
  const checkSql = `SELECT * FROM food_items WHERE hotel_id = ? AND food_name = ?`;

  db.query(checkSql, [hotel_id, food_name], (err, result) => {
    if (err) return res.status(500).json(err);

    // Food already exists → increase quantity
    if (result.length > 0) {
      const updateSql = `
        UPDATE food_items
        SET quantity = quantity + ?
        WHERE hotel_id = ? AND food_name = ?
      `;

      db.query(updateSql, [quantity, hotel_id, food_name], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Food quantity updated" });
      });
    }
    // Food not exists → insert new row
    else {
      const insertSql = `
        INSERT INTO food_items
        (hotel_id, food_name, original_price, discounted_price, quantity, available)
        VALUES (?, ?, ?, ?, ?, 1)
      `;

      db.query(insertSql,
        [hotel_id, food_name, original_price, discounted_price, quantity],
        (err, result) => {
          if (err) return res.status(500).json(err);
          res.json({ message: "Food added successfully" });
        });
    }
  });

});



// -----------------------------
// Get All Food Items
// --------------------------
router.get("/", (req, res) => {

  const sql = `
SELECT 
food_items.id,
food_items.food_name,
food_items.original_price,
food_items.discounted_price,
food_items.quantity,
food_items.available,
hotels.hotel_name

FROM food_items

JOIN hotels 
ON food_items.hotel_id = hotels.id
`;

  db.query(sql, (err, result) => {

    if (err) return res.status(500).json(err);

    res.json(result);

  });

});

// -----------------------------
// Update Quantity (Hotel Admin Only)
// -----------------------------
router.put("/update-quantity", verifyToken, hotelOnly, (req, res) => {

  const { food_id, quantity } = req.body;

  if (!food_id || quantity === undefined) {
    return res.status(400).json({ message: "Food ID and quantity required" });
  }

  const sql = `
    UPDATE food_items
    SET quantity = ?
    WHERE id = ?
    `;

  db.query(sql, [quantity, food_id], (err, result) => {

    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Error updating quantity" });
    }

    res.json({ message: "Quantity updated successfully" });

  });

});


// -----------------------------
// Close Food Item / Out of stock (Hotel Admin Only)
// -----------------------------
router.put("/close/:id", verifyToken, hotelOnly, (req, res) => {

  const food_id = req.params.id;

  const sql = `
    UPDATE food_items
    SET available = false
    WHERE id = ?
    `;

  db.query(sql, [food_id], (err, result) => {

    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Error closing item" });
    }

    res.json({ message: "Food item closed" });

  });

});

// Get food items by hotel
router.get("/hotel/:id", (req, res) => {

  const hotelId = req.params.id;

  db.query(
    "SELECT * FROM food_items WHERE hotel_id=?",
    [hotelId],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    });

});

module.exports = router;
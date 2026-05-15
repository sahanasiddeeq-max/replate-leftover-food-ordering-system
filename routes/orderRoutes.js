const express = require("express");
const router = express.Router();
const db = require("../db");
const { verifyToken, userOnly, hotelOnly } = require("../middleware/authMiddleware");
console.log("Order routes loaded");

// PLACE ORDER (User Only)
router.post("/place", verifyToken, userOnly, (req, res) => {

  console.log("Received order:", req.body);

  const { user_id, food_id, quantity, status } = req.body;

  if (!user_id || !food_id || !quantity) {
    return res.status(400).json({ message: "Missing fields" });
  }

  const orderStatus = (status === "Paid") ? "Paid" : "Placed";

  // Verify user can only order for themselves
  if (req.user.id !== parseInt(user_id)) {
    return res.status(403).json({ message: "Can only place orders for yourself" });
  }

  // Check available quantity
  const checkFood = "SELECT quantity FROM food_items WHERE id=?";

  db.query(checkFood, [food_id], (err, result) => {

    if (err) return res.status(500).json(err);

    if (result.length === 0) {
      return res.status(404).json({ message: "Food not found" });
    }

    const available = result[0].quantity;

    if (available < quantity) {
      return res.status(400).json({ message: "Not enough quantity available" });
    }

    // Insert order
    const insertOrder = "INSERT INTO orders (user_id, food_id, quantity, status) VALUES (?, ?, ?, ?)";

    db.query(insertOrder, [user_id, food_id, quantity, orderStatus], (err, orderResult) => {

      if (err) return res.status(500).json(err);

      // Reduce food quantity
      const updateFood = "UPDATE food_items SET quantity = quantity - ? WHERE id = ?";

      db.query(updateFood, [quantity, food_id], (err2) => {

        if (err2) return res.status(500).json(err2);

        res.json({
          message: "Order placed successfully",
          order_id: orderResult.insertId
        });

      });

    });

  });

});

// Get User's Orders (User Only)
router.get("/user/:id", verifyToken, userOnly, (req, res) => {

  const userId = req.params.id;

  // Verify user can only see their own orders
  if (req.user.id !== parseInt(userId)) {
    return res.status(403).json({ message: "Cannot view other users' orders" });
  }

  const sql = `
SELECT 
orders.id,
food_items.food_name,
hotels.hotel_name,
orders.quantity,
orders.status
FROM orders
JOIN food_items ON orders.food_id = food_items.id
JOIN hotels ON food_items.hotel_id = hotels.id
WHERE orders.user_id = ?
ORDER BY orders.id DESC
`;

  db.query(sql, [userId], (err, result) => {

    if (err) return res.status(500).json(err);

    res.json(result);

  });

});

// Get Hotel Orders (Hotel Only)
router.get("/hotel/:hotel_id", verifyToken, hotelOnly, (req, res) => {

  const hotel_id = req.params.hotel_id;

  // Verify hotel can only see their own orders
  if (req.user.id !== parseInt(hotel_id)) {
    return res.status(403).json({ message: "Cannot view other hotels' orders" });
  }

  const sql = `
SELECT orders.id, 
       food_items.food_name, 
       users.name AS user,
       users.email,
       orders.quantity, 
       orders.status
FROM orders
JOIN food_items ON orders.food_id = food_items.id
JOIN users ON orders.user_id = users.id
WHERE food_items.hotel_id = ?
`;

  db.query(sql, [hotel_id], (err, result) => {

    if (err) return res.status(500).json(err);

    res.json(result);

  });

});

// Test endpoint
router.get("/test", (req, res) => {
  res.send("Orders route working");
});

// UPDATE ORDER STATUS (Hotel or Admin)
router.put("/status/:id", verifyToken, async (req, res) => {

    const orderId = req.params.id;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const allowedStatuses = ['Placed', 'Paid', 'Preparing', 'Ready', 'Delivered', 'Cancelled', 'Picked Up', 'Expired'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    try {
        // Fetch current order to check status and get food_id/quantity
        const [orderResult] = await db.promise().query("SELECT food_id, quantity, status FROM orders WHERE id = ?", [orderId]);
        
        if (orderResult.length === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        const order = orderResult[0];

        // If status is changing to Cancelled and it wasn't already Cancelled/Expired
        if (status === 'Cancelled' && !['Cancelled', 'Expired'].includes(order.status)) {
            await db.promise().query("UPDATE food_items SET quantity = quantity + ? WHERE id = ?", [order.quantity, order.food_id]);
        }

        const sql = "UPDATE orders SET status = ? WHERE id = ?";
        await db.promise().query(sql, [status, orderId]);

        res.json({ message: "Order status updated successfully" });
    } catch (error) {
        console.error("Error updating order status:", error);
        res.status(500).json({ message: "Error updating order status" });
    }
});

// RATE ORDER (User Only)
router.post("/:id/rate", verifyToken, userOnly, async (req, res) => {
    const orderId = req.params.id;
    const { rating, comment } = req.body;
    const userId = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ message: "Invalid rating. Must be 1-5." });
    }

    try {
        // 1. Verify order exists, belongs to user, and is eligible for rating (Picked Up or Delivered)
        const [orderResult] = await db.promise().query(
            `SELECT orders.id, food_items.hotel_id, orders.status 
             FROM orders 
             JOIN food_items ON orders.food_id = food_items.id 
             WHERE orders.id = ? AND orders.user_id = ?`,
            [orderId, userId]
        );

        if (orderResult.length === 0) {
            return res.status(404).json({ message: "Order not found or not yours" });
        }

        const order = orderResult[0];
        if (!['Picked Up', 'Delivered'].includes(order.status)) {
            return res.status(400).json({ message: "You can only rate orders that have been picked up or delivered" });
        }

        // 2. Check if already rated
        const [prevReview] = await db.promise().query("SELECT id FROM reviews WHERE order_id = ?", [orderId]);
        if (prevReview.length > 0) {
            return res.status(400).json({ message: "You have already rated this order" });
        }

        // 3. Insert review
        await db.promise().query(
            "INSERT INTO reviews (hotel_id, user_id, order_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
            [order.hotel_id, userId, orderId, rating, comment || ""]
        );

        // 4. Calculate NEW average rating for the hotel
        const [avgResult] = await db.promise().query(
            "SELECT AVG(rating) as avg_rating FROM reviews WHERE hotel_id = ?",
            [order.hotel_id]
        );

        const newAvg = avgResult[0].avg_rating || 0;

        // 5. Update hotel table with new simplified rating
        await db.promise().query(
            "UPDATE hotels SET rating = ? WHERE id = ?",
            [newAvg, order.hotel_id]
        );

        res.json({ message: "Rating submitted successfully", average: newAvg });
    } catch (error) {
        console.error("Error rating order:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

module.exports = router;

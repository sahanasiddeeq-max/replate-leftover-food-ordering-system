const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const db = require("../db");
const { verifyToken, adminOnly } = require("../middleware/authMiddleware");

// Unified login endpoint for admins and hotel admins
router.post("/login", async (req, res) => {
    console.log("Unified auth login request:", req.body);

    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({ message: "Email, password, and role required" });
    }

    if (!["admin", "hotel"].includes(role)) {
        return res.status(400).json({ message: "Invalid role. Must be 'admin' or 'hotel'" });
    }

    try {
        let sql, table, jwtRole, permissions;

        if (role === "admin") {
            sql = "SELECT * FROM admins WHERE email = ?";
            table = "admins";
            jwtRole = "admin";
            permissions = ["all"];
        } else if (role === "hotel") {
            sql = "SELECT * FROM hotels WHERE email = ?";
            table = "hotels";
            jwtRole = "hotel";
            permissions = ["hotel"];
        }

        const [result] = await db.promise().query(sql, [email]);

        if (result.length > 0) {
            const user = result[0];

            // For hotels and admins, passwords should always be hashed
            let isValidPassword = false;

            if (user.password && user.password.startsWith('$2b$')) {
                isValidPassword = await bcrypt.compare(password, user.password);
            } else {
                // If the user's password isn't hashed in the DB, log this error
                console.error(`Password for user ${email} is not hashed in the database.`);
                isValidPassword = false; // Prevent plain-text logins
            }

            if (isValidPassword) {
                const token = jwt.sign(
                    {
                        id: user.id,
                        email: user.email,
                        name: user.name || user.hotel_name,
                        role: jwtRole,
                        permissions: permissions
                    },
                    process.env.JWT_SECRET || "your_secret_key",
                    { expiresIn: "7d" }
                );

                res.json({
                    message: "Login successful",
                    user: {
                        id: user.id,
                        name: user.name || user.hotel_name,
                        email: user.email
                    },
                    token: token,
                    role: jwtRole,
                    permissions: permissions
                });
            } else {
                res.status(401).json({ message: "Invalid credentials" });
            }
        } else {
            res.status(401).json({ message: "Invalid credentials" });
        }
    } catch (error) {
        console.error("Unified auth login error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// Get All Orders (Admin Only)
router.get("/orders", verifyToken, adminOnly, (req, res) => {

    const { date } = req.query;
    let sql = `
SELECT 
orders.id,
users.name AS user,
hotels.hotel_name AS hotel,
food_items.food_name,
orders.quantity,
orders.status,
orders.created_at
FROM orders
JOIN users ON orders.user_id = users.id
JOIN food_items ON orders.food_id = food_items.id
JOIN hotels ON food_items.hotel_id = hotels.id
`;

    let params = [];
    if (date) {
        sql += ` WHERE DATE(orders.created_at) = ? `;
        params.push(date);
    }

    sql += ` ORDER BY orders.id DESC `;

    db.query(sql, params, (err, result) => {
        if (err) {
            console.log("Error fetching orders:", err);
            return res.status(500).json({ message: "Error fetching orders" });
        }
        res.json(result);
    });
});

// GET Dashboards Stats (Admin Only)
router.get("/dashboard-stats", verifyToken, adminOnly, async (req, res) => {
    try {
        const { date } = req.query;
        let todayQuery = "SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURDATE()";
        let todayParams = [];

        if (date) {
            todayQuery = "SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = ?";
            todayParams = [date];
        }

        const [totalFood] = await db.promise().query("SELECT COUNT(*) as count FROM food_items");
        const [totalOrders] = await db.promise().query("SELECT COUNT(*) as count FROM orders");
        const [todayOrders] = await db.promise().query(todayQuery, todayParams);

        const [dateWiseOrders] = await db.promise().query(`
            SELECT DATE(created_at) as date, COUNT(*) as count 
            FROM orders 
            WHERE (status = 'Delivered' OR status = 'Picked Up') AND DATE(created_at) < CURDATE()
            GROUP BY DATE(created_at) 
            ORDER BY date DESC 
            LIMIT 7
        `);

        res.json({
            foodCount: totalFood[0].count,
            orderCount: totalOrders[0].count,
            todayCount: todayOrders[0].count,
            history: dateWiseOrders
        });
    } catch (error) {
        console.error("Error fetching stats:", error);
        res.status(500).json({ message: "Error fetching metrics" });
    }
});

// Manage Hotels (Admin Only)
router.get("/hotels", verifyToken, adminOnly, async (req, res) => {
    const sql = `
        SELECT hotels.id, hotels.hotel_name, hotels.owner_name, hotels.email, hotels.address, 
               hotels.status, hotels.rating,
               COUNT(orders.id) as total_orders
        FROM hotels
        LEFT JOIN food_items ON hotels.id = food_items.hotel_id
        LEFT JOIN orders ON food_items.id = orders.food_id
        GROUP BY hotels.id
    `;
    try {
        const [hotels] = await db.promise().query(sql);
        res.json(hotels);
    } catch (error) {
        res.status(500).json({ message: "Error fetching hotels" });
    }
});

router.patch("/hotels/:id/status", verifyToken, adminOnly, (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
    }
    db.query("UPDATE hotels SET status = ? WHERE id = ?", [status, id], (err) => {
        if (err) return res.status(500).json({ message: "Update failed" });
        res.json({ message: `Hotel ${status} successfully` });
    });
});

// Manage Users (Admin Only)
router.get("/users", verifyToken, adminOnly, async (req, res) => {
    const sql = `
        SELECT users.id, users.name, users.email, COUNT(orders.id) as total_orders
        FROM users
        LEFT JOIN orders ON users.id = orders.user_id
        GROUP BY users.id
    `;
    try {
        const [users] = await db.promise().query(sql);
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: "Error fetching users" });
    }
});

router.delete("/users/:id", verifyToken, adminOnly, (req, res) => {
    db.query("DELETE FROM users WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ message: "Delete failed" });
        res.json({ message: "User deleted successfully" });
    });
});

// Update Order Status (Admin Only)
router.patch("/orders/:id", verifyToken, adminOnly, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ message: "Status required" });
    }

    try {
        // Fetch current order to check status and get food_id/quantity
        const [orderResult] = await db.promise().query("SELECT food_id, quantity, status FROM orders WHERE id = ?", [id]);

        if (orderResult.length === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        const order = orderResult[0];

        // If status is changing to Cancelled and it wasn't already Cancelled/Expired
        if (status === 'Cancelled' && !['Cancelled', 'Expired'].includes(order.status)) {
            await db.promise().query("UPDATE food_items SET quantity = quantity + ? WHERE id = ?", [order.quantity, order.food_id]);
        }
        // If status is changing FROM Cancelled to something else (e.g. Placed again), we might need to decrement, 
        // but usually cancellation is terminal or handled manually. Restoring for 'Cancelled' is the primary request.

        const sql = "UPDATE orders SET status = ? WHERE id = ?";
        await db.promise().query(sql, [status, id]);

        res.json({ message: "Order status updated successfully" });
    } catch (error) {
        console.error("Error updating order:", error);
        res.status(500).json({ message: "Error updating order" });
    }
});

// Bulk Delete Completed Orders (Admin Only)
router.delete("/orders-bulk/completed", verifyToken, adminOnly, (req, res) => {
    const { date } = req.query;
    let sql = "DELETE FROM orders WHERE status IN ('Delivered', 'Picked Up', 'Expired', 'Cancelled')";
    let params = [];

    if (date) {
        sql += " AND DATE(created_at) = ?";
        params.push(date);
    }

    db.query(sql, params, (err, result) => {
        if (err) {
            console.log("Error bulk deleting orders:", err);
            return res.status(500).json({ message: "Error bulk deleting orders" });
        }
        res.json({ message: `${result.affectedRows} completed orders deleted successfully` });
    });
});

// Delete Order (Admin Only)
router.delete("/orders/:id", verifyToken, adminOnly, (req, res) => {
    const { id } = req.params;

    const sql = "DELETE FROM orders WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            console.log("Error deleting order:", err);
            return res.status(500).json({ message: "Error deleting order" });
        }

        res.json({ message: "Order deleted successfully" });
    });
});

module.exports = router;
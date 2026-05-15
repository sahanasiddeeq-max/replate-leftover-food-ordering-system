const mysql = require("mysql2");
require("dotenv").config();

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "replate_db",
});

async function migrate() {
    try {
        console.log("🔄 Starting migration: Creating reviews table...");
        
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS reviews (
                id INT AUTO_INCREMENT PRIMARY KEY,
                hotel_id INT NOT NULL,
                user_id INT NOT NULL,
                order_id INT NOT NULL,
                rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
                comment TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_order_rating (order_id),
                FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
            )
        `);
        
        console.log("✅ reviews table created or already exists.");
        
        // Ensure rating column in hotels is a FLOAT or DECIMAL for precision
        await db.promise().query(`
            ALTER TABLE hotels MODIFY COLUMN rating DECIMAL(3,2) DEFAULT 0.00
        `);
        console.log("✅ hotels.rating column updated to DECIMAL(3,2)");

        console.log("🎉 Migration successful!");
    } catch (err) {
        console.error("❌ Migration failed:", err);
    } finally {
        db.end();
    }
}

migrate();

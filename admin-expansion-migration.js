const mysql = require("mysql2");
require("dotenv").config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "replate_db",
});

db.connect(async (err) => {
    if (err) {
        console.error("Database connection failed:", err);
        process.exit(1);
        }
    console.log("✅ Connected to database");

    try {
        // Safer way to add columns
        const addColumnIfMissing = async (table, column, definition) => {
            const [rows] = await db.promise().query(`SHOW COLUMNS FROM ${table} LIKE '${column}'`);
            if (rows.length === 0) {
                await db.promise().query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
                console.log(`✅ Added ${column} to ${table}`);
            } else {
                console.log(`ℹ️  ${column} already exists in ${table}`);
            }
        };

        await addColumnIfMissing('orders', 'created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
        await addColumnIfMissing('hotels', 'status', "ENUM('pending', 'approved', 'rejected') DEFAULT 'pending'");
        await addColumnIfMissing('hotels', 'rating', 'DECIMAL(3,2) DEFAULT 0.00');

        console.log("🎉 Migrations completed!");
    } catch (error) {
        console.error("❌ Migration error:", error);
    } finally {
        db.end();
    }
});

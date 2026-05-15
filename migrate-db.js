const mysql = require("mysql2");
require("dotenv").config();

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "replate_db",
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error("Database connection failed:", err);
        process.exit(1);
    } else {
        console.log("✅ Connected to database");
    }
});

// Run database migrations
async function runMigrations() {
    try {
        console.log("🔄 Running database migrations...");

        // Check if name column exists in admins table
        const checkColumnSql = `
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'admins' AND COLUMN_NAME = 'name'
    `;

        const [columnResult] = await db.promise().query(checkColumnSql, [process.env.DB_NAME || 'replate_db']);

        if (columnResult.length === 0) {
            // Add name column to admins table
            const alterAdminsSql = `
        ALTER TABLE admins
        ADD COLUMN name VARCHAR(255) NOT NULL DEFAULT 'Administrator' AFTER id
      `;

            await db.promise().query(alterAdminsSql);
            console.log("✅ Added name column to admins table");
        } else {
            console.log("ℹ️  Name column already exists in admins table");
        }

        // Update existing admin records to have a default name if they don't have one
        const updateAdminsSql = `
      UPDATE admins
      SET name = 'System Administrator'
      WHERE name IS NULL OR name = '' OR name = 'Administrator'
    `;

        const [updateResult] = await db.promise().query(updateAdminsSql);
        console.log(`✅ Updated ${updateResult.affectedRows} admin records with default name`);

        console.log("🎉 All migrations completed successfully!");

    } catch (error) {
        console.error("❌ Error running migrations:", error);
    } finally {
        db.end();
    }
}

// Run the migrations
runMigrations();
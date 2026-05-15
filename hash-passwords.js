const mysql = require("mysql2");
const bcrypt = require("bcrypt");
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

// Hash existing plain text passwords
async function hashExistingPasswords() {
    try {
        console.log("🔄 Checking for plain text passwords...");

        // Get all admin users
        const selectSql = "SELECT id, name, email, password FROM admins";
        const [admins] = await db.promise().query(selectSql);

        console.log(`Found ${admins.length} admin users`);

        let updatedCount = 0;

        for (const admin of admins) {
            // Check if password is already hashed (bcrypt hashes start with $2b$)
            if (!admin.password.startsWith('$2b$')) {
                console.log(`🔐 Hashing password for admin: ${admin.email}`);

                // Hash the plain text password
                const saltRounds = 10;
                const hashedPassword = await bcrypt.hash(admin.password, saltRounds);

                // Update the password in database
                const updateSql = "UPDATE admins SET password = ? WHERE id = ?";
                await db.promise().query(updateSql, [hashedPassword, admin.id]);

                updatedCount++;
                console.log(`✅ Updated password for admin: ${admin.email}`);
            } else {
                console.log(`ℹ️  Password already hashed for admin: ${admin.email}`);
            }
        }

        console.log(`🎉 Password hashing completed! Updated ${updatedCount} admin passwords.`);

    } catch (error) {
        console.error("❌ Error hashing passwords:", error);
    } finally {
        db.end();
    }
}

// Run the password hashing
hashExistingPasswords();
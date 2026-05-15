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

// Seed admin user
async function seedAdmin() {
    const adminName = "System Administrator";
    const adminEmail = "admin@replate.com";
    const adminPassword = "admin123"; // Plain password to be hashed

    try {
        // Hash the password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(adminPassword, saltRounds);

        // Check if admin already exists
        const checkSql = "SELECT * FROM admins WHERE email = ?";
        const [existingAdmin] = await db.promise().query(checkSql, [adminEmail]);

        if (existingAdmin.length > 0) {
            console.log("⚠️  Admin user already exists!");
            console.log("Name:", existingAdmin[0].name);
            console.log("Email:", adminEmail);
            console.log("Password: admin123 (use this to login)");
            return;
        }

        // Insert new admin user
        const insertSql = "INSERT INTO admins (name, email, password) VALUES (?, ?, ?)";
        const [result] = await db.promise().query(insertSql, [adminName, adminEmail, hashedPassword]);

        console.log("✅ Admin user created successfully!");
        console.log("Name:", adminName);
        console.log("Email:", adminEmail);
        console.log("Password: admin123 (hashed and stored securely)");
        console.log("ID:", result.insertId);

    } catch (error) {
        console.error("❌ Error seeding admin user:", error);
    } finally {
        db.end();
    }
}

// Run the seed function
seedAdmin();
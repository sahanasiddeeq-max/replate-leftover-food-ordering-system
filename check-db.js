const mysql = require("mysql2");
require("dotenv").config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "replate_db",
});

async function check() {
    try {
        const [tables] = await db.promise().query("SHOW TABLES");
        console.log("Tables:", tables);
        
        const [columns] = await db.promise().query("DESCRIBE reviews");
        console.log("Reviews columns:", columns);
        
        const [hotelCols] = await db.promise().query("DESCRIBE hotels");
        console.log("Hotels columns:", hotelCols);
    } catch (err) {
        console.error("Check failed:", err);
    } finally {
        db.end();
    }
}

check();

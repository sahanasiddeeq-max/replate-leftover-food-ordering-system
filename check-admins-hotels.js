const db = require("./db");

async function checkTables() {
    try {
        const [admins] = await db.promise().query("SELECT id, email, password FROM admins");
        console.log("Admins:");
        admins.forEach(a => {
            console.log(`- ${a.id}: ${a.email} (${a.password.startsWith("$2b$") ? "HASHED" : "PLAIN TEXT"})`);
        });

        const [hotels] = await db.promise().query("SELECT id, email, password FROM hotels");
        console.log("Hotels:");
        hotels.forEach(h => {
             console.log(`- ${h.id}: ${h.email} (${h.password ? (h.password.startsWith("$2b$") ? "HASHED" : "PLAIN TEXT") : "NULL"})`);
        });

        process.exit(0);
    } catch (err) {
        console.error("Error:", err);
        process.exit(1);
    }
}

checkTables();

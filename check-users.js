const db = require("./db");
db.query("SELECT id, name, email FROM users", (err, result) => {
    if (err) {
        console.error("Error fetching users:", err);
        process.exit(1);
    }
    console.log("Users in database:", JSON.stringify(result, null, 2));
    process.exit(0);
});

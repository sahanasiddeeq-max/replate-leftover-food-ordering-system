const db = require("./db");

const fs = require('fs');

async function testDelete() {
    try {
        console.log("Before delete:");
        const [before] = await db.promise().query("SELECT status, COUNT(*) as count FROM orders GROUP BY status");
        console.log(JSON.stringify(before, null, 2));

        // Use the db connection to simulate the delete query
        const sql = "DELETE FROM orders WHERE status IN ('Delivered', 'Picked Up', 'Expired', 'Cancelled')";
        const [result] = await db.promise().query(sql);
        
        console.log(`Deleted ${result.affectedRows} orders`);

        console.log("After delete:");
        const [after] = await db.promise().query("SELECT status, COUNT(*) as count FROM orders GROUP BY status");
        console.log(JSON.stringify(after, null, 2));
        
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

testDelete();

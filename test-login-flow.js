const bcrypt = require("bcrypt");
const db = require("./db");
const jwt = require("jsonwebtoken");

const email = "mayookha@gmail.com";
// We don't know the password, but we can try common ones if we want,
// or we can just verify the hashing logic with a new user.

async function testLogin(email, password) {
    console.log(`Testing login for ${email}...`);
    const sql = "SELECT * FROM users WHERE email = ?";
    db.query(sql, [email], (err, result) => {
        if (err) {
            console.error("DB Error:", err);
            process.exit(1);
        }
        if (result.length === 0) {
            console.log("User not found");
            process.exit(0);
        }
        const user = result[0];
        console.log("User found, comparing password...");
        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err) {
                console.error("Bcrypt Error:", err);
                process.exit(1);
            }
            if (isMatch) {
                console.log("Password match!");
                const token = jwt.sign({ id: user.id }, "your_secret_key");
                console.log("Generated token:", token);
            } else {
                console.log("Password mismatch");
            }
            process.exit(0);
        });
    });
}

// Since we don't know the password, let's create a temporary user and test with that.
async function testFullFlow() {
    const testEmail = "test_" + Date.now() + "@example.com";
    const testPass = "password123";
    const name = "Test User";

    console.log(`Registering ${testEmail}...`);
    const hash = await bcrypt.hash(testPass, 10);
    db.query("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", [name, testEmail, hash], (err, result) => {
        if (err) {
            console.error("Registration Error:", err);
            process.exit(1);
        }
        console.log("User registered. Now logging in...");
        testLogin(testEmail, testPass);
    });
}

testFullFlow();

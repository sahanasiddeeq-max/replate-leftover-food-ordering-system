const jwt = require("jsonwebtoken");

// Verify Token Middleware
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
        return res.status(401).json({ message: "No token provided" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "your_secret_key");
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ message: "Invalid token" });
    }
};

// Admin Only Middleware
const adminOnly = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
    }
    next();
};

// Hotel Only Middleware
const hotelOnly = (req, res, next) => {
    if (!req.user || req.user.role !== "hotel") {
        return res.status(403).json({ message: "Hotel access required" });
    }
    next();
};

// User Only Middleware
const userOnly = (req, res, next) => {
    if (!req.user || req.user.role !== "user") {
        return res.status(403).json({ message: "User access required" });
    }
    next();
};

module.exports = {
    verifyToken,
    adminOnly,
    hotelOnly,
    userOnly,
};

const express = require("express");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Serve frontend static files (logo, css, js, etc.)
app.use(express.static(path.join(__dirname, "frontend")));

// Import Routes
const adminRoutes = require("./routes/adminRoutes");
const userRoutes = require("./routes/userRoutes");
const hotelRoutes = require("./routes/hotelRoutes");
const foodRoutes = require("./routes/foodRoutes");
const orderRoutes = require("./routes/orderRoutes");

// Route Mapping
app.use("/api/admin", adminRoutes);
app.use("/api/auth", adminRoutes); // Unified auth endpoint for admins and hotel admins
app.use("/api/users", userRoutes);
app.use("/api/hotels", hotelRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/orders", orderRoutes);

// Default Route - serve frontend
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "replate1.html"));
});

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
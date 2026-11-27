const cleanupExpiredFiles = require("./database/cleanup");
require("dotenv").config();

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const fileRoutes = require("./routes/fileRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// Limit repeated API requests
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        error: "Too many requests. Please try again later."
    }
});

// Apply request limit to API routes
app.use("/api", apiLimiter);

// Request parsing
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

// Serve frontend
app.use(express.static(path.join(__dirname, "public")));

// File routes
app.use("/api/files", fileRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Secure File Sharing API is running."
    });
});

// Unknown routes
app.use((req, res) => {
    res.status(404).json({
        error: "Route not found."
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error("Application error:", err.message);

    res.status(500).json({
        error: "An unexpected server error occurred."
    });
});

// Start server
app.listen(PORT, () => {
    console.log(
        `Secure File Sharing Platform running at http://localhost:${PORT}`
    );

    // Run cleanup when the server starts
    cleanupExpiredFiles();

    // Repeat cleanup every minute
    setInterval(cleanupExpiredFiles, 60 * 1000);
});

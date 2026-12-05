
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const API_KEY = process.env.PLANTNET_API_KEY;

// Log every incoming request
app.use((req, res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
    next();
});

// Image upload configuration
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
            return callback(new Error("Only image files are allowed"));
        }

        callback(null, true);
    }
});

// Health check
app.get("/", (req, res) => {
    res.json({
        message: "FlowerScan API is running 🌸",
        status: "success"
    });
});

// Flower identification
app.post("/api/identify", upload.single("image"), async (req, res) => {

    console.log("🌸 Identification request received");

    try {

        // Check API key
        if (!API_KEY) {
            console.error("❌ PlantNet API key is missing");

            return res.status(500).json({
                success: false,
                error: "PlantNet API key is missing"
            });
        }

        // Check image
        if (!req.file) {
            console.error("❌ No image received");

            return res.status(400).json({
                success: false,
                error: "No image uploaded"
            });
        }

        console.log("📷 Image received:", req.file.originalname);
        console.log("📦 Image size:", req.file.size, "bytes");
        console.log("🔍 Sending image to PlantNet...");

        // Prepare image for PlantNet
        const form = new FormData();

        form.append("images", req.file.buffer, {
            filename: req.file.originalname || "flower.jpg",
            contentType: req.file.mimetype
        });

        form.append("organs", "flower");

        // Call PlantNet
        const response = await axios.post(
            "https://my-api.plantnet.org/v2/identify/all",
            form,
            {
                params: {
                    "api-key": API_KEY
                },
                headers: form.getHeaders(),
                timeout: 60000,
                maxBodyLength: Infinity
            }
        );

        console.log("✅ PlantNet identification successful");

        // IMPORTANT:
        // Return PlantNet response directly.
        // Android MainActivity expects "results" at the root of the JSON.
        res.json(response.data);

    } catch (error) {

        console.error("❌ PlantNet request failed");

        if (error.response) {
            console.error("PlantNet HTTP status:", error.response.status);
            console.error("PlantNet response:", error.response.data);

            return res.status(error.response.status).json({
                success: false,
                error: "PlantNet identification failed",
                details: error.response.data
            });
        }

        console.error("Error:", error.message);

        res.status(500).json({
            success: false,
            error: error.message || "Server error"
        });
    }
});

// Invalid route
app.use((req, res) => {
    console.log("⚠️ Endpoint not found:", req.method, req.url);

    res.status(404).json({
        success: false,
        error: "Endpoint not found"
    });
});

// Server start
app.listen(PORT, "0.0.0.0", () => {
    console.log(`🌸 FlowerScan backend running on port ${PORT}`);
});

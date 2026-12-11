const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const hpp = require("hpp");
const authRoutes = require("./routes/auth"); // auth routes
const postRoutes = require("./routes/posts"); // posts routes

// Load environment variables from .env file (for local dev)
dotenv.config();

const app = express();

// Trust first proxy (Render / Vercel / Cloudflare) so rate limiting uses real client IP
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Strict CORS allowlist for production & local development clients
const ALLOWED_ORIGINS = new Set(
  [
    "https://blogsify.indevs.in",
    "https://blogsify.vercel.app",
    "http://localhost:5173",
    "http://localhost:4173",
    process.env.FRONTEND_URL,
  ]
    .filter(Boolean)
    .map((u) => u.replace(/\/+$/, ""))
);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser / server-to-server / health-check requests (no Origin header)
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, "");
    if (ALLOWED_ORIGINS.has(normalized)) {
      return callback(null, true);
    }
    return callback(new Error("CORS policy: Origin not allowed"), false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(express.json({ limit: "3mb" }));
app.use(express.urlencoded({ extended: true, limit: "3mb" }));

// Prevent NoSQL operator injection ($gt, $ne, etc.) and HTTP Parameter Pollution
app.use(mongoSanitize());
app.use(hpp());

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200, // 200 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please slow down and try again shortly." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25, // 25 auth attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Please wait 15 minutes and try again." },
});

app.use("/api", apiLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/verify-2fa", authLimiter);
app.use("/api/auth/google", authLimiter);

// Root route (for service health check, does not block if DB is pending)
app.get("/", (req, res) => {
  res.json({
    message: "Blogsify Backend is running",
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "connecting",
  });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  const dbState = mongoose.connection.readyState;
  const statusMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  res.json({
    status: dbState === 1 ? "ok" : "degraded",
    database: statusMap[dbState] || "unknown",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// MongoDB Atlas Connection (cached for Vercel serverless invocations)
let cachedDb = null;
const connectDB = async () => {
  if (cachedDb && mongoose.connection.readyState === 1) {
    return cachedDb;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  const db = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  cachedDb = db;
  console.log("Connected to MongoDB Atlas");
  return db;
};

// Ensure database is connected on every data API request
app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
    next();
  } catch (err) {
    console.error("Database connection failure:", err.message);
    res.status(503).json({
      message: "Database service unavailable. Please try again shortly.",
      ...(process.env.NODE_ENV !== "production" && { error: err.message }),
    });
  }
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);

// 404 Handler for undefined API routes
app.use("/api/*", (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// Centralized Global Error Handler Middleware
app.use((err, req, res, next) => {
  if (err?.message?.startsWith("CORS policy:")) {
    return res.status(403).json({ message: "Forbidden: Origin not allowed" });
  }
  console.error("Unhandled server error:", err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message:
      process.env.NODE_ENV === "production" && status >= 500
        ? "An unexpected internal server error occurred"
        : err.message || "An unexpected internal server error occurred",
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
});

// Export the app for Vercel and Netlify serverless functions
module.exports = app;

const isServerless = Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);

if (!isServerless) {
  const PORT = process.env.PORT || 5000;

  connectDB()
    .then(() => {
      // Check if nodemon is being used (via process.argv or env)
      if (process.argv.includes("--nodemon") || process.env.NODEMON) {
        app.listen(PORT, () => {
          console.log(`Server running with nodemon on port ${PORT}`);
        });
      } else {
        const server = app.listen(PORT, () => {
          console.log(`Server running on port ${PORT}`);
        });

        // Handle graceful shutdown
        const shutdown = async (signal) => {
          console.log(`${signal} received. Shutting down gracefully...`);
          server.close(async () => {
            try {
              await mongoose.connection.close();
              console.log("MongoDB connection closed");
            } catch (e) {
              // ignore
            }
            process.exit(0);
          });
        };

        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));
      }
    })
    .catch((err) => {
      console.error("Failed to connect to DB in development:", err.message);
    });
}

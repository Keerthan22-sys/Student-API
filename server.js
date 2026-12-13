// Student API - Express + MongoDB + Gemini
// Start:  npm run dev    (auto-restarts on save)
//         npm start      (production)

import "dotenv/config"; // must be first: everything below reads process.env
import express from "express";
import cors from "cors";
import { connectDB } from "./db.js";
import studentRoutes from "./routes/students.js";
import aiRoutes from "./routes/ai.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// --- CORS ----------------------------------------------------------------
// The browser blocks a page on one origin from calling an API on another
// unless the API says that origin is allowed. Locally that is the Vite dev
// server; after deploying it is also the Vercel URL. Keep the list in .env so
// the code does not change between laptop and production.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // no origin = Postman, curl or a server-to-server call: always allow
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
  })
);

app.use(express.json()); // parse JSON bodies into req.body

// tiny request logger, so you can see what the frontend is actually sending
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.originalUrl);
  next();
});

// --- Health check --------------------------------------------------------
// Hosting platforms ping this to decide whether the service is alive.
// It is also the quickest way to tell students "your API is up".
app.get("/", (req, res) =>
  res.json({
    status: "ok",
    service: "student-api",
    endpoints: ["/api/students", "/api/students/stats", "/api/ai/feedback/:id", "/api/ai/chat", "/api/ai/quiz"],
  })
);

// --- Routes --------------------------------------------------------------
app.use("/api/students", studentRoutes);
app.use("/api/ai", aiRoutes);

// Anything that reached here matched no route.
app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` }));

// The error handler takes four arguments and is always registered LAST.
app.use(errorHandler);

// --- Start ---------------------------------------------------------------
// Connect to MongoDB first; if that fails there is no point serving requests.
try {
  await connectDB();
} catch (err) {
  console.error("Could not connect to MongoDB:", err.message);
  console.error("Check MONGODB_URI in .env, and that your IP is allowed in Atlas -> Network Access.");
  process.exit(1);
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  console.log(`CORS allows: ${allowedOrigins.join(", ")}`);
  console.log(`AI: ${process.env.GEMINI_API_KEY ? `enabled (${process.env.GEMINI_MODEL || "gemini-flash-latest"})` : "disabled - no GEMINI_API_KEY"}`);
});

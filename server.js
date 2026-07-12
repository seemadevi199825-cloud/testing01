require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");
const { initDatabase } = require("./db/database");
const authRoutes = require("./routes/auth.routes");
const articlesRoutes = require("./routes/articles.routes");
const uploadRoutes = require("./routes/upload.routes");
const sitemapRoutes = require("./routes/sitemap.routes");

const app = express();
const PORT = process.env.PORT || 3000;

// --- Database -------------------------------------------------------------
// Creates /data/metrics-markets.sqlite on first run, applies the schema, and seeds
// categories + articles if the tables are empty. Safe to call every start.
initDatabase();

// --- Core middleware --------------------------------------------------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-only-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
      secure: process.env.NODE_ENV === "production",
    },
  })
);

// --- Static site -------------------------------------------------------------
// index.html, article.html, category.html, style.css, script.js, and
// /uploads all live here unchanged from the original static site.
app.use(express.static(path.join(__dirname, "public")));

// --- API routes ---------------------------------------------------------
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Metrics Markets CMS backend is running." });
});

// Login, logout, session check, and a protected /api/admin/ping.
app.use("/api", authRoutes);

// Article list/delete/create/update (protected) + public categories list.
app.use("/api", articlesRoutes);

// Featured image upload (protected).
app.use("/api", uploadRoutes);

// Dynamic XML sitemap (public, lives at the conventional root path so
// crawlers find it without extra config).
app.use("/", sitemapRoutes);

// --- 404 ---------------------------------------------------------------
// Must be last: catches anything not matched by a static file or a route
// above. API requests get a JSON 404 (so fetch() callers can branch on
// res.ok/status the same way they do for every other endpoint); page
// requests get the styled 404.html, still with a real 404 status so
// search engines correctly treat the URL as not found.
app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Not found" });
  }
  res.status(404).sendFile(path.join(__dirname, "public", "404.html"));
});

app.listen(PORT, () => {
  console.log(`Metrics Markets CMS listening at http://localhost:${PORT}`);
});

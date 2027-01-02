import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";

import { env } from "./config/env.js";
import { isDbConnected, getDbError } from "./config/db.js";
import { ADMIN_ROLES } from "./constants/index.js";
import { apiLimiter } from "./middlewares/rateLimiter.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { getRobotsTxt, getSitemapXml } from "./controllers/blog.controller.js";
import { getEffectiveSystemSettings } from "./services/systemSettings.service.js";
import { verifyToken } from "./utils/token.js";
import routes from "./routes/index.js";

// Ensure public upload dirs exist before serving them
for (const dir of ["uploads/avatars", "uploads/templates", "uploads/cms", "uploads/readme-assets"]) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

const app = express();

// Trust reverse proxy (Render, Cloudflare, AWS) so express-rate-limit correctly resolves client IP
app.set("trust proxy", 1);

// Security headers — configure CSP for SPA, inline pre-paint scripts, Google Sign-In, external badges/avatars, and API origins
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com", "https://apis.google.com"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://accounts.google.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
        connectSrc: [
          "'self'",
          "https://ai-resume-builder-1-4vnz.onrender.com",
          "https://api.github.com",
          "https://accounts.google.com",
          "https://oauth2.googleapis.com",
          "https://fonts.googleapis.com",
          "https://fonts.gstatic.com",
        ],
        frameSrc: ["'self'", "https://accounts.google.com"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
  }),
);

// CORS — allow configured client origins + all Vercel deployment URLs (*.vercel.app)
const configuredOrigins = env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests or same-origin
    if (!origin) return callback(null, true);

    // Allow explicitly configured origins
    if (configuredOrigins.includes(origin)) return callback(null, true);

    // Automatically allow only this project's Vercel production & preview deployments
    if (/^https:\/\/ai-resume-builder(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Idempotency-Key"],
};
app.use(cors(corsOptions));
// Handle preflight OPTIONS requests for all routes (Express 5 compatible)
app.options(/.*/, cors(corsOptions));

// Body parsing with size limits
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Database availability check — wait for in-progress cold start connections instead of rejecting immediately
app.use("/api", async (req, res, next) => {
  const isAuthMe =
    req.path === "/auth/me" ||
    req.path === "/auth/me/" ||
    req.path === "/users/me" ||
    req.path === "/users/me/";

  if (
    req.path === "/health" ||
    req.path === "/settings/public" ||
    req.path === "/content/public"
  ) {
    return next();
  }

  // If DB is currently connecting (cold start), wait for connection to finish
  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise().catch(() => {});
  }

  if (isAuthMe || isDbConnected()) return next();

  const devDetail =
    env.NODE_ENV !== "production" && getDbError()
      ? ` (${getDbError()}). Please check your MONGO_URI in server/.env.`
      : ". Please try again in a moment.";

  res.status(503).json({
    success: false,
    message: `Database connection unavailable${devDetail}`,
  });
});

// Maintenance mode enforcement — keeps health checks, admin console, auth session, and public config online
app.use("/api", async (req, res, next) => {
  try {
    const p = req.path || "";
    const isExempt =
      p === "/health" ||
      p.startsWith("/admin") ||
      p === "/auth/login" ||
      p === "/auth/logout" ||
      p === "/auth/me" ||
      p === "/content/public" ||
      p === "/settings/public";

    if (isExempt) return next();

    const settings = await getEffectiveSystemSettings();
    if (!settings.maintenanceMode) return next();

    // Allow authenticated admin staff to continue operating during maintenance
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const rawToken = req.cookies?.token || bearer;
    if (rawToken) {
      try {
        const decoded = verifyToken(rawToken);
        if (decoded?.role && ADMIN_ROLES.includes(decoded.role)) {
          return next();
        }
      } catch {
        // invalid token falls through to maintenance 503
      }
    }

    return res.status(503).json({
      success: false,
      maintenanceMode: true,
      message: settings.maintenanceMessage || "System maintenance is currently in progress.",
    });
  } catch {
    return next();
  }
});

// Global rate limit + routes
app.use("/api", apiLimiter, routes);

// Live SEO XML Sitemap (with split chunk support) and robots.txt
app.get("/sitemap.xml", getSitemapXml);
app.get(/^\/sitemap-(\d+)\.xml$/, (req, res, next) => {
  req.params.part = req.params[0];
  return getSitemapXml(req, res, next);
});
app.get("/robots.txt", getRobotsTxt);

// User-uploaded files.
// Avatars are public (profile pictures). Uploaded resumes and JDs contain PII
// and are strictly parsed server-side without public static HTTP exposure.
app.use("/uploads/avatars", express.static(join("uploads", "avatars"), { maxAge: "7d" }));
app.use("/uploads/templates", express.static(join("uploads", "templates"), { maxAge: "7d" }));
app.use("/uploads/cms", express.static(join("uploads", "cms"), { maxAge: "7d" }));
app.use("/uploads/readme-assets", express.static(join("uploads", "readme-assets"), { maxAge: "7d" }));


// Production: serve the built client from this same service (single deploy).
// Skipped automatically in dev — Vite serves the client on its own port.
const CLIENT_DIST = fileURLToPath(new URL("../../client/dist", import.meta.url));
if (existsSync(CLIENT_DIST)) {
  // Long-lived immutable cache for hashed Vite build assets
  app.use("/assets", express.static(join(CLIENT_DIST, "assets"), { maxAge: "365d", immutable: true, fallthrough: false }));
  // Disable directory index & trailing-slash redirects so routes like /blog and /portfolio-templates stay canonical
  app.use(express.static(CLIENT_DIST, { maxAge: "1h", index: false, redirect: false }));
  // SPA fallback — anything that is not an API/upload path gets index.html
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.sendFile(join(CLIENT_DIST, "index.html"));
  });
}

// 404 + centralized error handling
app.use(notFound);
app.use(errorHandler);

export default app;

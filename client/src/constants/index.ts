export const APP_NAME = "AI Resume Builder";
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api";
export const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || "198016649152-gnr6ouobbuqlru9icai7bk5hdsorb3kd.apps.googleusercontent.com";

/**
 * Temporarily allow visitors to explore all features without logging in.
 * Flip back to `true` (or set VITE_REQUIRE_AUTH=true) alongside server REQUIRE_AUTH
 * to restore login enforcement.
 */
export const REQUIRE_AUTH = import.meta.env.VITE_REQUIRE_AUTH === "true";

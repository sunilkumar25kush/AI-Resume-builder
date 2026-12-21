import { lazy, type ComponentType, type LazyExoticComponent } from "react";

const CHUNK_RELOAD_TS_KEY = "app:chunk-reload-ts";
const RELOAD_COOLDOWN_MS = 15_000;

/**
 * Returns true when an error represents a failed dynamic JS/CSS chunk fetch
 * (typically caused by a new deployment invalidating old hashed filenames on
 * a long-lived tab, or by a transient network/MIME error).
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === "string"
        ? error
        : String(error);

  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Loading (CSS )?chunk [\w-]+ failed/i.test(message) ||
    /ChunkLoadError/i.test(message) ||
    /Unable to preload CSS/i.test(message) ||
    /Expected a JavaScript-or-Wasm module script/i.test(message) ||
    /Failed to load module/i.test(message) ||
    /\bFailed to fetch\b/i.test(message) ||
    /\bLoad failed\b/i.test(message)
  );
}

/**
 * Performs at most one full page reload per 15 seconds so stale browser tabs
 * seamlessly fetch the latest index.html and matching chunk hashes, while
 * preventing infinite reload loops when genuinely offline.
 */
export function attemptChunkReloadOnce(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.sessionStorage.getItem(CHUNK_RELOAD_TS_KEY);
    const lastReloadAt = raw ? Number(raw) : 0;
    const now = Date.now();
    if (!Number.isFinite(lastReloadAt) || now - lastReloadAt > RELOAD_COOLDOWN_MS) {
      window.sessionStorage.setItem(CHUNK_RELOAD_TS_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // sessionStorage unavailable (private mode / blocked storage); skip automatic reload loop
  }
  return false;
}

/**
 * Wraps a dynamic module import with a single transient retry and automatic
 * stale-deployment page reload recovery.
 */
export async function importWithRetry<T>(importer: () => Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    const mod = await importer();
    if (mod === undefined || mod === null) {
      throw new Error("Failed to fetch dynamically imported module");
    }
    return mod;
  };

  try {
    return await run();
  } catch (firstErr) {
    if (!isChunkLoadError(firstErr)) {
      throw firstErr;
    }

    await new Promise((resolve) => setTimeout(resolve, 250));

    try {
      return await run();
    } catch (retryErr) {
      if (isChunkLoadError(retryErr) && attemptChunkReloadOnce()) {
        // Keep Suspense suspended while the browser reloads into the new bundle.
        return new Promise<never>(() => {});
      }
      throw retryErr;
    }
  }
}

/**
 * Drop-in replacement for React.lazy that automatically recovers from stale
 * deployment chunk mismatches and transient network failures.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(() => importWithRetry(importer));
}

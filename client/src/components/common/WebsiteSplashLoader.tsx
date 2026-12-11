import { useEffect, useState } from "react";

interface WebsiteSplashLoaderProps {
  /** Called once the splash fade-out completes and overlay can unmount */
  onDone: () => void;
  /** Minimum display duration in ms so users clearly see the loading transition */
  minDurationMs?: number;
}

/**
 * First-load website splash overlay using the exact "Loading. Penguin." artwork.
 * Shows only on initial website load, locks background scroll cleanly, and fades out once ready.
 */
export function WebsiteSplashLoader({
  onDone,
  minDurationMs = 1900,
}: WebsiteSplashLoaderProps) {
  const [progress, setProgress] = useState(35);
  const [fadingOut, setFadingOut] = useState(false);

  // Lock background scrollbars & gutter while full-screen splash is visible
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevGutter = html.style.scrollbarGutter;
    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "auto";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.scrollbarGutter = prevGutter;
      body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    let doneTimer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;

    const triggerExit = () => {
      if (finished) return;
      finished = true;
      setProgress(100);
      setFadingOut(true);
      doneTimer = setTimeout(onDone, 420);
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / minDurationMs);
      const eased = ratio * ratio * (3 - 2 * ratio);
      setProgress(Math.round(35 + eased * 61));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    let minElapsed = false;
    let windowLoaded = document.readyState === "complete";

    const tryFinish = () => {
      if (minElapsed && windowLoaded) triggerExit();
    };

    const onLoad = () => {
      windowLoaded = true;
      tryFinish();
    };

    if (!windowLoaded) {
      window.addEventListener("load", onLoad, { once: true });
    }

    fadeTimer = setTimeout(() => {
      minElapsed = true;
      tryFinish();
    }, minDurationMs);

    const maxWaitTimer = setTimeout(triggerExit, 4500);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("load", onLoad);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
      clearTimeout(maxWaitTimer);
    };
  }, [minDurationMs, onDone]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading website"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-end bg-[#191919] text-white transition-opacity duration-400 select-none ${
        fadingOut ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex w-full max-w-[520px] flex-col items-center px-6 pt-12">
        {/* Header Wordmark + Rectangular Progress Bar */}
        <div className="mb-3 flex flex-col items-center">
          <span
            className="text-[36px] font-normal tracking-[0.06em] text-white sm:text-[44px]"
            style={{ fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif" }}
          >
            LOADING
          </span>
          <div
            className="mt-1.5 h-[22px] w-[184px] border-[2.5px] border-white bg-[#191919] sm:h-[26px] sm:w-[224px]"
            aria-hidden="true"
          >
            <div
              className="h-full bg-white transition-[width] duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Exact Double-Vision Penguin Artwork flush with bottom edge */}
        <img
          src="/loading-penguin.png"
          alt=""
          aria-hidden="true"
          width={500}
          height={434}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="pointer-events-none block h-auto w-full max-w-[340px] sm:max-w-[420px]"
        />
      </div>
    </div>
  );
}

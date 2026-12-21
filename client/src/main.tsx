import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "goey-toast/styles.css";

import App from "@/App";
import { attemptChunkReloadOnce } from "@/utils/lazyWithRetry";
import "@/index.css";

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    if (attemptChunkReloadOnce()) {
      event.preventDefault();
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

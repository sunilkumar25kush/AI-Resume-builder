import { useCallback, useEffect, useState } from "react";
import { RouterProvider } from "react-router";

import { WebsiteSplashLoader } from "@/components/common/WebsiteSplashLoader";
import { Toaster } from "@/components/ui/sonner";
import { REQUIRE_AUTH } from "@/constants";
import { router } from "@/routes";
import { useAuthStore } from "@/stores/auth";
import { useNotificationsStore } from "@/stores/notifications";
import { useSystemSettingsStore } from "@/stores/systemSettings";
import { useThemeStore } from "@/stores/theme";

export default function App() {
  const theme = useThemeStore((state) => state.theme);
  const authStatus = useAuthStore((state) => state.status);

  // Show the first-load website loading screen once per initial website visit/load
  // (never during internal navigation, and skipped on headless print routes).
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === "undefined") return false;
    return !window.location.pathname.startsWith("/print/");
  });

  const handleSplashDone = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // Restore session and public system config on first paint.
  useEffect(() => {
    void useAuthStore.getState().fetchMe();
    void useSystemSettingsStore.getState().fetchPublicSettings();
  }, []);

  // Load notifications once authenticated (or immediately when auth is temporarily disabled).
  useEffect(() => {
    if (authStatus === "authenticated" || !REQUIRE_AUTH) {
      void useNotificationsStore.getState().fetch();
    } else {
      useNotificationsStore.getState().reset();
    }
  }, [authStatus]);

  return (
    <>
      <RouterProvider router={router} />
      {showSplash && <WebsiteSplashLoader onDone={handleSplashDone} />}
      <Toaster position="top-center" richColors closeButton />
    </>
  );
}

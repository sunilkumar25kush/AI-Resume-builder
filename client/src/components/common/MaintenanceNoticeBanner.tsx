import { Wrench } from "lucide-react";

import { useSystemSettingsStore } from "@/stores/systemSettings";

export function MaintenanceNoticeBanner() {
  const settings = useSystemSettingsStore((s) => s.settings);
  if (!settings?.maintenanceMode) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-500/40 bg-amber-500/15 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center justify-center gap-2"
    >
      <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{settings.maintenanceMessage || "System maintenance is currently in progress."}</span>
    </div>
  );
}

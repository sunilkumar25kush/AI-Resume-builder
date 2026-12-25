import { useEffect, useId, useState } from "react";

import { cn, resolveBrandAssetUrl } from "@/lib/utils";
import { useSystemSettingsStore } from "@/stores/systemSettings";

interface BrandMarkProps {
  className?: string;
  alt?: string;
}

/**
 * Primary "ResumeBuddy" icon mark: a friendly folded resume character wearing
 * a necktie with an AI sparkle badge. Honors an admin-uploaded logoUrl when
 * configured in System Settings and falls back cleanly to the SVG mark if the
 * remote image fails to load.
 */
export function BrandMark({ className = "h-8 w-8", alt = "ResumeBuddy" }: BrandMarkProps) {
  const gradId = useId();
  const customLogoUrl = useSystemSettingsStore((s) => s.settings?.branding?.logoUrl);
  const resolvedCustomUrl = resolveBrandAssetUrl(customLogoUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedCustomUrl]);

  if (resolvedCustomUrl && !imgFailed) {
    return (
      <img
        src={resolvedCustomUrl}
        alt={alt}
        onError={() => setImgFailed(true)}
        className={cn("rounded-xl object-cover shrink-0", className)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      role="img"
      aria-label={alt}
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6025FF" />
          <stop offset="1" stopColor="#3F0EE0" />
        </linearGradient>
      </defs>
      <rect width="80" height="80" rx="20" fill={`url(#${gradId})`} />
      <path
        d="M21 17C21 13.7 23.7 11 27 11H46L59 24V61C59 64.3 56.3 67 53 67H27C23.7 67 21 64.3 21 61V17Z"
        fill="#FFFFFF"
      />
      <path d="M46 11L59 24H49.5C47.6 24 46 22.4 46 20.5V11Z" fill="#C4B5FD" />
      <circle cx="33.5" cy="30.5" r="3" fill="#18181B" />
      <circle cx="46.5" cy="30.5" r="3" fill="#18181B" />
      <path
        d="M35.5 37.2C37.2 39.4 42.8 39.4 44.5 37.2"
        stroke="#18181B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M36.5 44H43.5L42 48H38L36.5 44Z" fill="#4F17FF" />
      <path d="M40 48L43.5 52.5L42 62.5L40 65.5L38 62.5L36.5 52.5L40 48Z" fill="#4F17FF" />
      <path
        d="M63 48L65 53.5L70.5 55.5L65 57.5L63 63L61 57.5L55.5 55.5L61 53.5L63 48Z"
        fill="#FDE047"
      />
    </svg>
  );
}

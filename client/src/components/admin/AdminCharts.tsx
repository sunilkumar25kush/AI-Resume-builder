import { useId, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";

import type { AdminTimeSeriesPoint } from "@/api/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface AdminTrendChartProps {
  title: string;
  description: string;
  icon: LucideIcon;
  data?: AdminTimeSeriesPoint[];
  variant?: "area" | "bar";
  accentHex?: string;
  loading?: boolean;
  emptyLabel?: string;
}

export function AdminTrendChart({
  title,
  description,
  icon: Icon,
  data = [],
  variant = "area",
  accentHex = "#2563eb",
  loading = false,
  emptyLabel = "No activity recorded over the last 14 days",
}: AdminTrendChartProps) {
  const gradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totalPeriod = useMemo(() => data.reduce((sum, p) => sum + p.count, 0), [data]);
  const maxVal = useMemo(() => Math.max(1, ...data.map((p) => p.count)), [data]);

  const width = 420;
  const height = 140;
  const padX = 10;
  const padTop = 14;
  const padBottom = 18;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const coords = useMemo(() => {
    if (data.length === 0) return [];
    const step = data.length > 1 ? plotW / (data.length - 1) : plotW;
    return data.map((p, idx) => {
      const x = data.length > 1 ? padX + idx * step : padX + plotW / 2;
      const y = padTop + plotH - (p.count / maxVal) * plotH;
      return { ...p, x, y, idx };
    });
  }, [data, maxVal, plotH, plotW]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return "";
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    return coords.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return "";
    const baseline = padTop + plotH;
    return `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseline} L ${coords[0].x.toFixed(1)} ${baseline} Z`;
  }, [coords, linePath, plotH]);

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] ?? null : coords[coords.length - 1] ?? null;

  return (
    <Card className="border-border/75 shadow-2xs">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Icon className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
              <span className="truncate">{title}</span>
            </CardTitle>
            <CardDescription className="text-xs truncate">{description}</CardDescription>
          </div>
          {!loading && (
            <div className="text-right shrink-0">
              <p className="text-lg font-semibold tabular-nums leading-none">{totalPeriod.toLocaleString()}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Last 14 days</p>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {loading ? (
          <Skeleton className="h-[164px] w-full rounded-lg" />
        ) : data.length === 0 ? (
          <div className="flex h-[164px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
            {emptyLabel}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Active hovered summary strip */}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                {activePoint ? (
                  <>
                    <strong className="font-medium text-foreground">{activePoint.label}</strong>:{" "}
                    <span className="tabular-nums font-medium text-foreground">{activePoint.count}</span>
                  </>
                ) : (
                  "14-day trend"
                )}
              </span>
              <span className="tabular-nums">Peak {maxVal}/day</span>
            </div>

            <div className="relative">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-[132px] w-full overflow-visible"
                role="img"
                aria-label={`${title} 14-day chart`}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={accentHex} stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Subtle horizontal gridlines */}
                {[0, 0.5, 1].map((ratio) => {
                  const gy = padTop + plotH * ratio;
                  return (
                    <line
                      key={ratio}
                      x1={padX}
                      x2={width - padX}
                      y1={gy}
                      y2={gy}
                      stroke="currentColor"
                      className="text-border/70"
                      strokeDasharray={ratio < 1 ? "3 3" : undefined}
                      strokeWidth="1"
                    />
                  );
                })}

                {variant === "area" ? (
                  <>
                    <path d={areaPath} fill={`url(#${gradId})`} />
                    <path
                      d={linePath}
                      fill="none"
                      stroke={accentHex}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {coords.map((pt) => {
                      const isActive = hoveredIdx === pt.idx;
                      return (
                        <g key={pt.date}>
                          {isActive && (
                            <line
                              x1={pt.x}
                              x2={pt.x}
                              y1={padTop}
                              y2={padTop + plotH}
                              stroke={accentHex}
                              strokeOpacity="0.35"
                              strokeDasharray="2 2"
                            />
                          )}
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isActive ? 4.5 : 2.2}
                            fill={isActive ? accentHex : "var(--background)"}
                            stroke={accentHex}
                            strokeWidth="2"
                          />
                          {/* Invisible wider hit zone for smooth pointer hover */}
                          <rect
                            x={pt.x - plotW / (coords.length * 2)}
                            y={padTop}
                            width={Math.max(12, plotW / coords.length)}
                            height={plotH + padBottom}
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredIdx(pt.idx)}
                          />
                        </g>
                      );
                    })}
                  </>
                ) : (
                  coords.map((pt) => {
                    const barSlot = plotW / coords.length;
                    const barW = Math.max(8, Math.min(20, barSlot * 0.62));
                    const rawBarH = (pt.count / maxVal) * plotH;
                    const barH = pt.count > 0 ? Math.max(4, rawBarH) : 2;
                    const bx = pt.x - barW / 2;
                    const by = padTop + plotH - barH;
                    const isActive = hoveredIdx === pt.idx;
                    return (
                      <g key={pt.date} onMouseEnter={() => setHoveredIdx(pt.idx)} className="cursor-pointer">
                        <rect
                          x={bx}
                          y={by}
                          width={barW}
                          height={barH}
                          rx={3}
                          fill={accentHex}
                          className={cn("transition-opacity", pt.count === 0 ? "opacity-20" : isActive ? "opacity-100" : "opacity-80")}
                        />
                        <rect
                          x={pt.x - barSlot / 2}
                          y={padTop}
                          width={barSlot}
                          height={plotH + padBottom}
                          fill="transparent"
                        />
                      </g>
                    );
                  })
                )}
              </svg>

              {/* Axis first/mid/last labels */}
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{data[0]?.label}</span>
                <span>{data[Math.floor(data.length / 2)]?.label}</span>
                <span>{data[data.length - 1]?.label}</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

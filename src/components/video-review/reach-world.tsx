"use client";

import { useEffect, useState } from "react";
import { COUNTRIES, reachWorldStart, type ReviewResult } from "@/lib/video-review/simulate";

const DAY_MS = 900;

type CountryRow = ReviewResult["demographics"]["country"][number];

function WorldMap({ rows }: { rows: CountryRow[] }) {
  const byName = new Map(COUNTRIES.map((c) => [c.name, c]));
  const top = rows.slice(0, 5);

  return (
    <svg
      viewBox="0 0 360 180"
      role="img"
      aria-label="World map with viewer share by country"
      className="mt-4 w-full rounded-xl border border-[color:var(--vr-line)] bg-[color:var(--vr-surface)]"
    >
      {/* Simple latitude/longitude grid, not a geographic outline */}
      {[30, 60, 90, 120, 150].map((y) => (
        <line key={`lat-${y}`} x1="0" y1={y} x2="360" y2={y} stroke="var(--vr-line)" strokeWidth="0.5" />
      ))}
      {[60, 120, 180, 240, 300].map((x) => (
        <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="180" stroke="var(--vr-line)" strokeWidth="0.5" />
      ))}

      {rows.map((row) => {
        const c = byName.get(row.label);
        if (!c) return null;
        const x = c.lon + 180;
        const y = 90 - c.lat;
        const r = 2.5 + row.viewerShare * 42;
        return (
          <circle key={row.label} cx={x} cy={y} r={r} fill="var(--vr-mint-strong)" fillOpacity="0.68" stroke="var(--vr-surface)" strokeWidth="0.8">
            <title>{`${row.label}: ${(row.viewerShare * 100).toFixed(1)}% of viewers`}</title>
          </circle>
        );
      })}

      {top.map((row) => {
        const c = byName.get(row.label);
        if (!c) return null;
        const x = c.lon + 180;
        const y = 90 - c.lat;
        const r = 2.5 + row.viewerShare * 42;
        return (
          <text
            key={`label-${row.label}`}
            x={x}
            y={Math.max(9, y - r - 3)}
            textAnchor="middle"
            fontSize="7.5"
            fill="var(--vr-ink)"
            fontWeight="600"
          >
            {row.label}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * Animated 7-day reach timeline: views rise on day 1, get smaller each day,
 * then stop. With reduced motion the final state shows immediately.
 */
export function ReachWorld({ result }: { result: ReviewResult }) {
  const totalDays = result.days.length;
  const [day, setDay] = useState(totalDays);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = reachWorldStart(totalDays, reduce);
    setDay(start.day);
    setPlaying(start.playing);
  }, [result, totalDays]);

  useEffect(() => {
    if (!playing) return;
    if (day >= totalDays) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setDay((d) => Math.min(totalDays, d + 1)), DAY_MS);
    return () => window.clearTimeout(t);
  }, [playing, day, totalDays]);

  const current = result.days[day - 1] ?? result.days[totalDays - 1];
  const maxDaily = Math.max(1, ...result.days.map((d) => d.views));
  const stopped = day >= totalDays;

  const status = stopped
    ? "Reach stopped"
    : day === 1
      ? "The first test wave is out"
      : day <= 2
        ? "Views are rising fast"
        : day <= 4
          ? "Views are slowing down"
          : "Only a few new views are left";

  const top = result.demographics.country.slice(0, 3);

  return (
    <div className="vr-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="vr-kicker">The reach world</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="vr-serif text-4xl font-medium leading-none">{current.cumulative}</span>
            <span className="text-sm text-[color:var(--vr-muted)]">views per 1,000 impressions</span>
          </div>
        </div>
        <span
          className="rounded-full border border-[color:var(--vr-mint-strong)] bg-[color:var(--vr-mint)] px-3 py-1.5 text-xs font-medium text-[color:var(--vr-ink)]"
          role="status"
        >
          Day {day} of {totalDays} · {status}
        </span>
      </div>

      <p className="mt-2 text-xs text-[color:var(--vr-muted)]">
        {stopped
          ? "After day 7 the test stops: no new views from these 1,000 impressions."
          : `New today: +${current.views} views.`}
      </p>

      <div className="mt-4 flex h-28 items-end gap-1.5" aria-hidden="true">
        {result.days.map((d) => {
          const i = d.day;
          const height = Math.max(4, Math.round((d.views / maxDaily) * 100));
          const state = i <= day ? (i === day ? "now" : "past") : "future";
          return (
            <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div
                className={`w-full rounded-t-md transition-all duration-500 ${
                  state === "future"
                    ? "bg-[color:var(--vr-line)] opacity-60"
                    : state === "now"
                      ? "bg-[color:var(--vr-mint-strong)]"
                      : "bg-[color:var(--vr-mint)]"
                }`}
                style={{ height: state === "future" ? "4%" : `${height}%` }}
              />
              <span
                className={`text-[10px] ${
                  state === "future" ? "text-[color:var(--vr-muted)] opacity-60" : "text-[color:var(--vr-muted)]"
                }`}
              >
                {i}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-5 text-[color:var(--vr-muted)]">
          Day 1 carries most views. Each day adds fewer. Then reach stops.
        </p>
        <button
          type="button"
          className="vr-btn-ghost !min-h-10 !px-4 !text-xs"
          onClick={() => {
            setDay(1);
            setPlaying(true);
          }}
        >
          Replay
        </button>
      </div>

      <div className="mt-6 border-t border-[color:var(--vr-line)] pt-5">
        <p className="vr-kicker">Where they watch</p>
        <WorldMap rows={result.demographics.country} />
        <p className="mt-2 text-xs leading-5 text-[color:var(--vr-muted)]">
          Top:{" "}
          {top
            .map((row) => `${row.label} ${(row.viewerShare * 100).toFixed(1)}%`)
            .join(" · ")}
          . Full list under Who watches.
        </p>
      </div>
    </div>
  );
}

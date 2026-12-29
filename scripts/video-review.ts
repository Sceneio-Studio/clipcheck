/**
 * CLI wrapper for the simulated video reviewer.
 * See src/lib/video-review/simulate.ts for the model.
 *
 * Usage:
 *   bun run scripts/video-review.ts --title "..." --hook "..." --duration 22 \
 *     --tags food,recipe --captions --cta
 */

import { formatPct, simulateVideo } from "../src/lib/video-review/simulate";

type Args = Record<string, string | boolean>;

function parseArgs(argv: string[]): Args {
  const out: Args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      out[key] = next;
      i++;
    } else {
      out[key] = true;
    }
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      'Usage: bun run scripts/video-review.ts --title "..." --hook "..." [--duration 22] [--tags food,recipe] [--captions] [--cta] [--face] [--seed 7] [--audience 5000]',
    );
    return;
  }

  const title = String(args.title ?? "");
  const hook = String(args.hook ?? "");
  if (!title && !hook) {
    console.error("Give at least --title or --hook. Run with --help for options.");
    process.exit(1);
  }

  const duration = Number(args.duration ?? 20) || 20;
  const tags = String(args.tags ?? "")
    .toLowerCase()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const r = simulateVideo({
    title,
    hook,
    duration,
    tags,
    captions: Boolean(args.captions),
    face: Boolean(args.face),
    cta: Boolean(args.cta),
    seed: args.seed !== undefined ? Number(args.seed) : undefined,
    audience: args.audience !== undefined ? Number(args.audience) : undefined,
  });

  console.log("");
  console.log(`Simulated audience: ${r.audience} personas (seed ${r.seed})`);
  console.log("This is a prediction from your copy. It is not real views, likes, saves or shares.");
  console.log("");
  console.log(`Title:    ${title || "(none)"}`);
  console.log(`Hook:     ${hook || "(none)"}`);
  console.log(`Length:   ${duration}s   Tags: ${tags.join(", ") || "(none)"}`);
  console.log(`Features: captions=${Boolean(args.captions)} face=${Boolean(args.face)} cta=${Boolean(args.cta)}`);
  console.log("");
  console.log("Predicted per 1,000 feed impressions:");
  console.log(`  Views (stopped to watch) : ${r.per1000.views}   (${(r.rates.view * 100).toFixed(1)}%)`);
  console.log(`  Watched to end           : ${r.per1000.completions}   (${(r.rates.completion * 100).toFixed(1)}% of viewers)`);
  console.log(`  Likes                    : ${r.per1000.likes}   (${(r.rates.like * 100).toFixed(1)}% of viewers)`);
  console.log(`  Saves                    : ${r.per1000.saves}   (${(r.rates.save * 100).toFixed(1)}% of viewers)`);
  console.log(`  Shares                   : ${r.per1000.shares}   (${(r.rates.share * 100).toFixed(1)}% of viewers)`);
  console.log(`  Average watch time       : ${r.avgWatchSeconds.toFixed(1)}s of ${r.duration}s`);
  console.log(`  Total watch time         : ${Math.round(r.totalWatchSeconds)}s (${r.per1000.watches} min per 1,000)`);
  console.log("");
  console.log("Predicted views over time (per 1,000 feed impressions):");
  for (const row of r.timeline) {
    console.log(`  ${row.label.padEnd(9)} impressions ${String(row.impressions).padStart(4)}   views ${String(row.views).padStart(4)}`);
  }
  console.log("");
  console.log("Views by day (per 1,000 feed impressions):");
  for (const row of r.days) {
    console.log(`  Day ${row.day}   new ${String(row.views).padStart(4)}   total ${String(row.cumulative).padStart(4)}`);
  }
  console.log("");
  console.log("Reach targets (simulation, not a forecast; day 1 starts at 1,000 impressions):");
  for (const m of r.outlook.milestones) {
    const text =
      m.state === "reachable" && m.days !== null
        ? `about ${m.days} ${m.days === 1 ? "day" : "days"}` +
          (m.daysLow !== null && m.daysHigh !== null && (m.daysLow !== m.days || m.daysHigh !== m.days)
            ? ` (range ${m.daysLow}-${m.daysHigh})`
            : "")
        : m.state === "slow"
          ? "over a year at this simulated rate"
          : `out of reach${r.outlook.ceiling !== null ? ` (model stops at about ${r.outlook.ceiling.toLocaleString()} views)` : ""}`;
    console.log(`  ${m.label.padEnd(5)} ${text}`);
  }
  console.log("");
  const demoTable = (title: string, rows: typeof r.demographics.age) => {
    console.log(`${title}:`);
    for (const row of rows) {
      console.log(
        `  ${row.label.padEnd(8)} viewers ${String(row.viewers).padStart(4)} (${(row.viewerShare * 100).toFixed(1)}%)   saves ${(row.saveRate * 100).toFixed(1)}%   shares ${(row.shareRate * 100).toFixed(1)}%`,
      );
    }
    console.log("");
  };
  demoTable("Viewers by age range", r.demographics.age);
  demoTable("Viewers by gender", r.demographics.gender);
  demoTable("Viewers by country", r.demographics.country);
  if (tags.length > 0) {
    console.log(`Interest match: ${r.totals.matched}/${r.audience} personas (${formatPct(r.totals.matched, r.audience)})`);
    console.log(
      `  Matched viewers: ${r.segments.matched.viewers} | saves ${formatPct(r.segments.matched.saves, r.segments.matched.viewers)} | shares ${formatPct(r.segments.matched.shares, r.segments.matched.viewers)}`,
    );
    console.log(
      `  Cold viewers   : ${r.segments.cold.viewers} | saves ${formatPct(r.segments.cold.saves, r.segments.cold.viewers)} | shares ${formatPct(r.segments.cold.shares, r.segments.cold.viewers)}`,
    );
    console.log("");
  }
  console.log(`Cold-start rank score: ${r.score.toFixed(0)} / 100`);
  console.log("");
  console.log("What to improve:");
  for (const f of r.fixes) console.log(`  - ${f}`);
  console.log("");
}

main();

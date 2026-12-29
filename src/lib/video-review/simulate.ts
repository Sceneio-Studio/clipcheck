/**
 * Simulated video audience.
 *
 * Runs 5,000 deterministic viewer personas against the text of a short video
 * and predicts how many would stop, watch to the end, like, save and share.
 * These are estimates from the video's copy. They are not real platform
 * views, likes, saves or shares, and nothing is sent to any social platform.
 */

export const INTERESTS = [
  "food", "travel", "tech", "fitness", "fashion", "business", "comedy",
  "education", "music", "gaming", "diy", "beauty", "finance", "sports",
  "art", "parenting", "cars", "home", "pets", "motivation",
] as const;

export type Interest = (typeof INTERESTS)[number];

export const DEFAULT_AUDIENCE = 5000;

export const AGE_BANDS = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+"] as const;
export const GENDERS = ["Female", "Male", "Other"] as const;

const AGE_WEIGHTS = [0.12, 0.28, 0.27, 0.16, 0.1, 0.07];
const GENDER_WEIGHTS = [0.48, 0.48, 0.04];
const AGE_SHARE_MULT: Record<string, number> = {
  "13-17": 1.3,
  "18-24": 1.25,
  "25-34": 1.05,
  "35-44": 0.85,
  "45-54": 0.7,
  "55+": 0.55,
};

export type Country = { name: string; lat: number; lon: number; weight: number };

/** Typical global short-video audience mix, with map positions. Weights sum to 1. */
export const COUNTRIES: Country[] = [
  { name: "India", lat: 22, lon: 78, weight: 0.17 },
  { name: "United States", lat: 39, lon: -98, weight: 0.14 },
  { name: "Brazil", lat: -10, lon: -52, weight: 0.1 },
  { name: "Indonesia", lat: -2, lon: 118, weight: 0.09 },
  { name: "Mexico", lat: 23, lon: -102, weight: 0.06 },
  { name: "Philippines", lat: 12, lon: 122, weight: 0.055 },
  { name: "Pakistan", lat: 30, lon: 70, weight: 0.05 },
  { name: "Nigeria", lat: 9, lon: 8, weight: 0.045 },
  { name: "Vietnam", lat: 16, lon: 106, weight: 0.04 },
  { name: "Turkey", lat: 39, lon: 35, weight: 0.035 },
  { name: "Egypt", lat: 26, lon: 30, weight: 0.035 },
  { name: "Bangladesh", lat: 24, lon: 90, weight: 0.035 },
  { name: "United Kingdom", lat: 54, lon: -2, weight: 0.035 },
  { name: "Germany", lat: 51, lon: 10, weight: 0.03 },
  { name: "Japan", lat: 36, lon: 138, weight: 0.03 },
  { name: "Russia", lat: 61, lon: 100, weight: 0.03 },
  { name: "France", lat: 46, lon: 2, weight: 0.02 },
];

/** Cumulative share of views reached by the end of each day (days 1 to 7). */
const DAY_SHARES = [0.62, 0.75, 0.85, 0.9, 0.94, 0.97, 1];

/**
 * Targets for the long-range projection. Long-range numbers are always a
 * projection of the model, never a promise about a real platform.
 */
export const MILESTONES = [
  { target: 1_000, label: "1K" },
  { target: 5_000, label: "5K" },
  { target: 25_000, label: "25K" },
  { target: 50_000, label: "50K" },
  { target: 100_000, label: "100K" },
  { target: 500_000, label: "500K" },
  { target: 1_000_000, label: "1M" },
  { target: 5_000_000, label: "5M" },
] as const;

/** How far ahead the projection looks. Later targets show as "over a year". */
export const REACH_HORIZON_DAYS = 365;

/** Cumulative share of a 1,000-impression wave that arrives by each time mark. */
const TIMELINE = [
  { label: "1 hour", share: 0.12 },
  { label: "6 hours", share: 0.35 },
  { label: "24 hours", share: 0.62 },
  { label: "3 days", share: 0.85 },
  { label: "7 days", share: 1 },
] as const;

export type ReviewInput = {
  title: string;
  hook: string;
  duration: number;
  tags: string[];
  captions: boolean;
  face: boolean;
  cta: boolean;
  /** True when the video is vertical (9:16), which feed viewers prefer. Default true. */
  vertical?: boolean;
  seed?: number;
  audience?: number;
};

export type SegmentStats = {
  viewers: number;
  likes: number;
  saves: number;
  shares: number;
};

export type DemoRow = {
  label: string;
  viewers: number;
  /** Share of all viewers in this group (0..1). */
  viewerShare: number;
  /** Share of this group's viewers who saved (0..1). */
  saveRate: number;
  /** Share of this group's viewers who shared (0..1). */
  shareRate: number;
};

export type TimelineRow = {
  label: string;
  /** Cumulative feed impressions out of 1,000. */
  impressions: number;
  /** Cumulative predicted views out of those impressions. */
  views: number;
};

export type DayRow = {
  /** Day number, 1 to 7. */
  day: number;
  /** New views on this day, per 1,000 impressions. */
  views: number;
  /** Total views by the end of this day, per 1,000 impressions. */
  cumulative: number;
};

export type MilestoneState = "reachable" | "slow" | "out";

export type ReachMilestone = {
  target: number;
  label: string;
  /** reachable: within a year; slow: later than a year; out: never in this model. */
  state: MilestoneState;
  /** Best estimate of whole days to pass this target. Null when out of reach. */
  days: number | null;
  /** Fast end of the day range (growth 0.08/day higher). */
  daysLow: number | null;
  /** Slow end of the day range (growth 0.08/day lower), capped at one year. */
  daysHigh: number | null;
};

export type ReachOutlook = {
  /** Simulated day-over-day impression growth, set by the rank score. */
  dailyGrowth: number;
  /** Total views the model can ever reach. Set only when reach shrinks each day. */
  ceiling: number | null;
  milestones: ReachMilestone[];
};

export type ReviewResult = {
  audience: number;
  seed: number;
  hookScore: number;
  totals: {
    matched: number;
    views: number;
    completions: number;
    likes: number;
    saves: number;
    shares: number;
  };
  rates: {
    view: number;
    completion: number;
    like: number;
    save: number;
    share: number;
  };
  per1000: {
    views: number;
    completions: number;
    likes: number;
    saves: number;
    shares: number;
    /** Total watch minutes per 1,000 simulated viewers. */
    watches: number;
  };
  segments: {
    matched: SegmentStats;
    cold: SegmentStats;
  };
  /** Length used by the model, in seconds. */
  duration: number;
  /** Average seconds watched per viewer. */
  avgWatchSeconds: number;
  /** Total seconds watched across all viewers. */
  totalWatchSeconds: number;
  /** Predicted cumulative views over time, per 1,000 feed impressions. */
  timeline: TimelineRow[];
  /** Predicted views day by day, for the reach visualiser. */
  days: DayRow[];
  /** Projection of views over weeks and months. A model, not a forecast. */
  outlook: ReachOutlook;
  demographics: {
    age: DemoRow[];
    gender: DemoRow[];
    country: DemoRow[];
  };
  score: number;
  fixes: string[];
};

type Persona = {
  age: string;
  gender: string;
  country: string;
  curiosity: number;
  patience: number;
  sharing: number;
  saving: number;
  interests: string[];
};

function weightedPick<T>(
  rnd: () => number,
  items: readonly T[],
  weights: readonly number[],
  fallback: (r: number) => T,
): T {
  let roll = rnd();
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return fallback(rnd());
}

const CURIOSITY_WORDS =
  /\b(how|why|secret|mistake|stop|never|best|worst|actually|truth|nobody|wrong|hack|trick|before|after|fast|easy)\b/i;

const SAVE_TOPICS = new Set(["education", "diy", "food", "fitness", "beauty", "finance", "home", "tech"]);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}

function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hookStrength(title: string, hook: string) {
  const text = `${title} ${hook}`.trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  let s = 0.25;
  if (/\d/.test(text)) s += 0.15; // a number or result
  if (/\?/.test(text)) s += 0.1; // a question
  if (CURIOSITY_WORDS.test(text)) s += 0.15;
  if (/\b(you|your)\b/i.test(text)) s += 0.1; // speaks to the viewer
  if (words >= 5 && words <= 22) s += 0.15; // specific, not a wall of text
  if (words > 30) s -= 0.1;
  return clamp01(s);
}

function buildPersonas(count: number, seed: number): Persona[] {
  const rnd = mulberry32(seed);
  const list: Persona[] = [];
  for (let i = 0; i < count; i++) {
    const n = 1 + Math.floor(rnd() * 3);
    const interests: string[] = [];
    while (interests.length < n) {
      const pick = INTERESTS[Math.floor(rnd() * INTERESTS.length)];
      if (!interests.includes(pick)) interests.push(pick);
    }
    list.push({
      age: weightedPick(rnd, AGE_BANDS, AGE_WEIGHTS, () => AGE_BANDS[AGE_BANDS.length - 1]),
      gender: weightedPick(rnd, GENDERS, GENDER_WEIGHTS, () => GENDERS[1]),
      country: weightedPick(
        rnd,
        COUNTRIES,
        COUNTRIES.map((c) => c.weight),
        () => COUNTRIES[0],
      ).name,
      curiosity: 0.2 + rnd() * 0.8,
      patience: 0.15 + rnd() * 0.85,
      sharing: rnd() * rnd(), // most people rarely share
      saving: rnd() * rnd(),
      interests,
    });
  }
  return list;
}

export function simulateVideo(input: ReviewInput): ReviewResult {
  const audience = Math.max(1, Math.round(input.audience ?? DEFAULT_AUDIENCE));
  const title = input.title.trim();
  const hook = input.hook.trim();
  const duration = input.duration > 0 ? input.duration : 20;
  const tags = input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  const seed = input.seed ?? hashString(`${title}|${hook}`);
  const h = hookStrength(title, hook);

  const durationFit = clamp01(1.15 - duration / 90); // cold start favors short videos
  const captionsFit = input.captions ? 1 : 0.82;
  const faceFit = input.face ? 1 : 0.9;
  const ctaFit = input.cta ? 1 : 0.75;
  const formatFit = input.vertical === false ? 0.85 : 1;
  const saveBoost = tags.some((t) => SAVE_TOPICS.has(t)) ? 0.1 : 0;

  const personas = buildPersonas(audience, seed);
  const rand = mulberry32(seed ^ 0x9e3779b9);

  const totals = { matched: 0, views: 0, completions: 0, likes: 0, saves: 0, shares: 0 };
  const segments = {
    matched: { viewers: 0, likes: 0, saves: 0, shares: 0 },
    cold: { viewers: 0, likes: 0, saves: 0, shares: 0 },
  };
  const ageMap = new Map<string, SegmentStats>();
  const genderMap = new Map<string, SegmentStats>();
  const countryMap = new Map<string, SegmentStats>();
  for (const a of AGE_BANDS) ageMap.set(a, { viewers: 0, likes: 0, saves: 0, shares: 0 });
  for (const g of GENDERS) genderMap.set(g, { viewers: 0, likes: 0, saves: 0, shares: 0 });
  for (const c of COUNTRIES) countryMap.set(c.name, { viewers: 0, likes: 0, saves: 0, shares: 0 });
  let watchSeconds = 0;

  for (const p of personas) {
    const isMatch = tags.length === 0 ? true : p.interests.some((i) => tags.includes(i));
    if (isMatch) totals.matched++;

    const relevance = isMatch ? 1 : 0.35;
    const stopProb = clamp01(
      (0.12 + 0.62 * h * (0.35 + 0.65 * relevance)) * (0.6 + 0.4 * p.curiosity) * (0.75 + 0.35 * durationFit) * formatFit,
    );
    if (rand() >= stopProb) continue;
    totals.views++;

    // Watch-through: patience + length fit + hook quality.
    const completeProb = clamp01(h * (0.35 + 0.5 * durationFit) * (0.3 + 0.7 * p.patience) * captionsFit * faceFit);
    const completed = rand() < completeProb;
    if (completed) totals.completions++;
    watchSeconds += completed ? duration : duration * (0.15 + rand() * 0.55);

    const value = (0.35 + 0.65 * completeProb) * (0.6 + 0.4 * relevance);
    const shareMult = AGE_SHARE_MULT[p.age] ?? 1;
    const like = rand() < clamp01(0.5 * value * p.curiosity);
    const save = rand() < clamp01((0.22 * value + saveBoost) * p.saving * ctaFit * 1.6);
    const share = rand() < clamp01(0.16 * value * p.sharing * ctaFit * 2.2 * shareMult);

    if (like) totals.likes++;
    if (save) totals.saves++;
    if (share) totals.shares++;

    const bucket = isMatch ? segments.matched : segments.cold;
    bucket.viewers++;
    if (like) bucket.likes++;
    if (save) bucket.saves++;
    if (share) bucket.shares++;

    for (const map of [ageMap, genderMap, countryMap]) {
      const key = map === ageMap ? p.age : map === genderMap ? p.gender : p.country;
      const row = map.get(key);
      if (!row) continue;
      row.viewers++;
      if (like) row.likes++;
      if (save) row.saves++;
      if (share) row.shares++;
    }
  }

  const rates = {
    view: totals.views / audience,
    completion: totals.views ? totals.completions / totals.views : 0,
    like: totals.views ? totals.likes / totals.views : 0,
    save: totals.views ? totals.saves / totals.views : 0,
    share: totals.views ? totals.shares / totals.views : 0,
  };

  const per1000 = {
    views: Math.round(rates.view * 1000),
    completions: Math.round(rates.completion * rates.view * 1000),
    likes: Math.round(rates.like * rates.view * 1000),
    saves: Math.round(rates.save * rates.view * 1000),
    shares: Math.round(rates.share * rates.view * 1000),
    watches: Math.round((watchSeconds / 60) * (1000 / audience)),
  };

  const demoRow = (label: string, s: SegmentStats): DemoRow => ({
    label,
    viewers: s.viewers,
    viewerShare: totals.views ? s.viewers / totals.views : 0,
    saveRate: s.viewers ? s.saves / s.viewers : 0,
    shareRate: s.viewers ? s.shares / s.viewers : 0,
  });

  const timeline: TimelineRow[] = TIMELINE.map((t) => ({
    label: t.label,
    impressions: Math.round(t.share * 1000),
    views: Math.round(rates.view * 1000 * t.share),
  }));

  const days: DayRow[] = DAY_SHARES.map((share, i) => {
    const cumulative = Math.round(rates.view * 1000 * share);
    const prev = i === 0 ? 0 : Math.round(rates.view * 1000 * DAY_SHARES[i - 1]);
    return { day: i + 1, views: cumulative - prev, cumulative };
  });

  const countryRows = COUNTRIES.map((c) => demoRow(c.name, countryMap.get(c.name)!)).sort(
    (a, b) => b.viewers - a.viewers,
  );

  // Rank score: each action has a target. Hitting the target scores 1.
  const score =
    100 *
    clamp01(
      0.4 * clamp01(rates.view / 0.35) +
        0.25 * clamp01(rates.completion / 0.3) +
        0.15 * clamp01(rates.like / 0.08) +
        0.1 * clamp01(rates.save / 0.02) +
        0.1 * clamp01(rates.share / 0.02),
    );

  // Long-range projection. Day 1 is the same 1,000-impression test wave. Each
  // later day adds impressions at a rate set by the score: a Strong video (80+)
  // grows reach, a lower score shrinks each day and has a ceiling. This is a
  // simple model, shown with a range so it reads as a projection, not a forecast.
  const viewsDay1 = rates.view * 1000;
  // Realistic decay model: most videos lose 30-60% of views each day.
  // Strong videos (80+) hold or grow slightly (algorithmic push).
  // Decent videos (60-80) decay slowly. Weak videos (<60) decay fast.
  const dailyGrowth =
    score >= 80
      ? 1.0 + (score - 80) / 100 * 0.4
      : score >= 60
        ? 0.78 + (score - 60) / 20 * 0.22
        : 0.4 + (score / 60) * 0.38;
  const clampedGrowth = Math.max(0.3, Math.min(1.25, dailyGrowth));
  const fastGrowth = Math.min(1.35, clampedGrowth + 0.06);
  const slowGrowth = Math.max(0.2, clampedGrowth - 0.06);
  const milestones: ReachMilestone[] = MILESTONES.map(({ target, label }) => {
    const central = daysToTarget(target, viewsDay1, clampedGrowth);
    if (central === null) return { target, label, state: "out", days: null, daysLow: null, daysHigh: null };
    if (central > REACH_HORIZON_DAYS) {
      return { target, label, state: "slow", days: null, daysLow: null, daysHigh: null };
    }
    const lowRaw = daysToTarget(target, viewsDay1, fastGrowth);
    const highRaw = daysToTarget(target, viewsDay1, slowGrowth);
    return {
      target,
      label,
      state: "reachable",
      days: Math.max(1, Math.round(central)),
      daysLow: lowRaw === null ? null : Math.max(1, Math.round(lowRaw)),
      daysHigh: highRaw === null || highRaw > REACH_HORIZON_DAYS ? null : Math.max(1, Math.round(highRaw)),
    };
  });
  const outlook: ReachOutlook = {
    dailyGrowth: clampedGrowth,
    ceiling: clampedGrowth < 1 ? Math.round(viewsDay1 / (1 - clampedGrowth)) : null,
    milestones,
  };

  const fixes: string[] = [];
  if (h < 0.55) {
    fixes.push(
      "Hook is weak: put the payoff or the problem in the first sentence. Add a number, a result, or a direct 'you'.",
    );
  }
  if (duration > 45 && rates.completion < 0.3) {
    fixes.push("Video is long for a cold start: cut to under 30s and move the payoff earlier.");
  }
  if (!input.captions) fixes.push("Add captions: most feed viewers watch muted.");
  if (!input.face) fixes.push("Show a face in the first frame. Faces stop the scroll more than graphics.");
  if (!input.cta) {
    fixes.push("Ask for one action: 'save this' or 'send it to a friend'. Without a CTA, saves and shares stay low.");
  }
  if (input.vertical === false) {
    fixes.push("This is a wide video: vertical 9:16 fills more of the phone screen and holds more viewers in the feed.");
  }
  if (tags.length > 0 && totals.matched < audience * 0.5) {
    fixes.push("Tags are narrow: most of the simulated audience has no interest match. Add one broader tag.");
  }
  if (fixes.length === 0) {
    fixes.push("Strong on every driver. Post it and check the real retention curve after 48 hours.");
  }

  return {
    audience,
    seed,
    hookScore: h,
    totals,
    rates,
    per1000,
    segments,
    duration,
    avgWatchSeconds: totals.views ? watchSeconds / totals.views : 0,
    totalWatchSeconds: watchSeconds,
    timeline,
    days,
    outlook,
    demographics: {
      age: AGE_BANDS.map((band) => demoRow(band, ageMap.get(band)!)),
      gender: GENDERS.map((g) => demoRow(g, genderMap.get(g)!)),
      country: countryRows,
    },
    score,
    fixes,
  };
}

/**
 * Start state for the reach-world visualiser. With reduced motion, start on
 * the final day with no animation.
 */
export function reachWorldStart(totalDays: number, reduceMotion: boolean): { day: number; playing: boolean } {
  const last = Math.max(1, totalDays);
  return reduceMotion ? { day: last, playing: false } : { day: 1, playing: true };
}

/**
 * Days for a stream that starts at `viewsDay1` views per day and grows by
 * `growth` each day to pass `target` total views. Null when it never does.
 */
export function daysToTarget(target: number, viewsDay1: number, growth: number): number | null {
  if (viewsDay1 <= 0 || target <= 0) return null;
  if (Math.abs(growth - 1) < 1e-9) return target / viewsDay1;
  const term = 1 + (target * (growth - 1)) / viewsDay1;
  if (term <= 0) return null;
  const days = Math.log(term) / Math.log(growth);
  return days > 0 ? days : null;
}

export function formatPct(part: number, whole: number) {
  if (whole === 0) return "0.0%";
  return `${((part / whole) * 100).toFixed(1)}%`;
}

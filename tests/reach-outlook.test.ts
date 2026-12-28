import { describe, expect, test } from "bun:test";
import { daysToTarget, simulateVideo, type ReviewInput } from "../src/lib/video-review/simulate";

const strongVideo: ReviewInput = {
  title: "3 mistakes new accounts make",
  hook: "Stop posting at the wrong time. Here is why the first 2 seconds decide everything.",
  duration: 24,
  tags: ["education", "business"],
  captions: true,
  face: true,
  cta: true,
};

const weakVideo: ReviewInput = {
  title: "my day",
  hook: "just some clips from today",
  duration: 180,
  tags: [],
  captions: false,
  face: false,
  cta: false,
  vertical: false,
};

describe("reach target projection", () => {
  test("linear growth uses views per day", () => {
    expect(daysToTarget(1000, 100, 1)).toBeCloseTo(10, 6);
  });

  test("a growing stream needs fewer days for bigger targets, and returns null when reach shrinks below the target", () => {
    const small = daysToTarget(25_000, 300, 1.2);
    const big = daysToTarget(1_000_000, 300, 1.2);
    expect(small).not.toBeNull();
    expect(big).not.toBeNull();
    expect(big!).toBeGreaterThan(small!);
    // Shrinking reach has a ceiling of 300 / (1 - 0.7) = 1000 views.
    expect(daysToTarget(900, 300, 0.7)).not.toBeNull();
    expect(daysToTarget(2000, 300, 0.7)).toBeNull();
  });

  test("a strong video can reach 1M views in the projection, with an ordered day range", () => {
    const r = simulateVideo(strongVideo);
    const byLabel = new Map(r.outlook.milestones.map((m) => [m.label, m]));

    for (const label of ["1K", "5K", "25K", "50K", "100K", "500K", "1M"]) {
      expect(byLabel.has(label)).toBe(true);
    }

    const m25k = byLabel.get("25K")!;
    const m50k = byLabel.get("50K")!;
    const m1m = byLabel.get("1M")!;

    expect(m25k.state).toBe("reachable");
    expect(m50k.state).toBe("reachable");
    expect(m1m.state).toBe("reachable");
    expect(m25k.days!).toBeLessThanOrEqual(m50k.days!);
    expect(m50k.days!).toBeLessThanOrEqual(m1m.days!);

    for (const m of [m25k, m50k, m1m]) {
      expect(m.days!).toBeGreaterThan(0);
      if (m.daysLow !== null) expect(m.daysLow).toBeLessThanOrEqual(m.days!);
      if (m.daysHigh !== null) expect(m.daysHigh).toBeGreaterThanOrEqual(m.days!);
    }
    expect(r.outlook.ceiling).toBeNull();
  });

  test("a weak video has a ceiling and cannot reach 1M views", () => {
    const r = simulateVideo(weakVideo);
    expect(r.outlook.dailyGrowth).toBeLessThan(1);
    expect(r.outlook.ceiling).not.toBeNull();
    const m1m = r.outlook.milestones.find((m) => m.label === "1M")!;
    expect(m1m.state).toBe("out");
    expect(m1m.days).toBeNull();
  });

  test("the projection is deterministic", () => {
    const a = simulateVideo(strongVideo);
    const b = simulateVideo(strongVideo);
    expect(a.outlook).toEqual(b.outlook);
  });
});

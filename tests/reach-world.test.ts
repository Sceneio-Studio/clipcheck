import { describe, expect, test } from "bun:test";
import { reachWorldStart, simulateVideo } from "../src/lib/video-review/simulate";

describe("reach world reduced-motion start", () => {
  test("starts on the last day and does not play when reduced motion is on", () => {
    expect(reachWorldStart(7, true)).toEqual({ day: 7, playing: false });
  });

  test("starts on day 1 and plays when reduced motion is off", () => {
    expect(reachWorldStart(7, false)).toEqual({ day: 1, playing: true });
  });

  test("never goes below day 1", () => {
    expect(reachWorldStart(0, true)).toEqual({ day: 1, playing: false });
    expect(reachWorldStart(0, false)).toEqual({ day: 1, playing: true });
  });

  test("shows the final cumulative views for a simulated video", () => {
    const result = simulateVideo({
      title: "3 mistakes new accounts make",
      hook: "Stop posting at the wrong time. Here is why the first 2 seconds decide everything.",
      duration: 24,
      tags: ["education", "business"],
      captions: true,
      face: true,
      cta: true,
    });

    const start = reachWorldStart(result.days.length, true);
    const finalDay = result.days[start.day - 1];

    expect(start).toEqual({ day: 7, playing: false });
    expect(result.days).toHaveLength(7);
    expect(finalDay.cumulative).toBe(result.per1000.views);
    // Day 1 carries the most views, and each later day adds fewer.
    for (let i = 1; i < result.days.length; i++) {
      expect(result.days[i].views).toBeLessThanOrEqual(result.days[i - 1].views);
    }
  });
});

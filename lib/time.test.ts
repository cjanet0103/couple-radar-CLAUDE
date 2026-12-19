import { describe, expect, it } from "vitest";
import { groupForecastByDate, pickCongestionLevel } from "./time";
import type { Congestion } from "./types";

const c: Congestion = {
  area: "명동 관광특구",
  updatedAt: "2026-12-19T13:00:00+09:00",
  now: "약간 붐빔",
  forecast: [
    { time: "2026-12-24T18:00:00+09:00", level: "붐빔" },
    { time: "2026-12-25T00:00:00+09:00", level: "여유" },
  ],
  isSample: true,
};

describe("시간 선택", () => {
  it("지금 → 실시간 값", () => {
    expect(pickCongestionLevel(c, { kind: "now" })).toBe("약간 붐빔");
  });
  it("예측 시간 → 그 시간 값", () => {
    expect(pickCongestionLevel(c, { kind: "forecast", time: "2026-12-25T00:00:00+09:00" })).toBe("여유");
  });
  it("없는 시간 → null", () => {
    expect(pickCongestionLevel(c, { kind: "forecast", time: "2026-12-25T09:00:00+09:00" })).toBeNull();
  });
  it("날짜별로 묶는다", () => {
    expect(groupForecastByDate(c)).toEqual([
      { date: "2026-12-24", dateLabel: "12/24", options: [{ time: "2026-12-24T18:00:00+09:00", hourLabel: "18시" }] },
      { date: "2026-12-25", dateLabel: "12/25", options: [{ time: "2026-12-25T00:00:00+09:00", hourLabel: "0시" }] },
    ]);
  });
});

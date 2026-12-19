import { describe, expect, it } from "vitest";
import { calcScore, congestionToB, getSpotA, scoreToLevel } from "./score";
import { getCongestion, getPlaces, getSpots } from "./data";
import type { Spot } from "./types";

describe("calcScore — PRD 4-1 합치기 예시", () => {
  it("신세계 본점 앞: A=100, 약간 붐빔 → 82 🔴", () => {
    expect(calcScore(100, 70)).toEqual({ score: 82, level: "red", congestionMissing: false });
  });
  it("신세계 본점 앞 새벽: A=100, 여유 → 46 🟠", () => {
    expect(calcScore(100, 10)).toMatchObject({ score: 46, level: "orange" });
  });
  it("명동 쇼핑거리: A=38, 약간 붐빔 → 31 🟡", () => {
    expect(calcScore(38, 70)).toMatchObject({ score: 31, level: "yellow" });
  });
  it("명동 쇼핑거리 한산: A=38, 여유 → 17 🟡", () => {
    expect(calcScore(38, 10)).toMatchObject({ score: 17, level: "yellow" });
  });
});

describe("calcScore — 값이 없을 때", () => {
  it("A가 없으면 ⚪, 점수 없음", () => {
    expect(calcScore(null, 70)).toEqual({ score: null, level: "gray", congestionMissing: false });
  });
  it("B가 없으면 40(보통)으로 계산하고 표시", () => {
    // 100 × (0.4 + 0.6 × 0.4) = 64
    expect(calcScore(100, null)).toEqual({ score: 64, level: "red", congestionMissing: true });
  });
});

describe("색 구간 — PRD 4-2", () => {
  it.each([
    [0, "green"],
    [14, "green"],
    [15, "yellow"],
    [34, "yellow"],
    [35, "orange"],
    [54, "orange"],
    [55, "red"],
    [100, "red"],
  ] as const)("%i점 → %s", (score, level) => {
    expect(scoreToLevel(score)).toBe(level);
  });
  it("점수 없음 → gray", () => {
    expect(scoreToLevel(null)).toBe("gray");
  });
});

describe("혼잡 단계 → B", () => {
  it("붐빔 100, 약간 붐빔 70, 보통 40, 여유 10", () => {
    expect(congestionToB("붐빔")).toBe(100);
    expect(congestionToB("약간 붐빔")).toBe(70);
    expect(congestionToB("보통")).toBe(40);
    expect(congestionToB("여유")).toBe(10);
  });
});

describe("⚪ 데이터 부족 규칙", () => {
  const base: Spot = {
    id: "t",
    name: "테스트",
    area: "명동 관광특구",
    lat: 0,
    lng: 0,
    aScore: 80,
    blogPostCount: 100,
    evidence: ["근거1", "근거2", "근거3"],
    evidenceLinks: [],
    isSample: true,
  };
  it("정상이면 A 그대로", () => expect(getSpotA(base)).toBe(80));
  it("블로그 글 20개 미만이면 null", () =>
    expect(getSpotA({ ...base, blogPostCount: 19 })).toBeNull());
  it("근거가 1개뿐이면 null", () =>
    expect(getSpotA({ ...base, evidence: ["근거1"] })).toBeNull());
});

describe("가짜 데이터가 약속한 형식에 맞는지", () => {
  it("spots, places, congestion 모두 읽힌다", () => {
    expect(getSpots().length).toBeGreaterThanOrEqual(4);
    expect(getPlaces().length).toBeGreaterThanOrEqual(10);
    expect(getCongestion().area).toBe("명동 관광특구");
  });
});

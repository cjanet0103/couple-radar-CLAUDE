import { describe, expect, it } from "vitest";
import { distanceMeters } from "./geo";
import { isRecommendable } from "./places";
import { calcScore } from "./score";
import type { Place, Spot } from "./types";

const spot: Spot = {
  id: "s", name: "스팟", area: "명동 관광특구", lat: 37.5606, lng: 126.981,
  aScore: 100, blogPostCount: 100, evidence: ["a", "b"], evidenceLinks: [], isSample: true,
};
const scored = [{ spot, result: calcScore(100, 70) }];
// 위도 0.001도 ≈ 111m
const place = (dLat: number, extra: Partial<Place> = {}): Place => ({
  id: "p", name: "장소", category: "카페", lat: spot.lat + dLat, lng: spot.lng,
  soloOk: "확인 필요", oneLine: "한 줄", link: "", isSample: true, ...extra,
});

describe("거리 계산", () => {
  it("위도 0.001도는 약 111m", () => {
    expect(Math.round(distanceMeters(spot, place(0.001)))).toBe(111);
  });
});

describe("네가 갈 곳 규칙 (PRD 4-4)", () => {
  it("150m 안은 제외", () => expect(isRecommendable(place(0.001), scored)).toBe(false));
  it("150~400m는 후보", () => expect(isRecommendable(place(0.0025), scored)).toBe(true));
  it("400m 밖은 제외", () => expect(isRecommendable(place(0.005), scored)).toBe(false));
  it("혼자 가능 확인 안 된 밥집은 제외", () =>
    expect(isRecommendable(place(0.0025, { category: "밥집" }), scored)).toBe(false));
  it("혼자 가능 확인된 밥집은 후보", () =>
    expect(isRecommendable(place(0.0025, { category: "밥집", soloOk: "확인됨" }), scored)).toBe(true));
});

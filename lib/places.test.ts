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

import { getPlacesNearSpot, mapAppLink } from "./places";

describe("스팟 근처 3곳 (PRD 4-4)", () => {
  const p = (id: string, dLat: number, category: Place["category"], soloOk: Place["soloOk"] = "확인됨"): Place => ({
    ...place(dLat, { category, soloOk }),
    id,
    name: id,
  });
  const list = [
    p("too-close", 0.001, "카페"),
    p("cafe-200", 0.0018, "카페"),
    p("cafe-250", 0.00225, "카페"),
    p("cafe-280", 0.0025, "카페"),
    p("food-300", 0.0027, "밥집"),
    p("food-unknown", 0.002, "밥집", "확인 필요"),
    p("see-350", 0.0031, "구경"),
    p("far", 0.005, "구경"),
  ];

  it("최대 3곳, 종류를 섞고 가까운 순", () => {
    const ids = getPlacesNearSpot("s", list, scored).map((n) => n.place.id);
    expect(ids).toEqual(["cafe-200", "food-300", "see-350"]);
  });
  it("거리를 m로 알려준다", () => {
    const [first] = getPlacesNearSpot("s", list, scored);
    expect(Math.round(first.distance)).toBe(200);
  });
  it("다른 🔴 스팟 150m 안 장소는 제외", () => {
    const other: Spot = { ...spot, id: "hot", lat: spot.lat + 0.0018 };
    const two = [...scored, { spot: other, result: calcScore(100, 70) }];
    const ids = getPlacesNearSpot("s", list, two).map((n) => n.place.id);
    expect(ids).not.toContain("cafe-200");
  });
  it("후보가 없으면 빈 목록", () => {
    expect(getPlacesNearSpot("s", [p("far", 0.005, "카페")], scored)).toEqual([]);
  });
  it("지도 앱 링크", () => {
    expect(mapAppLink(p("카페A", 0.002, "카페"))).toContain("map.kakao.com/link/map/");
  });
});

import { routeLink } from "./places";

describe("카카오맵 길찾기 링크", () => {
  const target: Place = {
    id: "x", name: "예시 카페", category: "카페", lat: 37.56, lng: 126.98,
    soloOk: "확인됨", oneLine: "한 줄", link: "", isSample: true,
  };
  it("내 위치가 있으면 도보 길찾기", () => {
    expect(routeLink(target, { lat: 37.5, lng: 127 })).toBe(
      "https://map.kakao.com/link/by/walk/%EB%82%B4%20%EC%9C%84%EC%B9%98,37.500000,127.000000/%EC%98%88%EC%8B%9C%20%EC%B9%B4%ED%8E%98,37.56,126.98",
    );
  });
  it("내 위치가 없으면 도착지만", () => {
    expect(routeLink(target, null)).toBe(
      "https://map.kakao.com/link/to/%EC%98%88%EC%8B%9C%20%EC%B9%B4%ED%8E%98,37.56,126.98",
    );
  });
});

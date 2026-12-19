import { distanceMeters } from "./geo";
import type { ScoreResult } from "./score";
import type { Place, Spot } from "./types";

/**
 * 장소 추천 규칙 (PRD 4-4)
 * 결과 지도의 "네가 갈 곳" 핀에 쓴다.
 */
export const MIN_DISTANCE = 150;
export const MAX_DISTANCE = 400;

type Scored = { spot: Spot; result: ScoreResult };

/** 장소가 추천 규칙을 통과하는지 */
export function isRecommendable(place: Place, scored: Scored[]): boolean {
  // 7. 밥집은 혼자 가능을 확인한 곳만
  if (place.category === "밥집" && place.soloOk !== "확인됨") return false;

  const dists = scored.map((s) => ({ s, d: distanceMeters(place, s.spot) }));
  // 1. 어떤 스팟이든 150m 안이면 제외 (스팟 바로 옆은 같이 붐빔)
  if (dists.some(({ d }) => d < MIN_DISTANCE)) return false;
  // 3. 🔴·🟠 스팟 150m 안 제외 (1번에 포함되지만 규칙을 분명히 남긴다)
  if (
    dists.some(
      ({ s, d }) => (s.result.level === "red" || s.result.level === "orange") && d < MIN_DISTANCE,
    )
  )
    return false;
  // 2. 가장 가까운 스팟에서 400m 안이어야 후보
  return dists.some(({ d }) => d <= MAX_DISTANCE);
}

export function getRecommendedPlaces(places: Place[], scored: Scored[]): Place[] {
  return places.filter((p) => isRecommendable(p, scored));
}

export type NearPlace = {
  place: Place;
  /** 선택한 스팟에서의 거리 (m) */
  distance: number;
  /** 장소에서 가장 가까운 스팟의 커플 온도 (추정). 없으면 null */
  nearScore: number | null;
};

const CATEGORIES = ["밥집", "카페", "구경"] as const;

/** 지도 앱 링크 (카카오맵, 이름과 좌표로 연다) */
export function mapAppLink(place: Place): string {
  return `https://map.kakao.com/link/map/${encodeURIComponent(place.name)},${place.lat},${place.lng}`;
}

/**
 * 카카오맵 길찾기 링크 (PRD W5: 길찾기는 지도 앱으로)
 * 내 위치를 알면 내 위치 → 장소 도보 길찾기, 모르면 장소를 도착지로만 연다.
 * 위치는 링크에만 담기고 서버에 보내거나 저장하지 않는다.
 */
export function routeLink(place: Place, from: { lat: number; lng: number } | null): string {
  const to = `${encodeURIComponent(place.name)},${place.lat},${place.lng}`;
  if (!from) return `https://map.kakao.com/link/to/${to}`;
  const start = `${encodeURIComponent("내 위치")},${from.lat.toFixed(6)},${from.lng.toFixed(6)}`;
  return `https://map.kakao.com/link/by/walk/${start}/${to}`;
}

/**
 * 선택한 스팟 근처의 한산한 장소 최대 3곳 (PRD 4-4)
 * 1. 선택 스팟 150m 안 제외  2. 150~400m만 후보  3. 다른 🔴·🟠 스팟 150m 안 제외
 * 4. 가까운 순, 가능하면 종류를 섞는다  7. 밥집은 혼자 가능 확인된 곳만
 */
export function getPlacesNearSpot(
  spotId: string,
  places: Place[],
  scored: Scored[],
  limit = 3,
): NearPlace[] {
  const target = scored.find((s) => s.spot.id === spotId);
  if (!target) return [];

  const candidates: NearPlace[] = [];
  for (const place of places) {
    if (place.category === "밥집" && place.soloOk !== "확인됨") continue;
    const distance = distanceMeters(place, target.spot);
    if (distance < MIN_DISTANCE || distance > MAX_DISTANCE) continue;
    const nearHot = scored.some(
      (s) =>
        s.spot.id !== spotId &&
        (s.result.level === "red" || s.result.level === "orange") &&
        distanceMeters(place, s.spot) < MIN_DISTANCE,
    );
    if (nearHot) continue;
    const nearest = [...scored].sort(
      (x, y) => distanceMeters(place, x.spot) - distanceMeters(place, y.spot),
    )[0];
    candidates.push({ place, distance, nearScore: nearest?.result.score ?? null });
  }
  candidates.sort((x, y) => x.distance - y.distance);

  // 종류별로 가장 가까운 곳을 먼저 하나씩, 남은 자리는 가까운 순
  const picked: NearPlace[] = [];
  for (const cat of CATEGORIES) {
    const c = candidates.find((n) => n.place.category === cat);
    if (c && picked.length < limit) picked.push(c);
  }
  for (const c of candidates) {
    if (picked.length >= limit) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked.sort((x, y) => x.distance - y.distance);
}

/** 결과 지도 전체 보기용: 각 스팟 근처 3곳을 합친 목록 (중복 제거) */
export function getOverviewPlaces(places: Place[], scored: Scored[]): Place[] {
  const ids = new Set<string>();
  for (const s of scored) {
    if (s.result.score === null) continue;
    for (const n of getPlacesNearSpot(s.spot.id, places, scored)) ids.add(n.place.id);
  }
  return places.filter((p) => ids.has(p.id));
}

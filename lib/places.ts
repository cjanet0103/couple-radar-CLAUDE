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

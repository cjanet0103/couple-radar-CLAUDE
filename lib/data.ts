import { z } from "zod";
import spotsJson from "@/data/spots.json";
import placesJson from "@/data/places.json";
import congestionJson from "@/data/congestion.json";
import {
  CongestionSchema,
  PlaceSchema,
  SpotSchema,
  type Congestion,
  type Place,
  type Spot,
} from "./types";

/**
 * 데이터 읽기 창구 (PRD 6-3)
 * 화면은 JSON 파일을 직접 읽지 않고 이 함수들만 쓴다.
 * 읽을 때 형식 검사(zod)를 해서, 잘못된 값이 들어오면 바로 알 수 있게 한다.
 */

export function getSpots(): Spot[] {
  return z.array(SpotSchema).parse(spotsJson);
}

export function getPlaces(): Place[] {
  return z.array(PlaceSchema).parse(placesJson);
}

/** 명동 전체 혼잡도 (지금은 예시 값. 5단계 이후 서울 실시간 도시데이터로 교체) */
export function getCongestion(): Congestion {
  return CongestionSchema.parse(congestionJson);
}

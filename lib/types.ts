import { z } from "zod";

/**
 * 데이터 약속 (PRD 5장, 6-3)
 * 화면이 쓰는 데이터 형식은 여기 한 곳에서 정한다.
 * A·B 담당자의 실제 값 형식이 정해지면 이 파일과 lib/data.ts만 고친다.
 */

/** 스팟: 커플이 몰릴 수 있는 곳 */
export const SpotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  area: z.string().min(1), // 실시간 도시데이터 구역 이름 (예: 명동 관광특구)
  lat: z.number(),
  lng: z.number(),
  /** A. 커플 성향 점수 0~100. 아직 없거나 자료가 부족하면 null */
  aScore: z.number().min(0).max(100).nullable(),
  /** "{스팟} 크리스마스" 블로그 검색 결과 수. 20 미만이면 데이터 부족(⚪) */
  blogPostCount: z.number().int().min(0).nullable(),
  /** 화면에 보여줄 근거 (최대 3줄) */
  evidence: z.array(z.string().min(1)).max(3),
  evidenceLinks: z.array(z.string()).default([]),
  /** 가짜(예시) 데이터 여부. true면 화면에 "예시 데이터" 표시 */
  isSample: z.boolean(),
});

export const PlaceCategorySchema = z.enum(["밥집", "카페", "구경"]);
export const SoloOkSchema = z.enum(["확인됨", "확인 필요"]);

/** 장소: 스팟을 피해 갈 덜 붐비는 곳 */
export const PlaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: PlaceCategorySchema,
  lat: z.number(),
  lng: z.number(),
  soloOk: SoloOkSchema,
  oneLine: z.string().min(1),
  link: z.string(),
  note: z.string().optional(),
  isSample: z.boolean(),
});

/** 서울 실시간 도시데이터 혼잡 단계 (PRD 4-1 B) */
export const CongestionLevelSchema = z.enum(["붐빔", "약간 붐빔", "보통", "여유"]);

/** B. 명동 전체 혼잡도: 지금 값 + 시간별 예측 */
export const CongestionSchema = z.object({
  area: z.string().min(1),
  updatedAt: z.string(), // ISO 시각
  now: CongestionLevelSchema.nullable(),
  forecast: z.array(
    z.object({
      time: z.string(), // ISO 시각
      level: CongestionLevelSchema,
    }),
  ),
  isSample: z.boolean(),
});

export type Spot = z.infer<typeof SpotSchema>;
export type Place = z.infer<typeof PlaceSchema>;
export type PlaceCategory = z.infer<typeof PlaceCategorySchema>;
export type CongestionLevel = z.infer<typeof CongestionLevelSchema>;
export type Congestion = z.infer<typeof CongestionSchema>;

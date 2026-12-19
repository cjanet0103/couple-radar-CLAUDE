import type { CongestionLevel, Spot } from "./types";

/**
 * 커플 온도 계산 (PRD 4-1, 4-2)
 * 커플 온도 = A(커플 성향, 0~100) × (0.4 + 0.6 × B/100)
 * 점수는 이 파일의 calcScore로만 계산한다.
 * 숫자(구간, 가중치)는 참고 초안이라 담당자가 정하면 여기만 고친다.
 */

export type RadarLevel = "green" | "yellow" | "orange" | "red" | "gray";

export const LEVEL_INFO: Record<
  RadarLevel,
  { emoji: string; label: string; color: string }
> = {
  // 색은 디자인 가이드(GUIDE.md). 한산은 회색 계열: 초록은 솔로 추천과 겹치기 때문
  green: { emoji: "⚪", label: "한산해요", color: "#8E8E93" },
  yellow: { emoji: "🟡", label: "보통", color: "#FFCF33" },
  orange: { emoji: "🟠", label: "데이트 활동 활발", color: "#FF8B3D" },
  red: { emoji: "🔴", label: "데이트 핫스팟", color: "#FF4D55" },
  gray: { emoji: "❔", label: "데이터 부족", color: "#5A5A5F" },
};

/** B가 없을 때 쓰는 기본값 (보통) */
export const DEFAULT_B = 40;

/** 블로그 글이 이보다 적으면 ⚪ 데이터 부족 */
export const MIN_BLOG_POSTS = 20;

/** 혼잡 단계 → B 점수 */
export function congestionToB(level: CongestionLevel): number {
  switch (level) {
    case "붐빔":
      return 100;
    case "약간 붐빔":
      return 70;
    case "보통":
      return 40;
    case "여유":
      return 10;
  }
}

/** 점수 → 5단계 색 */
export function scoreToLevel(score: number | null): RadarLevel {
  if (score === null) return "gray";
  if (score < 15) return "green";
  if (score < 35) return "yellow";
  if (score < 55) return "orange";
  return "red";
}

/** 스팟의 A 값. 자료가 부족하면 null (⚪, 점수를 내지 않음) */
export function getSpotA(spot: Spot): number | null {
  if (spot.aScore === null) return null;
  if (spot.blogPostCount === null || spot.blogPostCount < MIN_BLOG_POSTS) return null;
  if (spot.evidence.length < 2) return null;
  return spot.aScore;
}

export type ScoreResult = {
  /** 0~100 정수. 데이터 부족이면 null */
  score: number | null;
  level: RadarLevel;
  /** B가 없어서 기본값(40)으로 계산했는지 → 화면에 "혼잡도 연동 전" 표시 */
  congestionMissing: boolean;
};

export function calcScore(a: number | null, b: number | null): ScoreResult {
  const congestionMissing = b === null;
  if (a === null) {
    return { score: null, level: "gray", congestionMissing };
  }
  const bValue = b ?? DEFAULT_B;
  const raw = a * (0.4 + 0.6 * (bValue / 100));
  const score = Math.round(Math.min(100, Math.max(0, raw)));
  return { score, level: scoreToLevel(score), congestionMissing };
}

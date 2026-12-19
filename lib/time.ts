import type { Congestion, CongestionLevel } from "./types";

/**
 * 시간 선택 (PRD M3, 4-3)
 * "지금"을 고르면 실시간 값, 날짜·시간을 고르면 그 시간의 예측 값을 쓴다.
 * 시각 문자열은 한국 시간(+09:00) ISO 형식이라 글자를 잘라서 읽는다.
 */

export type TimeSelection = { kind: "now" } | { kind: "forecast"; time: string };

export type TimeOption = { time: string; hourLabel: string };
export type DateGroup = { date: string; dateLabel: string; options: TimeOption[] };

/** 예측 목록을 날짜별로 묶는다 (예: 12/24 → 12시, 15시 ...) */
export function groupForecastByDate(congestion: Congestion): DateGroup[] {
  const groups: DateGroup[] = [];
  for (const f of congestion.forecast) {
    const date = f.time.slice(0, 10); // 2026-12-24
    const [, mm, dd] = date.split("-");
    const hour = Number(f.time.slice(11, 13));
    let group = groups.find((g) => g.date === date);
    if (!group) {
      group = { date, dateLabel: `${Number(mm)}/${Number(dd)}`, options: [] };
      groups.push(group);
    }
    group.options.push({ time: f.time, hourLabel: `${hour}시` });
  }
  return groups;
}

/** 고른 시간의 혼잡 단계. 없으면 null (→ B=40, "혼잡도 연동 전") */
export function pickCongestionLevel(
  congestion: Congestion,
  selection: TimeSelection,
): CongestionLevel | null {
  if (selection.kind === "now") return congestion.now;
  return congestion.forecast.find((f) => f.time === selection.time)?.level ?? null;
}

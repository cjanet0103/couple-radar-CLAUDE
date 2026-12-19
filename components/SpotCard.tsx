"use client";

import { mapAppLink, type NearPlace } from "@/lib/places";
import { LEVEL_INFO, type ScoreResult } from "@/lib/score";
import type { CongestionLevel, Spot } from "@/lib/types";

type Props = {
  spot: Spot;
  result: ScoreResult;
  congestionLevel: CongestionLevel | null;
  congestionTime: string; // 표시용 (예: "지금", "12/25 0시")
  updatedAt: string; // ISO
  isSample: boolean;
  nearPlaces: NearPlace[];
  onClose: () => void;
};

const hhmm = (iso: string) => iso.slice(11, 16);

/** 스팟 상세 카드 (PRD 3-2) */
export default function SpotCard({
  spot,
  result,
  congestionLevel,
  congestionTime,
  updatedAt,
  isSample,
  nearPlaces,
  onClose,
}: Props) {
  const info = LEVEL_INFO[result.level];

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1100] mx-auto w-full max-w-[480px]">
      <div className="max-h-[72vh] overflow-y-auto rounded-t-lg bg-canvas px-5 pt-3 pb-8 shadow-[0_-4px_16px_rgba(0,0,0,0.15)]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-hairline" />

        {/* 머리: 이름, 색, 점수 */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold">{spot.name}</h2>
            <span className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: info.color }} />
              {info.label}
              <span className="rounded-full bg-surface-soft px-2 py-0.5 text-[11px] font-semibold">추정치</span>
              {isSample && (
                <span className="rounded-full bg-surface-soft px-2 py-0.5 text-[11px] font-semibold">예시 데이터</span>
              )}
            </span>
          </div>
          <div className="text-right">
            {result.score === null ? (
              <span className="text-sm text-muted">점수 없음</span>
            ) : (
              <>
                <div className="text-[11px] text-muted">커플 출몰 지수</div>
                <div className="text-3xl font-bold" style={{ color: info.color }}>{result.score}</div>
              </>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="-mr-1 h-8 w-8 shrink-0 rounded-full bg-surface-soft text-lg leading-none"
          >
            ×
          </button>
        </div>

        {/* 근거 */}
        <section className="mt-4 flex flex-col gap-1.5">
          <h3 className="text-sm font-semibold">레이더 근거</h3>
          {result.score === null && <p className="text-sm text-muted">아직 자료가 적어요</p>}
          <ul className="flex flex-col gap-1 text-sm text-body">
            {spot.evidence.map((e) => (
              <li key={e}>· {e}</li>
            ))}
          </ul>
        </section>

        {/* 혼잡도 */}
        <section className="mt-3 rounded-sm bg-surface-soft px-3 py-2 text-sm">
          {congestionLevel ? (
            <>
              <b>{congestionTime}</b> 명동 전체 기준 혼잡도 <b>{congestionLevel}</b>
              <span className="text-muted"> · {hhmm(updatedAt)} 기준</span>
            </>
          ) : (
            <span>혼잡도 연동 전, 커플 성향 기준</span>
          )}
        </section>

        {/* 근처 한산한 곳 */}
        <section className="mt-5 flex flex-col gap-2">
          <h3 className="text-base font-semibold">🟢 근처 한산한 곳 (네가 갈 곳)</h3>
          {nearPlaces.length === 0 ? (
            <p className="text-sm text-muted">근처에 보여드릴 곳이 아직 없어요</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {nearPlaces.map(({ place, distance, nearScore }) => (
                <li key={place.id} className="flex flex-col gap-1 rounded-md border border-hairline px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {place.name} <span className="text-sm font-normal text-muted">· {place.category}</span>
                    </span>
                    {place.soloOk === "확인됨" && (
                      <span className="shrink-0 rounded-full bg-[#e9f7ef] px-2 py-0.5 text-[11px] font-semibold text-[#126b45]">
                        혼자 가기 편해요
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-body">{place.oneLine}</p>
                  <p className="text-xs text-muted">
                    스팟에서 {Math.round(distance)}m
                    {nearScore !== null && `, 근처 커플 온도 ${nearScore}`} · 추정
                  </p>
                  <a
                    href={mapAppLink(place)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex h-10 items-center justify-center rounded-sm border border-ink text-sm font-medium"
                  >
                    지도 앱에서 보기
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-muted">
            장소 한 곳의 혼잡도는 알 수 없어서, 거리 기반으로 추정했어요.
          </p>
        </section>
      </div>
    </div>
  );
}

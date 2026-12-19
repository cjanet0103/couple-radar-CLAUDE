"use client";

import type { ReactNode } from "react";
import { LEVEL_TITLE, PLACE_COPY } from "@/lib/copy";
import type { NearPlace } from "@/lib/places";
import { LEVEL_INFO, type ScoreResult } from "@/lib/score";
import type { CongestionLevel, Place, Spot } from "@/lib/types";

const CATEGORY_ICON: Record<Place["category"], string> = { 밥집: "🍲", 카페: "☕", 구경: "🖼️" };

/** 아래에서 올라오는 시트 틀 (디자인: 위쪽 radius 30, 손잡이 40×5) */
export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`sheet-in absolute inset-x-0 bottom-0 z-[1100] max-h-[72%] overflow-y-auto overscroll-contain rounded-t-[30px] bg-sheet px-5 pt-[22px] pb-7 shadow-[0_-4px_20px_rgba(0,0,0,0.3)] ${className}`}
    >
      <i className="absolute top-2 left-1/2 block h-[5px] w-10 -translate-x-1/2 rounded-full bg-[#6E6E74]" />
      {children}
    </div>
  );
}

export function Cta({ children, onClick, href }: { children: ReactNode; onClick?: () => void; href?: string }) {
  const cls =
    "flex h-14 w-full items-center justify-center rounded-[28px] bg-cta text-[18px] font-semibold text-white active:opacity-90";
  if (href)
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  return (
    <button className={cls} onClick={onClick}>
      {children}
    </button>
  );
}

const Note = ({ isSample }: { isSample: boolean }) => (
  <p className="mt-3 text-center text-xs text-sub">커플 온도는 추정치{isSample && " · 예시 데이터"}</p>
);

/** 3. 메인 지도: 접힌 시트 "지금 명동에서 제일 위험한 곳" */
export function MainSheet({
  top,
  isSample,
  onOpen,
  onInfo,
}: {
  top: { spot: Spot; result: ScoreResult } | null;
  isSample: boolean;
  onOpen: () => void;
  onInfo: () => void;
}) {
  return (
    <Sheet>
      {top ? (
        <button className="flex h-16 w-full items-center gap-3 text-left" onClick={onOpen}>
          <span className="text-[28px]" aria-hidden>
            🚨
          </span>
          <span className="flex-1">
            <span className="block text-sm leading-[18px] text-sub">지금 명동에서 제일 위험한 곳 · 추정</span>
            <b className="block text-xl leading-[26px] font-bold">{top.spot.name}</b>
          </span>
          <span className="text-2xl text-sub" aria-hidden>
            ›
          </span>
        </button>
      ) : (
        <p className="py-4 text-sub">레이더가 아직 눈을 못 떴어요. 자료가 부족해서 판단 보류.</p>
      )}
      <p className="mt-2 text-center text-xs text-sub">
        커플 온도는 추정치{isSample && " · 예시 데이터"} ·{" "}
        <button className="underline" onClick={onInfo}>
          출처·계산 방식
        </button>
      </p>
    </Sheet>
  );
}

/** 6. 스팟 상세: "거긴 가지 마요" */
export function SpotSheet({
  spot,
  result,
  copy,
  congestionLevel,
  congestionTime,
  updatedAt,
  isSample,
  onAlts,
}: {
  spot: Spot;
  result: ScoreResult;
  copy: string;
  congestionLevel: CongestionLevel | null;
  congestionTime: string;
  updatedAt: string;
  isSample: boolean;
  onAlts: () => void;
}) {
  const color = LEVEL_INFO[result.level].color;
  const pos = Math.max(0, Math.min(100, result.score ?? 0));
  const icons = ["❤️", "📸", "📈"];
  return (
    <Sheet>
      <p className="text-sm text-sub">{spot.name}</p>
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-[28px] leading-[34px] font-bold tracking-[-0.4px]">{LEVEL_TITLE[result.level]}</h2>
        <span className="text-[34px] leading-[38px] font-bold tracking-[-0.06em]" style={{ color }}>
          {result.score === null ? "?" : `${result.score}°`}
        </span>
      </div>
      <p className="mt-1.5 text-[17px] leading-[22px] text-[#D1D1D6]">{copy}</p>

      {/* 온도 막대 */}
      <div
        className={`relative my-5 h-3.5 rounded-[7px] ${result.score === null ? "bg-[#3A3A3C]" : ""}`}
        style={
          result.score === null
            ? undefined
            : { background: "linear-gradient(90deg,#8E8E93,#FFCF33 30%,#FF8B3D 55%,#FF4D55)" }
        }
        role="img"
        aria-label={`커플 온도 추정 ${result.score ?? "데이터 부족"}`}
      >
        {result.score !== null && (
          <i
            className="absolute -top-[5px] h-6 w-6 -translate-x-1/2 rounded-full bg-white shadow-[0_1px_6px_rgba(0,0,0,0.28)]"
            style={{ left: `${pos}%` }}
          />
        )}
      </div>

      {/* 근거 3줄 */}
      <div className="mb-5 grid gap-2.5 text-[15px]">
        {result.score === null && <p className="text-sub">아직 자료가 적어요</p>}
        {spot.evidence.slice(0, 2).map((e, i) => (
          <div key={e} className="flex items-center gap-2.5">
            <span aria-hidden>{icons[i]}</span>
            {e}
          </div>
        ))}
        <div className="flex items-center gap-2.5">
          <span aria-hidden>{icons[2]}</span>
          {congestionLevel
            ? `${congestionTime} 명동 전체 ${congestionLevel} (${updatedAt.slice(11, 16)} 기준)`
            : "혼잡도 연동 전, 커플 성향 기준"}
        </div>
      </div>

      <Cta onClick={onAlts}>대신 갈 곳 보기</Cta>
      <Note isSample={isSample} />
    </Sheet>
  );
}

/** 7. 대신 갈 곳: "솔로는 여기로 도망치세요" */
export function AltsSheet({
  spot,
  near,
  isSample,
  onPlace,
}: {
  spot: Spot;
  near: NearPlace[];
  isSample: boolean;
  onPlace: (id: string) => void;
}) {
  return (
    <Sheet>
      <h2 className="text-[24px] leading-[30px] font-bold">솔로는 여기로 도망치세요</h2>
      <p className="mt-1 text-[15px] text-sub">{spot.name}에서 150~400m · 거리 기반 추정</p>
      {near.length === 0 ? (
        <p className="py-10 text-center text-[15px] text-sub">근처에 보여드릴 곳이 아직 없어요</p>
      ) : (
        <ul className="mt-3">
          {near.map(({ place, distance }) => (
            <li key={place.id} className="border-b border-line last:border-0">
              <button className="flex w-full items-center gap-3.5 py-3 text-left" onClick={() => onPlace(place.id)}>
                <span className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl bg-[#3A3A3C] text-[28px]" aria-hidden>
                  {CATEGORY_ICON[place.category]}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[17px] leading-[22px] font-semibold">{place.name}</b>
                  <span className="block text-sm leading-5 text-[#D1D1D6]">{place.oneLine}</span>
                  <span className="block text-sm leading-5 text-sub">
                    {place.category} · {Math.round(distance)}m ·{" "}
                    {place.soloOk === "확인됨"
                      ? place.category === "밥집"
                        ? "혼밥 확인됨"
                        : "혼자 가기 편해요"
                      : "혼자 가능 여부 확인 필요"}
                  </span>
                </span>
                <span className="text-2xl text-sub" aria-hidden>
                  ›
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Note isSample={isSample} />
    </Sheet>
  );
}

/** 8. 장소 선택: "지도 앱에서 열기" */
export function PlaceSheet({
  place,
  fromSpot,
  distance,
  route,
  hasMyLocation,
  isSample,
  onOther,
}: {
  place: Place;
  fromSpot: Spot | null;
  distance: number | null;
  route: string;
  hasMyLocation: boolean;
  isSample: boolean;
  onOther: () => void;
}) {
  return (
    <Sheet>
      <div className="flex h-24 items-center justify-center rounded-[20px] bg-[#3A3A3C] text-[44px]" aria-hidden>
        {CATEGORY_ICON[place.category]}
      </div>
      <h2 className="mt-4 text-[26px] leading-[32px] font-bold">{place.name}</h2>
      <p className="text-[15px] text-sub">
        {place.category}
        {fromSpot && distance !== null && ` · ${fromSpot.name}에서 ${Math.round(distance)}m`}
      </p>
      <p className="mt-3 text-[17px] text-[#D1D1D6]">{PLACE_COPY}</p>
      <p className={`mt-1 text-[15px] font-semibold ${place.soloOk === "확인됨" ? "text-[#4CD97B]" : "text-sub"}`}>
        {place.soloOk === "확인됨" ? (place.category === "밥집" ? "혼밥 확인됨" : "혼자 가기 편해요") : "혼자 가능 여부 확인 필요"}
        {" · "}
        {place.oneLine}
      </p>
      <div className="mt-5">
        <Cta href={route}>{hasMyLocation ? "내 위치에서 길찾기 (카카오맵)" : "지도 앱에서 열기"}</Cta>
      </div>
      <button className="mt-1.5 block h-11 w-full text-center text-[17px] font-semibold text-accent" onClick={onOther}>
        다른 곳 보기
      </button>
      <Note isSample={isSample} />
    </Sheet>
  );
}

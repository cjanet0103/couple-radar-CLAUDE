"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { distanceMeters, MYEONGDONG, NEAR_MYEONGDONG_METERS } from "@/lib/geo";
import { getOverviewPlaces, getPlacesNearSpot } from "@/lib/places";
import { calcScore, congestionToB, getSpotA, LEVEL_INFO, type RadarLevel } from "@/lib/score";
import { groupForecastByDate, pickCongestionLevel, type TimeSelection } from "@/lib/time";
import type { Congestion, Place, Spot } from "@/lib/types";
import type { LatLng, ScoredSpot } from "./RadarMap";
import SpotCard from "./SpotCard";

// 지도는 브라우저에서만 그린다
const RadarMap = dynamic(() => import("./RadarMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-soft" />,
});

const LEGEND: RadarLevel[] = ["green", "yellow", "orange", "red", "gray"];
const SCAN_MS = 2200;

type Phase = "idle" | "scanning" | "result";
type LocStatus = "finding" | "ok" | "fail";

export default function RadarView({
  spots,
  places,
  congestion,
}: {
  spots: Spot[];
  places: Place[];
  congestion: Congestion;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [locStatus, setLocStatus] = useState<LocStatus>("finding");
  const [selection, setSelection] = useState<TimeSelection>({ kind: "now" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dateGroups = useMemo(() => groupForecastByDate(congestion), [congestion]);
  const [activeDate, setActiveDate] = useState(dateGroups[0]?.date ?? "");

  // 내 위치 찾기 (브라우저 안에서만 쓰고 저장하지 않음)
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      queueMicrotask(() => setLocStatus("fail"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocStatus("ok");
      },
      () => setLocStatus("fail"),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  // 스캔 화면 → 결과
  useEffect(() => {
    if (phase !== "scanning") return;
    const t = setTimeout(() => setPhase("result"), SCAN_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const level = pickCongestionLevel(congestion, selection);
  const b = level ? congestionToB(level) : null;
  const scored: ScoredSpot[] = useMemo(
    () => spots.map((spot) => ({ spot, result: calcScore(getSpotA(spot), b) })),
    [spots, b],
  );
  const overviewPlaces = useMemo(() => getOverviewPlaces(places, scored), [places, scored]);
  const selected = scored.find((s) => s.spot.id === selectedId) ?? null;
  const nearPlaces = useMemo(
    () => (selectedId ? getPlacesNearSpot(selectedId, places, scored) : []),
    [selectedId, places, scored],
  );
  const mapPlaces = selected ? nearPlaces.map((n) => n.place) : overviewPlaces;
  const safePlaces = overviewPlaces;
  const timeLabel =
    selection.kind === "now"
      ? "지금"
      : `${Number(selection.time.slice(5, 7))}/${Number(selection.time.slice(8, 10))} ${Number(selection.time.slice(11, 13))}시`;

  const top = scored
    .filter((s) => s.result.score !== null)
    .sort((x, y) => (y.result.score ?? 0) - (x.result.score ?? 0))
    .slice(0, 3);

  const farFromMyeongdong =
    myLocation !== null && distanceMeters(myLocation, MYEONGDONG) > NEAR_MYEONGDONG_METERS;
  const isSample = congestion.isSample || spots.some((s) => s.isSample);
  const activeGroup = dateGroups.find((g) => g.date === activeDate);
  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm ${
      on ? "border-ink bg-ink text-white" : "border-hairline bg-canvas text-ink"
    }`;

  return (
    <main className="relative flex flex-1 flex-col">
      <header className="flex flex-col gap-1 px-4 pt-5 pb-3">
        <h1 className="text-[22px] font-bold">커플 레이더망</h1>
        <p className="text-sm text-body">
          커플은 보기 싫은데, 솔로도 밖에 나가고는 싶을 때? 레이더망으로 피해보자.
        </p>
      </header>

      {/* 결과 화면: 시간 선택 */}
      {phase === "result" && (
        <section className="flex flex-col gap-2 px-4 pb-3" aria-label="시간 선택">
          <div className="flex gap-2 overflow-x-auto">
            <button className={chip(selection.kind === "now")} onClick={() => setSelection({ kind: "now" })}>
              지금
            </button>
            {dateGroups.map((g) => (
              <button
                key={g.date}
                className={chip(selection.kind === "forecast" && activeDate === g.date)}
                onClick={() => {
                  setActiveDate(g.date);
                  setSelection({ kind: "forecast", time: g.options[0].time });
                }}
              >
                {g.dateLabel}
              </button>
            ))}
          </div>
          {selection.kind === "forecast" && activeGroup && (
            <div className="flex gap-2 overflow-x-auto">
              {activeGroup.options.map((o) => (
                <button
                  key={o.time}
                  className={chip(selection.time === o.time)}
                  onClick={() => setSelection({ kind: "forecast", time: o.time })}
                >
                  {o.hourLabel}
                </button>
              ))}
            </div>
          )}
          <p className="text-xs text-muted">
            명동 전체 기준 혼잡도: <b className="text-ink">{level ?? "혼잡도 연동 전, 커플 성향 기준"}</b>
            {isSample && " · 예시 데이터"}
          </p>
        </section>
      )}

      {/* 지도 */}
      <section
        className={`relative w-full border-y border-hairline ${
          phase === "result" ? "h-[52vh] min-h-[320px]" : "h-[62vh] min-h-[380px]"
        }`}
      >
        <RadarMap
          phase={phase}
          myLocation={myLocation}
          scored={scored}
          places={mapPlaces}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />

        {/* 레이더 스캔 화면 */}
        {phase === "scanning" && (
          <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center gap-6 bg-ink/85 text-white">
            <div className="relative h-56 w-56 overflow-hidden rounded-full border-2 border-primary/70">
              <div className="absolute inset-[22%] rounded-full border border-primary/40" />
              <div className="absolute inset-[44%] rounded-full border border-primary/40" />
              <div className="radar-sweep absolute inset-0 rounded-full" />
              <div className="absolute inset-0 m-auto h-3 w-3 animate-ping rounded-full bg-primary" />
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold">커플 주파수 스캔 중...</p>
              <p className="mt-1 text-sm text-white/70">명동 반경 신호 감지 중</p>
            </div>
          </div>
        )}
      </section>

      {/* 첫 화면: 발동 버튼 */}
      {phase === "idle" && (
        <section className="flex flex-col gap-2 px-4 py-4">
          <p className="text-xs text-muted">
            {locStatus === "finding" && "내 위치 찾는 중..."}
            {locStatus === "fail" && "내 위치를 못 찾았어요. 명동 기준으로 보여드릴게요."}
            {locStatus === "ok" && (farFromMyeongdong ? "지금은 명동만 스캔할 수 있어요." : "📍 내 위치 확인 완료")}
          </p>
          <button
            className="h-14 w-full rounded-sm bg-primary text-base font-semibold text-white active:bg-primary-active"
            onClick={() => setPhase("scanning")}
          >
            명동 커플 레이더망 발동하기
          </button>
        </section>
      )}

      {phase === "result" && (
        <>
          {/* 범례 */}
          <section className="flex flex-wrap gap-x-3 gap-y-1 px-4 py-3 text-xs text-body" aria-label="색 범례">
            {LEGEND.map((lv) => (
              <span key={lv} className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: LEVEL_INFO[lv].color }} />
                {LEVEL_INFO[lv].label}
              </span>
            ))}
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-white bg-[#22a06b] ring-1 ring-[#22a06b]" />
              네가 갈 곳
            </span>
          </section>

          {/* 지금 가지마 TOP */}
          <section className="flex flex-col gap-2 px-4 pb-4">
            <h2 className="text-base font-semibold">지금 가지마 TOP</h2>
            <p className="-mt-1 text-xs text-muted">지도의 스팟이나 아래 목록을 누르면 근처 한산한 곳을 알려드려요.</p>
            <ol className="flex flex-col gap-2">
              {top.map(({ spot, result }, i) => {
                const info = LEVEL_INFO[result.level];
                return (
                  <li
                    key={spot.id}
                    onClick={() => setSelectedId(spot.id)}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-hairline px-4 py-3"
                  >
                    <span className="flex flex-col text-sm">
                      <span className="font-semibold">{i + 1}. {spot.name}</span>
                      <span className="text-xs text-muted">{info.emoji} {info.label}</span>
                    </span>
                    <span className="text-right text-sm">
                      커플 출몰 지수 <b style={{ color: info.color }}>{result.score}</b>
                      <span className="ml-1 text-[11px] text-muted">추정</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* 네가 갈 곳 */}
          <section className="flex flex-col gap-2 px-4 pb-8">
            <h2 className="text-base font-semibold">🟢 네가 갈 곳</h2>
            {safePlaces.length === 0 ? (
              <p className="text-sm text-muted">근처에 보여드릴 곳이 아직 없어요</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {safePlaces.map((p) => (
                  <li key={p.id} className="flex flex-col rounded-md border border-hairline px-4 py-3">
                    <span className="text-sm font-semibold">
                      {p.name} <span className="font-normal text-muted">· {p.category}</span>
                    </span>
                    <span className="text-xs text-body">{p.oneLine}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-muted">
              장소 혼잡도는 거리 기반 추정이에요.{isSample && " 예시 데이터입니다."}
            </p>
          </section>
        </>
      )}
      {phase === "result" && selected && (
        <SpotCard
          spot={selected.spot}
          result={selected.result}
          congestionLevel={level}
          congestionTime={timeLabel}
          updatedAt={congestion.updatedAt}
          isSample={isSample}
          nearPlaces={nearPlaces}
          onClose={() => setSelectedId(null)}
        />
      )}
    </main>
  );
}

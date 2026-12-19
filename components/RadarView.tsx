"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { pickCopy, REALTIME_FAIL_COPY, seedFrom } from "@/lib/copy";
import { distanceMeters, MYEONGDONG, NEAR_MYEONGDONG_METERS } from "@/lib/geo";
import { getOverviewPlaces, getPlacesNearSpot, routeLink } from "@/lib/places";
import { calcScore, congestionToB, getSpotA } from "@/lib/score";
import { groupForecastByDate, pickCongestionLevel, type TimeSelection } from "@/lib/time";
import type { Congestion, Place, Spot } from "@/lib/types";
import Footer from "./Footer";
import type { LatLng, MapView, ScoredSpot } from "./RadarMap";
import { AltsSheet, Cta, MainSheet, PlaceSheet, Sheet, SpotSheet } from "./Sheets";

// 지도는 브라우저에서만 그린다
const RadarMap = dynamic(() => import("./RadarMap"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex animate-pulse items-center justify-center bg-map text-sm text-sub">
      레이더 준비 중...
    </div>
  ),
});

const SCAN_MS = 2600; // 디자인: 2.6초 스캔
const FOUND_MS = 900; // "커플 출몰 지역 n곳 발견!" 0.9초
const SHEET_H: Record<MapView, number> = { map: 150, spot: 400, alts: 420, place: 440 };

type Phase = "idle" | "scanning" | "found" | "result";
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
  const [view, setView] = useState<MapView>("map");
  const [spotId, setSpotId] = useState<string | null>(null);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [placeFromAlts, setPlaceFromAlts] = useState(false);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [locStatus, setLocStatus] = useState<LocStatus>("finding");
  const [selection, setSelection] = useState<TimeSelection>({ kind: "now" });
  const [copySalt, setCopySalt] = useState(0);
  const [infoOpen, setInfoOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const dateGroups = useMemo(() => groupForecastByDate(congestion), [congestion]);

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

  const level = pickCongestionLevel(congestion, selection);
  const b = level ? congestionToB(level) : null;
  const scored: ScoredSpot[] = useMemo(
    () => spots.map((spot) => ({ spot, result: calcScore(getSpotA(spot), b) })),
    [spots, b],
  );
  const ranked = useMemo(
    () =>
      scored
        .filter((s) => s.result.score !== null)
        .sort((x, y) => (y.result.score ?? 0) - (x.result.score ?? 0)),
    [scored],
  );
  const top = ranked[0] ?? null;
  const foundCount = scored.filter((s) => s.result.level === "red" || s.result.level === "orange" || s.result.level === "yellow").length;

  // 스캔 → 발견 → 결과 (누르면 건너뜀)
  const finishScan = useCallback(() => {
    setPhase("result");
    setView("map");
    setSpotId(top?.spot.id ?? null);
  }, [top]);
  useEffect(() => {
    if (phase === "scanning") {
      const t = setTimeout(() => setPhase("found"), SCAN_MS);
      return () => clearTimeout(t);
    }
    if (phase === "found") {
      const t = setTimeout(finishScan, FOUND_MS);
      return () => clearTimeout(t);
    }
  }, [phase, finishScan]);

  const overview = useMemo(() => getOverviewPlaces(places, scored), [places, scored]);
  const near = useMemo(() => (spotId ? getPlacesNearSpot(spotId, places, scored) : []), [spotId, places, scored]);
  const selectedSpot = scored.find((s) => s.spot.id === spotId) ?? null;
  const selectedPlace = places.find((p) => p.id === placeId) ?? null;

  const mapPlaces = useMemo(() => {
    if (view === "spot") return [];
    if (view === "alts" || (view === "place" && placeFromAlts)) return near;
    // 메인 지도: 제일 위험한 곳 근처 3곳만 트리로 (너무 빽빽하지 않게)
    const topNear = top ? getPlacesNearSpot(top.spot.id, places, scored) : [];
    return (topNear.length > 0 ? topNear.map((n) => n.place) : overview).map((place) => ({ place }));
  }, [view, placeFromAlts, near, overview, top, places, scored]);

  const isSample = congestion.isSample || spots.some((s) => s.isSample) || places.some((p) => p.isSample);
  const timeLabel =
    selection.kind === "now"
      ? "지금"
      : `${Number(selection.time.slice(5, 7))}/${Number(selection.time.slice(8, 10))} ${Number(selection.time.slice(11, 13))}시`;
  const farFromMyeongdong = myLocation !== null && distanceMeters(myLocation, MYEONGDONG) > NEAR_MYEONGDONG_METERS;

  const openSpot = (id: string) => {
    setPhase("result");
    setSpotId(id);
    setPlaceId(null);
    setView("spot");
  };
  const openPlace = (id: string, fromAlts: boolean) => {
    const place = places.find((p) => p.id === id);
    if (!place) return;
    setPhase("result");
    if (!fromAlts) {
      // 지도에서 바로 누른 경우: 가장 가까운 스팟을 기준으로 거리 표시
      const nearest = [...scored].sort((x, y) => distanceMeters(place, x.spot) - distanceMeters(place, y.spot))[0];
      setSpotId(nearest?.spot.id ?? null);
    }
    setPlaceFromAlts(fromAlts);
    setPlaceId(id);
    setView("place");
  };
  const back = () => {
    if (view === "place") setView(placeFromAlts ? "alts" : "map");
    else if (view === "alts") setView("spot");
    else setView("map");
    setPlaceId(null);
  };

  const showSheetsView = phase === "result" ? view : null;
  const placeDistance = selectedPlace && selectedSpot ? distanceMeters(selectedPlace, selectedSpot.spot) : null;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-map">
      <RadarMap
        view={phase === "result" ? view : "map"}
        showPins
        myLocation={myLocation}
        scored={scored}
        places={mapPlaces}
        spotId={phase === "result" ? spotId : null}
        placeId={placeId}
        sheetHeight={phase === "result" ? SHEET_H[view] : 140}
        onSpot={openSpot}
        onPlace={(id) => openPlace(id, view === "alts")}
      />

      {/* 위쪽: 뒤로 / 시간 선택 */}
      {phase === "result" && view !== "map" && (
        <button
          onClick={back}
          aria-label="뒤로"
          className="glass absolute top-4 left-4 z-[1000] flex h-11 w-11 items-center justify-center rounded-full text-2xl"
        >
          ‹
        </button>
      )}
      {phase === "result" && (
        <button
          onClick={() => setTimeOpen(true)}
          className="glass absolute top-4 left-1/2 z-[1000] flex h-11 -translate-x-1/2 items-center gap-2 rounded-full px-[18px] text-[17px] font-semibold whitespace-nowrap"
          aria-label="시간 선택"
        >
          🕒 {timeLabel} · 명동 {level ?? "연동 전"} <span className="text-sub">▾</span>
        </button>
      )}
      {phase === "result" && selection.kind === "now" && level === null && !congestion.isSample && (
        <p className="glass absolute top-[68px] left-1/2 z-[1000] -translate-x-1/2 rounded-full px-4 py-2 text-sm">
          {REALTIME_FAIL_COPY}
        </p>
      )}

      {/* 1. 첫 화면: CTA */}
      {phase === "idle" && (
        <div className="absolute inset-x-5 bottom-6 z-[1000] flex flex-col gap-2">
          <p className="glass mx-auto rounded-full px-4 py-2 text-center text-[13px] text-[#D1D1D6]">
            {locStatus === "finding" && "내 위치 찾는 중..."}
            {locStatus === "fail" && "내 위치를 못 찾았어요. 명동 기준으로 보여드릴게요."}
            {locStatus === "ok" && (farFromMyeongdong ? "지금은 명동만 스캔할 수 있어요." : "현재 내 위치 확인 완료")}
          </p>
          <Cta
            onClick={() => {
              setCopySalt(Date.now() % 997);
              setPhase("scanning");
            }}
          >
            명동에 커플레이더 발동하기
          </Cta>
        </div>
      )}

      {/* 2. 레이더 스캔 */}
      {(phase === "scanning" || phase === "found") && (
        <button
          className="absolute inset-0 z-[1300] flex flex-col items-center bg-black text-center"
          onClick={finishScan}
          aria-label="스캔 건너뛰기"
        >
          <div className="relative mt-[18%] h-[300px] w-[300px]">
            {[300, 220, 140, 70].map((d, i) => (
              <span
                key={d}
                className="absolute rounded-full"
                style={{
                  width: d,
                  height: d,
                  left: (300 - d) / 2,
                  top: (300 - d) / 2,
                  background: `rgba(255,77,85,${0.12 + i * 0.08})`,
                }}
              />
            ))}
            <span className="radar-ripple absolute inset-0 rounded-full border-2 border-[#FF4D55]" />
            <span className="radar-ripple absolute inset-0 rounded-full border-2 border-[#FF4D55]" style={{ animationDelay: "1.2s" }} />
            <span className="radar-sweep absolute inset-0 rounded-full" />
            {[
              [220, 90, 2.11],
              [250, 140, 2.33],
              [60, 200, 0.95],
              [200, 230, 0.42],
            ].map(([x, y, d]) => (
              <span key={`${x}-${y}`} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
                <span className="radar-heart text-2xl" style={{ animationDelay: `${d}s` }}>
                  ❤️
                </span>
              </span>
            ))}
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[56px]">😎</span>
          </div>
          <div className="mt-10 px-6">
            <h2 className="text-[34px] leading-[42px] font-bold">커플 레이더망</h2>
            <p className="mt-3 text-[19px] leading-7 text-[#D1D1D6]">
              커플은 보기 싫은데
              <br />
              나가고는 싶을 때, 레이더로 피하세요
            </p>
            <p className="mt-14 text-[15px] text-[#A6A6AD]">
              {phase === "scanning" ? (
                <>
                  커플 주파수 스캔 중<i className="dt">.</i>
                  <i className="dt">.</i>
                  <i className="dt">.</i>
                </>
              ) : (
                <span className="font-semibold text-accent">커플 출몰 지역 {foundCount}곳 발견!</span>
              )}
            </p>
          </div>
        </button>
      )}

      {/* 3~8. 시트 */}
      {showSheetsView === "map" && (
        <MainSheet
          top={top}
          isSample={isSample}
          onOpen={() => top && openSpot(top.spot.id)}
          onInfo={() => setInfoOpen(true)}
        />
      )}
      {showSheetsView === "spot" && selectedSpot && (
        <SpotSheet
          spot={selectedSpot.spot}
          result={selectedSpot.result}
          copy={pickCopy(selectedSpot.result.level, seedFrom(selectedSpot.spot.id, copySalt))}
          congestionLevel={level}
          congestionTime={timeLabel}
          updatedAt={congestion.updatedAt}
          isSample={isSample}
          onAlts={() => setView("alts")}
        />
      )}
      {showSheetsView === "alts" && selectedSpot && (
        <AltsSheet spot={selectedSpot.spot} near={near} isSample={isSample} onPlace={(id) => openPlace(id, true)} />
      )}
      {showSheetsView === "place" && selectedPlace && (
        <PlaceSheet
          place={selectedPlace}
          fromSpot={selectedSpot?.spot ?? null}
          distance={placeDistance}
          route={routeLink(selectedPlace, myLocation)}
          hasMyLocation={myLocation !== null}
          isSample={isSample}
          onOther={back}
        />
      )}

      {/* 시간 선택 시트 */}
      {timeOpen && (
        <div className="absolute inset-0 z-[1400] bg-black/50" onClick={() => setTimeOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <Sheet>
              <h2 className="text-xl font-bold">언제 갈 건가요?</h2>
              <p className="mt-1 text-sm text-sub">고른 시간의 명동 혼잡도로 다시 계산해요 · 추정</p>
              <div className="mt-4 flex flex-col gap-3">
                <button
                  onClick={() => {
                    setSelection({ kind: "now" });
                    setTimeOpen(false);
                  }}
                  className={`h-10 w-fit rounded-[20px] border-[1.5px] px-4 text-[15px] font-semibold ${
                    selection.kind === "now" ? "border-accent bg-[rgb(120,34,42)]" : "border-[#48484C]"
                  }`}
                >
                  지금
                </button>
                {dateGroups.map((g) => (
                  <div key={g.date} className="flex flex-col gap-2">
                    <span className="text-sm text-sub">{g.dateLabel}</span>
                    <div className="flex flex-wrap gap-2">
                      {g.options.map((o) => {
                        const on = selection.kind === "forecast" && selection.time === o.time;
                        return (
                          <button
                            key={o.time}
                            onClick={() => {
                              setSelection({ kind: "forecast", time: o.time });
                              setTimeOpen(false);
                            }}
                            className={`h-10 rounded-[20px] border-[1.5px] px-4 text-[15px] font-semibold ${
                              on ? "border-accent bg-[rgb(120,34,42)]" : "border-[#48484C]"
                            }`}
                          >
                            {o.hourLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Sheet>
          </div>
        </div>
      )}

      {/* 출처·계산 방식 시트 */}
      {infoOpen && (
        <div className="absolute inset-0 z-[1400] bg-black/50" onClick={() => setInfoOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <Sheet>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">출처와 계산 방식</h2>
                <button onClick={() => setInfoOpen(false)} aria-label="닫기" className="h-9 w-9 rounded-full bg-[#2C2C2F] text-lg">
                  ×
                </button>
              </div>
              <Footer isSample={isSample} />
            </Sheet>
          </div>
        </div>
      )}
    </main>
  );
}

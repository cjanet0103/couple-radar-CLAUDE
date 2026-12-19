"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MYEONGDONG } from "@/lib/geo";
import { LEVEL_INFO, type ScoreResult } from "@/lib/score";
import type { Place, Spot } from "@/lib/types";

export type ScoredSpot = { spot: Spot; result: ScoreResult };
export type LatLng = { lat: number; lng: number };
export type MapView = "map" | "spot" | "alts" | "place";

type Props = {
  view: MapView;
  showPins: boolean;
  myLocation: LatLng | null;
  scored: ScoredSpot[];
  /** 지도에 띄울 솔로 장소 (거리 라벨이 있으면 함께 표시) */
  places: { place: Place; distance?: number }[];
  spotId: string | null;
  placeId: string | null;
  /** 아래 시트가 가리는 높이 (px). 핀이 시트에 가리지 않게 맞춘다 */
  sheetHeight: number;
  onSpot: (id: string) => void;
  onPlace: (id: string) => void;
};

const CATEGORY_ICON: Record<Place["category"], string> = { 밥집: "🍲", 카페: "☕", 구경: "🖼️" };

/** 커플 핀: 온도 말풍선 + 원 + 이름 (디자인 GUIDE: 원 56px, 테두리 3px 온도 색) */
function coupleIcon(name: string, score: number | null, color: string, on: boolean, dim: boolean) {
  const temp = score === null ? "?" : `${score}°`;
  const html = `
    <div class="cpn${dim ? " dim" : ""}">
      <span class="bb" style="background:${color}40;color:${color}">${temp}</span>
      <span class="cph${on ? " on" : ""}" style="border-color:${color};--c:${color}"><span class="ph heart" style="color:${color}">♥</span></span>
      <span class="nm2">${name}</span>
    </div>`;
  return L.divIcon({ html, className: "pin-wrap", iconSize: [120, 110], iconAnchor: [60, 66] });
}

/** 멀리서 본 솔로 핀: 트리만 (디자인 GUIDE "멀리서는 트리만") */
function treeIcon() {
  return L.divIcon({ html: '<span class="tree-only">🎄</span>', className: "pin-wrap", iconSize: [40, 40], iconAnchor: [20, 20] });
}

/** 솔로 핀: 초록 테두리 원 + 트리 + 이름 */
function soloIcon(place: Place, label: string, on: boolean, dim: boolean) {
  const html = `
    <div class="cpn solo${dim ? " dim" : ""}">
      <span class="cph${on ? " on" : ""}" style="border-color:#34C759;--c:#34C759"><span class="ph">${CATEGORY_ICON[place.category]}</span><i class="tree">🎄</i></span>
      <span class="nm2 g">${label}</span>
    </div>`;
  return L.divIcon({ html, className: "pin-wrap", iconSize: [120, 84], iconAnchor: [60, 30] });
}

const meIcon = (withLabel: boolean) =>
  L.divIcon({
    html: `<span class="me">${withLabel ? '<span class="glass ml">현재 내 위치</span>' : ""}<i class="md0"></i></span>`,
    className: "pin-wrap",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

/** 지도 (지도 그림: OpenStreetMap + CARTO 어두운 지도, 키 불필요). 카카오맵으로 바꾸려면 이 파일만 고친다. */
export default function RadarMap(props: Props) {
  const { view, showPins, myLocation, scored, places, spotId, placeId, sheetHeight } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const meRef = useRef<L.Marker | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const cbRef = useRef({ onSpot: props.onSpot, onPlace: props.onPlace });
  useEffect(() => {
    cbRef.current = { onSpot: props.onSpot, onPlace: props.onPlace };
  }, [props.onSpot, props.onPlace]);

  // 지도는 한 번만 만든다
  useEffect(() => {
    if (!boxRef.current || mapRef.current) return;
    const map = L.map(boxRef.current, { zoomControl: false, attributionControl: true }).setView(
      [MYEONGDONG.lat, MYEONGDONG.lng],
      16,
    );
    // 키가 필요 없는 OpenStreetMap 지도를 필터로 어둡게 (디자인의 어두운 지도)
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
      className: "dark-tiles",
    }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    // 디자인 GUIDE: 멀리서 보면 핀을 작게 (0.85~1.1)
    const box = boxRef.current;
    const setScale = () => box.style.setProperty("--pin-scale", String(map.getZoom() >= 17 ? 1 : 0.8));
    setScale();
    map.on("zoomend", setScale);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(boxRef.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      meRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // 내 위치 (파란 점)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !myLocation) return;
    const at: L.LatLngExpression = [myLocation.lat, myLocation.lng];
    if (meRef.current) meRef.current.setLatLng(at);
    else meRef.current = L.marker(at, { icon: meIcon(true), zIndexOffset: 1000, interactive: false }).addTo(map);
  }, [myLocation]);

  // 핀 그리기 + 화면에 맞추기
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (!showPins) {
      const c = myLocation ?? MYEONGDONG;
      map.setView([c.lat, c.lng], 16);
      return;
    }

    const visibleSpots =
      view === "spot" || view === "alts" ? scored.filter((s) => s.spot.id === spotId) : scored;
    for (const { spot, result } of visibleSpots) {
      const color = LEVEL_INFO[result.level].color;
      const on = spot.id === spotId && view !== "place";
      const dim = view === "place" && spot.id !== spotId;
      L.marker([spot.lat, spot.lng], {
        icon: coupleIcon(spot.name, result.score, color, on, dim),
        zIndexOffset: on ? 800 : 400,
        title: `${spot.name} 커플 온도 추정 ${result.score ?? "데이터 부족"}`,
      })
        .on("click", () => cbRef.current.onSpot(spot.id))
        .addTo(layer);
    }

    for (const { place, distance } of places) {
      const on = place.id === placeId;
      const dim = view === "place" && !on;
      const label = distance !== undefined ? `${place.category} ${Math.round(distance)}m` : place.name;
      L.marker([place.lat, place.lng], {
        icon: view === "map" ? treeIcon() : soloIcon(place, label, on, dim),
        zIndexOffset: on ? 900 : 600,
        title: `솔로 추천 ${place.name}`,
      })
        .on("click", () => cbRef.current.onPlace(place.id))
        .addTo(layer);
    }

    // 장소 선택: 스팟에서 장소까지 점선
    const spot = scored.find((s) => s.spot.id === spotId)?.spot;
    const place = places.find((p) => p.place.id === placeId)?.place;
    if (view === "place" && spot && place) {
      L.polyline(
        [
          [spot.lat, spot.lng],
          [place.lat, place.lng],
        ],
        { color: "#34C759", weight: 4, dashArray: "2 10", lineCap: "round", interactive: false },
      ).addTo(layer);
    }

    const focus: L.LatLngTuple[] =
      view === "place" && place && spot
        ? [
            [spot.lat, spot.lng],
            [place.lat, place.lng],
          ]
        : [
            ...visibleSpots.map(({ spot: s }) => [s.lat, s.lng] as L.LatLngTuple),
            ...places.map(({ place: p }) => [p.lat, p.lng] as L.LatLngTuple),
          ];
    if (focus.length === 0) return;
    map.flyToBounds(L.latLngBounds(focus), {
      paddingTopLeft: [40, 110],
      paddingBottomRight: [50, sheetHeight + 40],
      duration: 0.6,
      maxZoom: 18,
    });
  }, [view, showPins, scored, places, spotId, placeId, sheetHeight, myLocation]);

  return <div ref={boxRef} className="absolute inset-0 bg-[#1E1E22]" aria-label="커플 레이더 지도" />;
}

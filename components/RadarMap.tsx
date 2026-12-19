"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MYEONGDONG } from "@/lib/geo";
import { LEVEL_INFO, type ScoreResult } from "@/lib/score";
import type { Place, Spot } from "@/lib/types";

export type ScoredSpot = { spot: Spot; result: ScoreResult };
export type LatLng = { lat: number; lng: number };

type Props = {
  phase: "idle" | "scanning" | "result";
  myLocation: LatLng | null;
  scored: ScoredSpot[];
  places: Place[];
  selectedId: string | null;
  onSelect: (spotId: string) => void;
};

const pinIcon = (html: string, className: string) =>
  L.divIcon({ html, className, iconSize: [32, 32], iconAnchor: [16, 30] });

/** 지도 (지도 그림은 OpenStreetMap, 키 불필요). 지도 종류를 바꾸려면 이 파일만 고친다. */
export default function RadarMap({ phase, myLocation, scored, places, selectedId, onSelect }: Props) {
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const meRef = useRef<L.Marker | null>(null);
  const resultLayerRef = useRef<L.LayerGroup | null>(null);

  // 지도는 한 번만 만든다
  useEffect(() => {
    if (!boxRef.current || mapRef.current) return;
    const map = L.map(boxRef.current, { zoomControl: false }).setView([MYEONGDONG.lat, MYEONGDONG.lng], 16);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    mapRef.current = map;
    resultLayerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
      meRef.current = null;
      resultLayerRef.current = null;
    };
  }, []);

  // 내 위치 핀
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !myLocation) return;
    const at: L.LatLngExpression = [myLocation.lat, myLocation.lng];
    if (meRef.current) meRef.current.setLatLng(at);
    else
      meRef.current = L.marker(at, { icon: pinIcon("📍", "radar-pin"), zIndexOffset: 1000 })
        .bindTooltip("내 위치", { permanent: true, direction: "top", offset: [0, -28], className: "radar-tip" })
        .addTo(map);
    if (phase === "idle") map.setView(at, 16);
  }, [myLocation, phase]);

  // 결과: 명동으로 이동하고 스팟·네가 갈 곳 표시
  useEffect(() => {
    const map = mapRef.current;
    const layer = resultLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (phase !== "result") return;

    for (const { spot, result } of scored) {
      const info = LEVEL_INFO[result.level];
      const text =
        result.score === null
          ? `${spot.name}<br/>${info.emoji} 데이터 부족`
          : `${spot.name}<br/>${info.emoji} 커플 출몰 ${result.score} <small>추정</small>`;
      const selected = spot.id === selectedId;
      if (selectedId && !selected) {
        // 다른 스팟을 고른 동안에는 작게 표시
        L.circleMarker([spot.lat, spot.lng], {
          radius: 9, color: "#ffffff", weight: 2, fillColor: info.color, fillOpacity: 0.6,
        })
          .on("click", () => onSelectRef.current(spot.id))
          .addTo(layer);
        continue;
      }
      L.circleMarker([spot.lat, spot.lng], {
        radius: selected ? 20 : 16,
        color: selected ? "#222222" : "#ffffff",
        weight: 3,
        fillColor: info.color,
        fillOpacity: 0.95,
      })
        .bindTooltip(text, { permanent: true, direction: "top", offset: [0, -14], className: "radar-tip" })
        .on("click", () => onSelectRef.current(spot.id))
        .addTo(layer);
    }
    for (const p of places) {
      L.marker([p.lat, p.lng], { icon: pinIcon("✓", "safe-pin") })
        .bindTooltip("네가 갈 곳", {
          permanent: true,
          direction: "bottom",
          offset: [0, 2],
          className: "radar-tip safe-tip",
        })
        .addTo(layer);
    }
    const focus = selectedId ? scored.filter((s) => s.spot.id === selectedId) : scored;
    const points: L.LatLngTuple[] = [
      ...focus.map(({ spot }) => [spot.lat, spot.lng] as L.LatLngTuple),
      ...places.map((p) => [p.lat, p.lng] as L.LatLngTuple),
    ];
    if (points.length > 0) map.flyToBounds(L.latLngBounds(points), { padding: [40, 40], duration: 0.8 });
    else map.flyTo([MYEONGDONG.lat, MYEONGDONG.lng], 16, { duration: 0.8 });
  }, [phase, scored, places, selectedId]);

  return <div ref={boxRef} className="h-full w-full" aria-label="커플 레이더 지도" />;
}

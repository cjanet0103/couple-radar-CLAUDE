import { ImageResponse } from "next/og";

// 링크 공유 미리보기 이미지 (PRD S4, 5단계 OG)
// 기본 글꼴에 한글이 없어서 그림에는 영문만 쓰고, 한글 제목·설명은 메타 태그로 보낸다.
export const alt = "커플 레이더망 — 크리스마스 명동 커플 회피 지도";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const ring = (d: number, o: number) => ({
    position: "absolute" as const,
    width: d,
    height: d,
    borderRadius: 9999,
    border: `3px solid rgba(255,56,92,${o})`,
  });
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 80px",
          background: "#222222",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 30, color: "#ff385c", fontWeight: 700, letterSpacing: 4 }}>
            CHRISTMAS · MYEONGDONG
          </div>
          <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1 }}>COUPLE RADAR</div>
          <div style={{ fontSize: 34, color: "#dddddd" }}>Couples ahead? Dodge them.</div>
        </div>
        <div style={{ position: "relative", width: 340, height: 340, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={ring(330, 0.9)} />
          <div style={ring(240, 0.6)} />
          <div style={ring(120, 0.4)} />
          <div style={{ position: "absolute", width: 34, height: 34, borderRadius: 9999, background: "#ff385c", top: 70, left: 220 }} />
          <div style={{ position: "absolute", width: 24, height: 24, borderRadius: 9999, background: "#ff8a00", top: 210, left: 80 }} />
          <div style={{ position: "absolute", width: 26, height: 26, borderRadius: 9999, background: "#22a06b", top: 250, left: 250 }} />
        </div>
      </div>
    ),
    size,
  );
}

import { getCongestion, getSpots } from "@/lib/data";
import { calcScore, congestionToB, getSpotA, LEVEL_INFO } from "@/lib/score";

// 2단계 임시 확인 화면: 가짜 데이터로 점수와 색이 계산되는지 본다.
// 3단계에서 지도 화면으로 바뀐다.
export default function Home() {
  const spots = getSpots();
  const congestion = getCongestion();
  const b = congestion.now ? congestionToB(congestion.now) : null;
  const isSample = congestion.isSample || spots.some((s) => s.isSample);

  return (
    <main className="flex flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] font-bold">커플 레이더망</h1>
        <p className="text-base text-body">
          커플은 보기 싫은데, 솔로도 밖에 나가고는 싶을 때? 레이더망으로 피해보자.
        </p>
      </header>

      <section className="flex flex-col gap-1 text-sm text-muted">
        <p>
          명동 전체 기준 혼잡도: <b className="text-ink">{congestion.now ?? "연동 전"}</b>
          {b !== null && ` (B=${b})`}
        </p>
        {isSample && (
          <span className="w-fit rounded-full bg-surface-soft px-2.5 py-1 text-[11px] font-semibold text-ink">
            예시 데이터
          </span>
        )}
      </section>

      <ul className="flex flex-col gap-3">
        {spots.map((spot) => {
          const a = getSpotA(spot);
          const result = calcScore(a, b);
          const info = LEVEL_INFO[result.level];
          return (
            <li
              key={spot.id}
              className="flex items-center justify-between rounded-md border border-hairline p-4"
            >
              <div className="flex flex-col gap-1">
                <span className="font-semibold">{spot.name}</span>
                <span className="text-sm text-muted">
                  {info.emoji} {info.label} · A={a ?? "없음"}
                </span>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold" style={{ color: info.color }}>
                  {result.score ?? "-"}
                </div>
                <div className="text-[11px] text-muted">추정치</div>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

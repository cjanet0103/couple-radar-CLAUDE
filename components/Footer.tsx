/** 출처와 추정 안내 (PRD 3-3, M6, T9) */
export default function Footer({ isSample }: { isSample: boolean }) {
  return (
    <div className="flex flex-col gap-3 px-1 pt-3 pb-4 text-[13px] leading-5 text-sub">
      <section className="flex flex-col gap-1">
        <h3 className="text-[15px] font-semibold text-white">점수는 이렇게 계산해요</h3>
        <p>
          커플 온도 = 커플 성향(A) × (0.4 + 0.6 × 혼잡도(B)/100). 커플 성향은 블로그의 데이트 언급 비율, 3년 반복
          여부, 포토존·2인 세트 확인, SNS 반응으로 매겨요.
        </p>
        <p>
          <b className="text-white">모든 온도는 추정치예요.</b> 커플 수를 직접 센 값이 아니라 여러 신호를 합친 값이고,
          혼잡도는 명동 전체 기준이에요. 장소 혼잡도는 거리 기반 추정이에요.
        </p>
        {isSample && <p>지금은 화면 확인용 예시 데이터가 들어가 있어요.</p>}
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-[15px] font-semibold text-white">데이터 출처</h3>
        <p>서울 열린데이터광장 서울 실시간 도시데이터 (공공누리 1유형), 혼잡도는 통신사 기반 추정 자료예요.</p>
        <p>지도: © OpenStreetMap 기여자. 블로그 데이터는 검색 결과 수와 링크만 써요.</p>
      </section>
      <p>© 2026 커플 레이더망 · YAPP x goorm 얍커톤</p>
    </div>
  );
}

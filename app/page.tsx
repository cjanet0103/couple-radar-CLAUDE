export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-[28px] font-bold">커플 레이더망</h1>
      <p className="text-base text-body">
        커플은 보기 싫은데, 솔로도 밖에 나가고는 싶을 때?
        <br />
        레이더망으로 피해보자.
      </p>
      <p className="text-sm text-muted">커플 주파수 스캔 준비 중...</p>
    </main>
  );
}

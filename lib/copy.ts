import type { RadarLevel } from "./score";

/**
 * 킹받는 문구 풀 (PRD 4-9, 부록 A)
 * - 레이더 단계마다 3~5개, 같은 단계 안에서 무작위로 고른다. AI 없이 동작한다.
 * - 놀리는 대상은 솔로 신세와 상황. 커플 개인·외모·성별·나이를 놀리지 않는다.
 * - 근거에 없는 숫자나 장소를 쓰지 않는다. 확정 표현(100%, 반드시)을 쓰지 않는다.
 */
export const LEVEL_COPY: Record<RadarLevel, string[]> = {
  red: [
    "경보 발령. 커플 신호 다수 감지. 지금 가면 눈이 먼저 시려요.",
    "여기 가면 크리스마스가 아니라 다큐 \"남의 연애\"를 찍게 됩니다.",
    "레이더가 빨갛게 울려요. 오늘은 멀리서 사진만 보는 걸로.",
    "솔로 방어 센터 판단: 진입 비추. 마음의 평화가 먼저예요.",
  ],
  orange: [
    "손잡은 신호 다수 포착. 입장은 자유지만 멘탈은 자기 책임입니다.",
    "레이더 경고등 점멸 중. 잠깐 지나가는 건 괜찮을지도?",
    "커플 신호가 꽤 잡혀요. 이어폰 챙기면 버틸 만해요.",
  ],
  yellow: [
    "커플 반, 솔로 반. 걷기엔 무난한데 마음의 준비는 하고 가세요.",
    "레이더 반응 보통. 오늘의 운에 맡겨 보세요.",
    "신호가 띄엄띄엄 잡혀요. 쇼핑에 집중하면 안 보입니다.",
  ],
  green: [
    "레이더 잠잠. 오늘은 당신이 주인공일 수도 있어요.",
    "커플 신호 미약. 혼자 걸어도 아무도 신경 안 써요.",
    "조용한 구역 발견. 크리스마스에도 평화는 있습니다.",
  ],
  gray: [
    "레이더가 아직 눈을 못 떴어요. 자료가 부족해서 판단 보류.",
    "신호를 모으는 중이에요. 판단은 조금만 미룰게요.",
    "여긴 아직 레이더 사각지대. 자료가 쌓이면 알려드릴게요.",
  ],
};

export const SCAN_COPY = "커플 주파수 스캔 중...";
export const PLACE_COPY = "여긴 레이더에 잘 안 잡혀요. 혼자 앉아도 편한 쪽.";
export const REALTIME_FAIL_COPY = "레이더가 잠깐 졸고 있어요. 저장된 값으로 보여드릴게요.";

/** seed가 같으면 같은 문구 (화면이 다시 그려질 때 문구가 바뀌어 깜빡이지 않게) */
export function pickCopy(level: RadarLevel, seed: number): string {
  const pool = LEVEL_COPY[level];
  return pool[Math.abs(Math.floor(seed)) % pool.length];
}

/** 문자열로 seed 만들기 (스팟 id + 방문마다 바뀌는 수) */
export function seedFrom(text: string, salt = 0): number {
  let h = salt;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h;
}

/** 스팟 상세 시트 큰 제목 (디자인 6번 화면 "거긴 가지 마요") */
export const LEVEL_TITLE: Record<RadarLevel, string> = {
  red: "거긴 가지 마요",
  orange: "갈 거면 각오하고 가요",
  yellow: "그럭저럭 버틸 만해요",
  green: "여긴 한산해요",
  gray: "아직 판단 보류예요",
};

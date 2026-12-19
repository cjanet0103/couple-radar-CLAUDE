import { describe, expect, it } from "vitest";
import { LEVEL_COPY, pickCopy, seedFrom } from "./copy";

const BANNED = ["100%", "반드시", "못생", "뚱뚱", "늙", "아줌마", "아저씨"];

describe("문구 풀 (PRD 4-9)", () => {
  it.each(Object.entries(LEVEL_COPY))("%s 단계는 3~5개", (_, pool) => {
    expect(pool.length).toBeGreaterThanOrEqual(3);
    expect(pool.length).toBeLessThanOrEqual(5);
  });
  it("확정 표현과 비하 표현이 없다", () => {
    for (const line of Object.values(LEVEL_COPY).flat()) {
      for (const word of BANNED) expect(line).not.toContain(word);
    }
  });
  it("같은 seed면 같은 문구, 풀 안에서 고른다", () => {
    const s = seedFrom("shinsegae-main", 7);
    expect(pickCopy("red", s)).toBe(pickCopy("red", s));
    expect(LEVEL_COPY.red).toContain(pickCopy("red", s));
    expect(LEVEL_COPY.green).toContain(pickCopy("green", -12345));
  });
});

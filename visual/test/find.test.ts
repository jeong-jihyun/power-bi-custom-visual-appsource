import { describe, expect, it } from "vitest";
import { buckets, span, timeLabel } from "../src/draw";
import { find } from "../src/find";
import type { Point } from "../src/receive";

const T = new Date(2026, 11, 25, 9, 0).getTime(), M = 60000;
const pts = (v: (number | null)[], b: number | null | (number | null)[] = 10, step = 5 * M): Point[] => v.map((x, i) => ({ t: T + i * step, v: x, b: Array.isArray(b) ? b[i] : b }));

describe("find", () => {
  it("연속으로 넘은 구간의 시작, 끝, 최고값, 배수를 구한다", () => {
    const r = find(pts([5, 12, 20, 15, 5, 5, 11, 30, 9]), 2);
    expect(r.intervals).toHaveLength(2);
    expect(r.intervals[0]).toMatchObject({ s: 1, e: 3, p: 2, ms: 10 * M, peak: 20, base: 10, diff: 10, ratio: 2 });
    expect(r).toMatchObject({ worst: 1, totalMs: 15 * M, skipped: 0 });
    expect([...r.inside]).toEqual([0, 1, 1, 1, 0, 0, 1, 1, 0]);
  });
  it("기준과 같은 값은 벗어난 것이 아니고, 맨 처음과 맨 끝 구간도 찾는다", () => {
    expect(find(pts([10, 10, 10]), 1).intervals).toHaveLength(0);
    expect(find(pts([11, 12, 5, 11, 12]), 2).intervals.map((q) => [q.s, q.e])).toEqual([[0, 1], [3, 4]]);
  });
  it("연속 횟수가 모자라면 구간에 넣지 않고 몇 개인지 센다", () => {
    const p = pts([20, 5, 20, 20, 5, 20, 20, 20]);
    expect(find(p, 1).intervals).toHaveLength(3);
    expect(find(p, 2)).toMatchObject({ skipped: 1 });
    expect(find(p, 3)).toMatchObject({ skipped: 3 });
    expect(find(p, 5)).toMatchObject({ intervals: [], worst: -1, skipped: 6, totalMs: 0 });
  });
  it("빈 값과 오래 빠진 측정 앞뒤는 잇지 않는다", () => {
    expect(find(pts([20, 20, null, 20, 20]), 2).intervals).toHaveLength(2);
    const p = pts([20, 20, 20, 20, 20, 20]);
    p.slice(3).forEach((x) => (x.t += 12 * 3600000));
    expect(find(p, 2).intervals.map((q) => q.ms)).toEqual([10 * M, 10 * M]);
  });
  it("기준이 시각마다 다르면 그 시각의 기준으로 견준다", () => {
    const r = find(pts([15, 15, 15, 15], [20, 20, 10, 10]), 2);
    expect(r.intervals.map((q) => [q.s, q.e, q.base])).toEqual([[2, 3, 10]]);
    expect(find(pts([15, 15, 15], [null, null, null]), 1).intervals).toHaveLength(0);
  });
  it("기준이 0이거나 음수이면 배수를 만들지 않고 차이로 견준다", () => {
    const r = find(pts([-2, 3, 8, -9], [-5, 0, 0, -5]), 1);
    expect(r.intervals[0]).toMatchObject({ ratio: null, diff: 8, peak: 8 });
  });
  it("기준 안에서 6번 이어 오르면 신호로 알리고, 5번이면 알리지 않는다", () => {
    expect(find(pts([5, 1, 2, 3, 4, 5, 6, 7, 3], 7.5), 2).rises).toMatchObject([{ s: 1, e: 7, v0: 1, v1: 7, base: 7.5, ms: 30 * M }]);
    expect(find(pts([5, 1, 2, 3, 4, 5, 6, 3], 6.5), 2).rises).toHaveLength(0);
    expect(find(pts([1, 2, 3, 4, 4, 5, 6, 7], 7), 2).rises).toHaveLength(0);
    expect(find(pts([1, 2, 3, 4, 5, 6, 7, 8], 8), 2, false).rises).toHaveLength(0);
    expect(find(pts([1, 2, 3, 4, 5, 6, 7, 8], null), 2).rises).toHaveLength(0);
  });
  it("날마다 되풀이되는 오르막은 알리지 않고, 평소보다 높이 오르면 알린다", () => {
    const day = Array.from({ length: 24 * 20 }, (_, i) => 5 + 2 * Math.sin((i / 24) * 2 * Math.PI) + 0.01 * ((i * 7) % 24 === 0 ? 1 : 0) + (Math.floor(i / 24) % 3) * 0.2);
    const calm = find(pts(day, 10, 60 * M), 2).rises.length;
    day.splice(200, 8, 5, 5.6, 6.2, 6.8, 7.4, 8, 8.6, 9.2);
    const r = find(pts(day, 10, 60 * M), 2).rises;
    expect(r.map((x) => x.v1)).toEqual([9.2]);
    expect(find(pts([-9, -8, -7, -6, -5, -4, -3, -2], -1), 2).rises).toHaveLength(1);
    expect(calm).toBe(0);
  });
  it("측정이 적어도 멈추지 않고 3만 개를 0.5초 안에 찾는다", () => {
    expect(find([], 2)).toMatchObject({ intervals: [], worst: -1 });
    expect(find(pts([20]), 1).intervals).toHaveLength(1);
    const p = pts(Array.from({ length: 30000 }, (_, i) => (i % 7 < 3 ? 20 : 5))), s = performance.now();
    expect(find(p, 2).intervals.length).toBe(4286);
    expect(performance.now() - s).toBeLessThan(500);
  });
});
describe("시간별 범위와 이름", () => {
  it("한 시간마다 최저, 평균, 최고를 구하고 빈 시간은 비워 둔다", () => {
    const p = pts([1, 3, 5, 100, 300], 10, 30 * M); p[3].t = T + 200 * M; p[4].t = T + 210 * M;
    const r = buckets(p, new Uint8Array([0, 0, 0, 0, 1]), 5);
    expect(r.step).toBe(3600000);
    expect(r.list.map((b) => b && [b.lo, b.avg, b.hi, b.over])).toEqual([[1, 2, 3, false], [5, 5, 5, false], null, [100, 200, 300, true]]);
  });
  it("같은 날이면 날짜를 한 번만 적는다", () => {
    const one = timeLabel(T, T + 5 * M).full, many = timeLabel(T, T + 48 * 3600000).full;
    expect(span(one, T, T + 40 * M)).toBe("09:00~09:40");
    expect(span(many, T, T + 40 * M)).toBe("12-25 09:00~09:40");
    expect(span(many, T, T + 24 * 3600000)).toBe("12-25 09:00~12-26 09:00");
    expect(span(one, T, T)).toBe("09:00");
  });
});

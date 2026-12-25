import type { Point } from "./receive";

/** 기준을 연속으로 넘은 구간 하나. s, e, p는 points 안의 순서(시작, 끝, 가장 크게 벗어난 곳) */
export interface Interval { s: number; e: number; p: number; from: number; to: number; ms: number; peak: number; base: number; diff: number; /** 기준의 몇 배. 기준이 0 이하이면 배수가 뜻이 없어 null */ ratio: number | null }
/** 기준 안에서 계속 오른 곳 */
export interface Rise { s: number; e: number; from: number; to: number; ms: number; v0: number; v1: number; base: number }
export interface Found { intervals: Interval[]; rises: Rise[]; /** 가장 크게 벗어난 구간의 순서 */ worst: number; totalMs: number; /** 넘었지만 연속 횟수가 모자라 구간에 넣지 않은 측정 수 */ skipped: number; inside: Uint8Array }

/** 몇 번 이어서 올라야 신호로 볼지. 품질 관리 차트에서 쓰는 '6번 연속 상승'을 따른다. */
export const RISE_STEPS = 6;
/** 기준의 몇 배까지 올라와야 알릴지. 90%는 실제 데이터로 다시 맞춰 볼 임시 값이다. */
export const RISE_NEAR = 0.9;

/** 측정이 빠져 있어 앞뒤를 이어진 것으로 볼 수 없는 간격 (보통 간격의 3배 넘게 벌어짐) */
function gapLimit(points: Point[]): number {
  if (points.length < 3) return Infinity;
  const d: number[] = [];
  for (let i = 1; i < points.length; i++) d.push(points[i].t - points[i - 1].t);
  d.sort((a, b) => a - b);
  return d[d.length >> 1] * 3;
}

export function find(points: Point[], min: number, wantRises = true): Found {
  const far = gapLimit(points), n = points.length, inside = new Uint8Array(n), intervals: Interval[] = [], rises: Rise[] = [];
  let skipped = 0, start = -1;
  const byRatio = points.every((p) => p.b === null || p.b > 0);
  const size = (i: number) => (byRatio ? points[i].v! / points[i].b! : points[i].v! - points[i].b!);
  for (let i = 0; i <= n; i++) {
    const p = points[i], over = i < n && p.v !== null && p.b !== null && p.v > p.b, cut = i < n && i > 0 && p.t - points[i - 1].t > far;
    if (start >= 0 && (!over || cut)) {
      const e = i - 1;
      if (i - start >= min) {
        let top = start;
        for (let k = start; k <= e; k++) { inside[k] = 1; if (size(k) > size(top)) top = k; }
        const peak = points[top].v!, base = points[top].b!, from = points[start].t, to = points[e].t;
        intervals.push({ s: start, e, p: top, from, to, ms: to - from, peak, base, diff: peak - base, ratio: base > 0 ? peak / base : null });
      } else skipped += i - start;
      start = -1;
    }
    if (over && start < 0) start = i;
  }
  if (wantRises) {
    let s = 0;
    // 매일 아침처럼 평소에도 오르내리는 만큼은 알리지 않는다. 기준에 가까이 왔을 때만 알린다.
    const close = (a: Point, b: Point) => (byRatio ? b.v! / b.b! >= RISE_NEAR : b.b! - b.v! <= (b.v! - a.v!) / 4);
    const calm = (i: number) => { const p = points[i]; return p.v !== null && p.b !== null && p.v <= p.b; };
    for (let i = 1; i <= n; i++) {
      if (i < n && calm(i) && calm(i - 1) && points[i].v! > points[i - 1].v! && points[i].t - points[i - 1].t <= far) continue;
      const e = i - 1;
      if (e - s >= RISE_STEPS && close(points[s], points[e])) rises.push({ s, e, from: points[s].t, to: points[e].t, ms: points[e].t - points[s].t, v0: points[s].v!, v1: points[e].v!, base: points[e].b! });
      s = i;
    }
  }
  const rank = (x: Interval) => (byRatio ? x.ratio! : x.diff);
  const worst = intervals.reduce((m, x, i) => (m < 0 || rank(x) > rank(intervals[m]) ? i : m), -1);
  return { intervals, rises, worst, skipped, inside, totalMs: intervals.reduce((a, x) => a + x.ms, 0) };
}

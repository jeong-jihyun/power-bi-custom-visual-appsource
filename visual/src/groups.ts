// 구분(지점, 설비 등) 항목으로 나뉜 데이터를 다룬다.
import { receive, toTime, type Column, type Input, type Received } from "./receive";

export interface Part { name: string; data: Received; /** 시각마다의 크기(처리 건수 등) */ size?: Map<number, number> }
/** 볼 것을 고른 값. 합계와 평균은 사용자가 고를 때만 만든다. */
export type View = { kind: "part"; i: number } | { kind: "sum" | "avg" };

const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
export function sizes(time?: Column, size?: Column): Map<number, number> | undefined {
  if (!time || !size) return undefined;
  const m = new Map<number, number>();
  time.values.forEach((x, i) => { const t = toTime(x), v = num(size.values[i]); if (t !== null && v !== null) m.set(t, (m.get(t) ?? 0) + v); });
  return m.size ? m : undefined;
}
/** 구분마다 따로 정리한다. 파워BI는 그 구분에 없는 시각도 빈 칸으로 주므로, 값과 기준이 모두 빈 줄은 뺀다. */
export function parts(input: Input, fixed: number | null): Part[] {
  const { time } = input; if (!time || !input.series) return [];
  return input.series.map((s) => {
    const keep = time.values.map((_, i) => i).filter((i) => num(s.value?.values[i]) !== null || num(s.baseline?.values[i]) !== null || num(s.size?.values[i]) !== null);
    const cut = (c?: Column): Column | undefined => c && { ...c, values: keep.map((i) => c.values[i]) }, t = cut(time)!;
    return { name: s.name, data: receive({ time: t, value: cut(s.value), baseline: cut(s.baseline) }, fixed), size: sizes(t, cut(s.size)) };
  }).filter((p) => p.data.points.length);
}
/** 여러 구분을 시각마다 더하거나 평균한다. 숫자로 정한 기준은 그대로 쓰고, 데이터의 기준은 값과 같은 방법으로 합친다. */
export function merge(all: Part[], how: "sum" | "avg", fixed: number | null): Part {
  const m = new Map<number, { v: number; n: number; b: number; k: number }>(), size = new Map<number, number>();
  for (const p of all) {
    for (const q of p.data.points) { if (q.v === null) continue; const x = m.get(q.t) ?? { v: 0, n: 0, b: 0, k: 0 }; x.v += q.v; x.n++; if (q.b !== null) { x.b += q.b; x.k++; } m.set(q.t, x); }
    p.size?.forEach((v, t) => size.set(t, (size.get(t) ?? 0) + v));
  }
  const rows = [...m].sort((a, b) => a[0] - b[0]), d = (x: number, n: number) => (how === "sum" ? x : x / n), one = all[0].data;
  const col = (c: Column | undefined, name: string, values: unknown[]): Column => ({ name: c?.name ?? name, format: c?.format, values });
  return {
    name: "", size: size.size ? size : undefined,
    data: receive({ time: col(one.time, "", rows.map((r) => new Date(r[0]))), value: col(one.value, "", rows.map((r) => d(r[1].v, r[1].n))), baseline: fixed === null && one.baseline ? col(one.baseline, "", rows.map((r) => (r[1].k === r[1].n ? d(r[1].b, r[1].n) : null))) : undefined }, fixed),
  };
}

/** 비교에 필요한 최소 측정 수. 아직 정하지 않은 값이라 임시로 5를 쓴다. */
export const MIN_SAMPLES = 5;

export interface Point {
  t: number;
  /** null = 그 시각의 값이 비어 있음 */
  v: number | null;
  b: number | null;
}
/** 파워BI가 건네준 항목 하나 */
export interface Column { name: string; values: readonly unknown[]; format?: string }
export interface Input { time?: Column; value?: Column; baseline?: Column; /** 크기(처리 건수 등) */ size?: Column; /** 구분 항목 이름과, 구분마다의 항목 */ group?: string; series?: { name: string; value?: Column; baseline?: Column; size?: Column }[] }
export type Status = "ready" | "empty" | "need-time" | "need-value" | "bad-time" | "no-data" | "no-value" | "few";
export type BaselineFrom = "field" | "number" | "none";

export interface Received {
  status: Status;
  points: Point[];
  /** 값이 들어 있는 측정 수 */
  count: number;
  time?: Column; value?: Column; baseline?: Column;
  baselineFrom: BaselineFrom;
  /** 받은 데이터를 어떻게 다듬었는지 */
  fixed: { sorted: boolean; duplicated: number; empty: number; noTime: number };
}

const num = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null);

/** 파워BI의 날짜 값, 또는 "14:05", "2026-12-24 14:05" 같은 글자를 읽는다. 연도만 있는 숫자는 시각으로 보지 않는다. */
export function toTime(x: unknown): number | null {
  if (x instanceof Date) {
    const t = x.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof x !== "string") return null;
  const s = x.trim(), h = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (h) return check(1899, 12, 30, +h[1], +h[2], +(h[3] ?? 0));
  if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const t = Date.parse(s);
    return Number.isNaN(t) ? null : t;
  }
  const d = /^(\d{4})[-/.]\s?(\d{1,2})[-/.]\s?(\d{1,2})\.?(?:[T ]\s*(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(s);
  return d ? check(+d[1], +d[2], +d[3], +(d[4] ?? 0), +(d[5] ?? 0), +(d[6] ?? 0)) : null;
}
function check(y: number, mo: number, d: number, h: number, mi: number, s: number): number | null {
  if (h > 23 || mi > 59 || s > 59) return null;
  const t = new Date(y, mo - 1, d, h, mi, s);
  return t.getMonth() === mo - 1 && t.getDate() === d ? t.getTime() : null;
}

/**
 * 파워BI가 건네준 시간, 측정값, 기준값을 시각 순서로 정리한다.
 * 받은 데이터는 바꾸지 않으며, 기준값이 없으면 만들어 내지 않는다.
 */
export function receive(input: Input, fixedBaseline: number | null = null): Received {
  const { time, value } = input;
  const baseline = fixedBaseline === null ? input.baseline : undefined;
  const out: Received = { status: "empty", points: [], count: 0, time, value, baseline, baselineFrom: "none", fixed: { sorted: false, duplicated: 0, empty: 0, noTime: 0 } };
  if (!time && !value) return out;
  if (!time) return { ...out, status: "need-time" };
  if (!value) return { ...out, status: "need-value" };
  if (!time.values.length) return { ...out, status: "no-data" };

  const byTime = new Map<number, Point>();
  let last = -Infinity;
  time.values.forEach((x, i) => {
    const t = toTime(x);
    if (t === null) { out.fixed.noTime++; return; }
    if (t < last) out.fixed.sorted = true;
    last = Math.max(last, t);
    if (byTime.has(t)) out.fixed.duplicated++;
    byTime.set(t, { t, v: num(value.values[i]), b: baseline ? num(baseline.values[i]) : num(fixedBaseline) });
  });
  if (!byTime.size) return { ...out, status: "bad-time" };

  const points = [...byTime.values()].sort((a, b) => a.t - b.t);
  const count = points.reduce((n, p) => n + (p.v === null ? 0 : 1), 0);
  out.fixed.empty = points.length - count;
  return {
    ...out, points, count,
    status: count === 0 ? "no-value" : count < MIN_SAMPLES ? "few" : "ready",
    baselineFrom: points.some((p) => p.b !== null) ? (baseline ? "field" : "number") : "none",
  };
}

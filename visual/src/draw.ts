// 차트 그리기에 함께 쓰는 작은 함수. textW, ticks는 한눈(ai-chart-embed-widget)의 lib/draw.ts에서 가져왔다.
import type { Point } from "./receive";

export const textW = (s: string, size = 13) =>
  [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2000 ? size * 0.96 : c === "%" ? size * 0.95 : /[0-9A-Zmw]/.test(c) ? size * 0.64 : size * 0.52), 0);

export function ticks(min: number, max: number, count = 4): number[] {
  if (min === max) max = min + 1;
  const raw = (max - min) / count, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  const lo = Math.floor(min / step + 1e-9), hi = Math.ceil(max / step - 1e-9);
  return Array.from({ length: hi - lo + 1 }, (_, i) => Number(((lo + i) * step).toPrecision(12)));
}

const M = 60000, H = 60 * M, D = 24 * H;
const STEPS = [M, 2 * M, 5 * M, 10 * M, 15 * M, 30 * M, H, 2 * H, 3 * H, 4 * H, 6 * H, 12 * H, D, 2 * D, 3 * D, 4 * D, 7 * D, 14 * D, 30 * D, 91 * D, 182 * D, 365 * D];
const two = (n: number) => String(n).padStart(2, "0");
export const day0 = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

/** 한 칸이 이 개수를 넘지 않게 하는 딱 떨어지는 시간 간격 */
export const niceStep = (span: number, max: number) => STEPS.find((s) => span / s <= max) ?? Math.ceil(span / max / (365 * D)) * 365 * D;

/** 정각이나 자정처럼 딱 떨어지는 시각에만 눈금을 둔다 */
export function timeTicks(from: number, to: number, max: number): number[] {
  if (to <= from) return [from];
  const make = (step: number) => { const out: number[] = []; for (let t = day0(from); t <= to; t = step >= D ? day0(t + step + 2 * H) : t + step) if (t >= from) out.push(t); return out; };
  const step = niceStep(to - from, max), out = make(step);
  if (out.length > 1) return out;
  // 눈금이 하나뿐이면 언제부터 언제까지인지 알 수 없으므로 한 단계 촘촘하게 한다
  const k = STEPS.indexOf(step), more = k > 0 ? make(STEPS[k - 1]) : [];
  return more.length > 1 ? more : out.length ? out : [from];
}
/** 하루 안이면 시각만, 여러 날이면 날짜도, 해가 바뀌면 연도도 적는다 */
export function timeLabel(from: number, to: number) {
  const a = new Date(from), b = new Date(to);
  const oneDay = a.toDateString() === b.toDateString(), oneYear = a.getFullYear() === b.getFullYear();
  const hm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
  const ymd = (d: Date) => `${oneYear ? "" : d.getFullYear() + "-"}${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  return {
    full: (t: number) => { const d = new Date(t); return oneDay ? hm(d) + (d.getSeconds() ? ":" + two(d.getSeconds()) : "") : `${ymd(d)} ${hm(d)}`; },
    tick: (t: number, step: number) => { const d = new Date(t); return oneDay ? hm(d) : step >= D ? ymd(d) : d.getHours() || d.getMinutes() ? hm(d) : ymd(d); },
  };
}
/** "09:00~09:40", 날짜가 있으면 "12-25 09:00~09:40", 날짜를 넘으면 양쪽 다 적는다 */
export function span(full: (t: number) => string, a: number, b: number): string {
  const x = full(a), y = full(b), cut = x.lastIndexOf(" ");
  return a === b ? x : cut > 0 && x.slice(0, cut) === y.slice(0, cut) ? `${x}~${y.slice(cut + 1)}` : `${x}~${y}`;
}

export interface Bucket { t: number; lo: number; hi: number; avg: number; n: number; over: boolean }
/** 일정한 시간마다 최저, 최고, 평균을 구한다. 측정이 없는 칸은 건너뛰지 않고 비워 둔다. */
export function buckets(points: Point[], inside: Uint8Array, max: number): { step: number; list: (Bucket | null)[]; at: (i: number) => number } {
  const from = points[0].t, to = points[points.length - 1].t, step = niceStep(to - from || 1, Math.max(1, max - 1)), t0 = day0(from) + Math.floor((from - day0(from)) / step) * step;
  const at = (i: number) => t0 + i * step, list: (Bucket | null)[] = Array(Math.floor((to - t0) / step) + 1).fill(null);
  points.forEach((p, i) => {
    if (p.v === null) return;
    const k = Math.floor((p.t - t0) / step), b = (list[k] ??= { t: at(k), lo: p.v, hi: p.v, avg: 0, n: 0, over: false });
    b.lo = Math.min(b.lo, p.v); b.hi = Math.max(b.hi, p.v); b.avg += (p.v - b.avg) / ++b.n; if (inside[i]) b.over = true;
  });
  return { step, list, at };
}
/** 가로 한 칸(px)에 점이 여럿이면 그 칸의 처음·최저·최고·마지막만 남긴다. 튀는 값은 사라지지 않는다. */
export function thin(points: Point[], width: number): Point[] {
  if (points.length <= width * 4) return points;
  const from = points[0].t, span = points[points.length - 1].t - from || 1, out: Point[] = [];
  let i = 0;
  while (i < points.length) {
    const col = Math.floor(((points[i].t - from) / span) * width);
    let j = i, lo = -1, hi = -1, gap = -1;
    while (j < points.length && Math.floor(((points[j].t - from) / span) * width) === col) {
      const v = points[j].v;
      if (v === null) gap = j;
      else { if (lo < 0 || v < points[lo].v!) lo = j; if (hi < 0 || v > points[hi].v!) hi = j; }
      j++;
    }
    [...new Set([i, lo, hi, gap, j - 1])].filter((k) => k >= 0).sort((a, b) => a - b).forEach((k) => out.push(points[k]));
    i = j;
  }
  return out;
}

/** 세로축 글자가 너무 길면(열 몇 자리 숫자) 축에서만 1,600조, 1.6B처럼 줄여 쓴다. 단위 기호는 남긴다. */
export function axisFormat(format: (n: number) => string, values: number[], locale: string, room = 86): (n: number) => string {
  if (values.every((v) => textW(format(v), 12) <= room)) return format;
  const f = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 2 });
  const short = (v: number) => { const s = format(v); return `${/^[^\d\-−.]*/.exec(s)![0]}${f.format(v)}${/[^\d.]*$/.exec(s)![0]}`; };
  return new Set(values.map(short)).size === values.length && values.every((v) => textW(short(v), 12) < textW(format(v), 12)) ? short : format;
}

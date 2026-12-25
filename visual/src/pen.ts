// 차트 87종이 함께 쓰는 그리기 도구. 받은 데이터를 묶고(시간 칸, 되풀이되는 줄), 글자는 겹치면 스스로 뺀다.
import { axisFormat, day0, niceStep, textW, thin, ticks, timeLabel, timeTicks } from "./draw";
import type { Found, Interval } from "./find";
import type { Point } from "./receive";

export interface P { t: number; v: number; b: number | null; hot: boolean }
export interface Slot { t: number; label: string; full: string; a: P[]; lo: number; hi: number; avg: number; base: number | null; hot: boolean }
export interface Row { t: number; label: string; a: P[] }
export interface Node { tag: "path" | "text"; d?: string; x?: number; y?: number; s?: string; anchor?: "start" | "middle" | "end"; cls?: string; fill?: string; stroke?: string; sw?: number; dash?: string; op?: number }
/** 구분 하나. total은 크기 칸(없으면 측정값)을 더한 것, first는 앞 절반의 합 */
export interface Group { name: string; color: string; total: number; first: number; n: number; hot: number; pts: { t: number; v: number; w: number }[] }
export interface GSlot { label: string; full: string; w: number[]; avg: (number | null)[] }
export interface Tip { x: number; y: number; s: string[]; box?: [number, number, number, number]; iv?: number }
export type XY = [number, number];
export const BL = "var(--blue)", RD = "var(--red)", OG = "var(--org)", GY = "var(--b2)", GL = "var(--b)", TX = "var(--t)", BG = "var(--p)";

const M = 6e4, H = 36e5, D = 864e5, two = (n: number) => String(n).padStart(2, "0"), f = (n: number) => (Math.round(n * 10) / 10).toString();
export const R = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0), avg = (a: number[]) => sum(a) / (a.length || 1);
export const mx = (a: number[]) => a.reduce((x, y) => (y > x ? y : x), -Infinity), mn = (a: number[]) => a.reduce((x, y) => (y < x ? y : x), Infinity);
export const sd = (a: number[]) => { const m = avg(a); return Math.sqrt(avg(a.map((x) => (x - m) ** 2))); };
/** s는 작은 것부터 놓은 값 */
export const qt = (s: number[], p: number) => { const k = (s.length - 1) * p, i = Math.floor(k); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (k - i); };
export const up = (a: number[]) => [...a].sort((x, y) => x - y), vals = (a: P[]) => a.map((p) => p.v);
export const polar = (cx: number, cy: number, r: number, a: number): XY => [cx + r * Math.sin(a), cy - r * Math.cos(a)];

export interface Input { points: Point[]; found: Found; hasBase: boolean; format: (n: number) => string; ko: boolean; lasting: (ms: number) => string; /** 크기 칸 */ size?: Map<number, number>; /** 구분마다의 데이터 */ parts?: { name: string; points: Point[]; found: Found; size?: Map<number, number> }[] }

/** 크기가 바뀌어도 다시 계산하지 않는 부분 */
export class Data {
  all: P[]; lo: number; hi: number; t0: number; t1: number; byRatio: boolean; name: ReturnType<typeof timeLabel>;
  cycle: { unit: "h" | "d" | "w" | "y"; len: number; rows: Row[]; from: number; to: number } | null;
  /** 비율 차트용(많으면 5개와 기타), 비교 차트용(큰 것 6개) */
  /** 마지막 시간 칸이 덜 찼는지 */ short = false; groups: Group[] = []; each: Group[] = []; left = 0; sum = 1; private g0 = 0; private g1 = 0;
  private kept = new Map<string, Slot[]>();
  constructor(public i: Input) {
    const { points, found } = i;
    this.all = points.flatMap((p, k) => (p.v === null ? [] : [{ t: p.t, v: p.v, b: p.b, hot: !!found.inside[k] }]));
    this.lo = mn(vals(this.all)); this.hi = mx(vals(this.all)); this.t0 = points[0].t; this.t1 = points[points.length - 1].t;
    this.byRatio = i.hasBase && points.every((p) => p.b === null || p.b > 0);
    this.name = timeLabel(this.t0, this.t1);
    this.cycle = this.makeCycle();
    if (i.parts) this.makeGroups(i.parts);
  }
  private makeGroups(parts: NonNullable<Input["parts"]>) {
    this.g0 = mn(parts.map((p) => p.points[0].t)); this.g1 = mx(parts.map((p) => p.points[p.points.length - 1].t));
    const mid = (this.g0 + this.g1) / 2, useSize = parts.some((p) => p.size);
    const all = parts.map((p): Group => {
      const pts = p.points.flatMap((q) => (q.v === null ? [] : [{ t: q.t, v: q.v, w: useSize ? p.size?.get(q.t) ?? 0 : q.v }])), s = (a: typeof pts) => a.reduce((m, q) => m + q.w, 0);
      return { name: p.name, color: "", total: s(pts), first: s(pts.filter((q) => q.t <= mid)), n: pts.length, hot: p.found.inside.reduce((m, x) => m + x, 0), pts };
    }).filter((g) => g.n).sort((a, b) => b.total - a.total);
    all.forEach((g, i) => { g.color = i < 6 ? `var(--h${i + 1})` : GY; });
    this.each = all.slice(0, 6); this.left = Math.max(0, all.length - 7);
    const tail = all.slice(5), add = (k: "total" | "first" | "n" | "hot") => tail.reduce((m, g) => m + g[k], 0);
    this.groups = all.length > 6 ? [...all.slice(0, 5), { name: this.i.ko ? `기타 ${tail.length}개` : `${tail.length} others`, color: GY, total: add("total"), first: add("first"), n: add("n"), hot: add("hot"), pts: tail.flatMap((g) => g.pts) }] : all;
    if (all.length <= 6) this.left = 0;
    this.sum = this.groups.reduce((m, g) => m + g.total, 0) || 1;
  }
  /** 구분끼리 같은 시간 칸으로 나눈다 */
  gslots(max: number): GSlot[] {
    const name = timeLabel(this.g0, this.g1), step = niceStep(this.g1 - this.g0 || 1, Math.max(1, max - 1)), z = day0(this.g0) + Math.floor((this.g0 - day0(this.g0)) / step) * step, n = Math.floor((this.g1 - z) / step) + 1, k = (t: number) => Math.min(n - 1, Math.floor((t - z) / step)); this.short = this.g1 - (z + (n - 1) * step) < step * 0.6;
    const w = this.groups.map((g) => { const a = R(n).map(() => 0); for (const p of g.pts) a[k(p.t)] += p.w; return a; });
    const m = this.each.map((g) => { const a = R(n).map(() => [0, 0]); for (const p of g.pts) { const q = a[k(p.t)]; q[0] += p.v; q[1]++; } return a; });
    return R(n).map((i) => ({ label: name.tick(z + i * step, step), full: step >= D ? name.full(z + i * step).split(" ")[0] : name.full(z + i * step), w: w.map((a) => a[i]), avg: m.map((a) => (a[i][1] ? a[i][0] / a[i][1] : null)) })).filter((s) => s.avg.some((v) => v !== null) || s.w.some((v) => v));
  }
  /** 되풀이되는 단위로 줄을 나눈다. 이틀이 넘으면 하루씩, 하루 안이면 한 시간씩, 하루에 몇 번 안 재면 한 주씩. */
  private makeCycle(): Data["cycle"] {
    const start = { h: (t: number) => { const d = new Date(t); d.setMinutes(0, 0, 0); return d.getTime(); }, d: day0, w: (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime(); }, y: (t: number) => new Date(new Date(t).getFullYear(), 0, 1).getTime() };
    for (const [unit, len] of [["d", D], ["h", H], ["w", 7 * D], ["y", 366 * D]] as const) {
      const rows: Row[] = [];
      for (const p of this.all) { const t = start[unit](p.t); if (rows[rows.length - 1]?.t !== t) rows.push({ t, label: "", a: [] }); rows[rows.length - 1].a.push(p); }
      const full = rows.filter((r) => r.a.length >= 4);
      if (full.length < 2 || full.length < rows.length / 2) continue;
      const multi = unit !== "h" || day0(this.t0) !== day0(this.t1);
      for (const r of full) { const d = new Date(r.t); r.label = unit === "y" ? String(d.getFullYear()) : unit === "h" ? (multi ? `${two(d.getDate())} ` : "") + `${two(d.getHours())}:00` : `${two(d.getMonth() + 1)}-${two(d.getDate())}`; }
      const at = full.flatMap((r) => [r.a[0].t - r.t, r.a[r.a.length - 1].t - r.t]);
      return { unit, len, rows: full, from: mn(at), to: Math.max(mx(at), mn(at) + 1) };
    }
    return null;
  }
  slot(t: number, a: P[], label: string, full: string): Slot {
    const v = vals(a), b = a.flatMap((p) => (p.b === null ? [] : [p.b]));
    return { t, label, full, a, lo: mn(v), hi: mx(v), avg: avg(v), base: b.length ? avg(b) : null, hot: a.some((p) => p.hot) };
  }
  /** 일정한 시간 칸. 측정이 없는 칸은 뺀다. */
  slots(max: number): Slot[] {
    const key = "s" + max, had = this.kept.get(key); if (had) return had;
    const step = niceStep(this.t1 - this.t0 || 1, Math.max(1, max - 1)), z = day0(this.t0) + Math.floor((this.t0 - day0(this.t0)) / step) * step, g = new Map<number, P[]>();
    for (const p of this.all) { const k = Math.floor((p.t - z) / step), a = g.get(k); if (a) a.push(p); else g.set(k, [p]); }
    const out = [...g].map(([k, a]) => { const t = z + k * step; return this.slot(t, a, this.name.tick(t, step), step >= D ? this.name.full(t).split(" ")[0] : this.name.full(t)); });
    this.kept.set(key, out); return out;
  }
  stepOf(max: number) { return niceStep(this.t1 - this.t0 || 1, Math.max(1, max - 1)); }
  /** 되풀이되는 줄 안에서의 자리(예: 매일 14시)를 max칸 이하로 나눈다 */
  cols(max: number) {
    const c = this.cycle!, least = c.unit === "w" ? D : c.unit === "y" ? 30.5 * D : M, step = Math.max(least, c.unit === "y" ? 30.5 * D : niceStep(c.to - c.from, Math.max(1, max - 1))), z = Math.floor(c.from / step) * step, n = Math.floor((c.to - z) / step) + 1;
    const label = (k: number) => this.pos(z + k * step);
    return { step, z, n, label, of: (r: Row) => { const g: P[][] = R(n).map(() => []); for (const p of r.a) g[Math.max(0, Math.min(n - 1, Math.floor((p.t - r.t - z) / step)))].push(p); return g.map((a, k) => (a.length ? this.slot(r.t + z + k * step, a, label(k), `${r.label} ${label(k)}`) : null)); } };
  }
  pos(ms: number): string {
    const u = this.cycle!.unit, ko = this.i.ko;
    if (u === "d") return `${two(Math.floor(ms / H) % 24)}:${two(Math.floor(ms / M) % 60)}`;
    if (u === "h") return ko ? `${Math.floor(ms / M)}분` : `:${two(Math.floor(ms / M))}`;
    if (u === "w") return new Date(2024, 0, 1 + Math.floor(ms / D + 1e-6)).toLocaleDateString(ko ? "ko-KR" : "en-US", { weekday: "short" });
    return new Date(2024, Math.min(11, Math.floor(ms / (30.5 * D) + 1e-6)), 1).toLocaleDateString(ko ? "ko-KR" : "en-US", { month: "short" });
  }
  /** 여러 날이면 같은 시각끼리 모으고, 하루 안이면 시간 칸으로 나눈다 */
  times(max: number): Slot[] {
    if (!this.cycle || this.cycle.unit === "h") return this.slots(max);
    const key = "p" + max, had = this.kept.get(key); if (had) return had;
    const c = this.cols(max), g: P[][] = R(c.n).map(() => []);
    for (const r of this.cycle.rows) c.of(r).forEach((s, k) => { if (s) for (const p of s.a) g[k].push(p); });
    const out = g.flatMap((a, k) => (a.length ? [this.slot(k, a, c.label(k), c.label(k))] : [])); this.kept.set(key, out); return out;
  }
}

/** 목록의 작은 그림에 쓸 줄인 데이터. 높고 낮은 점은 남겨 모양이 같아 보인다. */
export function light(d: Data): Data {
  const less = (points: Point[], found: Found) => {
    const keep = new Set(thin(points, 400)), at = points.flatMap((p, i) => (keep.has(p) ? [i] : []));
    return { points: at.map((i) => points[i]), found: { ...found, inside: Uint8Array.from(at, (i) => found.inside[i]) } };
  };
  const { points, found, parts } = d.i;
  if (points.length <= 1600 && !parts?.some((p) => p.points.length > 1600)) return d;
  const out = new Data({ ...d.i, ...less(points, found), parts: parts?.map((p) => ({ ...p, ...less(p.points, p.found) })) });
  if (!out.cycle !== !d.cycle || out.byRatio !== d.byRatio) return d; // 줄이면 그릴 수 있는 차트가 달라지는 데이터는 그대로 쓴다
  return out;
}

export class Pen {
  nodes: Node[] = []; tips: Tip[] = []; legend: [string, string][] = []; note = ""; hover = false; X: (t: number) => number = () => 0;
  /** 고른 구간 */ sel = -1;
  l = 0; r = 0; t = 0; b = 0; w: number; h: number; mini: boolean; fmt: (n: number) => string; k: (ko: string, en: string) => string;
  private boxes: [number, number, number, number][] = [];
  constructor(public d: Data, w: number, h: number, mini = false) { this.w = w; this.h = h; this.mini = mini; this.fmt = d.i.format; this.k = (ko, en) => (d.i.ko ? ko : en); this.frame(8, 8, 8, 8); }
  frame(l: number, r: number, t: number, b: number) { if (this.mini) l = r = t = b = 3; this.l = l; this.r = r; this.t = t; this.b = b; }
  get pw() { return this.w - this.l - this.r; } get ph() { return this.h - this.t - this.b; } get cx() { return this.w / 2; } get cy() { return this.h / 2; } get cr() { return Math.max(8, Math.min(this.w, this.h) / 2 - (this.mini ? 3 : 24)); }
  get iv(): Interval[] { return this.d.i.found.intervals; }
  size = (q: Interval) => (this.d.byRatio ? q.ratio! : q.diff);
  short = (q: Interval) => (this.d.byRatio ? this.times(q.ratio!) : "+" + this.fmt(q.diff));
  /** 비율 차트의 숫자. 크기 칸이 있으면 단위 없이 쓴다. */
  wfmt = (n: number) => (this.d.i.parts?.some((p) => p.size) ? n.toLocaleString(this.d.i.ko ? "ko-KR" : "en-US", { maximumFractionDigits: 1 }) : this.fmt(n));
  times = (x: number) => { const s = x >= 100 ? Math.round(x).toString() : x.toFixed(1); return this.k(s + "배", s + "×"); };

  /** 축 크기만 재고 다시 그릴 때 */
  reset() { this.nodes = []; this.boxes = []; }

  // 기본 도형
  path(d: string, o: Omit<Node, "tag" | "d">) { if (d) this.nodes.push({ tag: "path", d, ...o }); }
  line(x1: number, y1: number, x2: number, y2: number, c = GY, sw = 1, dash?: string) { this.path(`M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}`, { stroke: c, sw, dash }); }
  box(x: number, y: number, w: number, h: number, r = 0) { w = Math.max(0.5, w); h = Math.max(0.5, h); r = Math.min(r, w / 2, h / 2); return r ? `M${f(x + r)},${f(y)}h${f(w - 2 * r)}a${f(r)},${f(r)} 0 0 1 ${f(r)},${f(r)}v${f(h - 2 * r)}a${f(r)},${f(r)} 0 0 1 ${f(-r)},${f(r)}h${f(-(w - 2 * r))}a${f(r)},${f(r)} 0 0 1 ${f(-r)},${f(-r)}v${f(-(h - 2 * r))}a${f(r)},${f(r)} 0 0 1 ${f(r)},${f(-r)}Z` : `M${f(x)},${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`; }
  rect(x: number, y: number, w: number, h: number, c = BL, o: { op?: number; r?: number; tip?: string[]; iv?: number; stroke?: string } = {}) { this.path(this.box(x, y, w, h, o.r), { fill: c, op: o.op, stroke: o.stroke, sw: o.stroke ? 1.5 : undefined }); if (o.tip) this.tip(x + w / 2, y + h / 2, o.tip, [x, y, x + w, y + h], o.iv); }
  dot(x: number, y: number, r: number) { return `M${f(x - r)},${f(y)}a${f(r)},${f(r)} 0 1,0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1,0 ${f(-2 * r)},0`; }
  circle(x: number, y: number, r: number, c = BL, o: { op?: number; stroke?: string; tip?: string[]; iv?: number } = {}) { this.path(this.dot(x, y, Math.max(0.5, r)), { fill: c, op: o.op, stroke: o.stroke, sw: o.stroke ? 1.5 : undefined }); if (o.tip) this.tip(x, y, o.tip, undefined, o.iv); }
  poly(p: XY[], c = BL, sw = 2, o: { dash?: string; op?: number } = {}) { if (p.length === 1) this.circle(p[0][0], p[0][1], Math.max(2, sw), c); else this.path(p.map((q, i) => `${i ? "L" : "M"}${f(q[0])},${f(q[1])}`).join(""), { stroke: c, sw, ...o }); }
  area(p: XY[], c = BL, op = 0.35, stroke?: string) { if (p.length > 1) this.path(p.map((q, i) => `${i ? "L" : "M"}${f(q[0])},${f(q[1])}`).join("") + "Z", { fill: c, op, stroke, sw: stroke ? 1.5 : undefined }); }
  /** 두 색의 점이나 막대를 한꺼번에 그린다. 3만 개여도 도형은 둘뿐이다. */
  marks(a: { hot: boolean }[], d: (i: number) => string, op?: number) { let c = "", h = ""; a.forEach((p, i) => { if (p.hot) h += d(i); else c += d(i); }); this.path(c, { fill: BL, op }); this.path(h, { fill: RD }); }
  arc(cx: number, cy: number, r0: number, r1: number, a: number, b: number, c: string, o: { op?: number; tip?: string[]; iv?: number } = {}) {
    if (b - a > 6.28) b = a + 6.28; if (b <= a) return;
    const g = b - a > Math.PI ? 1 : 0, p = (r: number, x: number) => polar(cx, cy, r, x).map(f).join(",");
    this.path(`M${p(r1, a)}A${f(r1)},${f(r1)} 0 ${g} 1 ${p(r1, b)}L${p(r0, b)}A${f(r0)},${f(r0)} 0 ${g} 0 ${p(r0, a)}Z`, { fill: c, op: o.op, stroke: BG, sw: this.mini ? 0.5 : 1 });
    if (o.tip) { const m = polar(cx, cy, (r0 + r1) / 2, (a + b) / 2); this.tip(m[0], m[1], o.tip, undefined, o.iv); }
  }
  /** 화면 밖으로 나가지 않게 당기고, 이미 쓴 글자와 겹치면 쓰지 않는다 */
  text(x: number, y: number, s: string, anchor: "start" | "middle" | "end" = "middle", cls = "") {
    const large = cls.includes("big"), size = large ? Math.min(30, this.h * 0.2) : 12;
    if (this.mini && !large) return false;
    const w = textW(s, size) * (cls ? 1.06 : 1); let x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
    x0 = Math.max(1, Math.min(this.w - w - 1, x0)); y = Math.max(size, Math.min(this.h - 4, y));
    const q: [number, number, number, number] = [x0 - 1, y - size * 0.95, x0 + w + 1, y + size * 0.22];
    if (w > this.w || this.boxes.some((o) => q[0] < o[2] && o[0] < q[2] && q[1] < o[3] && o[1] < q[3])) return false;
    this.boxes.push(q); this.nodes.push({ tag: "text", x: anchor === "start" ? x0 : anchor === "end" ? x0 + w : x0 + w / 2, y, s, anchor, cls, sw: large ? size : undefined });
    return true;
  }
  /** 원 둘레의 이름표. 왼쪽 것은 왼쪽으로, 오른쪽 것은 오른쪽으로 뻗는다. */
  around(r: number, a: number, s: string) { const p = polar(this.cx, this.cy, r, a), k = Math.sin(a); this.text(p[0], p[1] + 4, s, k > 0.25 ? "start" : k < -0.25 ? "end" : "middle"); }
  /** 측정값 하나를 가리키면 시각과 값을 보여 준다. 너무 많으면 고르게 뽑는다. */
  hints(a: P[], at: (p: P) => XY, n = 400) { if (this.mini) return; const s = Math.max(1, a.length / n); for (let k = 0; k < a.length; k += s) { const p = a[Math.floor(k)], q = at(p); this.tip(q[0], q[1], [this.d.name.full(p.t), this.fmt(p.v)]); } }
  tip(x: number, y: number, s: string[], box?: [number, number, number, number], iv?: number) { if (!this.mini) this.tips.push({ x, y, s, box, iv }); }

  // 축
  yAxis(lo: number, hi: number, o: { n?: number; fmt?: (n: number) => string; t?: number; b?: number } = {}) {
    const a = ticks(lo, hi, o.n ?? (this.h < 200 ? 2 : 4)), fm = o.fmt ?? axisFormat(this.fmt, a, this.d.i.ko ? "ko-KR" : "en-US"), y0 = a[0], y1 = a[a.length - 1];
    this.frame(Math.min(this.w * 0.35, mx(a.map((v) => textW(fm(v), 12))) + 12), 8, o.t ?? 12, o.b ?? 26);
    const Y = (v: number) => this.t + (1 - (v - y0) / (y1 - y0)) * this.ph;
    for (const v of a) { this.line(this.l, Y(v), this.w - this.r, Y(v), v === y0 ? GY : GL); this.text(this.l - 7, Y(v) + 4, fm(v), "end"); }
    return Object.assign(Y, { y0, y1, zero: Y(Math.max(y0, Math.min(y1, 0))) });
  }
  /** 측정값과 기준값이 모두 들어가는 세로축 */
  vAxis(zero = false, base = true) {
    const b = base ? this.d.all.flatMap((p) => (p.b === null ? [] : [p.b])) : [], lo = Math.min(this.d.lo, mn(b)), hi = Math.max(this.d.hi, mx(b)), z = zero || (lo >= 0 && lo < hi * 0.6);
    return this.yAxis(z ? Math.min(0, lo) : lo, z ? Math.max(0, hi) : hi);
  }
  pct(max = 100) { return this.yAxis(0, max, { fmt: (v) => v + "%" }); }
  tAxis(hover = true) {
    const { t0, t1, name } = this.d; this.X = (t) => (t1 === t0 ? this.l + this.pw / 2 : this.l + ((t - t0) / (t1 - t0)) * this.pw);
    const a = timeTicks(t0, t1, Math.max(2, Math.floor(this.pw / 78))), st = a.length > 1 ? a[1] - a[0] : 0;
    for (const t of a) this.text(this.X(t), this.h - 7, name.tick(t, st)); this.hover = hover && !this.mini; return this.X;
  }
  cats(names: string[]) {
    const s = this.pw / names.length, every = Math.max(1, Math.ceil((mx(names.map((n) => textW(n, 12))) + 10) / s)), at = (i: number) => this.l + s * (i + 0.5);
    names.forEach((n, i) => { if (i % every === 0) this.text(at(i), this.h - 7, n); }); return Object.assign(at, { s });
  }
  /** 가로로 된 줄. 이름은 왼쪽에 쓴다. */
  rows(names: string[], o: { b?: number; r?: number; t?: number } = {}) {
    this.frame(Math.min(this.w * 0.4, mx(names.map((n) => textW(n, 12))) + 12), o.r ?? 8, o.t ?? 6, o.b ?? 6);
    const s = this.ph / names.length, y = (i: number) => this.t + s * (i + 0.5); names.forEach((n, i) => this.text(this.l - 7, y(i) + 4, n, "end")); return Object.assign(y, { s });
  }
  fit(px = 20, most = 99, b = 26) { return Math.max(2, Math.min(most, Math.floor((this.h - b) / (this.mini ? 7 : px)))); }
  /** 가장 최근 줄부터 화면에 들어가는 만큼 */
  recent(max: number) {
    const all = this.d.cycle!.rows, a = all.slice(-max), u = { h: this.k("한 줄이 1시간이에요.", "One row per hour."), d: this.k("한 줄이 하루예요.", "One row per day."), w: this.k("한 줄이 한 주예요.", "One row per week."), y: this.k("한 줄이 한 해예요.", "One row per year.") }[this.d.cycle!.unit];
    this.note = u + (a.length < all.length ? this.k(` 최근 ${a.length}줄만 보여 줘요.`, ` Showing the latest ${a.length}.`) : ""); return a;
  }
  /** 되풀이되는 줄 안의 자리로 가로축을 그린다 */
  pAxis(label = true) {
    const c = this.d.cycle!, g = this.d.cols(Math.max(2, Math.floor(this.pw / 60))), X = (r: Row, t: number) => this.l + ((t - r.t - c.from) / (c.to - c.from)) * this.pw;
    for (const k of R(g.n)) { const m = g.z + k * g.step; if (label && m >= c.from - 1) this.text(this.l + ((m - c.from) / (c.to - c.from)) * this.pw, this.h - 7, g.label(k)); } return X;
  }

  // 자주 쓰는 그림
  /** 빈 값에서 끊어진 선들 */
  runs(): Point[][] { const out: Point[][] = [[]]; for (const p of thin(this.d.i.points, Math.max(50, Math.floor(this.pw)))) { if (p.v === null) out.push([]); else out[out.length - 1].push(p); } return out.filter((r) => r.length); }
  series(Y: (v: number) => number, c = BL, sw = 2, op?: number) { for (const r of this.runs()) this.poly(r.map((p) => [this.X(p.t), Y(p.v!)]), c, sw, { op }); }
  baseline(Y: (v: number) => number) {
    if (!this.d.i.hasBase) return; let d = "", last: number | null = null;
    for (const p of this.d.i.points) { if (p.b === last) continue; if (last !== null) d += `H${f(this.X(p.t))}`; if (p.b !== null) d += `${last === null ? `M${f(this.X(p.t))},` : "V"}${f(Y(p.b))}`; last = p.b; }
    this.path(d + (last !== null ? `H${f(this.X(this.d.t1))}` : ""), { stroke: OG, sw: this.mini ? 1.2 : 2, dash: this.mini ? "3 2" : "6 4" });
  }
  zones() { for (const q of this.iv.slice(0, 1500)) this.path(this.box(this.X(q.from) - 2, this.t, this.X(q.to) - this.X(q.from) + 4, this.ph), { fill: RD, op: 0.14 }); }
  /** 가로 픽셀에 맞춰 줄인 측정값. 튀는 값은 남는다. */
  few(n = this.pw): P[] { if (this.d.all.length <= n) return this.d.all; const hots = this.d.all.filter((p) => p.hot), hot = new Set(hots.map((p) => p.t)), out = thin(this.d.i.points, Math.max(20, Math.floor(n / 4))).flatMap((p) => (p.v === null ? [] : [{ t: p.t, v: p.v, b: p.b, hot: hot.has(p.t) }])); if (hots.length > 1500) return out; const had = new Set(out.map((p) => p.t)); return [...out, ...hots.filter((p) => !had.has(p.t))].sort((a, b) => a.t - b.t); }
  /** 고르게 뽑은 측정값. 벗어난 값은 먼저 남긴다. */
  some(a: P[], n: number): P[] {
    if (a.length <= n) return a;
    const hot = a.filter((p) => p.hot), cut = (x: P[], m: number) => (x.length <= m ? x : R(m).map((i) => x[Math.floor((i * x.length) / m)])), h = cut(hot, Math.floor(n / 2));
    this.note = this.k(`점이 많아 고르게 뽑은 ${n.toLocaleString()}개만 그렸어요.`, `Showing an even sample of ${n.toLocaleString()} points.`);
    return [...h, ...cut(a.filter((p) => !p.hot), n - h.length)].sort((x, y) => x.t - y.t);
  }
  /** 칸의 색. 기준을 벗어나면 빨강, 아니면 값이 클수록 진한 파랑 */
  heat(s: Slot): { c: string; op: number } {
    const w = this.d.i.found, top = w.worst < 0 ? 1 : this.size(w.intervals[w.worst]);
    if (s.hot) { const z = mx(s.a.filter((p) => p.hot).map((p) => (this.d.byRatio ? p.v / p.b! : p.v - p.b!))), low = this.d.byRatio ? 1 : 0; return { c: RD, op: 0.35 + 0.65 * Math.min(1, Math.max(0, (z - low) / (top - low || 1))) }; }
    return { c: BL, op: 0.08 + 0.42 * ((s.avg - this.d.lo) / (this.d.hi - this.d.lo || 1)) };
  }
  say(s: Slot): string[] { return [s.full, `${this.k("평균", "Average")} ${this.fmt(s.avg)}`, `${this.k("최고", "High")} ${this.fmt(s.hi)}`, ...(s.base === null ? [] : [`${this.k("기준", "Baseline")} ${this.fmt(s.base)}`])]; }
  tell(q: Interval): string[] { return [this.d.name.full(q.from), this.d.i.lasting(q.ms), `${this.k("최고", "Peak")} ${this.fmt(q.peak)}`, this.short(q)]; }
  boxPlot(x: number, w: number, a: number[], Y: (v: number) => number, c: string) {
    const s = up(a), [lo, p, m, q, hi] = [0, 0.25, 0.5, 0.75, 1].map((k) => Y(qt(s, k)));
    this.line(x, lo, x, p, c, 1.5); this.line(x, q, x, hi, c, 1.5); this.line(x - w / 4, lo, x + w / 4, lo, c, 1.5); this.line(x - w / 4, hi, x + w / 4, hi, c, 1.5);
    this.rect(x - w / 2, q, w, Math.max(2, p - q), c, { op: 0.3, stroke: c }); this.line(x - w / 2, m, x + w / 2, m, c, 2.5);
  }
  /** 값마다 얼마나 몰려 있는지. 3만 개도 빠르게 하려고 칸에 담은 뒤 고르게 편다. */
  density(a: number[], lo: number, hi: number, n = 60): XY[] {
    const k = 200, bin = R(k).map(() => 0), s = (hi - lo || 1) / k, z = up(a), h = Math.max(s * 2, 1.06 * Math.min(sd(a), (qt(z, 0.75) - qt(z, 0.25)) / 1.34 || sd(a)) * a.length ** -0.2);
    for (const v of a) bin[Math.max(0, Math.min(k - 1, Math.floor((v - lo) / s)))]++;
    return R(n + 1).map((i) => { const v = lo + ((hi - lo) * i) / n; return [v, sum(bin.map((q, j) => (q ? q * Math.exp(-(((v - lo - (j + 0.5) * s) / h) ** 2) / 2) : 0)))] as XY; });
  }
  /** 점 옆에 이름을 쓴다. 자리가 없으면 멀리 두고 선으로 잇는다. */
  tag(ps: { x: number; y: number; s: string }[], rad: number) {
    if (this.mini) return;
    for (const p of ps) this.boxes.push([p.x - rad, p.y - rad, p.x + rad, p.y + rad]);
    for (const p of ps) { let done = false; for (const g of [4, 18, 32]) { for (const a of [90, 270, 0, 180, 45, 135, 225, 315]) { const q = polar(p.x, p.y, rad + g, (a * Math.PI) / 180), an = a === 0 || a === 180 ? "middle" : a < 180 ? "start" : "end", w = textW(p.s, 12), x0 = an === "middle" ? q[0] - w / 2 : an === "start" ? q[0] : q[0] - w; if (x0 < this.l + 2 || x0 + w > this.w - 2 || q[1] < this.t + 8 || q[1] > this.h - this.b - 6) continue; if (this.text(q[0], q[1] + 4, p.s, an, "v")) { if (g > 4) this.line(p.x, p.y, q[0], q[1], GY); done = true; break; } } if (done) break; } }
  }
}

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { buckets, span, textW, thin, ticks, timeLabel, timeTicks } from "./draw";
import type { Found } from "./find";
import type { Point } from "./receive";
import type { TEXT } from "./text";

export type Kind = "line" | "area" | "step" | "bar" | "dot" | "range";
/** 이름은 text.ts의 kinds에 있다. 그림은 승인된 시안과 같다. */
export const KINDS: [Kind, icon: string][] = [["line", "M2 15l7-3 6 2 6-11 6 8 7 2"], ["area", "M2 15l7-3 6 2 6-11 6 8 7 2v5H2z"], ["step", "M2 15h7v-4h7V4h7v8h11"], ["bar", "M5 18v-6M12 18v-8M19 18V3M26 18v-7M33 18v-5"], ["dot", "M4 14h.1M10 11h.1M16 13h.1M21 4h.1M27 10h.1M33 12h.1"], ["range", "M6 16v-6M14 15V8M22 14V3M30 16v-6"]];

type T = (typeof TEXT)["ko"] | (typeof TEXT)["en"];
interface Props { kind: Kind; points: Point[]; found: Found; hasBase: boolean; selected: number; onSelect: (i: number) => void; width: number; height: number; compact?: boolean; /** 시간별 범위에서 한 칸이 얼마인지 알려 주는 글 */ caption: (ms: number) => string; format: (n: number) => string; t: T; label: string }

/** 시간 흐름 차트 6종. 배치와 색은 한눈(ai-chart-embed-widget)과 승인된 시안을 따르고, 가로축은 실제 시각 간격대로 둔다. */
export function TimeChart({ kind, points, found, hasBase, selected, onSelect, width: w, height: h, compact, caption, format, t, label }: Props) {
  const [at, setAt] = useState<number | null>(null);
  const plan = useMemo(() => {
    let lo = Infinity, hi = -Infinity;
    for (const p of points) for (const v of [p.v, p.b]) if (v !== null) { if (v < lo) lo = v; if (v > hi) hi = v; }
    // 막대와 영역은 크기를 면적으로 보여 주므로 반드시 0부터 그린다
    const zero = kind === "bar" || kind === "area" || (lo >= 0 && lo < hi * 0.6);
    const yt = ticks(zero ? Math.min(0, lo) : lo, zero ? Math.max(0, hi) : hi, h < 200 ? 2 : 4);
    const y0 = yt[0], y1 = yt[yt.length - 1], t0 = points[0].t, t1 = points[points.length - 1].t;
    const marks = !compact && kind !== "range" && (found.intervals.length > 0 || found.rises.length > 0);
    const left = Math.max(...yt.map((v) => textW(format(v), 12))) + 12, right = 8, top = marks ? 30 : kind === "range" && !compact ? 24 : 10, bottom = 26, pw = w - left - right, ph = h - top - bottom;
    const gap = points.length > 1 ? pw / (points.length - 1) : pw, bw = Math.max(1, Math.min(18, gap * 0.7)), inset = kind === "bar" ? Math.min(bw / 2 + 1, 10) : 0;
    const X = (x: number) => (t1 === t0 ? left + pw / 2 : left + inset + ((x - t0) / (t1 - t0)) * (pw - 2 * inset)), Y = (v: number) => top + (1 - (v - y0) / (y1 - y0)) * ph;
    const name = timeLabel(t0, t1), xt = timeTicks(t0, t1, Math.max(2, Math.floor(pw / 78))), step = xt.length > 1 ? xt[1] - xt[0] : 0;
    const f = (n: number) => n.toFixed(1);

    // 빈 값에서는 선을 끊고, 양옆이 빈 값은 점으로 남긴다
    const few = thin(points, Math.max(50, Math.floor(pw))), dots: Point[] = [], runs: Point[][] = [];
    for (const p of few) { if (p.v === null) runs.push([]); else { if (!runs.length) runs.push([]); runs[runs.length - 1].push(p); } }
    let line = "", fill = "", calm = "", over = "";
    if (kind === "line" || kind === "area" || kind === "step") for (const r of runs) {
      if (!r.length) continue;
      if (r.length === 1) dots.push(r[0]);
      const d = r.map((p, i) => (i === 0 ? `M${f(X(p.t))},${f(Y(p.v!))}` : kind === "step" ? `H${f(X(p.t))}V${f(Y(p.v!))}` : `L${f(X(p.t))},${f(Y(p.v!))}`)).join("");
      line += d;
      if (kind === "area") fill += `${d}V${f(Y(0))}H${f(X(r[0].t))}Z`;
    }
    if (kind === "bar" || kind === "dot") {
      const r = Math.max(1.3, Math.min(4, gap * 0.4)), inAt = (p: Point) => found.intervals.some((q) => p.t >= q.from && p.t <= q.to);
      const hot = points.length === few.length ? (_: Point, i: number) => !!found.inside[i] : inAt;
      few.forEach((p, i) => {
        if (p.v === null) return;
        const x = X(p.t), a = Y(Math.max(p.v, 0)), b = Y(Math.min(p.v, 0));
        const d = kind === "bar" ? `M${f(x - bw / 2)},${f(a)}h${f(bw)}V${f(Math.max(b, a + 0.5))}h${f(-bw)}Z` : `M${f(x - r)},${f(Y(p.v))}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
        if (hot(p, i)) over += d; else calm += d;
      });
    }
    // 기준은 바뀐 시각에서 꺾이는 계단으로 그린다
    let base = "", last: number | null = null;
    if (hasBase) for (const p of points) {
      if (p.b === last) continue;
      if (last !== null) base += `H${f(X(p.t))}`;
      if (p.b !== null) base += `${last === null ? `M${f(X(p.t))},` : "V"}${f(Y(p.b))}`;
      last = p.b;
    }
    if (last !== null) base += `H${f(X(t1))}`;
    // 번호는 서로 겹치면 크게 벗어난 것부터 보여 준다
    const taken: number[] = [], nums = new Set<number>();
    const size = (i: number) => found.intervals[i].ratio ?? found.intervals[i].diff;
    if (marks) [...found.intervals.keys()].sort((a, b) => (a === selected ? -1 : b === selected ? 1 : size(b) - size(a))).slice(0, 300).forEach((i) => {
      const q = found.intervals[i], x = Math.max(left + 11, Math.min(w - 12, (X(q.from) + X(q.to)) / 2));
      if (taken.every((u) => Math.abs(u - x) >= 24)) { taken.push(x); nums.add(i); }
    });
    const bk = kind === "range" ? buckets(points, found.inside, Math.max(2, Math.min(31, Math.floor(pw / 28)))) : null;
    // 최고값 글자는 자리가 모자라면 높은 것부터 적는다
    const tags = new Set<number>(), used: [number, number][] = [];
    if (bk && !compact) bk.list.map((q, k) => [q?.hi ?? -Infinity, k]).filter((q) => q[0] > -Infinity).sort((a, b) => b[0] - a[0]).forEach(([v, k]) => {
      const c = left + (pw / bk.list.length) * (k + 0.5), half = textW(format(v), 12) / 2 + 3;
      if (used.every(([a, b]) => c + half < a || c - half > b) && c + half <= w && c - half >= left - 4) { used.push([c - half, c + half]); tags.add(k); }
    });
    return { tags, yt, left, right, top, pw, ph, X, Y, line, fill, calm, over, dots, base, name, xt, step, marks, taken, nums, bk };
  }, [kind, points, found, hasBase, w, h, compact, format, selected]);
  const { yt, left, right, top, pw, ph, X, Y, name, bk } = plan;

  const count = bk ? bk.list.length : points.length, slot = bk ? pw / count : 0, BX = (i: number) => left + slot * (i + 0.5);
  const move = (i: number) => setAt(Math.max(0, Math.min(count - 1, i)));
  const near = (e: PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    if (bk) return Math.floor((x - left) / slot);
    let a = 0, b = points.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (X(points[m].t) < x) a = m; else b = m; }
    return Math.abs(X(points[a].t) - x) <= Math.abs(X(points[b].t) - x) ? a : b;
  };
  const press = (e: PointerEvent<SVGSVGElement>) => {
    move(near(e));
    if (bk) return;
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let hit = -1, best = 14;
    found.intervals.forEach((q, i) => { const d = Math.max(X(q.from) - x, x - X(q.to), 0); if (d < best) { best = d; hit = i; } });
    if (hit >= 0) onSelect(hit);
  };
  const keys = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); move(at === null ? 0 : at + d); }
    if (e.key === "Escape") setAt(null);
  };
  const i = at === null ? -1 : Math.min(at, count - 1), p = bk || i < 0 ? null : points[i], b = bk && i >= 0 ? bk.list[i] : null, px = p ? X(p.t) : BX(i);
  const say = (v: number | null) => (v === null ? t.blank : format(v));
  const tip: [string, string][] = p ? [[t.value, say(p.v)], ...(hasBase ? [[t.baseline, say(p.b)] as [string, string]] : [])] : b ? [b.lo, b.avg, b.hi].map((v, k) => [t.lowAvgHigh[k], format(v)]) : [["", t.blank]];
  const every = bk ? Math.max(1, Math.ceil((textW(name.tick(bk.at(0), bk.step), 12) + 12) / slot)) : 1;
  return (
    <div className="plot" tabIndex={0} role="group" aria-label={`${label} ${t.keys}`} onKeyDown={keys} onBlur={() => setAt(null)}>
      <svg width={w} height={h} aria-hidden="true" data-kind={kind} onPointerMove={(e) => move(near(e))} onPointerDown={press} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
        {yt.map((v) => <g key={v}><line x1={left} x2={w - right} y1={Y(v)} y2={Y(v)} className={v === yt[0] ? "base" : "grid"} /><text x={left - 8} y={Y(v) + 4} textAnchor="end">{format(v)}</text></g>)}
        {!bk && found.rises.slice(-60).map((r) => <rect key={r.from} x={X(r.from)} width={Math.max(2, X(r.to) - X(r.from))} y={top} height={ph} className="rise" />)}
        {!bk && found.intervals.slice(0, 1500).map((q, k) => <rect key={q.from} x={X(q.from) - 3} width={X(q.to) - X(q.from) + 6} y={top} height={ph} className={k === selected ? "zone on" : "zone"} />)}
        {plan.fill && <path d={plan.fill} className="fill" />}
        {plan.calm && <path d={plan.calm} className="dot" />}{plan.over && <path d={plan.over} className="hot" />}
        {!bk && plan.base && <path d={plan.base} className="baseline" />}
        {plan.line && <path d={plan.line} className="observed" />}
        {plan.dots.map((d) => <circle key={d.t} cx={X(d.t)} cy={Y(d.v!)} r="3" className="dot" />)}
        {plan.marks && found.rises.slice(-60).map((r) => { const x = (X(r.from) + X(r.to)) / 2; return plan.taken.every((u) => Math.abs(u - x) >= 20) && <path key={r.from} d={`M${x - 7} 20l7-11 7 11z`} className="up" />; })}
        {plan.marks && [...plan.nums].map((k) => { const q = found.intervals[k], x = Math.max(left + 11, Math.min(w - 12, (X(q.from) + X(q.to)) / 2)); return <g key={k}><circle cx={x} cy="15" r="11" className="hot" /><text x={x} y="19.500" textAnchor="middle" className="no" style={k > 98 ? { fontSize: 9 } : undefined}>{k + 1}</text></g>; })}
        {bk && bk.list.map((q, k) => { const bw = Math.min(44, slot * 0.55); return <g key={k}>{q && <><rect x={BX(k) - bw / 2} width={bw} y={Y(q.hi)} height={Math.max(2, Y(q.lo) - Y(q.hi))} rx="4" className={q.over ? "hot" : "dot"} /><circle cx={BX(k)} cy={Y(q.avg)} r={Math.min(4, bw / 3)} className="hole" />{plan.tags.has(k) && <text x={BX(k)} y={Y(q.hi) - 7} textAnchor="middle" className="val">{format(q.hi)}</text>}</>}{k % every === 0 && <text x={Math.min(BX(k), w - textW(name.tick(bk.at(k), bk.step), 12) / 2)} y={h - 7} textAnchor="middle">{name.tick(bk.at(k), bk.step)}</text>}</g>; })}
        {!bk && plan.xt.map((x) => { const s = name.tick(x, plan.step), half = textW(s, 12) / 2; return <text key={x} x={Math.max(half, Math.min(w - half, X(x)))} y={h - 7} textAnchor="middle">{s}</text>; })}
        {(p || i >= 0) && <line x1={px} x2={px} y1={top} y2={top + ph} className="cross" />}{p && p.v !== null && <circle cx={px} cy={Y(p.v)} r="5" className="dot ring" />}
      </svg>
      {bk && !compact && <p className="desc">{caption(bk.step)}</p>}
      {i >= 0 && (
        <div className="tip" style={{ top, ...(px > w / 2 ? { right: w - px + 12 } : { left: px + 12 }) }} aria-live="polite">
          <b>{p ? name.full(p.t) : span(name.full, bk!.at(i), bk!.at(i + 1))}</b>{tip.map(([k, v]) => <p key={k}><span>{k}</span><strong>{v}</strong></p>)}
        </div>
      )}
    </div>
  );
}

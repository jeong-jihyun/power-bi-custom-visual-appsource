import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { textW, thin, ticks, timeLabel, timeTicks } from "./draw";
import type { Point } from "./receive";
import type { TEXT } from "./text";

type T = (typeof TEXT)["ko"] | (typeof TEXT)["en"];
interface Props { points: Point[]; hasBase: boolean; width: number; height: number; format: (n: number) => string; t: T; label: string; names: [string, string] }

/** 선 그래프. 배치와 색은 한눈(ai-chart-embed-widget)의 Chart를 따르고, 가로축은 실제 시각 간격대로 둔다. */
export function LineChart({ points, hasBase, width: w, height: h, format, t, label, names }: Props) {
  const [at, setAt] = useState<number | null>(null);
  const plan = useMemo(() => {
    let lo = Infinity, hi = -Infinity;
    for (const p of points) for (const v of [p.v, p.b]) if (v !== null) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const yt = ticks(lo >= 0 && lo < hi * 0.6 ? 0 : Math.min(lo, hi), Math.max(hi, lo), h < 200 ? 2 : 4);
    const y0 = yt[0], y1 = yt[yt.length - 1], left = Math.max(...yt.map((v) => textW(format(v), 12))) + 12, right = 8, top = 10, bottom = 26;
    const t0 = points[0].t, t1 = points[points.length - 1].t, pw = w - left - right, ph = h - top - bottom;
    const X = (x: number) => (t1 === t0 ? left + pw / 2 : left + ((x - t0) / (t1 - t0)) * pw), Y = (v: number) => top + (1 - (v - y0) / (y1 - y0)) * ph;
    const few = thin(points, Math.max(50, Math.floor(pw)));
    // 빈 값에서는 선을 끊고, 양옆이 빈 값은 점으로 남긴다
    let line = "", pen = false;
    const dots: Point[] = [];
    few.forEach((p, i) => {
      if (p.v === null) { pen = false; return; }
      line += `${pen ? "L" : "M"}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`;
      if (!pen && (few[i + 1]?.v ?? null) === null) dots.push(p);
      pen = true;
    });
    // 기준은 바뀐 시각에서 꺾이는 계단으로 그린다
    let base = "", last: number | null = null;
    if (hasBase) for (const p of points) {
      if (p.b === last) continue;
      const x = X(p.t).toFixed(1);
      if (last !== null) base += `H${x}`;
      if (p.b !== null) base += `${last === null ? `M${x},` : "V"}${Y(p.b).toFixed(1)}`;
      last = p.b;
    }
    if (last !== null) base += `H${X(t1).toFixed(1)}`;
    const name = timeLabel(t0, t1), xt = timeTicks(t0, t1, Math.max(2, Math.floor(pw / 78))), step = xt.length > 1 ? xt[1] - xt[0] : 0;
    return { yt, left, right, top, ph, X, Y, line, dots, base, name, xt, step };
  }, [points, hasBase, w, h, format]);
  const { yt, left, right, top, ph, X, Y, line, dots, base, name, xt, step } = plan;

  const move = (i: number) => setAt(Math.max(0, Math.min(points.length - 1, i)));
  const locate = (e: PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let a = 0, b = points.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (X(points[m].t) < x) a = m; else b = m; }
    move(Math.abs(X(points[a].t) - x) <= Math.abs(X(points[b].t) - x) ? a : b);
  };
  const keys = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); move(at === null ? 0 : at + d); }
    if (e.key === "Escape") setAt(null);
  };
  const p = at === null ? null : points[Math.min(at, points.length - 1)];
  const say = (v: number | null) => (v === null ? t.blank : format(v));
  return (
    <div className="plot" tabIndex={0} role="group" aria-label={`${label} ${t.keys}`} onKeyDown={keys} onBlur={() => setAt(null)}>
      <svg width={w} height={h} aria-hidden="true" onPointerMove={locate} onPointerDown={locate} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
        {yt.map((v) => <g key={v}><line x1={left} x2={w - right} y1={Y(v)} y2={Y(v)} className={v === yt[0] ? "base" : "grid"} /><text x={left - 8} y={Y(v) + 4} textAnchor="end">{format(v)}</text></g>)}
        {xt.map((x) => { const s = name.tick(x, step), half = textW(s, 12) / 2; return <text key={x} x={Math.max(half, Math.min(w - half, X(x)))} y={h - 7} textAnchor="middle">{s}</text>; })}
        {base && <path d={base} className="baseline" />}
        <path d={line} className="observed" />
        {dots.map((d) => <circle key={d.t} cx={X(d.t)} cy={Y(d.v!)} r="3" className="dot" />)}
        {p && <><line x1={X(p.t)} x2={X(p.t)} y1={top} y2={top + ph} className="cross" />{p.v !== null && <circle cx={X(p.t)} cy={Y(p.v)} r="5" className="dot ring" />}</>}
      </svg>
      {p && (
        <div className="tip" style={{ top, ...(X(p.t) > w / 2 ? { right: w - X(p.t) + 12 } : { left: X(p.t) + 12 }) }} aria-live="polite">
          <b>{name.full(p.t)}</b><p><span>{names[0]}</span><strong>{say(p.v)}</strong></p>{hasBase && <p><span>{names[1]}</span><strong>{say(p.b)}</strong></p>}
        </div>
      )}
    </div>
  );
}

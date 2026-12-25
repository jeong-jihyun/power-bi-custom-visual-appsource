import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { DEF, type Need } from "./more";
import { BL, Pen, RD, type Data, type Tip, type XY } from "./pen";
import type { TEXT } from "./text";

type T = (typeof TEXT)["ko"] | (typeof TEXT)["en"];
type Lack = "b" | "r" | "i" | "c" | "g" | "n" | "s";
/** 이 데이터로 그릴 수 없으면 까닭을 돌려준다. 빈 그림을 보여 주지 않는다. */
export function missing(need: Need, d: Data): Lack | null {
  if (need === "s") return d.i.size ? null : "s";
  if ((need === "g" || need === "gb" || need === "p") && d.each.length < 2) return "g";
  if (need === "gb") return d.i.parts!.some((p) => p.points.some((q) => q.b !== null)) ? null : "b";
  if (need === "p" && (d.each.some((g) => g.pts.some((p) => p.w < 0)) || d.groups.some((g) => g.pts.some((p) => p.w < 0)) || !d.groups.some((g) => g.total > 0))) return "n";
  if ((need === "b" || need === "r" || need === "i") && !d.i.hasBase) return "b";
  if (need === "r" && !d.byRatio) return "r";
  if (need === "i" && !d.i.found.intervals.length) return "i";
  return need === "c" && !d.cycle ? "c" : null;
}
function draw(id: string, d: Data, w: number, h: number, mini: boolean, sel = -1): Pen | null {
  const pen = new Pen(d, w, h, mini); pen.sel = sel;
  try { (DEF.get(id)?.draw ?? BASIC[id])(pen); return pen; } catch { return null; }
}
const LINES = /blue|red|--h/;
function Shapes({ pen, thick = 1 }: { pen: Pen; thick?: number }) {
  return <>{pen.nodes.map((n, i) => (n.tag === "text"
    ? <text key={i} x={n.x} y={n.y} textAnchor={n.anchor} className={n.cls || undefined} style={n.sw ? { fontSize: n.sw } : undefined}>{n.s}</text>
    : <path key={i} d={n.d} strokeDasharray={n.dash} strokeLinejoin="round" strokeLinecap={n.dash ? "butt" : "round"} style={{ fill: n.fill ?? "none", stroke: n.stroke ?? "none", strokeWidth: n.sw && !n.fill && LINES.test(n.stroke ?? "") ? n.sw * thick : n.sw, opacity: n.op }} />))}</>;
}

/** 기본 6종의 작은 그림. 큰 그림은 Chart.tsx가 그린다. */
const BASIC: Record<string, (c: Pen) => void> = {
  line: (c) => { const Y = c.vAxis(); c.tAxis(); c.zones(); c.series(Y); c.baseline(Y); },
  area: (c) => { const Y = c.vAxis(true), X = c.tAxis(); for (const r of c.runs()) c.area([[X(r[0].t), Y.zero], ...r.map((p): XY => [X(p.t), Y(p.v!)]), [X(r[r.length - 1].t), Y.zero]], BL, 0.3); c.series(Y); },
  step: (c) => { const Y = c.vAxis(), X = c.tAxis(); for (const r of c.runs()) c.poly(r.flatMap((p, i): XY[] => (i ? [[X(p.t), Y(r[i - 1].v!)], [X(p.t), Y(p.v!)]] : [[X(p.t), Y(p.v!)]])), BL, 1.6); },
  bar: (c) => { const Y = c.vAxis(true), a = c.d.slots(24), w = c.pw / a.length; a.forEach((s, i) => c.rect(c.l + w * i + w * 0.15, Math.min(Y(s.hi), Y.zero), w * 0.7, Math.abs(Y.zero - Y(s.hi)), s.hot ? RD : BL)); },
  dot: (c) => { const Y = c.vAxis(), X = c.tAxis(), a = c.some(c.d.all, 160); c.marks(a, (i) => c.dot(X(a[i].t), Y(a[i].v), 1.3)); },
  range: (c) => { const Y = c.vAxis(), a = c.d.slots(9), w = c.pw / a.length; a.forEach((s, i) => c.rect(c.l + w * i + w * 0.2, Y(s.hi), w * 0.6, Math.max(2, Y(s.lo) - Y(s.hi)), s.hot ? RD : BL, { r: 2 })); },
};
/** 목록에 보이는 작은 그림. 받은 데이터로 그린다. 데이터가 많아도 빠르도록 화면에 들어온 것만 그린다. */
export const Thumb = memo(function Thumb({ id, data }: { id: string; data: Data }) {
  const box = useRef<SVGSVGElement>(null), [seen, setSeen] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (seen || !box.current) return;
    const eye = new IntersectionObserver((a) => { if (a.some((x) => x.isIntersecting)) { setSeen(true); eye.disconnect(); } }, { rootMargin: "120px" });
    eye.observe(box.current); return () => eye.disconnect();
  }, [seen]);
  const pen = useMemo(() => (!seen || (DEF.has(id) && missing(DEF.get(id)!.need, data)) ? null : draw(id, data, 96, 56, true)), [seen, id, data]);
  return <svg ref={box} viewBox="0 0 96 56" aria-hidden="true">{pen ? <Shapes pen={pen} /> : seen && <path d="M40 28h16" style={{ stroke: "var(--b2)", strokeWidth: 2 }} />}</svg>;
});

interface Props { id: string; data: Data; width: number; height: number; compact?: boolean; /** 설명 글을 숨긴다 */ plain?: boolean; thick: number; selected: number; onSelect: (i: number) => void; t: T; label: string }
export function MoreChart({ id, data, width: w, height: h, compact, plain, thick, selected, onSelect, t, label }: Props) {
  const [at, setAt] = useState<number | null>(null);
  const lack = missing(DEF.get(id)!.need, data), pen = useMemo(() => (lack ? null : draw(id, data, w, h, false, selected)), [lack, id, data, w, h, selected]);
  // 시간축 차트는 말풍선을 미리 만들지 않고, 가리킨 것만 그때 만든다 (15만 개여도 빠르게)
  const pts = data.i.points, count = !pen ? 0 : pen.hover ? pts.length : pen.tips.length;
  const tipAt = (i: number): Tip => { if (!pen!.hover) return pen!.tips[i]; const p = pts[i]; return { x: pen!.X(p.t), y: pen!.t, s: [data.name.full(p.t), `${t.value} ${p.v === null ? t.blank : data.i.format(p.v)}`, ...(p.b === null ? [] : [`${t.baseline} ${data.i.format(p.b)}`])] }; };
  if (!pen) return <div className="lack" style={{ minHeight: h }} data-kind={id}><p>{lack ? t.lack[lack] : t.broken}</p></div>;

  const near = (e: PointerEvent<SVGSVGElement>): number | null => {
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) * w) / (r.width || w), y = ((e.clientY - r.top) * h) / (r.height || h);
    if (pen.hover) { // 시간 순서라 반씩 줄여 찾는다
      let a = 0, b = count - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (pen.X(pts[m].t) < x) a = m; else b = m; }
      return Math.abs(pen.X(pts[a].t) - x) <= Math.abs(pen.X(pts[b].t) - x) ? a : b;
    }
    let best = 44, hit: number | null = null, size = Infinity;
    pen.tips.forEach((q, i) => {
      if (q.box) { const s = (q.box[2] - q.box[0]) * (q.box[3] - q.box[1]); if (x >= q.box[0] && x <= q.box[2] && y >= q.box[1] && y <= q.box[3] && s < size) { size = s; hit = i; best = 0; } }
      const d = Math.hypot(q.x - x, q.y - y); if (d < best) { best = d; hit = i; }
    });
    return hit;
  };
  const press = (e: PointerEvent<SVGSVGElement>) => {
    const i = near(e); setAt(i);
    if (i === null) return;
    const hit = tipAt(i);
    if (hit.iv !== undefined) onSelect(hit.iv);
    else if (pen.hover) { const x = hit.x, k = data.i.found.intervals.findIndex((q) => x >= pen.X(q.from) - 10 && x <= pen.X(q.to) + 10); if (k >= 0) onSelect(k); }
  };
  const keys = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d && count) { e.preventDefault(); setAt(at === null ? 0 : Math.max(0, Math.min(count - 1, at + d))); }
    if (e.key === "Escape") setAt(null);
  };
  const q = at === null || at >= count ? undefined : tipAt(at);
  return (
    <div className="plot" tabIndex={0} role="group" aria-label={`${label} ${count ? t.keys : ""}`} onKeyDown={keys} onBlur={() => setAt(null)}>
      <svg width={w} height={h} aria-hidden="true" data-kind={id} onPointerMove={(e) => setAt(near(e))} onPointerDown={press} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
        <Shapes pen={pen} thick={thick} />
        {q && pen.hover && <line x1={q.x} x2={q.x} y1={pen.t} y2={h - pen.b} className="cross" />}
        {q && !pen.hover && (q.box ? <rect x={q.box[0]} y={q.box[1]} width={q.box[2] - q.box[0]} height={q.box[3] - q.box[1]} className="mark" /> : <circle cx={q.x} cy={q.y} r="7" className="mark" />)}
      </svg>
      {pen.legend.length > 0 && !compact && <ul className="key">{pen.legend.map(([n, c]) => <li key={n}><i className="sq" style={{ background: c }} />{n}</li>)}</ul>}
      {pen.note && !compact && !plain && <p className="desc">{pen.note.trim()}</p>}
      {q && <div className="tip" style={{ top: Math.max(4, Math.min(h - 96, pen.hover ? pen.t : q.y - 40)), ...(q.x > w / 2 ? { right: w - q.x + 14, maxWidth: Math.max(110, q.x - 16) } : { left: q.x + 14, maxWidth: Math.max(110, w - q.x - 16) }) }} aria-live="polite"><b>{q.s[0]}</b>{q.s.slice(1).map((s) => <p key={s}>{s}</p>)}</div>}
    </div>
  );
}

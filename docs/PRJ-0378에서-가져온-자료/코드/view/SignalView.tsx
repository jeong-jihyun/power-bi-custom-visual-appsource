import React, { useMemo, useState } from 'react';
import type { Point, Received } from '../core/receive';
import { TEXT, type Lang } from '../core/text';

/** 색은 모두 바깥(Grafana 테마 또는 체험 페이지)에서 받는다 */
export interface Colors {
  text: string;
  strong: string;
  muted: string;
  line: string;
  surface: string;
  observed: string;
  baseline: string;
}

export interface ViewProps {
  data: Received;
  width: number;
  /** 없으면 내용만큼 늘어난다 */
  height?: number;
  colors: Colors;
  lang: Lang;
  loading?: boolean;
  formatTime: (t: number) => string;
  formatValue: (v: number) => string;
}

const ROWS = 200;

const CSS = `
.sgb{display:flex;flex-direction:column;font-size:14px;line-height:1.5;color:var(--sgb-text);overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}
.sgb *{box-sizing:border-box}
.sgb-sum{font-size:17px;line-height:1.4;color:var(--sgb-strong);font-weight:500;margin:0}
.sgb-num{display:flex;flex-wrap:wrap;gap:2px 16px;margin:4px 0 0;font-size:13px;color:var(--sgb-muted)}
.sgb-num b{color:var(--sgb-strong);font-weight:600;font-variant-numeric:tabular-nums}
.sgb-tabs{display:flex;gap:6px;margin:10px 0 6px}
.sgb-tabs button{font:inherit;color:var(--sgb-text);background:none;border:1px solid var(--sgb-line);border-radius:4px;min-height:36px;padding:0 14px;cursor:pointer}
@media (pointer:coarse){.sgb-tabs button{min-height:44px}}
.sgb-tabs button[aria-pressed=true]{border-color:var(--sgb-observed);color:var(--sgb-strong);background:color-mix(in srgb,var(--sgb-observed) 16%,transparent)}
.sgb-tabs button:focus-visible{outline:2px solid var(--sgb-observed);outline-offset:2px}
.sgb-key{display:flex;flex-wrap:wrap;gap:2px 16px;font-size:13px;color:var(--sgb-muted)}
.sgb-key i{display:inline-block;width:18px;border-top:2px solid var(--sgb-observed);vertical-align:middle;margin-right:6px}
.sgb-key .b{border-top:2px dashed var(--sgb-baseline)}
.sgb-body{flex:1 1 auto;min-height:0;position:relative}
.sgb svg{display:block;touch-action:pan-y}
.sgb svg text{font-size:12px;fill:var(--sgb-muted);font-family:inherit}
.sgb-tip{position:absolute;pointer-events:none;top:8px;background:var(--sgb-surface);border:1px solid var(--sgb-line);border-radius:4px;padding:6px 9px;font-size:13px;white-space:nowrap;color:var(--sgb-strong)}
.sgb-scroll{height:100%;overflow:auto}
.sgb table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
.sgb th{position:sticky;top:0;background:var(--sgb-surface);text-align:right;color:var(--sgb-muted);font-weight:500;font-size:13px}
.sgb th small{display:block;font-size:12px}
.sgb th,.sgb td{padding:6px 10px;border-bottom:1px solid var(--sgb-line);text-align:right}
.sgb th:first-child,.sgb td:first-child{text-align:left}
.sgb-note{font-size:13px;color:var(--sgb-muted);margin:6px 0 0}
.sgb-msg{margin:auto;text-align:center;padding:20px}
.sgb-msg b{display:block;font-size:18px;color:var(--sgb-strong);margin-bottom:4px}
`;

/** 눈금을 1·2·5 단위로 끊는다 */
export function ticks(lo: number, hi: number, n: number): number[] {
  if (hi <= lo) {
    hi = lo + 1;
  }
  const raw = (hi - lo) / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw - 1e-9) ?? 10 * p;
  const out: number[] = [];
  for (let k = Math.floor(lo / step); ; k++) {
    out.push(Number((k * step).toPrecision(12)));
    if (k * step >= hi) {
      return out;
    }
  }
}

const MINUTE = 60_000;
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440, 2880, 7200, 14400, 43200].map((m) => m * MINUTE);

/** 시간 눈금을 정각, 30분처럼 읽기 쉬운 시각에 맞춘다 */
export function timeTicks(t0: number, t1: number, max: number): number[] {
  const step = STEPS.find((s) => (t1 - t0) / s <= max) ?? (t1 - t0) / max;
  if (t1 - t0 < MINUTE) {
    return [t0];
  }
  const unit = Math.min(step, 60 * MINUTE);
  const out: number[] = [];
  for (let x = Math.ceil(t0 / unit) * unit; x <= t1; x += step) {
    out.push(x);
  }
  return out;
}

function Chart({ data, width, height, lang, formatTime, formatValue }: ViewProps & { height: number }) {
  const [at, setAt] = useState<number | null>(null);
  const t = TEXT[lang];
  const { points } = data;
  const m = useMemo(() => {
    let lo = 0;
    let hi = -Infinity;
    for (const p of points) {
      for (const q of [p.v, p.b]) {
        if (q !== null) {
          lo = Math.min(lo, q);
          hi = Math.max(hi, q);
        }
      }
    }
    const ys = ticks(lo, hi, height < 180 ? 3 : 4);
    const labels = ys.map(formatValue);
    const L = Math.max(...labels.map((s) => s.length)) * 7 + 12;
    const R = 10;
    const T = 10;
    const B = 24;
    const t0 = points[0].t;
    const t1 = points[points.length - 1].t;
    const X = (v: number) => L + ((width - L - R) * (v - t0)) / (t1 - t0 || 1);
    const Y = (v: number) => T + (height - T - B) * (1 - (v - ys[0]) / (ys[ys.length - 1] - ys[0]));
    const path = (key: 'v' | 'b', step: boolean) => {
      let d = '';
      let pen = false;
      for (const p of points) {
        const q = p[key];
        if (q === null) {
          pen = false;
          continue;
        }
        const x = X(p.t).toFixed(1);
        const y = Y(q).toFixed(1);
        d += pen ? (step ? `H${x}V${y}` : `L${x} ${y}`) : `M${x} ${y}`;
        pen = true;
      }
      return d;
    };
    const xs = timeTicks(t0, t1, Math.max(2, Math.floor((width - L) / (t1 - t0 > 1440 * MINUTE ? 95 : 62))));
    return { ys, labels, L, R, T, B, X, Y, xs, observed: path('v', false), baseline: path('b', true) };
  }, [points, width, height, formatValue]);

  const near = (clientX: number, box: DOMRect) => {
    const x = ((clientX - box.left) / box.width) * width;
    let a = 0;
    let b = points.length - 1;
    while (b - a > 1) {
      const c = (a + b) >> 1;
      if (m.X(points[c].t) < x) {
        a = c;
      } else {
        b = c;
      }
    }
    return Math.abs(m.X(points[a].t) - x) < Math.abs(m.X(points[b].t) - x) ? a : b;
  };
  const p: Point | null = at === null ? null : (points[at] ?? null);
  const right = p && m.X(p.t) > width / 2;

  return (
    <>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${data.value}, ${t.got(String(data.count))}`}
        onPointerMove={(e) => setAt(near(e.clientX, e.currentTarget.getBoundingClientRect()))}
        onPointerLeave={() => setAt(null)}
      >
        {m.ys.map((y, i) => (
          <g key={y}>
            <line x1={m.L} x2={width - m.R} y1={m.Y(y)} y2={m.Y(y)} stroke="var(--sgb-line)" />
            <text x={m.L - 6} y={m.Y(y) + 4} textAnchor="end">
              {m.labels[i]}
            </text>
          </g>
        ))}
        {m.xs.map((x, i) => (
          <text
            key={i}
            x={m.X(x)}
            y={height - 6}
            textAnchor={m.X(x) - m.L < 20 ? 'start' : width - m.X(x) < 30 ? 'end' : 'middle'}
          >
            {formatTime(x)}
          </text>
        ))}
        <path
          d={m.baseline}
          fill="none"
          stroke="var(--sgb-baseline)"
          strokeWidth={2}
          strokeDasharray="6 4"
          data-testid="baseline"
        />
        <path
          d={m.observed}
          fill="none"
          stroke="var(--sgb-observed)"
          strokeWidth={2}
          strokeLinejoin="round"
          data-testid="observed"
        />
        {p && (
          <g>
            <line x1={m.X(p.t)} x2={m.X(p.t)} y1={m.T} y2={height - m.B} stroke="var(--sgb-muted)" />
            {p.v !== null && <circle cx={m.X(p.t)} cy={m.Y(p.v)} r={4} fill="var(--sgb-observed)" />}
          </g>
        )}
      </svg>
      {p && (
        <div className="sgb-tip" style={right ? { right: width - m.X(p.t) + 10 } : { left: m.X(p.t) + 10 }}>
          <b>{formatTime(p.t)}</b>
          <br />
          {t.value} {p.v === null ? t.empty : formatValue(p.v)}
          {p.b !== null && (
            <>
              <br />
              {t.base} {formatValue(p.b)}
            </>
          )}
        </div>
      )}
    </>
  );
}

export function SignalView(props: ViewProps) {
  const { data, width, height, colors: c, lang, loading, formatTime, formatValue } = props;
  const [tab, setTab] = useState<'chart' | 'table'>('chart');
  const t = TEXT[lang];
  const style = {
    width,
    height,
    '--sgb-text': c.text,
    '--sgb-strong': c.strong,
    '--sgb-muted': c.muted,
    '--sgb-line': c.line,
    '--sgb-surface': c.surface,
    '--sgb-observed': c.observed,
    '--sgb-baseline': c.baseline,
  } as React.CSSProperties;

  if (data.status !== 'ready') {
    const [title, help] = loading && data.status === 'no-data' ? [t.loading, ''] : t[data.status];
    return (
      <div
        className="sgb"
        style={{ ...style, minHeight: height ? undefined : 180 }}
        data-testid="signalboard"
        data-status={data.status}
      >
        <style>{CSS}</style>
        <div className="sgb-msg" role="status">
          <b>{title}</b>
          {help}
        </div>
      </div>
    );
  }

  const has = data.points.filter((p): p is Point & { v: number } => p.v !== null);
  const lo = has.reduce((a, p) => (p.v < a.v ? p : a));
  const hi = has.reduce((a, p) => (p.v > a.v ? p : a));
  const end = has[has.length - 1];
  const f = data.fixed;
  const notes = [
    data.baselineFrom === 'none' && t.noBase,
    f.sorted && t.sorted,
    f.duplicated > 0 && t.dup(f.duplicated),
    f.empty > 0 && t.gap(f.empty),
    f.noTime > 0 && t.noTimeRow(f.noTime),
  ].filter(Boolean);
  const wide = width >= 520;
  // 낮은 패널에서는 그래프 자리를 먼저 지킨다
  const short = height !== undefined && height < 260;
  const chartHeight =
    height === undefined
      ? wide
        ? 320
        : 240
      : Math.max(90, height - (short ? 84 : 150) - (short ? 0 : notes.length * 22) - (wide ? 0 : 26));

  return (
    <div className="sgb" style={style} data-testid="signalboard" data-status="ready" data-count={data.count}>
      <style>{CSS}</style>
      <p className="sgb-sum">{t.got(data.count.toLocaleString())}</p>
      {!short && (
        <p className="sgb-num">
          <span>{t.range(formatTime(data.points[0].t), formatTime(data.points[data.points.length - 1].t))}</span>
          <span>
            {t.min} <b>{formatValue(lo.v)}</b>
          </span>
          <span>
            {t.max} <b>{formatValue(hi.v)}</b> ({formatTime(hi.t)})
          </span>
          <span>
            {t.last} <b>{formatValue(end.v)}</b>
          </span>
        </p>
      )}
      <div className="sgb-tabs">
        {(['chart', 'table'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>
            {t[k]}
          </button>
        ))}
      </div>
      <div
        className="sgb-body"
        style={height === undefined && tab === 'table' ? { height: chartHeight + 24 } : undefined}
      >
        {tab === 'chart' ? (
          <>
            <div className="sgb-key">
              <span>
                <i />
                {t.value} ({data.value})
              </span>
              {data.baselineFrom !== 'none' && (
                <span>
                  <i className="b" />
                  {t.base}
                  {data.baseline ? ` (${data.baseline})` : ''}
                </span>
              )}
            </div>
            <Chart {...props} height={chartHeight} />
          </>
        ) : (
          <div className="sgb-scroll" tabIndex={0} role="region" aria-label={t.table}>
            <table>
              <thead>
                <tr>
                  <th>
                    {t.time}
                    <small>{data.time}</small>
                  </th>
                  <th>
                    {t.value}
                    <small>{data.value}</small>
                  </th>
                  {data.baselineFrom !== 'none' && (
                    <th>
                      {t.base}
                      <small>{data.baseline ?? '\u00a0'}</small>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.points.slice(0, ROWS).map((p) => (
                  <tr key={p.t}>
                    <td>{formatTime(p.t)}</td>
                    <td>{p.v === null ? t.empty : formatValue(p.v)}</td>
                    {data.baselineFrom !== 'none' && <td>{p.b === null ? t.empty : formatValue(p.b)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {data.points.length > ROWS && <p className="sgb-note">{t.more(ROWS)}</p>}
          </div>
        )}
      </div>
      {!short &&
        notes.map((n) => (
          <p className="sgb-note" key={String(n)}>
            {n}
          </p>
        ))}
    </div>
  );
}

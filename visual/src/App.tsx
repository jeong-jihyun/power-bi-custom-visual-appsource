import { useMemo, useRef, useState, type CSSProperties } from "react";
import { LineChart } from "./Chart";
import { timeLabel } from "./draw";
import type { Column, Received } from "./receive";
import { TEXT, type Lang } from "./text";

export interface Contrast { fg: string; bg: string; pick: string }
export interface AppProps {
  data: Received; width: number; height: number; lang: Lang; theme: "light" | "dark";
  format: (n: number) => string; contrast?: Contrast;
  /** 파워BI가 다 보내지 못한 데이터가 남아 있음 */
  more?: boolean;
}
const ROWS = 100;

/** 파워BI처럼 격리된 창에서는 새 복사 방식(clipboard)이 막힌다. 되는 방식부터 해 보고, 둘 다 안 되면 직접 고르게 한다. */
async function copyText(text: string): Promise<boolean> {
  const el = document.createElement("textarea");
  el.value = text; el.style.position = "fixed"; el.style.opacity = "0";
  document.body.appendChild(el); el.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* 막혀 있음 */ }
  el.remove();
  if (ok) return true;
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function App({ data, width, height, lang, theme, format, contrast, more }: AppProps) {
  const t = TEXT[lang], n = (x: number) => x.toLocaleString(lang === "ko" ? "ko-KR" : "en-US");
  const size = width < 620 ? "phone" : width < 1000 ? "fold" : "pc", tiny = height < 300 || width < 240;
  const [copied, setCopied] = useState<"" | "ok" | "manual">("");
  const box = useRef<HTMLTextAreaElement>(null);
  const { points, status, fixed, count } = data;
  const hasBase = data.baselineFrom !== "none";
  const sum = useMemo(() => {
    let lo = Infinity, hi = -Infinity, over = 0, both = 0;
    for (const p of points) if (p.v !== null) { if (p.v < lo) lo = p.v; if (p.v > hi) hi = p.v; if (p.b !== null) { both++; if (p.v > p.b) over++; } }
    return { lo, hi, over, both };
  }, [points]);
  const style = contrast && ({ "--p": contrast.bg, "--c": contrast.bg, "--b": contrast.fg, "--b2": contrast.fg, "--t": contrast.fg, "--m": contrast.fg, "--act": contrast.pick, "--onact": contrast.bg, "--as": contrast.bg, "--blue": contrast.fg, "--org": contrast.pick, "--warn": contrast.bg } as CSSProperties);
  const root = `sbd ${size} ${theme}${contrast ? " contrast" : ""}${tiny ? " tiny" : ""}`;

  if (status !== "ready") {
    const [title, body] = t.msg[status];
    return <div className={root + " msg"} style={style} data-status={status}><div className="blank"><b>{title}</b><p>{body}</p></div></div>;
  }
  const name = timeLabel(points[0].t, points[points.length - 1].t);
  const from = name.full(points[0].t), to = name.full(points[points.length - 1].t);
  const pad = size === "phone" ? 10 : 14, inner = width - 2 * pad - 2;
  const chartW = Math.max(120, Math.floor((size === "pc" ? inner - 340 - 14 : inner) - 18));
  const label = `${data.value?.name}. ${t.summary(n(count), format(sum.lo), format(sum.hi))}`;
  const [a, b, c] = t.got(n(count));
  const chart = (h: number) => <LineChart {...{ points, hasBase, format, t, label }} width={tiny ? Math.max(100, width - 8) : chartW} height={h} names={[t.value, t.baseline]} />;
  // 아주 작게 놓으면 차트만 보여 준다
  if (tiny) return <div className={root} style={style} data-status={status}>{chart(Math.max(70, height - 6))}</div>;

  const text = () => [[data.time?.name, data.value?.name, ...(hasBase ? [data.baseline?.name ?? t.baseline] : [])].join("\t"), ...points.map((p) => [name.full(p.t), p.v ?? "", ...(hasBase ? [p.b ?? ""] : [])].join("\t"))].join("\n");
  const copy = async () => {
    const ok = await copyText(text());
    setCopied(ok ? "ok" : "manual");
    if (!ok) requestAnimationFrame(() => box.current?.select());
  };
  const example = (col: Column | undefined, v: string) => (col ? <><b>{col.name}</b><small>{t.ex}{v}</small></> : <small>{t.none}</small>);
  const firstV = points.find((p) => p.v !== null)!, firstB = points.find((p) => p.b !== null);
  const notes = [fixed.sorted && t.sorted, fixed.duplicated && t.dup(n(fixed.duplicated)), fixed.noTime && t.noTime(n(fixed.noTime)), fixed.empty && t.empty(n(fixed.empty))].filter((x): x is string => !!x);
  return (
    <div className={root} style={style} data-status={status}>
      <section className="hero">
        <div>
          <h3>{a}<em>{b}</em>{c}</h3>
          <p>{t.range(from, to)}<br />{data.value?.name}</p>
          <button className="btn pri" onClick={copy}>{copied === "ok" ? t.copied : t.copy}</button>
          {copied === "manual" && <><p>{t.manual}</p><textarea ref={box} readOnly value={text()} rows={4} aria-label={t.copy} /></>}
        </div>
        <dl className="card facts">{[n(count), format(sum.hi), n(fixed.empty)].map((v, i) => <div key={i}><dt>{t.facts[i]}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      {more && <p className="note">{t.more(n(points.length + fixed.duplicated + fixed.noTime))}</p>}
      <div className="two">
        <section className="card pre">
          <h4>{data.value?.name} · {t.chart}</h4><p className="desc">{t.desc}</p>
          <ul className="key"><li><i />{t.value}</li>{hasBase && <li><i className="ba" />{t.baseline}</li>}</ul>
          {chart(size === "phone" ? 220 : 320)}
          {!hasBase && <p className="warnbox">{t.noBase}</p>}
          <details><summary>{t.table}</summary>
            <table><thead><tr><th>{t.time}</th><th>{t.value}</th>{hasBase && <th>{t.baseline}</th>}</tr></thead>
              <tbody>{points.slice(0, ROWS).map((p) => <tr key={p.t}><td>{name.full(p.t)}</td><td>{p.v === null ? t.blank : format(p.v)}</td>{hasBase && <td>{p.b === null ? t.blank : format(p.b)}</td>}</tr>)}</tbody></table>
            {points.length > ROWS && <p className="desc last">{t.first(n(ROWS))}</p>}
          </details>
        </section>
        <section className="card">
          <h4>{t.items}</h4>
          <ul className="cols">
            <li><span>{t.time}</span><div>{example(data.time, from)}</div></li>
            <li><span>{t.value}</span><div>{example(data.value, format(firstV.v!))}</div></li>
            <li><span>{t.baseline}</span><div>{data.baselineFrom === "number" ? <><b>{format(firstB!.b!)}</b><small>{t.byNumber}</small></> : example(hasBase ? data.baseline : undefined, firstB ? format(firstB.b!) : "")}</div></li>
            {hasBase && <li><span>{t.over}</span><div><b className="hot">{t.overN(n(sum.over), `${sum.both ? Math.round((sum.over / sum.both) * 100) : 0}%`)}</b></div></li>}
          </ul>
          {notes.length > 0 && <div className="why"><b>{t.fixed}</b><ul>{notes.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        </section>
      </div>
    </div>
  );
}

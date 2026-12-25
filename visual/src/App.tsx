import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { KINDS, TimeChart, type Kind } from "./Chart";
import { MoreChart, missing, Thumb } from "./MoreChart";
import { DEF, MORE, type Group } from "./more";
import { Data, light } from "./pen";
import { span, timeLabel } from "./draw";
import { find, type Interval } from "./find";
import { merge, type Part } from "./groups";
import { marked, PAID, type Access } from "./paid";
import type { Column, Received } from "./receive";
import { TEXT, type Lang } from "./text";
import { colors, THEME_IDS, THEMES, type ThemeId } from "./themes";

export interface Contrast { fg: string; bg: string; pick: string }
export interface AppProps {
  /** 구분 칸에 항목이 있을 때 구분마다의 데이터 */
  parts?: Part[]; groupName?: string; fixed: number | null; size?: Map<number, number>;
  /** 고른 구간으로 보고서의 다른 차트를 거른다. null이면 푼다. */
  onFilter?: (range: { from: number; to: number; group: string | null } | null) => void; /** 바깥에서 선택이 풀릴 때마다 커지는 수 */ cleared?: number;
  data: Received; width: number; height: number; lang: Lang; theme: ThemeId; back: "light" | "dark"; own?: { value?: string; base?: string; over?: string };
  /** 전체 크기, 선 굵기, 직접 쓴 제목, 보일 것 */
  scale: number; thick: number; title: string; show: { hero: boolean; menu: boolean; note: boolean; table: boolean };
  /** 편집 중일 때만 있다. 고른 것을 보고서에 저장한다. */
  onSave?: (object: string, properties: Record<string, string>) => void;
  format: (n: number) => string; contrast?: Contrast;
  /** 몇 번 연속 넘어야 구간으로 볼지, 처음 보일 차트, 오르는 신호를 보일지 */
  min: number; first: string; rise: boolean;
  /** 파워BI가 다 보내지 못한 데이터가 남아 있음 */
  /** 구독이 없으면 유료 기능에 '미리보기' 표시를 넣는다. 지금은 유료 기능이 없다. */ access?: Access; paid?: ReadonlySet<string>; /** 유료 기능을 골랐을 때 파워BI의 구매 안내를 띄운다 */ onPaid?: () => void;
  more?: boolean; /** 파워BI에서 나머지를 더 받고 있음 */ loading?: boolean;
}
const NONE: Part[] = [];
const ROWS = 100, LIST = 30;
type Tab = "iv" | "ch" | "co" | "da";
const BASIC = new Set<string>(KINDS), GROUPS: Group[] = ["time", "base", "iv", "cycle", "dist", "rel", "cmp", "num"];
const known = (id: string) => (BASIC.has(id) || DEF.has(id) ? id : "line");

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

export function App({ data: only, parts = NONE, groupName, fixed: byNumber, size: onlySize, onFilter, cleared = 0, width: fullW, height: fullH, lang, theme: theme0, back: back0, own, scale, thick, title, show, onSave, format, contrast, more, loading, min, first, rise, access = "all", paid = PAID, onPaid }: AppProps) {
  const t = TEXT[lang], n = (x: number) => x.toLocaleString(lang === "ko" ? "ko-KR" : "en-US");
  // 크기를 키우면 그만큼 좁은 화면으로 보고 배치한 뒤 통째로 늘린다. 그래서 글자가 겹치거나 잘리지 않는다.
  const width = Math.floor(fullW / scale), height = Math.floor(fullH / scale);
  const [look, setLook] = useState<{ theme: ThemeId; back: "light" | "dark" }>({ theme: theme0, back: back0 }), { theme: themeId, back: theme } = look;
  useEffect(() => setLook({ theme: theme0, back: back0 }), [theme0, back0]);
  const nameOf = (id: string): [string, string] => DEF.get(id)?.[lang] ?? t.kinds[id];
  const size = width < 620 ? "phone" : width < 1000 ? "fold" : "pc", tiny = height < 300 || width < 240;
  const [copied, setCopied] = useState<"" | "ok" | "manual">(""), [tab, setTab] = useState<Tab>("iv"), [kind, setKind] = useState(known(first)), [group, setGroup] = useState<Group | "all">("time"), [word, setWord] = useState(""), [pick, setPick] = useState<number | null>(null);
  const box = useRef<HTMLTextAreaElement>(null), head = useRef<HTMLHeadingElement>(null);
  const wanted = useRef("");
  useEffect(() => { const now0 = `${kind} ${themeId}`; if (wanted.current === now0 || !marked(access, [`chart:${kind}`, `theme:${themeId}`], paid)) return; wanted.current = now0; onPaid?.(); }, [access, kind, themeId, paid, onPaid]);
  const [see, setSee] = useState<string | null>(null), [filtered, setFiltered] = useState(false);
  const finds = useMemo(() => parts.map((p) => find(p.data.points, min, false)), [parts, min]);
  // 처음에는 가장 크게 벗어난 구분을 보여 준다. 서로 다른 구분을 마음대로 더하지 않는다.
  const first1 = useMemo(() => { let best = 0, top = -Infinity; finds.forEach((f, i) => { const q = f.intervals[f.worst], z = q ? q.ratio ?? q.diff : -Infinity; if (parts[i].data.status === "ready" && z > top) { top = z; best = i; } }); if (top === -Infinity) best = Math.max(0, parts.findIndex((p) => p.data.status === "ready")); return parts[best]?.name; }, [finds, parts]);
  const names = parts.map((p) => p.name), now = see !== null && (see === "+" || see === "~" || names.includes(see.slice(1))) ? see : first1 === undefined ? "" : "=" + first1;
  const part = useMemo(() => (!parts.length ? null : now === "+" || now === "~" ? merge(parts, now === "+" ? "sum" : "avg", byNumber) : parts.find((p) => "=" + p.name === now)!), [parts, now, byNumber]);
  const data = part?.data ?? only, amount = part ? part.size : onlySize, label0 = !part ? "" : now === "+" ? t.sumAll : now === "~" ? t.avgAll : part.name;
  useEffect(() => { setPick(null); setFiltered(false); }, [now]);
  useEffect(() => setFiltered(false), [cleared]);
  const { points, status, fixed, count } = data, hasBase = data.baselineFrom !== "none";
  useEffect(() => setKind(known(first)), [first]);
  useEffect(() => setCopied(""), [points, min, lang]);
  const found = useMemo(() => find(points, min, rise), [points, min, rise]);
  const sum = useMemo(() => {
    let lo = Infinity, hi = -Infinity, over = 0, both = 0;
    for (const p of points) if (p.v !== null) { if (p.v < lo) lo = p.v; if (p.v > hi) hi = p.v; if (p.b !== null) { both++; if (p.v > p.b) over++; } }
    return { lo, hi, over, both };
  }, [points]);
  const style = { ...(scale !== 1 && { width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: "0 0" }), "--lw": thick, ...(contrast ? { "--p": contrast.bg, "--c": contrast.bg, "--b": contrast.fg, "--b2": contrast.fg, "--t": contrast.fg, "--m": contrast.fg, "--act": contrast.pick, "--onact": contrast.bg, "--as": contrast.bg, "--sub": contrast.bg, "--blue": contrast.fg, "--org": contrast.pick, "--red": contrast.pick, "--warn": contrast.bg, ...Object.fromEntries([100, 75, 55, 40, 28, 18].map((p, i) => [`--h${i + 1}`, `color-mix(in srgb, ${contrast.fg} ${p}%, ${contrast.bg})`])) } : colors(themeId, theme, themeId === theme0 ? own : undefined)) } as CSSProperties;
  const lasting = (ms: number) => {
    const s = Math.round(ms / 1000), parts = t.dur(Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60).filter(Boolean);
    return parts.slice(0, 2).join(" ") || t.once;
  };
  const shape = useMemo(() => (status === "ready" ? new Data({ points, found, hasBase, format, ko: lang === "ko", lasting, size: amount, parts: parts.length ? parts.flatMap((p, i) => (p.data.count ? [{ name: p.name, points: p.data.points, found: finds[i], size: p.size }] : [])) : undefined }) : null)!, [points, found, hasBase, format, lang, status, amount, parts, finds]);
  const small = useMemo(() => shape && light(shape), [shape]);
  const root = `sbd ${size} ${theme}${contrast ? " contrast" : ""}${tiny ? " tiny" : ""}`;

  const chooser = parts.length > 0 && <label className="see"><span>{t.see(groupName ?? "")}</span><select value={now} onChange={(e) => { if (filtered) onFilter?.(null); setSee(e.target.value); }}>{parts.map((p, i) => <option key={p.name} value={"=" + p.name}>{p.name}{t.cnt(finds[i].intervals.length)}</option>)}{parts.length > 1 && <><option value="+">{t.sumAll}</option><option value="~">{t.avgAll}</option></>}</select></label>;
  if (status !== "ready") {
    const [title, body] = t.msg[status];
    return <div className={root + " msg"} style={style} data-status={status}><div className="blank">{chooser}<b>{title}</b><p>{body}</p></div></div>;
  }
  const first0 = points[0].t, last0 = points[points.length - 1].t, name = timeLabel(first0, last0), dates = timeLabel(first0, last0 + 400 * 864e5);
  const at = (x: { from: number; to: number }) => span(name.full, x.from, x.to);
  const big = (q: Interval) => (q.ratio === null ? t.more1(format(q.diff)) : t.times(q.ratio.toFixed(1))), short = (q: Interval) => (q.ratio === null ? "+" + format(q.diff) : t.x(q.ratio.toFixed(1)));
  const { intervals, rises, worst } = found, chosen = intervals.findIndex((q) => q.from === pick), sel = chosen >= 0 ? chosen : worst, cur = intervals[sel];
  const pad = size === "phone" ? 10 : 14, inner = width - 2 * pad - 2, chartW = Math.max(120, Math.floor((size === "pc" && show.menu ? inner - 340 - 14 : inner) - 18));
  const label = `${data.value?.name}. ${t.summary(n(count), format(sum.lo), format(sum.hi))}`;
  const select = (i: number) => { const q = intervals[i]; setPick(q.from); setTab("iv"); if (onFilter) { onFilter({ from: q.from, to: q.to, group: now.startsWith("=") ? now.slice(1) : null }); setFiltered(true); } };
  const release = () => { onFilter?.(null); setFiltered(false); };
  const trial = marked(access, [`chart:${kind}`, `theme:${themeId}`], paid);
  const body = (h: number) => (BASIC.has(kind)
    ? <TimeChart key={kind} {...{ points, found, hasBase, format, t, label }} kind={kind as Kind} selected={sel} onSelect={select} compact={tiny} caption={(ms) => (show.note ? t.rangeD(lasting(ms)) : "")} width={tiny ? Math.max(100, width - 8) : chartW} height={h} />
    : <MoreChart key={kind} {...{ t, label, thick }} plain={!show.note} id={kind} data={shape} selected={sel} onSelect={select} compact={tiny} width={tiny ? Math.max(100, width - 8) : chartW} height={h} />);
  const chart = (h: number) => (trial ? <div className="trial">{body(h)}<span aria-hidden="true">{t.trial}</span></div> : body(h));
  // 아주 작게 놓으면 차트만 보여 준다
  if (tiny) return <div className={root} style={style} data-status={status} data-look={themeId}>{chart(Math.max(70, height - 6))}</div>;

  // 보고서에 붙일 문장에는 날짜를 꼭 넣는다. 시각만 있는 데이터(1899년으로 옴)는 날짜가 없으므로 뺀다.
  const title1 = title || data.value!.name, title0 = label0 ? `${title1} (${label0})` : title1;
  const whole = new Date(first0).getFullYear() < 1900 ? at({ from: first0, to: last0 }) : span(dates.full, first0, last0);
  const table = () => [[data.time?.name, data.value?.name, ...(hasBase ? [data.baseline?.name ?? t.baseline] : [])].join("\t"), ...points.map((p) => [name.full(p.t), p.v ?? "", ...(hasBase ? [p.b ?? ""] : [])].join("\t"))].join("\n");
  const report = () => (intervals.length ? [t.report(title0, whole, n(intervals.length)), ...intervals.map((q) => t.line(at(q), lasting(q.ms), format(q.base), format(q.peak), big(q))), t.note].join("\n") : t.reportNone(title0, whole));
  const text = hasBase ? report : table;
  const copy = async () => {
    const ok = await copyText(text());
    setCopied(ok ? "ok" : "manual");
    if (!ok) requestAnimationFrame(() => box.current?.select());
  };
  const example = (col: Column | undefined, v: string) => (col ? <><b>{col.name}</b><small>{t.ex}{v}</small></> : <small>{t.none}</small>);
  const firstV = points.find((p) => p.v !== null)!, firstB = points.find((p) => p.b !== null);
  const notes = [fixed.sorted && t.sorted, fixed.duplicated && t.dup(n(fixed.duplicated)), fixed.noTime && t.noTime(n(fixed.noTime)), fixed.empty && t.empty(n(fixed.empty))].filter((x): x is string => !!x);
  const [a, b, c] = !hasBase ? t.got(n(count)) : intervals.length ? t.found(n(intervals.length)) : [t.calm, "", ""];
  const facts: [string, string][] = hasBase
    ? [[t.factsI[0], t.unit(n(intervals.length))], [t.factsI[1], intervals.length ? lasting(found.totalMs) : "–"], [t.factsI[2], cur ? short(intervals[worst]) : "–"]]
    : [[t.facts[0], n(count)], [t.facts[1], format(sum.hi)], [t.facts[2], n(fixed.empty)]];
  const listed = intervals.length > LIST ? [...intervals.keys()].sort((x, y) => (intervals[y].ratio ?? intervals[y].diff) - (intervals[x].ratio ?? intervals[x].diff)).slice(0, LIST).sort((x, y) => x - y) : [...intervals.keys()];
  const up = rises[rises.length - 1], [kindName, kindText] = nameOf(kind), basic = BASIC.has(kind);
  const choose = (k: string) => { setKind(k); onSave?.("view", { chart: k }); if (size !== "pc") head.current?.scrollIntoView({ block: "start" }); };
  const every: [string, Group][] = [...KINDS.map((k): [string, Group] => [k, "time"]), ...MORE.map((d): [string, Group] => [d.id, d.group])], count2 = (g: Group | "all") => every.filter((x) => g === "all" || x[1] === g).length;
  const w0 = word.trim().toLowerCase(), shown = every.filter(([k, g]) => (w0 ? `${nameOf(k).join(" ")} ${t.groups[g]}`.toLowerCase().includes(w0) : group === "all" || g === group)).map((x) => x[0]);
  const flat = kind === "bar" || kind === "dot" || kind === "range";
  return (
    <div className={root} style={style} data-status={status} data-look={themeId}>
      {!show.hero && chooser && <div className="card only">{chooser}</div>}
      {show.hero && <section className="hero">
        <div>
          {chooser}
          <h3>{a}<em className={hasBase ? "bad" : ""}>{b}</em>{c}</h3>
          <p>{cur && <>{t.worst(at(intervals[worst]), big(intervals[worst]))}<br /></>}{title0}, {at({ from: first0, to: last0 })}</p>
          <button className="btn pri" onClick={copy}>{copied === "ok" ? t.copied : hasBase ? t.copyI : t.copy}</button>
          {copied === "manual" && <><p>{t.manual}</p><textarea ref={box} readOnly value={text()} rows={4} aria-label={t.copy} /></>}
        </div>
        <dl className="card facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>}
      {filtered && cur && <p className="note filter"><span>{t.filtering(at(cur))}</span><button className="btn" onClick={release}>{t.unfilter}</button></p>}
      {loading && <p className="note" role="status">{t.loading(n(points.length + fixed.duplicated + fixed.noTime))}</p>}
      {more && <p className="note">{t.more(n(points.length + fixed.duplicated + fixed.noTime))}</p>}
      <div className={show.menu ? "two" : "two one"}>
        <section className="card pre">
          <h4 ref={head}>{title0} · {kindName}</h4>{kindText && <p className="desc">{kindText}</p>}
          {basic && <ul className="key"><li><i className={flat ? "sq" : ""} />{t.value}</li>{flat && intervals.length > 0 && <li><i className="sq hot" />{kind === "range" ? t.overKeyR : t.overKey}</li>}{hasBase && kind !== "range" && <li><i className="ba" />{t.baseline}</li>}{up && kind !== "range" && <li><i className="tri" />{t.riseKey}</li>}</ul>}
          {chart(size === "phone" ? 240 : 330)}
          {show.note && !hasBase && basic && <p className="warnbox">{t.noBase}</p>}
          {show.note && up && <p className="warnbox"><b>{t.rise(name.full(up.from), lasting(up.ms))}</b>{t.riseB(format(up.v0), format(up.v1), format(up.base))}{rises.length > 1 && t.rises(n(rises.length))}</p>}
          {show.table && <details><summary>{t.table}</summary>
            <table><thead><tr><th>{t.time}</th><th>{t.value}</th>{hasBase && <th>{t.baseline}</th>}</tr></thead>
              <tbody>{points.slice(0, ROWS).map((p, i) => <tr key={p.t} className={found.inside[i] ? "over" : ""}><td>{name.full(p.t)}</td><td>{p.v === null ? t.blank : format(p.v)}</td>{hasBase && <td>{p.b === null ? t.blank : format(p.b)}</td>}</tr>)}</tbody></table>
            {points.length > ROWS && <p className="desc last">{t.first(n(ROWS))}</p>}
          </details>}
        </section>
        {show.menu && <section className="card">
          <div className="tabset" role="tablist" onKeyDown={(e) => { const all: Tab[] = ["iv", "ch", "co", "da"], d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = all[(all.indexOf(tab) + d + 4) % 4]; setTab(k); (e.currentTarget.querySelector(`[data-tab=${k}]`) as HTMLElement | null)?.focus(); }}>{(["iv", "ch", "co", "da"] as Tab[]).map((k) => <button key={k} role="tab" tabIndex={tab === k ? 0 : -1} data-tab={k} aria-selected={tab === k} onClick={() => setTab(k)}>{t.tabs[k]}{k === "da" && notes.length > 0 && <i className="pip" />}</button>)}</div>
          {tab === "iv" && <div className="panel">
            {!hasBase ? <p className="empty">{t.noBase}</p> : !cur ? <p className="empty">{t.noIv}</p> : <>
              <div className="picks">{listed.map((i) => { const q = intervals[i]; return <button key={q.from} className="pick" aria-pressed={i === sel} onClick={() => (filtered && i === sel ? release() : select(i))}><span className="tile">{i + 1}</span><span><b>{at(q)}</b><small>{lasting(q.ms)}, {t.det[2]} {format(q.peak)}</small></span><strong>{short(q)}</strong></button>; })}</div>
              {listed.length < intervals.length && <p className="desc flat">{t.many(n(LIST))}</p>}
              <dl className="det">{[at(cur), lasting(cur.ms), `${format(cur.peak)} (${name.full(points[cur.p].t)})`, format(cur.base), "+" + format(cur.diff)].map((v, i) => <div key={i}><dt>{t.det[i]}</dt><dd>{v}</dd></div>)}</dl>
              <p className="desc flat">{t.note}</p></>}
            {found.skipped > 0 && <p className="why flat">{t.skipped(n(found.skipped), min)}</p>}
          </div>}
          {tab === "ch" && <div className="panel">
            <input className="find" type="search" value={word} onChange={(e) => setWord(e.target.value)} placeholder={t.search} aria-label={t.search} />
            <div className="chips">{(["all", ...GROUPS] as const).map((g) => <button key={g} data-group={g} aria-pressed={!word.trim() && g === group} onClick={() => { setGroup(g); setWord(""); }}>{g === "all" ? t.all : t.groups[g]} {count2(g)}</button>)}</div>
            {!shown.length && <p className="empty">{t.noChart}</p>}
            <div className="kinds">{shown.map((k) => <button key={k} data-chart={k} title={nameOf(k)[1]} aria-pressed={k === kind} className={DEF.has(k) && missing(DEF.get(k)!.need, shape) ? "off" : undefined} onClick={() => choose(k)}><Thumb id={k} data={small} />{nameOf(k)[0]}</button>)}</div>
          </div>}
          {tab === "co" && <div className="panel">
            {contrast ? <p className="empty">{t.byWindows}</p> : <>
              <div className="chips two2">{(["light", "dark"] as const).map((b) => <button key={b} data-back={b} aria-pressed={theme === b} onClick={() => { setLook({ ...look, back: b }); onSave?.("color", { back: b }); }}>{t.backs[b]}</button>)}</div>
              <div className="kinds tone">{THEME_IDS.map((k) => <button key={k} data-theme={k} aria-pressed={k === themeId} onClick={() => { setLook({ ...look, theme: k }); onSave?.("color", { theme: k }); }}><span className="sw" style={{ background: THEMES[k][theme][3] }}>{THEMES[k][theme].slice(0, 3).map((c) => <i key={c} style={{ background: c }} />)}</span>{THEMES[k][lang]}</button>)}</div>
              <p className="desc flat">{onSave ? t.saved : t.onlyNow}{own && themeId === theme0 && t.ownNow}</p></>}
          </div>}
          {tab === "da" && <>
            <ul className="cols">
              <li><span>{t.time}</span><div>{example(data.time, name.full(first0))}</div></li>
              <li><span>{t.value}</span><div>{example(data.value, format(firstV.v!))}</div></li>
              <li><span>{t.baseline}</span><div>{data.baselineFrom === "number" ? <><b>{format(firstB!.b!)}</b><small>{t.byNumber}</small></> : example(hasBase ? data.baseline : undefined, firstB ? format(firstB.b!) : "")}</div></li>
              <li><span>{t.facts[0]}</span><div><b>{n(count)}</b></div></li>
              {hasBase && <li><span>{t.over}</span><div><b className="red">{t.overN(n(sum.over), `${sum.both ? Math.round((sum.over / sum.both) * 100) : 0}%`)}</b></div></li>}
            </ul>
            {notes.length > 0 && <div className="why"><b>{t.fixed}</b><ul>{notes.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          </>}
        </section>}
      </div>
    </div>
  );
}

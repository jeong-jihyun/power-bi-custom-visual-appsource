import { useEffect, useMemo, useRef, useState } from "react";
import { KINDS, TimeChart, type Kind } from "../../../visual/src/Chart";
import { find } from "../../../visual/src/find";
import { DEF, MORE, type Group } from "../../../visual/src/more";
import { missing, MoreChart, Thumb } from "../../../visual/src/MoreChart";
import { Data } from "../../../visual/src/pen";
import { receive, type Column } from "../../../visual/src/receive";
import { TEXT } from "../../../visual/src/text";
import { colors } from "../../../visual/src/themes";
import "../../../visual/style/visual.less";
import { read, SAMPLES, type Col, type Lang } from "../data";
import { Slide, useSite, useT } from "../site";

// 설치 파일의 차트를 그대로 가져와 예시 데이터로 그린다. 그래서 여기 보이는 모양이 파워BI에서 보는 모양이다.
type Need = (typeof MORE)[number]["need"];
const ALL: { id: string; group: Group; need: Need | "" }[] = [...KINDS.map((id) => ({ id: id as string, group: "time" as Group, need: "" as const })), ...MORE], GROUPS: Group[] = ["time", "base", "iv", "cycle", "dist", "rel", "cmp", "num"];
const extra = (n: string) => ["g", "gb", "p", "s"].includes(n);
function build(lang: Lang, sample: string) {
  const cols = read(SAMPLES.find((x) => x.id === sample)!.make!(lang)), of = (r: string) => cols.find((c) => c.role === r), group = of("group"), t = TEXT[lang], format = (n: number) => `${n.toLocaleString(t.locale, { maximumFractionDigits: 1 })} ms`;
  const column = (c: Col | undefined, rows: number[]): Column | undefined => c && { name: c.name, values: rows.map((i) => { const v = c.values[i]; return Array.isArray(v) ? new Date(v[0], v[1], v[2], v[3], v[4], v[5]) : v; }) };
  const every = cols[0].values.map((_, i) => i), names = group ? [...new Set(group.values as string[])] : [];
  const make = (name: string, rows: number[]) => { const time = column(of("time"), rows), size = of("size"), data = receive({ time, value: column(of("value"), rows), baseline: column(of("baseline"), rows) }); return { name, points: data.points, found: find(data.points, 2), size: size && new Map(rows.map((i) => [(time!.values[rows.indexOf(i)] as Date).getTime(), size.values[i] as number])) }; };
  const parts = names.map((n) => make(n, every.filter((i) => group!.values[i] === n))), one = parts[0] ?? make("", every);
  const lasting = (ms: number) => t.dur(0, Math.floor(ms / 36e5), Math.floor(ms / 6e4) % 60, 0).filter(Boolean).join(" ") || t.once;
  return { sample, name: of("value")!.name, format, lasting, one, data: new Data({ points: one.points, found: one.found, hasBase: true, format, ko: lang === "ko", lasting, size: one.size, parts: parts.length ? parts : undefined }) };
}
type Set1 = ReturnType<typeof build>;
const dark = () => matchMedia("(prefers-color-scheme: dark)").matches;
const Star = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2.400 5.200 5.600.7-4.100 3.900 1 5.600-4.900-2.700-4.900 2.700 1-5.600L4 9.900l5.600-.7z" /></svg>;

export function Charts({ use }: { use: (id: string, sample: string) => void }) {
  const { lang } = useSite(), t = useT(), words = TEXT[lang];
  const [group, setGroup] = useState("all"), [word, setWord] = useState(""), [open, setOpen] = useState<string | null>(null), [back, setBack] = useState<"light" | "dark">(dark() ? "dark" : "light"), [wide, setWide] = useState(innerWidth);
  const [stars, setStars] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("sb-stars") ?? "[]"); } catch { return []; } });
  const box = useRef<HTMLDialogElement>(null), top = useRef<HTMLDivElement>(null);
  useEffect(() => { const m = matchMedia("(prefers-color-scheme: dark)"), a = () => setBack(dark() ? "dark" : "light"), b = () => setWide(innerWidth); m.addEventListener("change", a); addEventListener("resize", b); return () => { m.removeEventListener("change", a); removeEventListener("resize", b); }; }, []);
  const sets = useMemo(() => ["ok", "month", "shops"].map((s) => build(lang, s)), [lang]);
  /** 그 차트를 그릴 수 있는 첫 예시 데이터 */
  const fit = useMemo(() => new Map(ALL.map((c): [string, Set1] => [c.id, c.need === "" && !DEF.has(c.id) ? sets[0] : sets.find((s) => !missing(DEF.get(c.id)!.need, s.data)) ?? sets[0]])), [sets]);
  const name = (id: string): [string, string] => DEF.get(id)?.[lang] ?? words.kinds[id as Kind];
  const flip = (id: string) => setStars((s) => { const n = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; try { localStorage.setItem("sb-stars", JSON.stringify(n)); } catch { /* 저장이 막힘 */ } return n; });
  const has = (c: (typeof ALL)[number], g: string) => g === "all" || c.group === g || (g === "three" && !extra(c.need)) || (g === "star" && stars.includes(c.id));
  const w = word.trim().toLowerCase(), list = ALL.filter((c) => has(c, group) && (!w || `${name(c.id).join(" ")} ${words.groups[c.group]}`.toLowerCase().includes(w)));
  const chips: [string, string][] = [["all", t("전체", "All")], ...GROUPS.map((g): [string, string] => [g, words.groups[g]]), ["three", t("세 칸이면 되는 것", "Three fields only")], ["star", t("별표", "Starred")]];
  const choose = (g: string) => { setGroup(g); const y = top.current!.getBoundingClientRect().top + scrollY - 48; if (scrollY > y) scrollTo(0, y); };

  // 크게 보기. 열어 둔 동안 넘기는 순서는 그대로 둔다.
  const [order, setOrder] = useState<string[]>([]), at = open ? order.indexOf(open) : -1, now = open ? fit.get(open)! : null, need = ALL.find((c) => c.id === open)?.need ?? "";
  const zoom = (id: string) => { setOrder(list.map((c) => c.id)); setOpen(id); };
  const step = (d: number) => setOpen(order[(at + d + order.length) % order.length]);
  useEffect(() => { if (open && !box.current!.open) box.current!.showModal(); }, [open]);
  const cw = Math.min(700, Math.max(270, Math.min(wide - 16, 760) - 40)), ch = Math.round(cw < 480 ? cw * 0.8 : cw * 0.52), look = colors("base", back);
  return (
    <section data-view="charts">
      <h1>{t("차트 112종", "112 charts")}</h1><p className="lead">{t("설치 파일에 든 차트를 예시 데이터로 그렸어요. 누르면 크게 보이고, 별표해 둘 수 있어요.", "The charts in the visual, drawn with sample data. Select one to enlarge it, or star the ones you like.")}</p>
      <div ref={top} /><div className="find"><input id="q" type="search" value={word} onChange={(e) => setWord(e.target.value)} placeholder={t("차트 이름이나 쓰임새로 찾기", "Search by name or use")} aria-label={t("차트 찾기", "Search charts")} />
        <Slide><div className="chips" id="chips">{chips.map(([g, n]) => <button key={g} data-g={g} aria-pressed={g === group} onClick={() => choose(g)}>{n} {ALL.filter((c) => has(c, g)).length}</button>)}</div></Slide></div>
      <p className="count" id="count" aria-live="polite">{list.length ? t(`${list.length}종`, `${list.length} charts`) : group === "star" && !w ? t("별표한 차트가 없어요. 차트 오른쪽 아래 별을 누르면 여기에 모여요.", "No starred charts yet. Select the star on a chart to collect it here.") : t("맞는 차트가 없어요. 다른 낱말로 찾아 보세요.", "No matching charts. Try another word.")}</p>
      <div className={`sbd plain ${back}`} style={look}><div className="grid112">{list.map((c) => { const [n, s] = name(c.id); return (
        <div key={c.id} className="card one"><button className="open" data-id={c.id} onClick={() => zoom(c.id)}><Thumb id={c.id} data={fit.get(c.id)!.data} /><b>{n}</b><small>{s}</small></button>
          {extra(c.need) && <span className="need">{t("항목 추가 필요", "Needs one more field")}</span>}
          <button className="star" aria-label={`${n} ${t("별표", "star")}`} aria-pressed={stars.includes(c.id)} onClick={() => flip(c.id)}><Star /></button></div>); })}</div></div>
      <dialog ref={box} id="dlg" aria-labelledby="name" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === box.current) box.current.close(); }} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !(e.target as HTMLElement).closest(".plot")) { e.preventDefault(); step(d); } }}>
        {open && now && <>
          <div className="dh"><h2 id="name">{name(open)[0]}</h2><button id="close" onClick={() => box.current!.close()}>{t("닫기", "Close")}</button></div>
          <p className="say">{name(open)[1]} {need === "s" ? t("처리 건수 같은 숫자를 ‘크기’ 칸에 더 넣어야 해요.", "Also needs a number, such as a count, in Size.") : extra(need) ? t("지점 같은 항목을 ‘구분’ 칸에 더 넣어야 해요.", "Also needs a field, such as store, in Group.") : t("시간, 측정값, 기준값이면 돼요.", "Needs only time, value and baseline.")}</p>
          <div id="big" className={`sbd plain ${back}`} style={{ ...look, padding: "8px 10px 4px" }}>{DEF.has(open)
            ? <MoreChart key={open} id={open} data={now.data} width={cw} height={ch} thick={1} selected={now.one.found.worst} onSelect={() => {}} t={words} label={name(open)[0]} />
            : <TimeChart key={open} kind={open as Kind} points={now.one.points} found={now.one.found} hasBase format={now.format} t={words} label={name(open)[0]} selected={now.one.found.worst} onSelect={() => {}} caption={(ms) => words.rangeD(now.lasting(ms))} width={cw} height={ch} />}</div>
          <div className="dn"><button id="prev" onClick={() => step(-1)}>{t("이전", "Back")}</button><button id="mark" aria-pressed={stars.includes(open)} onClick={() => flip(open)}>{stars.includes(open) ? t("별표 빼기", "Unstar") : t("별표하기", "Star")}</button><span id="pos">{at + 1} / {order.length}</span><button id="next" onClick={() => step(1)}>{t("다음", "Next")}</button><button id="use" className="use" onClick={() => { box.current!.close(); use(open, now.sample); }}>{t("이 차트를 ‘확인’에서 써 보기", "Use this chart on the Try page")}</button></div></>}
      </dialog>
    </section>
  );
}

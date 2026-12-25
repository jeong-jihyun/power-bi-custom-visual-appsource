import { useEffect, useMemo, useRef, useState } from "react";
import { KINDS, TimeChart, type Kind } from "../../visual/src/Chart";
import { find } from "../../visual/src/find";
import { DEF, MORE, type Group } from "../../visual/src/more";
import { missing, MoreChart, Thumb } from "../../visual/src/MoreChart";
import { Data } from "../../visual/src/pen";
import { receive, type Column } from "../../visual/src/receive";
import { TEXT } from "../../visual/src/text";
import { colors, type ThemeId } from "../../visual/src/themes";
import "../../visual/style/visual.less";
import { read, SAMPLES, type Col, type Lang } from "./data";
import { useSite } from "./site";

// 설치 파일의 차트를 그대로 가져와 예시 데이터로 그린다. 그래서 여기 보이는 모양이 파워BI에서 보는 모양이다.
type Need = (typeof MORE)[number]["need"];
export const ALL: { id: string; group: Group; need: Need | "" }[] = [...KINDS.map((id) => ({ id: id as string, group: "time" as Group, need: "" as const })), ...MORE];
export const GROUPS: Group[] = ["time", "base", "iv", "cycle", "dist", "rel", "cmp", "num"];
export const extra = (n: string) => ["g", "gb", "p", "s"].includes(n);
function build(lang: Lang, sample: string) {
  const cols = read(SAMPLES.find((x) => x.id === sample)!.make!(lang)), of = (r: string) => cols.find((c) => c.role === r), group = of("group"), t = TEXT[lang], format = (n: number) => `${n.toLocaleString(t.locale, { maximumFractionDigits: 1 })} ms`;
  const column = (c: Col | undefined, rows: number[]): Column | undefined => c && { name: c.name, values: rows.map((i) => { const v = c.values[i]; return Array.isArray(v) ? new Date(v[0], v[1], v[2], v[3], v[4], v[5]) : v; }) };
  const every = cols[0].values.map((_, i) => i), names = group ? [...new Set(group.values as string[])] : [];
  const make = (name: string, rows: number[]) => { const time = column(of("time"), rows), size = of("size"), data = receive({ time, value: column(of("value"), rows), baseline: column(of("baseline"), rows) }); return { name, points: data.points, found: find(data.points, 2), size: size && new Map(rows.map((i) => [(time!.values[rows.indexOf(i)] as Date).getTime(), size.values[i] as number])) }; };
  const parts = names.map((n) => make(n, every.filter((i) => group!.values[i] === n))), one = parts[0] ?? make("", every);
  const lasting = (ms: number) => t.dur(0, Math.floor(ms / 36e5), Math.floor(ms / 6e4) % 60, 0).filter(Boolean).join(" ") || t.once;
  return { sample, name: of("value")!.name, format, lasting, one, data: new Data({ points: one.points, found: one.found, hasBase: true, format, ko: lang === "ko", lasting, size: one.size, parts: parts.length ? parts : undefined }) };
}
export type Example = ReturnType<typeof build>;
const isDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
/** 화면이 밝은지 어두운지. 바뀌면 따라간다. */
export function useBack(): "light" | "dark" {
  const [back, set] = useState<"light" | "dark">(isDark() ? "dark" : "light");
  useEffect(() => { const m = matchMedia("(prefers-color-scheme: dark)"), a = () => set(isDark() ? "dark" : "light"); m.addEventListener("change", a); return () => m.removeEventListener("change", a); }, []);
  return back;
}
const ROW: Record<Lang, string> = { ko: "시간 칸마다 최저값부터 최고값까지 봅니다.", en: "Lowest to highest in each period." };
/** 차트마다 그릴 수 있는 첫 예시 데이터와 이름 */
export function useExamples() {
  const { lang } = useSite(), sets = useMemo(() => ["ok", "month", "shops"].map((s) => build(lang, s)), [lang]);
  const fit = useMemo(() => new Map(ALL.map((c): [string, Example] => [c.id, DEF.has(c.id) ? sets.find((s) => !missing(DEF.get(c.id)!.need, s.data)) ?? sets[0] : sets[0]])), [sets]);
  const name = (id: string): [string, string] => { const [n, s] = DEF.get(id)?.[lang] ?? TEXT[lang].kinds[id as Kind]; return [n, s || ROW[lang]]; };
  return { fit, name, words: TEXT[lang] };
}
export const themeStyle = (back: "light" | "dark", theme: ThemeId = "base") => colors(theme, back);
export { Thumb };
/** 큰 차트 하나. 담긴 상자의 폭에 맞춰 그린다. */
export function Big({ id, data: now, ratio = 0.52 }: { id: string; data: Example; ratio?: number }) {
  const { lang } = useSite(), { name } = useExamples(), t = TEXT[lang], box = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width))); o.observe(box.current!); return () => o.disconnect(); }, []);
  const cw = Math.max(240, w - 16), h = Math.round(cw * (cw < 480 ? Math.max(ratio, 0.72) : ratio)), rest = { selected: now.one.found.worst, onSelect: () => {}, t, label: name(id)[0], width: cw, height: h };
  return <div ref={box}>{w > 0 && (DEF.has(id) ? <MoreChart key={id} id={id} data={now.data} thick={1} {...rest} /> : <TimeChart key={id} kind={id as Kind} points={now.one.points} found={now.one.found} hasBase format={now.format} caption={(ms) => t.rangeD(now.lasting(ms))} {...rest} />)}</div>;
}

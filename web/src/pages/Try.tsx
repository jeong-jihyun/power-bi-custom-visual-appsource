import { flushSync } from "react-dom";
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { huge, read, SAMPLES, type Col, type Lang, type Role } from "../data";
import { Slide, useSite, useT } from "../site";

const FMT = { mode: "field", number: "310", min: "2", chart: "line", rise: "1", theme: "light", tone: "base", own: "", tint1: "#0f6cbd", tint2: "#b85414", tint3: "#b3261e", scale: "100", thick: "1", title: "", hero: "1", menu: "1", note: "1", table: "1", mode2: "edit", lang: "auto" };
type Fmt = typeof FMT;
export interface State { sample: string; text: string; cols: Col[]; size: { w: number; h: number }; fmt: Fmt }
/** 예시 하나를 넣은 처음 상태 */
export function start(lang: Lang, sample = "ok"): State {
  const make = SAMPLES.find((x) => x.id === sample)!.make, text = make ? make(lang) : lang === "ko" ? "20만 줄은 너무 길어서 글자로 보여 주지 않아요." : "200,000 rows are too long to show as text.";
  return { sample, text, cols: make ? read(text) : huge(lang), size: { w: 0, h: 0 }, fmt: { ...FMT, theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" } }; // 바탕은 이 화면을 따른다
}
interface Info { kb: number; charts: [string, string][]; themes: [string, string][]; strings: Record<string, Record<string, string>> }
let kept: Info | null = null;
export function useInfo(): Info | null {
  const [info, setInfo] = useState(kept);
  useEffect(() => { if (!kept) void fetch("/visual/info.json").then((r) => r.json()).then((x) => { kept = x; setInfo(x); }); }, []);
  return info;
}

export function Try({ state, set }: { state: State; set: Dispatch<SetStateAction<State>> }) {
  const { lang } = useSite(), t = useT(), info = useInfo(), { sample, text, cols, size, fmt } = state;
  const frame = useRef<HTMLIFrameElement>(null), [on, setOn] = useState(false), [ready, setReady] = useState(0), [high, setHigh] = useState(600), [error, setError] = useState("");
  const put = (k: keyof Fmt, v: string) => set((s) => ({ ...s, fmt: { ...s.fmt, [k]: v } }));

  // 파워BI를 흉내 내는 창과 주고받는다
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const m = e.data;
      if (m.type === "ready") setReady((x) => x + 1);
      if (m.type === "height") setHigh(m.height);
      if (m.type === "failed") setError(m.why);
      if (m.type === "done") setError("");
      if (m.type === "save") { // 편집 중에 고른 것이 보고서에 저장되면 서식 칸도 따라 바뀐다
        const at: Record<string, Record<string, keyof Fmt>> = { view: { chart: "chart" }, color: { theme: "tone", back: "theme" } };
        // 늦게 돌려주면 그 사이에 고른 다음 차트를 덮어쓰므로 바로 반영한다
        flushSync(() => set((s) => ({ ...s, fmt: { ...s.fmt, ...Object.fromEntries(Object.entries(m.properties as Record<string, string>).map(([k, v]) => [at[m.object][k], v])) } })));
      }
      if (m.type === "filter") document.body.dataset.filter = m.n;
      if (m.type === "pane") document.body.dataset.pane = m.cards.join(" / ");
    };
    addEventListener("message", hear); setOn(true); return () => removeEventListener("message", hear);
  }, [set]);
  useEffect(() => {
    if (!ready || !info) return;
    const locale = lang === "ko" ? "ko-KR" : "en-US", n = parseFloat(fmt.number), solid = (color: string) => ({ solid: { color } });
    frame.current?.contentWindow?.postMessage({
      type: "update", auto: !size.h, locale, contrast: fmt.theme === "contrast", strings: info.strings[locale], edit: fmt.mode2 === "edit",
      columns: cols.filter((c) => c.role).map(({ name, role, values, date, format }) => ({ name, role, values, date, format })),
      objects: {
        baseline: { mode: fmt.mode, min: fmt.min, ...(Number.isFinite(n) && { number: n }) }, view: { lang: fmt.lang, chart: fmt.chart, rise: !!fmt.rise, title: fmt.title },
        color: { theme: fmt.tone, back: fmt.theme === "contrast" ? "light" : fmt.theme, own: !!fmt.own, value: solid(fmt.tint1), base: solid(fmt.tint2), over: solid(fmt.tint3) },
        shape: { size: fmt.scale, line: fmt.thick }, show: { hero: !!fmt.hero, menu: !!fmt.menu, note: !!fmt.note, table: !!fmt.table },
      },
    }, "*");
  }, [ready, info, cols, fmt, size, lang]);

  const role = (i: number, r: string) => set((s) => ({ ...s, cols: s.cols.map((c, k) => (k === i ? { ...c, role: (r || undefined) as Role | undefined } : r && c.role === r ? { ...c, role: undefined } : c)) }));
  const roles: [string, string][] = [["", t("쓰지 않음", "Not used")], ["time", t("시간", "Time")], ["value", t("측정값", "Value")], ["baseline", t("기준값", "Baseline")], ["group", t("구분", "Group")], ["size", t("크기", "Size")]];
  const sizes: [string, number, number][] = [[t("화면에 맞춤", "Fit"), 0, 0], [t("폰", "Phone"), 390, 0], [t("폴더블", "Foldable"), 840, 0], ["PC", 1200, 0], [t("아주 작게", "Very small"), 300, 200]];
  const pick = (k: keyof Fmt, name: string, options: [string, string][]): ReactNode => <label>{name}<select id={k} value={fmt[k]} onChange={(e) => put(k, e.target.value)}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>;
  const shown = (k: keyof Fmt, name: string) => pick(k, name, [["1", t("보이기", "Show")], ["", t("숨기기", "Hide")]]);
  const names = (list: [string, string][] = [], kind: "chart" | "theme"): [string, string][] => (lang === "ko" ? list : list.map(([id, ko]) => [id, info?.strings["en-US"][`${kind === "chart" ? "C" : "T"}_${id}`] ?? ko]));
  return (
    <section data-view="try">
      <h1>{t("벗어난 구간을 찾아 줘요", "Find when values went over")}</h1><p className="lead">{t("파워BI에 넣을 설치 파일의 코드를 그대로 실행한 화면이에요. 아래 표를 바꾸면 차트도 바뀌어요.", "This runs the exact code in the Power BI file. Change the table below and the chart follows.")}</p>
      <Slide className="bar"><div className="seg" id="sizes" role="group" aria-label={t("차트 크기", "Chart size")}>{sizes.map(([n, w, h]) => <button key={w} data-w={w} aria-pressed={size.w === w} onClick={() => set((s) => ({ ...s, size: { w, h } }))}>{n}</button>)}</div></Slide>
      <div className="stage">{on && <iframe ref={frame} id="frame" src="/host.html" sandbox="allow-scripts" title={t("SIGNALBOARD 차트", "SIGNALBOARD visual")} style={{ width: size.w || "100%", height: size.h || high }} />}</div>
      <p id="err" className="err" role="alert">{error && t("차트를 그리지 못했어요: ", "The chart could not be drawn: ") + error}</p>
      <div className="two">
        <div><h2>{t("데이터 넣기", "Your data")}</h2><div className="chips" id="samples">{SAMPLES.map((x) => <button key={x.id} data-id={x.id} aria-pressed={x.id === sample} onClick={() => set((s) => ({ ...s, ...start(lang, x.id), size: s.size, fmt: s.fmt }))}>{x.name[lang]}</button>)}</div>
          <label className="lab" htmlFor="text">{t("엑셀에서 복사한 표를 붙여 넣어도 돼요. 첫 줄은 항목 이름이에요.", "You can paste a table copied from Excel. The first row holds the names.")}</label>
          <textarea id="text" spellCheck={false} rows={11} value={text} onChange={(e) => { const v = e.target.value; set((s) => ({ ...s, sample: "", text: v, cols: read(v) })); }} /><p className="soft">{t("넣은 데이터는 이 화면에서만 쓰고 어디로도 보내지 않아요.", "Your data stays on this page and is never sent anywhere.")}</p></div>
        <div><h2>{t("칸에 놓기", "Fields")}</h2>
          <ul className="card" id="cols">{cols.length ? cols.map((c, i) => <li key={i + c.name}><div><b>{c.name}</b><small>{t("예: ", "e.g. ")}{c.sample ?? t("비어 있음", "blank")}</small></div><select id={`c${i}`} aria-label={`${c.name} ${t("칸", "field")}`} value={c.role ?? ""} onChange={(e) => role(i, e.target.value)}>{roles.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></li>) : <li>{t("넣은 데이터가 없어요", "No data yet")}</li>}</ul>
          <h2>{t("서식", "Format")}</h2>
          <div className="card fmt">
            {pick("mode", t("기준 정하는 방법", "Baseline from"), [["field", t("데이터에 있는 기준값", "The data")], ["number", t("숫자 하나로", "One number")]])}
            {fmt.mode === "number" && <label id="numbox">{t("기준값", "Baseline")}<input id="number" type="number" inputMode="decimal" value={fmt.number} onChange={(e) => put("number", e.target.value)} /></label>}
            {pick("min", t("몇 번 연속 넘으면 표시할까요", "Times in a row to count"), ["1", "2", "3", "5"].map((x) => [x, x]))}
            {pick("chart", t("처음 보일 차트", "First chart"), names(info?.charts, "chart"))}
            {shown("rise", t("계속 오르는 신호", "Rising signal"))}
            {pick("theme", t("바탕", "Background"), [["light", t("밝게", "Light")], ["dark", t("어둡게", "Dark")], ["contrast", t("윈도우 고대비", "Windows contrast")]])}
            {pick("tone", t("색 테마", "Color theme"), names(info?.themes, "theme"))}
            {pick("own", t("색 직접 고르기", "Own colors"), [["", t("아니요", "No")], ["1", t("예", "Yes")]])}
            {fmt.own && <span id="ownbox" className="own">{([["tint1", t("측정값", "Value")], ["tint2", t("기준값", "Baseline")], ["tint3", t("벗어난 값", "Above")]] as [keyof Fmt, string][]).map(([k, n]) => <label key={k}>{n}<input type="color" id={k} value={fmt[k]} onChange={(e) => put(k, e.target.value)} /></label>)}</span>}
            {pick("scale", t("글자와 차트 크기", "Text and chart size"), [["90", t("작게", "Small")], ["100", t("보통", "Normal")], ["115", t("크게", "Large")], ["130", t("아주 크게", "Extra large")]])}
            {pick("thick", t("선 굵기", "Line width"), [["0.7", t("가늘게", "Thin")], ["1", t("보통", "Normal")], ["1.6", t("굵게", "Thick")]])}
            <label>{t("제목", "Title")}<input id="title" value={fmt.title} placeholder={t("비우면 항목 이름", "Field name")} onChange={(e) => put("title", e.target.value)} /></label>
            {shown("hero", t("위쪽 요약", "Summary"))}{shown("menu", t("메뉴", "Menu"))}{shown("note", t("설명 글", "Notes"))}{shown("table", t("숫자를 표로 보기", "Table view"))}
            {pick("mode2", t("보고서 상태", "Report mode"), [["edit", t("편집하는 중", "Editing")], ["view", t("보는 중", "Viewing")]])}
            {pick("lang", t("차트 언어", "Chart language"), [["auto", t("파워BI 언어를 따름", "Follow Power BI")], ["ko", "한국어"], ["en", "English"]])}
          </div></div>
      </div>
    </section>
  );
}

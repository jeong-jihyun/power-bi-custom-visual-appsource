import { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Lang } from "./data";
import { About, Privacy, Support } from "./pages/Info";
import { Charts } from "./pages/Charts";
import { Guide } from "./pages/Guide";
import { start, Try, type State } from "./pages/Try";
import { Link, PAGES, Site, where, type Path } from "./site";
import "./style.css";

const first = (): Lang => {
  const q = new URLSearchParams(location.search).get("lang"); if (q === "ko" || q === "en") return q;
  try { const s = localStorage.getItem("sb-lang"); if (s === "ko" || s === "en") return s; } catch { /* 저장이 막힘 */ }
  return navigator.language.toLowerCase().startsWith("ko") ? "ko" : "en";
};
function App() {
  const [path, setPath] = useState<Path>(where), [lang, setLang] = useState<Lang>(first), [state, setState] = useState<State>(() => start(lang));
  useEffect(() => {
    history.scrollRestoration = "manual";
    if (location.pathname !== where() || location.hash === "#install") history.replaceState(null, "", where() + location.search); // 옛 주소를 새 주소로
    const back = () => { setPath(where()); scrollTo(0, 0); };
    addEventListener("popstate", back); return () => removeEventListener("popstate", back);
  }, []);
  const go = useCallback((p: Path) => { if (p !== where()) history.pushState(null, "", p); setPath(p); scrollTo(0, 0); }, []);
  const turn = () => { const l = lang === "ko" ? "en" : "ko"; setLang(l); setState((s) => (s.sample ? { ...s, ...start(l, s.sample), size: s.size, fmt: s.fmt } : s)); if (location.search) history.replaceState(null, "", location.pathname); try { localStorage.setItem("sb-lang", l); } catch { /* 저장이 막힘 */ } };
  const page = PAGES.find((x) => x.path === path)!;
  useEffect(() => { document.documentElement.lang = lang; document.title = `${page[lang]} - SIGNALBOARD`; }, [lang, page]);
  const site = useMemo(() => ({ lang, go }), [lang, go]);
  return (
    <Site.Provider value={site}>
      <header className="top"><Link to="/"><img src="/icon.png" alt="" width="26" height="26" /><b>SIGNALBOARD</b></Link><button id="turn" lang={lang === "ko" ? "en" : "ko"} onClick={turn}>{lang === "ko" ? "English" : "한국어"}</button></header>
      <div className="shell">
        <nav aria-label={lang === "ko" ? "주 메뉴" : "Main menu"}>{PAGES.map((x) => <Link key={x.path} to={x.path} className={x.path === path ? "on" : ""} aria-current={x.path === path ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={x.icon} /></svg><span>{x[lang]}{"more" in x && <span className="wide">{x.more[lang]}</span>}</span></Link>)}</nav>
        <main>{path === "/" ? <Try state={state} set={setState} /> : path === "/guide" ? <Guide /> : path === "/charts" ? <Charts use={(id, sample) => { setState((s) => ({ ...s, ...start(lang, sample), size: s.size, fmt: { ...s.fmt, chart: id } })); go("/"); }} /> : path === "/about" ? <About /> : path === "/support" ? <Support /> : <Privacy />}</main>
      </div>
    </Site.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

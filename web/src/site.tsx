import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import type { Lang } from "./data";

/** 메뉴는 여기 한 곳에만 있다. 모든 페이지가 같은 머리와 메뉴를 쓴다. */
export const PAGES = [
  { path: "/", ko: "확인", en: "Try", icon: "M4 17l5-6 4 3 7-9" },
  { path: "/guide", ko: "사용법", en: "Guide", icon: "M12 4v11M7.5 11 12 15.500 16.500 11M5 20h14" },
  { path: "/charts", ko: "차트", en: "Charts", more: { ko: " 112종", en: " (112)" }, icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { path: "/about", ko: "소개", en: "About", icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.500M12 7.800v.2" },
  { path: "/support", ko: "지원", en: "Support", icon: "M4 5h16v11h-8l-4 4v-4H4z" },
  { path: "/privacy", ko: "개인정보", en: "Privacy", icon: "M12 3l7 3v5.500c0 4.300-2.900 7.700-7 9.500-4.100-1.800-7-5.200-7-9.500V6z" },
] as const;
export type Path = (typeof PAGES)[number]["path"];
/** 전에 쓰던 주소. 블로그와 설치 파일에 남아 있어 계속 열려야 한다. */
const OLD: Record<string, Path> = { "/index.html": "/", "/gallery.html": "/charts", "/about.html": "/about", "/support.html": "/support", "/privacy.html": "/privacy" };
export function where(): Path {
  const p = location.pathname.replace(/(.)\/+$/, "$1");
  if (p === "/" && location.hash === "#install") return "/guide";
  return OLD[p] ?? PAGES.find((x) => x.path === p)?.path ?? "/";
}

export const Site = createContext<{ lang: Lang; go: (p: Path) => void }>({ lang: "ko", go: () => {} });
export const useSite = () => useContext(Site);
/** 두 언어 중 지금 언어의 글 */
export function useT() { const { lang } = useSite(); return <T,>(ko: T, en: T): T => (lang === "ko" ? ko : en); }

export function Link({ to, children, ...rest }: { to: Path; children: ReactNode; className?: string; "aria-current"?: "page" }) {
  const { go } = useSite();
  return <a href={to} {...rest} onClick={(e: MouseEvent) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>;
}

/** 손가락이나 마우스로 옆으로 미는 줄. 스크롤 막대는 보이지 않는다. */
export function Slide({ children, className = "" }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null), from = useRef<{ x: number; at: number; moved: boolean } | null>(null), [edge, setEdge] = useState("");
  const look = () => { const e = box.current; if (e) setEdge(`${e.scrollLeft > 2 ? " l" : ""}${e.scrollLeft + e.clientWidth < e.scrollWidth - 2 ? " r" : ""}`); };
  useEffect(() => { look(); const o = new ResizeObserver(look); o.observe(box.current!); o.observe(box.current!.firstElementChild!); return () => o.disconnect(); }, []);
  const down = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button === 0) from.current = { x: e.clientX, at: box.current!.scrollLeft, moved: false }; };
  const move = (e: PointerEvent) => { const f = from.current, b = box.current!; if (!f) return; if (!f.moved && Math.abs(e.clientX - f.x) < 6) return; if (!f.moved) { f.moved = true; b.setPointerCapture(e.pointerId); b.classList.add("drag"); } b.scrollLeft = f.at - (e.clientX - f.x); };
  const up = () => { from.current = null; box.current!.classList.remove("drag"); };
  // 고른 단추가 가려져 있으면 보이는 곳으로 민다
  const show = (e: MouseEvent) => (e.target as HTMLElement).closest("button")?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  return <div ref={box} className={`slide ${className}${edge}`} onScroll={look} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={show}>{children}</div>;
}

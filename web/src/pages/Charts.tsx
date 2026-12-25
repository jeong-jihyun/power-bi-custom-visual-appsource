import { useEffect, useRef, useState } from "react";
import { ALL, Big, extra, GROUPS, themeStyle, Thumb, useBack, useExamples } from "../charts";
import { Slide, useSite, useT } from "../site";

const Star = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2.400 5.200 5.600.7-4.100 3.900 1 5.600-4.900-2.700-4.900 2.700 1-5.600L4 9.900l5.600-.7z" /></svg>;

export function Charts({ use }: { use: (id: string, sample: string) => void }) {
  const { lang } = useSite(), t = useT(), { fit, name, words } = useExamples(), back = useBack();
  const [group, setGroup] = useState("all"), [word, setWord] = useState(""), [open, setOpen] = useState<string | null>(null);
  const [stars, setStars] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("sb-stars") ?? "[]"); } catch { return []; } });
  const box = useRef<HTMLDialogElement>(null), top = useRef<HTMLDivElement>(null);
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
  const look = themeStyle(back);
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
          <div id="big" className={`sbd plain ${back}`} style={{ ...look, padding: "8px 4px 4px" }}><Big id={open} data={now} /></div>
          <div className="dn"><button id="prev" onClick={() => step(-1)}>{t("이전", "Back")}</button><button id="mark" aria-pressed={stars.includes(open)} onClick={() => flip(open)}>{stars.includes(open) ? t("별표 빼기", "Unstar") : t("별표하기", "Star")}</button><span id="pos">{at + 1} / {order.length}</span><button id="next" onClick={() => step(1)}>{t("다음", "Next")}</button><button id="use" className="use" onClick={() => { box.current!.close(); use(open, now.sample); }}>{t("이 차트를 ‘확인’에서 써 보기", "Use this chart on the Try page")}</button></div></>}
      </dialog>
    </section>
  );
}

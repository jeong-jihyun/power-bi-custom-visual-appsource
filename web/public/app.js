import { huge, read, SAMPLES } from "./data.js";
const $ = (i) => document.getElementById(i), frame = $("frame"), ROLES = [["", "쓰지 않음"], ["time", "시간"], ["value", "측정값"], ["baseline", "기준값"], ["group", "구분"], ["size", "크기"]];
const info = await (await fetch("visual/info.json")).json();
let cols = [], ready = false, size = { w: 0, h: 0 }, sample = "ok";
$("tone").append(...info.themes.map(([id, name]) => new Option(name, id)));
$("chart").append(...info.charts.map(([id, name]) => new Option(name, id)));
$("file").textContent = `설치 파일 내려받기 (${info.kb}KB)`;

function send() {
  if (!ready) return;
  const v = (i) => $(i).value, pick = v("lang"), n = parseFloat(v("number")), used = cols.filter((c) => c.role), base = v("theme");
  const locale = navigator.language.toLowerCase().startsWith("ko") ? "ko-KR" : "en-US";
  frame.contentWindow.postMessage({
    type: "update", auto: !size.h, locale, contrast: base === "contrast", strings: info.strings[locale],
    columns: used.map(({ name, role, values, date, format }) => ({ name, role, values, date, format })),
    edit: v("mode2") === "edit", objects: {
      baseline: { mode: v("mode"), min: v("min"), ...(Number.isFinite(n) && { number: n }) }, view: { lang: pick, chart: v("chart"), rise: !!v("rise"), title: v("title") },
      color: { theme: v("tone"), back: base === "contrast" ? "light" : base, own: !!v("own"), value: { solid: { color: v("tint1") } }, base: { solid: { color: v("tint2") } }, over: { solid: { color: v("tint3") } } },
      shape: { size: v("scale"), line: v("thick") }, show: { hero: !!v("hero"), menu: !!v("menu"), note: !!v("note"), table: !!v("table") },
    },
  }, "*");
}
function list() {
  $("cols").replaceChildren(...(cols.length ? cols.map((c, i) => {
    const li = document.createElement("li"), d = document.createElement("div"), b = document.createElement("b"), s = document.createElement("small"), sel = document.createElement("select");
    b.textContent = c.name; s.textContent = `예: ${c.sample ?? "비어 있음"}`; d.append(b, s); sel.setAttribute("aria-label", `${c.name} 칸`); sel.id = `c${i}`;
    sel.append(...ROLES.map(([v, n]) => new Option(n, v))); sel.value = c.role ?? "";
    sel.onchange = () => { cols.forEach((x) => { if (x !== c && x.role === sel.value) x.role = undefined; }); c.role = sel.value || undefined; list(); send(); $(`c${i}`).focus(); };
    li.append(d, sel); return li;
  }) : [Object.assign(document.createElement("li"), { textContent: "넣은 데이터가 없어요" })]));
}
function load(text) { cols = read(text); list(); send(); }
function shape() {
  document.querySelectorAll("#sizes button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.w === size.w));
  frame.style.width = size.w ? size.w + "px" : "100%"; if (size.h) frame.style.height = size.h + "px"; send();
}
const chips = () => $("samples").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === sample));
$("samples").append(...SAMPLES.map(([id, name, make]) => { const b = document.createElement("button"); b.textContent = name; b.dataset.id = id; b.onclick = () => { sample = id; chips(); if (!make) { $("text").value = "20만 줄은 너무 길어서 글자로 보여 주지 않아요."; cols = huge(); list(); send(); return; } $("text").value = make(); load($("text").value); }; return b; }));
document.querySelectorAll("#sizes button").forEach((b) => (b.onclick = () => { size = { w: +b.dataset.w, h: +(b.dataset.h ?? 0) }; shape(); }));
$("text").oninput = () => { sample = ""; chips(); load($("text").value); };
for (const i of ["mode", "number", "min", "chart", "rise", "theme", "lang", "tone", "own", "tint1", "tint2", "tint3", "scale", "thick", "title", "hero", "menu", "note", "table", "mode2"]) $(i).oninput = () => { $("ownbox").hidden = !$("own").value; $("numbox").hidden = $("mode").value !== "number"; send(); };
addEventListener("message", (e) => {
  if (e.source !== frame.contentWindow) return;
  const m = e.data;
  if (m.type === "ready") { ready = true; send(); }
  if (m.type === "height" && !size.h) frame.style.height = m.height + "px";
  if (m.type === "failed") $("err").textContent = "차트를 그리지 못했어요: " + m.why;
  if (m.type === "done") $("err").textContent = "";
  if (m.type === "save") { // 편집 중에 고른 것이 보고서에 저장되면 서식 창도 따라 바뀐다
    const at = { view: { chart: "chart" }, color: { theme: "tone", back: "theme" } }; for (const [k, x] of Object.entries(m.properties)) $(at[m.object][k]).value = x; send();
  }
  if (m.type === "filter") document.body.dataset.filter = m.n;
  if (m.type === "pane") document.body.dataset.pane = m.cards.join(" / ");
});
$("text").value = SAMPLES[0][2](); chips(); shape(); load($("text").value);
frame.src = "host.html";
// 메뉴마다 화면을 바꾼다. 주소에 남으므로 새로고침과 뒤로 가기도 된다.
const views = [...document.querySelectorAll("[data-view]")];
history.scrollRestoration = "manual";
function go() {
  const id = views.find((v) => "#" + v.dataset.view === location.hash)?.dataset.view ?? "try";
  views.forEach((v) => (v.hidden = v.dataset.view !== id));
  document.querySelectorAll("nav a").forEach((a) => { const on = a.hash === "#" + id; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  // 시안은 들어올 때 새로 연다. 숨은 채로 두면 폭을 0으로 재서 잘못 그린다.
  $("mockup").replaceChildren(...(id === "plan" ? [mockup()] : []));
  scrollTo(0, 0);
}
function mockup() {
  const f = Object.assign(document.createElement("iframe"), { src: "prototype.html", title: "완성 시안" });
  f.onload = () => { const b = f.contentDocument.body, fit = () => { if (b.offsetHeight > 100) f.style.height = b.offsetHeight + "px"; }; new ResizeObserver(fit).observe(b); fit(); };
  return f;
}
document.querySelectorAll("nav a").forEach((a) => a.addEventListener("click", () => scrollTo(0, 0)));
addEventListener("hashchange", go); go();
// 사용법: 한 번에 한 단계만 보여 준다
{
  const all = [...document.querySelectorAll(".gs")]; let at = 0; try { at = Math.min(all.length - 1, +sessionStorage.getItem("sb-step") || 0); } catch { /* 저장이 막힘 */ }
  const show = (i, move) => { at = i; all.forEach((e, k) => (e.hidden = k !== i)); $("gn").textContent = `${i + 1} / ${all.length} 단계`; $("gd").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", k === i ? "step" : "false")); $("gp").disabled = !i; $("gx").textContent = i === all.length - 1 ? "처음부터 다시" : "다 했어요, 다음"; try { sessionStorage.setItem("sb-step", i); } catch { /* 저장이 막힘 */ } if (move) scrollTo(0, 0); };
  $("gd").append(...all.map((e, k) => { const b = document.createElement("button"); b.setAttribute("aria-label", `${k + 1}단계: ${e.querySelector("h2").textContent}`); b.textContent = k + 1; b.onclick = () => show(k, true); return b; }));
  $("gp").onclick = () => show(at - 1, true); $("gx").onclick = () => show((at + 1) % all.length, true); show(at);
}

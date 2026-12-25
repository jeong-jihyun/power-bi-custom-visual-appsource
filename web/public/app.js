import { read, SAMPLES } from "./data.js";
const $ = (i) => document.getElementById(i), frame = $("frame"), ROLES = [["", "쓰지 않음"], ["time", "시간"], ["value", "측정값"], ["baseline", "기준값"]];
const info = await (await fetch("visual/info.json")).json();
let cols = [], ready = false, size = { w: 0, h: 0 }, sample = "ok";
$("file").textContent = `설치 파일 내려받기 (${info.kb}KB)`;

function send() {
  if (!ready) return;
  const v = (i) => $(i).value, pick = v("lang"), n = parseFloat(v("number")), used = cols.filter((c) => c.role), base = v("theme");
  const locale = navigator.language.toLowerCase().startsWith("ko") ? "ko-KR" : "en-US";
  frame.contentWindow.postMessage({
    type: "update", auto: !size.h, locale, contrast: base === "contrast", strings: info.strings[locale], more: used.some((c) => c.values.length >= 30000),
    columns: used.map(({ name, role, values, date, format }) => ({ name, role, values, date, format })),
    objects: { baseline: { mode: v("mode"), ...(Number.isFinite(n) && { number: n }) }, view: { theme: base === "contrast" ? "light" : base, lang: pick } },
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
$("samples").append(...SAMPLES.map(([id, name, make]) => { const b = document.createElement("button"); b.textContent = name; b.dataset.id = id; b.onclick = () => { sample = id; chips(); $("text").value = make(); load($("text").value); }; return b; }));
document.querySelectorAll("#sizes button").forEach((b) => (b.onclick = () => { size = { w: +b.dataset.w, h: +(b.dataset.h ?? 0) }; shape(); }));
$("text").oninput = () => { sample = ""; chips(); load($("text").value); };
for (const i of ["mode", "number", "theme", "lang"]) $(i).oninput = () => { $("numbox").hidden = $("mode").value !== "number"; send(); };
addEventListener("message", (e) => {
  if (e.source !== frame.contentWindow) return;
  const m = e.data;
  if (m.type === "ready") { ready = true; send(); }
  if (m.type === "height" && !size.h) frame.style.height = m.height + "px";
  if (m.type === "failed") $("err").textContent = "차트를 그리지 못했어요: " + m.why;
  if (m.type === "done") $("err").textContent = "";
  if (m.type === "pane") document.body.dataset.pane = m.cards.join(" / ");
});
$("text").value = SAMPLES[0][2](); chips(); shape(); load($("text").value);
frame.src = "host.html";
const seen = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.hash === "#" + x.target.id)); }), { rootMargin: "-45% 0px -50%" });
document.querySelectorAll("section").forEach((s) => seen.observe(s));

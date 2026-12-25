// 한국어와 영어를 바꾼다. 주소에 ?lang=en을 붙여도 된다.
const root = document.documentElement, q = new URLSearchParams(location.search).get("lang");
const set = (l) => { root.lang = l; document.title = document.querySelector(`title`).dataset[l]; document.querySelectorAll("a[data-keep]").forEach((a) => { a.href = a.getAttribute("href").split("?")[0] + "?lang=" + l; }); };
set(q === "ko" || q === "en" ? q : navigator.language.toLowerCase().startsWith("ko") ? "ko" : "en");
document.getElementById("lang").onclick = () => { const l = root.lang === "ko" ? "en" : "ko"; history.replaceState(null, "", "?lang=" + l); set(l); };

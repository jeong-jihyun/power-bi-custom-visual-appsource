"""설치 파일의 차트 93종을 모두 눌러 본다. 사용: python3 web/test/charts.py [주소] [사진 폴더]"""
import functools, http.server, io, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else ""
shots = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
if not url:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=pathlib.Path(__file__).parents[1] / "public"))
    threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
CHECK = """id => { const o = [], r = document.querySelector('.sbd'), e = r.querySelector(`.pre [data-kind="${id}"]`); if (!e) return ['차트 없음'];
 if (r.scrollWidth > r.clientWidth + 1) o.push('가로 넘침'); if (e.classList.contains('lack')) return [...o, 'LACK ' + e.textContent.slice(0, 14)];
 if (!e.querySelector('path,rect,text')) o.push('빈 그림'); const g = e.getBoundingClientRect(), t = [...e.querySelectorAll('text')].map(x => [x.textContent, x.getBoundingClientRect()]);
 t.forEach(([x, a], i) => { if (a.left < g.left - 1 || a.right > g.right + 1 || a.top < g.top - 1 || a.bottom > g.bottom + 1) o.push('잘림:' + x); for (let j = i + 1; j < t.length; j++) { const b = t[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) o.push('겹침:' + x + '/' + t[j][0]); } }); return o; }"""
bad, lack = [], {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, sets in ((360, 780, ("ok", "month")), (390, 844, ("ok", "month", "nobase", "big", "messy")), (884, 1104, ("ok", "month")), (1440, 900, ("ok", "month", "big"))):
        g = b.new_page(viewport={"width": w, "height": h}, locale="ko-KR"); g.on("pageerror", lambda e: bad.append(f"{w} 오류 {e}")); g.goto(url)
        f = g.frame_locator("#frame"); f.locator(".sbd[data-status=ready]").wait_for(); fr = next(x for x in g.frames if "host" in x.url)
        for s in sets:
            g.click(f"#samples [data-id={s}]"); g.wait_for_timeout(200); f.locator("[data-tab=ch]").click(); at = time.time(); f.locator("[data-group=all]").click(); f.locator("[data-chart]").nth(92).wait_for(); wait = time.time() - at
            if wait > 4: bad.append(f"{w} {s} 전체 목록이 늦음 {wait:.1f}초")
            ids = f.locator("[data-chart]").evaluate_all("a => a.map(e => e.dataset.chart)"); pics = []
            if len(ids) != 93: bad.append(f"{w} {len(ids)}종")
            for i in ids:
                fr.evaluate("i => document.querySelector(`[data-chart='${i}']`).click()", i); g.wait_for_timeout(15); x = fr.evaluate(CHECK, i)
                if x and x[0].startswith("LACK"): lack.setdefault(s, set()).add(i)
                elif x: bad.append(f"{w} {s} {i} {x[:3]}")
                if shots and (w, s) in ((390, "ok"), (1440, "month"), (390, "month"), (390, "big")): pics.append((i, f.locator(".pre .plot, .pre .lack").first.screenshot()))
            if shots and s == "ok": f.locator("section.card").last.screenshot(path=shots / f"list_{w}.png")
            if pics:
                from PIL import Image, ImageDraw
                for k in range(0, 93, 31):
                    part = [(n, Image.open(io.BytesIO(d)).convert("RGB")) for n, d in pics[k:k + 31]]; cw = 390; ch = max(int(q.height * cw / q.width) for _, q in part) + 16; im = Image.new("RGB", (cw * 7, ch * 5), "#888"); d = ImageDraw.Draw(im)
                    for j, (n, q) in enumerate(part): x, y = j % 7 * cw, j // 7 * ch; im.paste(q.resize((cw - 6, int(q.height * (cw - 6) / q.width))), (x, y + 14)); d.text((x + 3, y + 1), n, fill="white")
                    im.save(shots / f"all_{w}_{s}_{k // 31}.png")
        # 찾기, 갈래, 처음 보일 차트
        f.locator(".find").fill("열지도"); n = f.locator("[data-chart]").count(); n == 2 or bad.append(f"{w} 찾기 {n}"); f.locator(".find").fill("ㅁㄴㅇ"); f.locator(".empty").count() == 1 or bad.append(f"{w} 없는 차트"); f.locator("[data-group=dist]").click(); f.locator("[data-chart]").count() == 15 or bad.append(f"{w} 갈래")
        g.select_option("#chart", "heat"); g.wait_for_timeout(100); f.locator(".pre [data-kind=heat]").count() == 1 or bad.append(f"{w} 처음 보일 차트"); g.close()
    b.close()
print("그릴 수 없다고 안내한 차트:", {k: sorted(v) for k, v in lack.items()}); print("\n".join(bad) or "차트 93종 PASS"); sys.exit(bool(bad))

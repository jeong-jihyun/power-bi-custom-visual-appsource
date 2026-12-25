"""색 테마와 서식 창 시험. 사용: python3 web/test/look.py [주소] [사진 폴더]"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else ""
shots = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
if not url:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=pathlib.Path(__file__).parents[1] / "public"))
    threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
LAYOUT = """() => { const o = [], r = document.querySelector('.sbd'), z = r.getBoundingClientRect(); if (r.scrollWidth > r.clientWidth + 1) o.push('가로 넘침 ' + r.scrollWidth + '>' + r.clientWidth); if (Math.abs(z.width - innerWidth) > 3) o.push('폭 ' + z.width + '/' + innerWidth); if (r.scrollHeight > r.clientHeight + 4) o.push('아래가 잘림 ' + r.scrollHeight + '>' + r.clientHeight);
 r.querySelectorAll('h3,h4,dt,dd,.btn,.chips button,.tabset button,.kinds button').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) o.push('잘림:' + e.textContent.slice(0, 16)); });
 const s = r.querySelector('.pre svg[data-kind]'); if (s) { const g = s.getBoundingClientRect(), t = [...s.querySelectorAll('text')].map(e => [e.textContent, e.getBoundingClientRect()]); t.forEach(([x, a], i) => { if (a.left < g.left - 1 || a.right > g.right + 1 || a.bottom > g.bottom + 1) o.push('밖:' + x); for (let j = i + 1; j < t.length; j++) { const b = t[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) o.push('겹침:' + x + '/' + t[j][0]); } }); } return o; }"""
bad, seen = [], set()
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((360, 780), (390, 844), (884, 1104), (1440, 900)):
        g = b.new_page(viewport={"width": w, "height": h}, locale="ko-KR"); g.on("pageerror", lambda e: bad.append(f"{w} 오류 {e}")); g.goto(url)
        f = g.frame_locator("#frame"); f.locator(".sbd[data-status=ready]").wait_for(); fr = next(x for x in g.frames if "host" in x.url)
        def ok(name, cond, more=""): seen.add(name); cond or bad.append(f"{w} {name} {more}")
        def look(name): g.wait_for_timeout(150); x = fr.evaluate(LAYOUT); ok(name + " 배치", not x, str(x[:3]))
        var = lambda k: fr.evaluate("k => getComputedStyle(document.querySelector('.sbd')).getPropertyValue(k).trim()", k)
        # 테마: 편집 중에 고르면 서식 창에 저장된다
        f.locator("[data-tab=co]").click(); look("색 탭"); ok("테마 7종", f.locator("[data-theme]").count() == 7); had = set()
        for back in ("light", "dark"):
            f.locator(f"[data-back={back}]").click(); g.wait_for_timeout(60); ok("바탕 저장", g.input_value("#theme") == back)
            for k in ("base", "lav", "sea", "sand", "cvd", "high", "mono"):
                f.locator(f"[data-theme={k}]").click(); g.wait_for_timeout(60); had.add((var("--blue"), var("--p"), var("--red")))
                ok("테마 저장", g.input_value("#tone") == k and f.locator(f"[data-theme={k}]").get_attribute("aria-pressed") == "true", k); look(f"{k} {back}")
                if shots and w in (390, 1440): g.locator("#frame").screenshot(path=shots / f"t_{w}_{back}_{k}.png")
        ok("테마마다 색이 다름", len(had) == 14, str(len(had)))
        # 보는 중에는 저장하지 않는다
        g.select_option("#theme", "light"); g.select_option("#tone", "base"); g.select_option("#mode2", "view"); g.wait_for_timeout(80); f.locator("[data-theme=sea]").click(); g.wait_for_timeout(60)
        ok("보는 중에는 저장 안 함", g.input_value("#tone") == "base" and var("--blue") == "#0073a8" and "보는 동안만" in f.locator(".panel .desc").inner_text())
        g.select_option("#mode2", "edit"); g.select_option("#tone", "lav"); g.wait_for_timeout(60); ok("서식에서 바꾸면 따라감", var("--blue") == "#6556c4"); g.select_option("#tone", "base")
        # 차트도 저장
        f.locator("[data-tab=ch]").click(); f.locator("[data-group=cycle]").click(); f.locator("[data-chart=heat]").click(); g.wait_for_timeout(80); ok("고른 차트 저장", g.input_value("#chart") == "heat"); g.select_option("#chart", "line")
        # 직접 고른 색
        g.select_option("#own", "1"); g.wait_for_timeout(50); g.evaluate("() => { tint1.value = '#116633'; tint1.oninput(); }"); g.wait_for_timeout(60); ok("직접 고른 색", var("--blue") == "#116633" and "기준값" in g.evaluate("document.body.dataset.pane")); g.select_option("#own", ""); g.wait_for_timeout(50); ok("직접 고르기 끄기", var("--blue") == "#0f6cbd")
        # 선 굵기, 제목
        g.select_option("#thick", "1.6"); g.wait_for_timeout(60); ok("선 굵기", fr.evaluate("getComputedStyle(document.querySelector('.observed')).strokeWidth").startswith("3.2")); g.select_option("#thick", "1")
        g.fill("#title", "주문 처리 시간"); g.wait_for_timeout(60); ok("제목", f.locator("h4").first.inner_text().startswith("주문 처리 시간 ·")); g.fill("#title", "")
        # 크기: 말풍선이 가리키는 곳도 맞아야 한다
        for z in ("90", "115", "130"):
            g.select_option("#scale", z)
            for c in ("line", "heat", "quadrant", "tablebar", "calendar"): g.select_option("#chart", c); look(f"크기 {z} {c}")
            g.select_option("#chart", "line"); g.wait_for_timeout(60); g.mouse.move(0, 0); g.evaluate("y => scrollBy(0, y - 200)", f.locator(".zone").nth(1).bounding_box()["y"]); g.wait_for_timeout(60); y = f.locator(".zone").nth(1).bounding_box(); g.mouse.move(y["x"] + y["width"] / 2, y["y"] + y["height"] / 2); g.wait_for_timeout(60)
            t = f.locator(".tip b").inner_text() if f.locator(".tip").count() else ""; ok(f"크기 {z} 말풍선", "14:10" <= t <= "14:30", t)
            if shots and w == 390: g.locator("#frame").screenshot(path=shots / f"z_{z}.png")
        g.select_option("#scale", "100")
        # 숨기기
        for i, sel in (("hero", ".hero"), ("menu", ".tabset"), ("table", "details"), ("note", ".warnbox")):
            ok(f"{i} 있음", f.locator(sel).count() == 1); g.select_option("#" + i, ""); g.wait_for_timeout(60); ok(f"{i} 숨김", f.locator(sel).count() == 0); look(f"{i} 숨김")
        if shots and w in (390, 1440): g.locator("#frame").screenshot(path=shots / f"bare_{w}.png")
        g.click("#samples [data-id=shops]"); g.wait_for_timeout(100); ok("요약을 숨겨도 지점을 고름", f.locator(".see select").count() == 1); look("모두 숨긴 지점별")
        if shots and w == 390: g.locator("#frame").screenshot(path=shots / "bare_shops.png")
        g.close()
    b.close()
print("\n".join(bad) or f"색과 서식 PASS: {len(seen)}가지 × 폭 4가지"); sys.exit(bool(bad))

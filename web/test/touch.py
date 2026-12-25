"""폰, 폴더블, 가로 화면에서 손으로 누르고, 키보드로 다니고, 아주 많은 데이터를 넣어 본다. 사용: python3 web/test/touch.py [주소] [사진 폴더]"""
import functools, http.server, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else ""
shots = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
if not url:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=pathlib.Path(__file__).parents[1] / "public"))
    threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
SMALL = """() => [...document.querySelectorAll('.sbd button, .sbd summary, .sbd select, .sbd input')].filter(e => e.offsetHeight && (e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5)).map(e => (e.textContent || e.className).slice(0, 14) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))"""
# 차트 위 여러 곳을 손가락으로 누른 것처럼 하고, 말풍선이 화면 밖으로 나가는지 본다
TAPS = """async id => { const s = document.querySelector(`.pre svg[data-kind="${id}"]`); if (!s) return null; const g = s.getBoundingClientRect(), o = []; let n = 0;
 for (const fx of [.12, .32, .5, .7, .95]) for (const fy of [.2, .5, .8]) { const at = { bubbles: true, pointerType: 'touch', clientX: g.left + g.width * fx, clientY: g.top + g.height * fy }; s.dispatchEvent(new PointerEvent('pointermove', at)); await new Promise(r => setTimeout(r)); const t = document.querySelector('.tip'); if (!t) continue; n++; const r = t.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) o.push(`${Math.round(r.left)}~${Math.round(r.right)} ${t.textContent.slice(0, 20)}`); }
 return [n, o]; }"""
bad = []; none = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in (("작은 폰", 344, 882), ("폰", 390, 844), ("폰 가로", 844, 390), ("펼친 폴더블", 884, 1104), ("펼친 폴더블 가로", 1104, 884)):
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True, device_scale_factor=2, locale="ko-KR"); g = c.new_page(); g.on("pageerror", lambda e: bad.append(f"{name} 오류 {e}")); g.goto(url)
        f = g.frame_locator("#frame"); f.locator(".sbd[data-status=ready]").wait_for(); fr = next(x for x in g.frames if "host" in x.url)
        def ok(what, cond, more=""): cond or bad.append(f"{name} {what} {more}")
        g.locator("#samples [data-id=shops]").tap(); g.wait_for_timeout(200)
        for tab in ("iv", "ch", "co", "da"):
            f.locator(f"[data-tab={tab}]").tap(); g.wait_for_timeout(80); x = fr.evaluate(SMALL); ok(f"{tab} 누를 곳 크기", not x, str(x[:4])); ok(f"{tab} 가로 넘침", fr.evaluate("document.querySelector('.sbd').scrollWidth <= document.querySelector('.sbd').clientWidth + 1"))
        f.locator("[data-tab=ch]").tap(); f.locator("[data-group=all]").tap(); g.wait_for_timeout(200)
        for i in f.locator("[data-chart]").evaluate_all("a => a.map(e => e.dataset.chart)"):
            fr.evaluate("i => document.querySelector(`[data-tab=ch]`).click()", i); g.wait_for_timeout(5); fr.evaluate("i => document.querySelector(`[data-chart='${i}']`)?.click()", i); g.wait_for_timeout(15); x = fr.evaluate(TAPS, i)
            if x is None: bad.append(f"{name} {i} 없음"); continue
            if x[1]: bad.append(f"{name} {i} 말풍선 {x[1][:2]}")
            if not x[0]: none[i] = none.get(i, 0) + 1
        f.locator("[data-tab=ch]").tap(); f.locator("[data-group=time]").tap(); f.locator("[data-chart=line]").tap(); g.wait_for_timeout(100)
        # 실제로 손가락으로 눌러서 구간 고르기
        z = f.locator(".zone").nth(1); g.evaluate("y => scrollBy(0, y - 120)", z.bounding_box()["y"]); g.wait_for_timeout(100); q = z.bounding_box(); g.touchscreen.tap(q["x"] + q["width"] / 2, q["y"] + min(60, q["height"] / 2)); g.wait_for_timeout(100)
        ok("구간을 손으로 누르기", f.locator(".zone").nth(1).get_attribute("class") == "zone on" and f.locator("[data-tab=iv]").get_attribute("aria-selected") == "true" and f.locator(".filter").count() == 1); f.locator(".filter .btn").tap()
        if shots: g.screenshot(path=shots / f"p_{w}.png")
        c.close()
    # 접고 펴고 돌려도 고른 것이 그대로
    g = b.new_page(viewport={"width": 390, "height": 844}, locale="ko-KR"); g.goto(url); f = g.frame_locator("#frame"); f.locator(".sbd[data-status=ready]").wait_for(); g.click("#samples [data-id=month]"); f.locator("[data-tab=ch]").click(); f.locator("[data-group=cycle]").click(); f.locator("[data-chart=heat]").click()
    for w, h in ((884, 1104), (1104, 884), (390, 844), (844, 390), (390, 844)):
        g.set_viewport_size({"width": w, "height": h}); g.wait_for_timeout(250); r = f.locator(".pre svg[data-kind=heat]").count(), f.locator("[data-group=cycle]").get_attribute("aria-pressed"); size = f.locator(".sbd").get_attribute("class")
        if r != (1, "true"): bad.append(f"접고 펴기 {w} {r}")
        if (w == 390) != ("phone" in size): bad.append(f"배치 {w} {size}")
    fr = next(x for x in g.frames if "host" in x.url)
    # 키보드만으로: 탭 옮기기, 차트 고르기, 값 읽기
    f.locator("[data-tab=ch]").focus(); g.keyboard.press("ArrowRight"); f.locator("[data-tab=co][aria-selected=true]").wait_for(); g.keyboard.press("ArrowLeft"); g.keyboard.press("Tab"); g.keyboard.type("달력")
    for _ in range(20): # 갈래 단추들을 지나 첫 차트까지
        g.keyboard.press("Tab")
        if fr.evaluate("document.activeElement.dataset.chart") == "calendar": break
    g.keyboard.press("Enter"); g.wait_for_timeout(100)
    if f.locator(".pre svg[data-kind=calendar]").count() != 1: bad.append("키보드로 차트 고르기 " + f.locator("h4").first.inner_text())
    f.locator(".plot").focus(); g.keyboard.press("ArrowRight"); g.keyboard.press("ArrowRight")
    if "11-2" not in f.locator(".tip").inner_text(): bad.append("키보드로 값 읽기 " + f.locator(".tip").inner_text())
    # 20만 줄: 15만 줄까지 받고 알려 준다
    fr = next(x for x in g.frames if "host" in x.url)
    fr.evaluate("() => { window.saw = []; new MutationObserver(() => { const n = document.querySelector('.note[role=status]'); if (n && !saw.includes(n.textContent)) saw.push(n.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }")
    at = time.time(); g.click("#samples [data-id=huge]"); f.locator(".note:not([role=status])").wait_for(timeout=60000); wait = time.time() - at; note = f.locator(".note").inner_text(); print(f"20만 줄 받기 {wait:.1f}초:", note)
    saw = fr.evaluate("saw"); print("중간 안내:", saw)
    if not saw or "60,000개" not in "".join(saw): bad.append("받는 중 안내 없음")
    f.locator("[data-tab=iv]").click()
    if "150,000개" not in note or f.locator(".pick").count() < 5: bad.append("20만 줄 " + note)
    if wait > 25: bad.append(f"20만 줄 느림 {wait:.1f}")
    f.locator("[data-tab=ch]").click(); f.locator(".find").fill("")
    slow = []
    f.locator("[data-group=all]").click(); f.locator("[data-chart=cards]").wait_for(); g.wait_for_timeout(500)
    for i in ("line", "bar", "violin", "density", "heat", "hist", "control", "pareto", "swarm", "hex"):
        at = time.time(); f.locator(f"[data-chart={i}]").click(); f.locator(f".pre [data-kind={i}]").wait_for(); ms = (time.time() - at) * 1000; slow.append(f"{i} {ms:.0f}ms"); ms < 3000 or bad.append(f"20만 줄 {i} {ms:.0f}ms")
    print("차트 바꾸기:", ", ".join(slow))
    if shots: f.locator(".sbd").screenshot(path=shots / "huge.png")
    g.click("#samples [data-id=ok]"); g.wait_for_timeout(300)
    if f.locator(".note").count(): bad.append("안내가 남음")
    # 판매처 심사에서 넣어 보는 데이터: 16자리 숫자, 음수, 글자, 빈 값
    row = lambda v: "측정시각\t값\t기준\n" + "\n".join(f"2026-12-25 {9 + i // 12:02}:{i % 12 * 5:02}\t{v(i)[0]}\t{v(i)[1]}" for i in range(60))
    for name, v, want in (("16자리", lambda i: (1234567890123456 + i % 20 * 10 ** 13, 1300000000000000), "ready"), ("음수", lambda i: (-100 + i % 20, -85), "ready"), ("글자", lambda i: ("abc", 5), "no-value"), ("빈 값", lambda i: ("" if i % 7 == 0 else i, 40), "ready")):
        g.fill("#text", row(v)); g.wait_for_timeout(400); got = f.locator(".sbd").get_attribute("data-status")
        if got != want or f.locator(".sbd").evaluate("e => e.scrollWidth > e.clientWidth + 1"): bad.append(f"심사 데이터 {name} {got}")
        if name == "16자리":
            f.locator("[data-tab=ch]").click(); f.locator("[data-group=time]").click(); f.locator("[data-chart=line]").click(); x = f.locator(".pre svg text[text-anchor=end]").all_text_contents()
            if not any("조" in t for t in x): bad.append(f"긴 숫자 축 {x[:3]}")
    b.close()
print("눌러도 말풍선이 없는 차트:", sorted(i for i, k in none.items() if k == 5)); print("\n".join(bad[:60]) or "손, 키보드, 많은 데이터 PASS"); sys.exit(bool(bad))

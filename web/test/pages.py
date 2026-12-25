"""모든 페이지의 머리와 메뉴가 똑같은지, 두 언어가 다 되는지, 옛 주소가 열리는지 본다. 사용: python3 web/test/pages.py [주소] [사진 폴더]"""
import pathlib, sys
from playwright.sync_api import sync_playwright
from serve import serve
url = (sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else serve()).rstrip("/"); shots = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
PAGES = [("/", "확인", "Try"), ("/guide", "사용법", "Guide"), ("/charts", "차트", "Charts"), ("/about", "소개", "About"), ("/support", "지원", "Support"), ("/privacy", "개인정보", "Privacy")]
# 로고, 언어 단추, 메뉴 여섯 개의 자리와 글자. 페이지마다 하나라도 다르면 안 된다.
FRAME = "() => JSON.stringify([...document.querySelectorAll('.top a, .top b, .top img, .top button, nav a, nav a svg')].map(e => { const r = e.getBoundingClientRect(); return [e.tagName, e.innerText ?? '', Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }))"
bad = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((344, 882), (390, 844), (844, 390), (884, 1104), (1440, 900)):
        for lang in ("ko", "en"):
            g = b.new_page(viewport={"width": w, "height": h}, locale="ko-KR" if lang == "ko" else "en-US"); g.on("pageerror", lambda e: bad.append(f"{w} 오류 {e}")); g.goto(url + "/"); g.wait_for_selector("nav a"); first = title = None
            for path, ko, en in PAGES:
                name = ko if lang == "ko" else en; at = f"{w} {lang} {path}"
                g.locator(f"nav a[href='{path}']").click(); g.wait_for_timeout(350 if path in ("/", "/charts") else 120)
                look = g.evaluate(FRAME); first = first or look
                if look != first: bad.append(f"{at} 머리나 메뉴가 다름")
                head = g.evaluate("() => { const e = document.querySelector('main h1'), r = e.getBoundingClientRect(), l = document.querySelector('main .lead').getBoundingClientRect(), n = document.querySelector('main .lead').nextElementSibling ?? document.querySelector('.shots'); return [Math.round(r.left), Math.round(r.top), getComputedStyle(e).fontSize, Math.round(l.left)]; }"); title = title or head
                if head != title: bad.append(f"{at} 제목 자리 {head} {title}")
                if g.evaluate("document.querySelector('main').getBoundingClientRect().bottom < innerHeight"): bad.append(f"{at} 바탕이 끊김")
                if g.locator("nav a").count() != 6 or not g.locator(".top img").is_visible() or g.locator(".top").inner_text().replace("\n", " ").strip() not in ("SIGNALBOARD English", "SIGNALBOARD 한국어"): bad.append(f"{at} 머리 {g.locator('.top').inner_text()}")
                if g.locator("nav [aria-current=page]").count() != 1 or not g.locator("nav [aria-current=page]").inner_text().startswith(name): bad.append(f"{at} 지금 메뉴 표시")
                if g.evaluate("scrollY") or g.evaluate("document.documentElement.scrollWidth > innerWidth"): bad.append(f"{at} 넘침")
                x = g.evaluate("[...document.querySelectorAll('nav a')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height < 40).length")
                if x: bad.append(f"{at} 메뉴 글자 잘림 {x}")
                x = g.evaluate("[...document.querySelectorAll('.slide')].filter(e => e.offsetHeight !== e.clientHeight).length")
                if x: bad.append(f"{at} 스크롤 막대가 보임")
                text = g.inner_text("main") if path != "/charts" else g.inner_text("main")[:900]
                if len(text) < 150 or (lang == "en" and path not in ("/", "/guide") and any("가" <= c <= "힣" for c in text)): bad.append(f"{at} 글 {text[:50]}")
                g.evaluate("document.querySelectorAll('img').forEach(i => i.loading = 'eager')"); g.wait_for_timeout(60)
                if not g.evaluate("[...document.images].every(i => i.complete && i.naturalWidth)"): bad.append(f"{at} 그림")
                if shots: g.screenshot(path=shots / f"{w}_{lang}_{path.strip('/') or 'try'}.png")
            # 갈래 줄은 막대 없이 옆으로 밀린다
            g.locator("nav a[href='/charts']").click(); g.wait_for_selector(".one"); s = g.locator(".find .slide"); r = s.bounding_box()
            if s.evaluate("e => e.scrollWidth > e.clientWidth + 2"):
                if " r" not in s.get_attribute("class"): bad.append(f"{w} 더 있다는 표시")
                g.mouse.move(r["x"] + r["width"] - 30, r["y"] + 20); g.mouse.down(); g.mouse.move(r["x"] + 40, r["y"] + 20, steps=6); g.mouse.up(); g.wait_for_timeout(80)
                if s.evaluate("e => e.scrollLeft < Math.min(100, e.scrollWidth - e.clientWidth - 2)") or g.locator("[data-g=all]").get_attribute("aria-pressed") != "true": bad.append(f"{w} 밀기")
            # 언어를 바꿔도 메뉴가 그대로 있고, 새로고침해도 남는다
            g.click("#turn"); g.wait_for_timeout(100); g.reload(); g.wait_for_selector("nav a")
            if g.locator("nav a").first.inner_text() != ("Try" if lang == "ko" else "확인"): bad.append(f"{w} 언어가 남지 않음")
            g.close()
    # 분위기: 모든 페이지가 같은 상자, 같은 작은 제목, 같은 단추 색을 쓰고, 어두운 화면에서 혼자 하얀 곳이 없어야 한다
    STYLE = """() => { const c = (e, k) => getComputedStyle(e)[k], one = (a, k) => [...new Set(a.map(e => c(e, k)))], q = s => [...document.querySelectorAll('main ' + s)].filter(e => e.offsetHeight && !e.closest('.sbd'));
      return { boxes: q('.card, .stage').length + document.querySelectorAll('main .one').length, corner: one(q('.card, .stage'), 'borderRadius'), line: one(q('.card'), 'borderColor'), h2: one(q('h2'), 'fontSize'), pick: one(q('[aria-pressed=true], [aria-current=step], .pri'), 'backgroundColor') }; }"""
    BRIGHT = "() => [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(), m = getComputedStyle(e).backgroundColor.match(/[\\d.]+/g).map(Number); return !e.closest('.four') && r.width * r.height > 20000 && (m[3] ?? 1) > .5 && m[0] + m[1] + m[2] > 600; }).map(e => e.className || e.tagName).slice(0, 3)"
    for scheme in ("light", "dark"):
        g = b.new_page(viewport={"width": 1200, "height": 900}, locale="ko-KR", color_scheme=scheme); same = {}
        for path, ko, _ in PAGES:
            g.goto(url + path); g.wait_for_selector("main h1"); g.wait_for_timeout(700); x = g.evaluate(STYLE)
            if not x.pop("boxes"): bad.append(f"{scheme} {ko} 상자가 없음")
            for k, v in x.items():
                if len(v) > 1 or (v and same.setdefault(k, v[0]) != v[0]): bad.append(f"{scheme} {ko} {k}가 다름 {v} {same.get(k)}")
            if scheme == "dark":
                y = g.evaluate(BRIGHT) + (next(f for f in g.frames if "host" in f.url).evaluate("[...document.querySelectorAll('.sbd:not(.dark)')].map(() => '차트')") if path == "/" else [])
                if y: bad.append(f"어두운 화면 {ko}에 밝은 곳 {y}")
                if shots and path == "/guide":
                    for i in range(6): g.screenshot(path=shots / f"guide_{i + 1}.png"); g.click("#gx"); g.wait_for_timeout(150)
        g.close()
    # PC에서 스크롤 막대가 있든 없든 제목과 상자의 왼쪽, 오른쪽 끝이 모든 페이지에서 같아야 한다
    pc = p.chromium.launch(ignore_default_args=["--hide-scrollbars"])
    for w in (1280, 1440, 1700, 1920):
        g = pc.new_page(viewport={"width": w, "height": 900}, locale="ko-KR"); edge = None
        for path, ko, _ in PAGES:
            g.goto(url + path); g.wait_for_selector("main h1"); g.wait_for_timeout(500)
            x = g.evaluate("() => { const h = document.querySelector('main h1').getBoundingClientRect().left, a = [...document.querySelectorAll('main .stage, main .guide, main .boxes, main .grid112')][0].getBoundingClientRect(); return [h, a.left, a.right].map(Math.round); }"); edge = edge or x
            if x != edge: bad.append(f"PC {w} {ko} 폭이나 자리 {x} {edge}")
            if path == "/charts":
                f = g.locator(".find").bounding_box()
                if [round(f["x"]), round(f["x"] + f["width"])] != edge[1:]: bad.append(f"PC {w} 가로줄이 튀어나옴")
                if w >= 1700 and g.locator(".find .slide").evaluate("e => e.scrollWidth > e.clientWidth"): bad.append(f"PC {w} 갈래 단추 잘림")
            if shots and w == 1700: g.screenshot(path=shots / f"wide_{path.strip('/') or 'try'}.png")
        g.close()
    pc.close()
    g = b.new_page(locale="ko-KR")
    for old, new in (("/gallery.html", "/charts"), ("/about.html", "/about"), ("/support.html", "/support"), ("/privacy.html?lang=en", "/privacy"), ("/#install", "/guide"), ("/index.html", "/")):
        g.goto(url + old); g.wait_for_selector("nav a"); now = g.evaluate("location.pathname")
        if now != new or g.locator("nav [aria-current=page]").get_attribute("href") != new: bad.append(f"옛 주소 {old} -> {now}")
    b.close()
print("\n".join(bad[:40]) or "페이지 PASS: 6개 × 두 언어 × 화면 5가지, 머리와 메뉴 같음"); sys.exit(bool(bad))

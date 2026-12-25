"""확인용 페이지에서 설치 파일의 코드를 실제로 돌려 본다. 사용: python3 web/test/check.py [주소] [사진 폴더]"""
import sys, threading, functools, http.server, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).parents[1] / "public"
url = sys.argv[1] if len(sys.argv) > 1 else None
shots = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
if not url:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_port}/"
fails = []
def ok(name, cond, more=""):
    print("PASS" if cond else "FAIL", name, more)
    if not cond: fails.append(name)

LAYOUT = """() => { const o = [], r = document.querySelector('.sbd'); if (!r) return ['no visual'];
 if (r.scrollWidth > r.clientWidth + 1) o.push('wide ' + r.scrollWidth + '>' + r.clientWidth);
 r.querySelectorAll('h3,h4,dt,dd,.btn,.cols b,.cols small').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) o.push('clip:' + e.textContent.slice(0, 20)); });
 const s = r.querySelector('svg'); if (s) { const g = s.getBoundingClientRect(), t = [...s.querySelectorAll('text')].map(e => [e.textContent, e.getBoundingClientRect()]);
  t.forEach(([x, a], i) => { if (a.left < g.left - 1 || a.right > g.right + 1 || a.bottom > g.bottom + 1) o.push('out:' + x); for (let j = i + 1; j < t.length; j++) { const b = t[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) o.push('hit:' + x + '/' + t[j][0]); } }); }
 return o; }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((360, 780), (390, 844), (884, 1104), (1440, 900)):
        pg = b.new_page(viewport={"width": w, "height": h}, locale="ko-KR"); errs = []; out = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and "pretendard" not in m.text and "ERR_" not in m.text and errs.append(m.text))
        pg.on("request", lambda r: out.append(r.url) if not r.url.startswith((url, "data:", "blob:")) and "jsdelivr" not in r.url else None)
        pg.goto(url); f = pg.frame_locator("#frame"); fr = lambda: next(x for x in pg.frames if "host" in x.url)
        f.locator(".sbd[data-status=ready]").wait_for()
        def look(name):
            pg.wait_for_timeout(120); bad = fr().evaluate(LAYOUT); page = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
            ok(f"{w} {name}", not bad and page <= 0 and not errs, f"{bad[:3]} {page if page > 0 else ''} {errs[:2]}")
        def chip(i): pg.locator(f"#samples [data-id={i}]").click()
        look("정상")
        ok(f"{w} 79개 받음", "79개" in f.locator("h3").inner_text() and "720 ms" in f.locator(".facts").inner_text())
        ok(f"{w} 기준 넘은 수 표시", "13개" in f.locator(".hot").inner_text(), f.locator(".hot").inner_text())
        if shots: pg.screenshot(path=shots / f"s1_{w}.png", full_page=True)
        for i, st in (("nobase", "ready"), ("messy", "ready"), ("big", "ready"), ("few", "few"), ("year", "bad-time"), ("empty", "empty")):
            chip(i); f.locator(f".sbd[data-status={st}]").wait_for(); look(i)
            if i == "messy": ok(f"{w} 정리한 내용 안내", f.locator(".why li").count() == 3)
            if i == "nobase": ok(f"{w} 기준 안내, 기준선 없음", f.locator(".warnbox").count() == 1 and f.locator("svg .baseline").count() == 0)
            if shots and i in ("messy", "big", "year"): pg.locator("#frame").screenshot(path=shots / f"s1_{w}_{i}.png")
        chip("nobase"); pg.select_option("#mode", "number"); look("숫자 기준"); ok(f"{w} 숫자 기준선", f.locator("svg .baseline").count() == 1 and f.locator(".warnbox").count() == 0)
        pg.select_option("#mode", "field"); chip("ok")
        for th in ("dark", "contrast", "light"): 
            pg.select_option("#theme", th); look(th)
            if shots and th != "light": pg.locator("#frame").screenshot(path=shots / f"s1_{w}_{th}.png")
        pg.select_option("#lang", "en"); look("영어"); ok(f"{w} 영어", "Received" in f.locator("h3").inner_text()); pg.select_option("#lang", "auto")
        f.locator("summary").click(); look("표 펼침"); ok(f"{w} 표 79줄", f.locator("tbody tr").count() == 79)
        f.locator(".btn.pri").click(); pg.wait_for_timeout(200)
        ok(f"{w} 복사 안내", f.locator(".btn.pri").inner_text() == "복사했어요" and f.locator(".hero textarea").count() == 0); look("복사 뒤")
        pg.fill("#text", ""); pg.locator("#text").press("Control+v"); pg.wait_for_timeout(150); got = pg.input_value("#text").strip().split("\n")
        ok(f"{w} 복사한 표 붙여넣기", len(got) == 80 and got[0].split("\t") == ["측정시각", "처리시간(ms)", "기준(ms)"] and got[1] == "09:00\t368\t420", str(got[:2])); look("다시 붙여넣기")
        f.locator(".plot").focus(); pg.keyboard.press("ArrowRight"); ok(f"{w} 키보드로 값 보기", "09:00" in f.locator(".tip").inner_text(), repr(f.locator(".tip").inner_text()))
        for s in ("390", "840", "1200", "300"):
            pg.locator(f"#sizes [data-w='{s}']").click(); look("크기 " + s)
            if shots and s == "300": pg.locator("#frame").screenshot(path=shots / f"s1_{w}_tiny.png")
        ok(f"{w} 서식 창", "기준" in (pg.evaluate("document.body.dataset.pane") or ""), pg.evaluate("document.body.dataset.pane"))
        # 메뉴: 누른 화면만 보이고, 표시가 따라오고, 뒤로 가기와 새로고침이 된다
        now = lambda: pg.evaluate("[...document.querySelectorAll('nav .on')].map(e=>e.textContent).join() + '|' + [...document.querySelectorAll('[data-view]')].filter(e=>e.offsetHeight).map(e=>e.dataset.view).join() + '|' + scrollY")
        menu = lambda t: (pg.locator("nav a", has_text=t).click(), pg.wait_for_timeout(300))
        pg.locator("#sizes [data-w='0']").click(); pg.evaluate("scrollTo(0, 500)")
        for t, v in (("설치", "install"), ("완성 시안", "plan"), ("확인", "try"), ("설치", "install")): menu(t); ok(f"{w} 메뉴 {t}", now() == f"{t}|{v}|0", now())
        pg.go_back(); pg.wait_for_timeout(300); ok(f"{w} 뒤로 가기", now() == "확인|try|0", now()); look("돌아온 차트")
        menu("완성 시안"); pl = pg.frame_locator("#mockup iframe"); pl.locator("#sb .pick").first.wait_for(); pg.wait_for_timeout(300)
        ok(f"{w} 시안이 잘리지 않음", pg.evaluate("(f => f.contentDocument.documentElement.scrollHeight <= f.offsetHeight + 1 && f.contentDocument.documentElement.scrollWidth <= f.offsetWidth)(document.querySelector('#mockup iframe'))") and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        if shots: pg.screenshot(path=shots / f"s1_{w}_plan.png")
        pl.locator("#nav button:visible, #tabs button:visible").nth(1).click(); ok(f"{w} 시안 속 메뉴 안내", pl.locator("#say").is_visible(), pl.locator("#say").inner_text())
        if shots: pg.screenshot(path=shots / f"s1_{w}_say.png")
        pg.reload(); pg.wait_for_timeout(500); ok(f"{w} 새로고침", now() == "완성 시안|plan|0", now()); menu("설치")
        if shots: pg.screenshot(path=shots / f"s1_{w}_install.png")
        ok(f"{w} 외부 접속 없음", not out, str(out[:3])); pg.close()
    b.close()
print("실패", len(fails), fails); sys.exit(bool(fails))

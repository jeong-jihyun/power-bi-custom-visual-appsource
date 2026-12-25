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
        ok(f"{w} 구간 2개, 55분, 2.3배", f.locator("h3").inner_text() == "기준을 벗어난 구간이 2개 있어요" and "55분" in f.locator(".facts").inner_text() and "2.3배" in f.locator(".facts").inner_text(), f.locator(".facts").inner_text().replace("\n", " "))
        tab = lambda k: f.locator(f"[data-tab={k}]").click()
        ok(f"{w} 목록", [x.split("\n")[1] for x in f.locator(".pick").all_inner_texts()] == ["10:20~10:35", "14:00~14:40"], str(f.locator(".pick").all_inner_texts()))
        f.locator(".pick").first.click(); ok(f"{w} 1번을 누르면 상세와 차트가 바뀜", "455 ms (10:30)" in f.locator(".det").inner_text() and f.locator(".zone").first.get_attribute("class") == "zone on")
        pg.evaluate("y => scrollTo(0, y - 200)", f.locator("svg[data-kind]").bounding_box()["y"] + pg.evaluate("scrollY")); z = f.locator(".zone").nth(1).bounding_box(); pg.mouse.click(z["x"] + z["width"] / 2, z["y"] + 60); ok(f"{w} 차트의 2번을 눌러도 바뀜", "720 ms (14:15)" in f.locator(".det").inner_text())
        ok(f"{w} 오르는 신호", "12:00부터 35분 동안" in f.locator(".warnbox").inner_text() and f.locator("svg .up").count() == 1)
        def every(name):
            tab("ch")
            for k in ("area", "step", "bar", "dot", "range", "line"):
                f.locator(f"[data-chart={k}]").click(); look(f"{name} {k}")
                ok(f"{w} {name} {k} 그려짐", f.locator(f"svg[data-kind={k}]").count() == 1 and f.locator("svg[data-kind] path, svg[data-kind] rect").count() > 0)
                y = fr().evaluate("document.querySelector('h4').getBoundingClientRect().top"); 
                if shots and name in ("정상", "한 달치"): pg.locator("#frame").screenshot(path=shots / f"s2_{w}_{'m' if name != '정상' else 'n'}_{k}.png")
        every("정상"); tab("da"); look("데이터 탭"); ok(f"{w} 기준 넘은 수 표시", "13개" in f.locator(".red").inner_text()); tab("iv")
        if shots: pg.screenshot(path=shots / f"s1_{w}.png", full_page=True)
        for i, st in (("nobase", "ready"), ("messy", "ready"), ("month", "ready"), ("big", "ready"), ("few", "few"), ("year", "bad-time"), ("empty", "empty")):
            chip(i); f.locator(f".sbd[data-status={st}]").wait_for(); look(i)
            if i == "month": every("한 달치"); tab("iv"); look("한 달치 목록"); ok(f"{w} 평소 오르막은 알리지 않음", f.locator("svg .rise").count() == 0, str(f.locator("svg .rise").count())); print("  한 달치:", f.locator("h3").inner_text(), f.locator(".facts").inner_text().replace("\n", " "), "목록", f.locator(".pick").count())
            if i == "big": ok(f"{w} 잠깐 넘은 수 안내", "8개" in f.locator(".why").inner_text(), f.locator(".why").inner_text())
            if i == "messy": tab("da")
            if i == "messy": ok(f"{w} 정리한 내용 안내", f.locator(".why li").count() == 3); tab("iv")
            if i == "nobase": ok(f"{w} 기준 안내, 기준선 없음", f.locator(".warnbox").count() == 1 and f.locator("svg .baseline").count() == 0 and "79개" in f.locator("h3").inner_text())
            if shots and i in ("messy", "big", "year"): pg.locator("#frame").screenshot(path=shots / f"s1_{w}_{i}.png")
        chip("nobase"); pg.select_option("#mode", "number"); look("숫자 기준"); ok(f"{w} 숫자 기준선", f.locator("svg .baseline").count() == 1 and f.locator(".pick").count() == 4, str(f.locator(".pick").count()))
        pg.select_option("#mode", "field"); chip("ok")
        pg.select_option("#min", "5"); pg.wait_for_timeout(80); ok(f"{w} 5번 연속", f.locator(".pick").count() == 1 and "4개" in f.locator(".why").inner_text()); look("5번 연속"); pg.select_option("#min", "2")
        pg.select_option("#rise", ""); pg.wait_for_timeout(80); ok(f"{w} 신호 숨기기", f.locator(".warnbox").count() == 0); pg.select_option("#rise", "1")
        pg.select_option("#chart", "bar"); pg.wait_for_timeout(80); ok(f"{w} 처음 보일 차트", f.locator("svg[data-kind=bar]").count() == 1); pg.select_option("#chart", "line")
        for th in ("dark", "contrast", "light"): 
            pg.select_option("#theme", th); look(th)
            if shots and th != "light": pg.locator("#frame").screenshot(path=shots / f"s1_{w}_{th}.png")
        pg.select_option("#lang", "en"); look("영어"); ok(f"{w} 영어", "2 intervals above" in f.locator("h3").inner_text()); pg.select_option("#lang", "auto")
        f.locator("summary").click(); look("표 펼침"); ok(f"{w} 표 79줄", f.locator("tbody tr").count() == 79)
        f.locator(".btn.pri").click(); pg.wait_for_timeout(200)
        ok(f"{w} 복사 안내", f.locator(".btn.pri").inner_text() == "복사했어요" and f.locator(".hero textarea").count() == 0); look("복사 뒤")
        pg.fill("#text", ""); pg.locator("#text").press("Control+v"); pg.wait_for_timeout(150); got = pg.input_value("#text").strip()
        want = "처리시간(ms), 2026-12-25 09:00~15:30: 기준을 벗어난 구간 2개\n- 10:20~10:35 (15분): 최고 455 ms, 기준의 1.5배 (기준 310 ms)\n- 14:00~14:40 (40분): 최고 720 ms, 기준의 2.3배 (기준 310 ms)\n이상 후보예요. 장애 확정이나 원인 진단이 아니에요."
        ok(f"{w} 보고용 문장 붙여넣기", got == want, got if got != want else ""); chip("nobase"); f.locator(".btn.pri").click(); pg.wait_for_timeout(200); pg.fill("#text", ""); pg.locator("#text").press("Control+v"); pg.wait_for_timeout(150); got = pg.input_value("#text").strip().split("\n")
        ok(f"{w} 기준이 없으면 표 복사", len(got) == 80 and got[1] == "09:00\t368", str(got[:2])); look("다시 붙여넣기"); chip("ok")
        f.locator(".plot").focus(); pg.keyboard.press("ArrowRight"); ok(f"{w} 키보드로 값 보기", "09:00" in f.locator(".tip").inner_text(), repr(f.locator(".tip").inner_text()))
        for s in ("390", "840", "1200", "300"):
            pg.locator(f"#sizes [data-w='{s}']").click(); look("크기 " + s)
            if shots and s == "300": pg.locator("#frame").screenshot(path=shots / f"s1_{w}_tiny.png")
        ok(f"{w} 서식 창", "기준" in (pg.evaluate("document.body.dataset.pane") or ""), pg.evaluate("document.body.dataset.pane"))
        # 메뉴: 누른 화면만 보이고, 표시가 따라오고, 뒤로 가기와 새로고침이 된다
        now = lambda: pg.evaluate("[...document.querySelectorAll('nav .on')].map(e=>e.textContent).join() + '|' + [...document.querySelectorAll('[data-view]')].filter(e=>e.offsetHeight).map(e=>e.dataset.view).join() + '|' + scrollY")
        menu = lambda t: (pg.locator("nav a", has_text=t).click(), pg.wait_for_timeout(300))
        pg.locator("#sizes [data-w='0']").click(); pg.evaluate("scrollTo(0, 500)")
        for t, v in (("사용법", "install"), ("완성 시안", "plan"), ("확인", "try"), ("사용법", "install")): menu(t); ok(f"{w} 메뉴 {t}", now() == f"{t}|{v}|0", now())
        pg.go_back(); pg.wait_for_timeout(300); ok(f"{w} 뒤로 가기", now() == "확인|try|0", now()); look("돌아온 차트")
        menu("완성 시안"); pl = pg.frame_locator("#mockup iframe"); pl.locator("#sb .pick").first.wait_for(); pg.wait_for_timeout(300)
        ok(f"{w} 시안이 잘리지 않음", pg.evaluate("(f => f.contentDocument.documentElement.scrollHeight <= f.offsetHeight + 1 && f.contentDocument.documentElement.scrollWidth <= f.offsetWidth)(document.querySelector('#mockup iframe'))") and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        if shots: pg.screenshot(path=shots / f"s1_{w}_plan.png")
        pl.locator("#nav button:visible, #tabs button:visible").nth(1).click(); ok(f"{w} 시안 속 메뉴 안내", pl.locator("#say").is_visible(), pl.locator("#say").inner_text())
        if shots: pg.screenshot(path=shots / f"s1_{w}_say.png")
        pg.reload(); pg.wait_for_timeout(500); ok(f"{w} 새로고침", now() == "완성 시안|plan|0", now()); menu("사용법")
        if shots: pg.screenshot(path=shots / f"s1_{w}_install.png")
        for k in range(6):
            ok(f"{w} 사용법 {k + 1}단계", pg.locator(".gs:visible").count() == 1 and pg.inner_text("#gn").startswith(f"{k + 1} ") and pg.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.gs:not([hidden]) img')].every(i => i.complete && i.naturalWidth)"))
            if shots: pg.wait_for_timeout(100); pg.locator("#guide").screenshot(path=shots / f"guide_{w}_{k + 1}.png")
            if k < 5: pg.click("#gx"); pg.wait_for_timeout(120)
        ok(f"{w} 외부 접속 없음", not out, str(out[:3])); pg.close()
    b.close()
print("실패", len(fails), fails); sys.exit(bool(fails))

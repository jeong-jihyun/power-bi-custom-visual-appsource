"""판매처 등록용 로고(300x300)와 화면 사진(1366x768 PNG, 1024KB 이하)을 실제 차트로 만든다. 사용: python3 web/test/listing.py"""
import base64, functools, http.server, io, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parents[2]; PUB = ROOT / "web/public"; OUT = ROOT / "docs/등록자료"
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=PUB)); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
EN = {"측정시각": "Time", "처리시간(ms)": "Response time (ms)", "기준(ms)": "Baseline (ms)", "지점": "Store", "처리건수": "Order count", "처리 건수": "Order count", "강남": "Gangnam", "판교": "Pangyo", "부산": "Busan", "대구": "Daegu", "광주": "Gwangju"}
T = {
 "ko": [("기준을 벗어난 때를 찾아 줘요", ["몇 시부터 몇 분간, 얼마나 벗어났는지 바로 보여요", "구간을 누르면 보고서의 다른 차트도 그 시간만 보여요", "보고용 문장을 복사해 바로 붙여요"]),
        ("차트 112종을 골라 써요", ["내 데이터로 그린 작은 그림을 보고 골라요", "이름으로 찾거나 갈래로 좁혀요", "선, 열지도, 달력, 관리도, 산키까지"]),
        ("지점과 설비를 나란히 봐요", ["구분 칸에 항목을 넣으면 나뉘어요", "눌러서 숫자를 확인해요", "비율, 순위, 추이를 한 번에"]),
        ("색 테마 7종", ["색약 배려, 고대비, 흑백 인쇄 포함", "밝은 바탕과 어두운 바탕", "내 색을 직접 골라도 돼요"]),
        ("폰에서도 그대로", ["폰, 폴더블, PC에 맞춰 배치가 바뀌어요", "키보드로도 차트를 고르고 값을 읽어요", "데이터는 보고서 밖으로 나가지 않아요"])],
 "en": [("Find when it went over", ["See when each breach began, how long it lasted and how far it went", "Click an interval to filter the rest of the report", "Copy a ready-made summary for your report"]),
        ("112 charts in one visual", ["Pick from previews drawn with your data", "Search by name or narrow by group", "Lines, heatmaps, calendars, control charts, Sankey"]),
        ("Compare stores or machines", ["Add a field to Group to split the data", "Tap any mark to read its numbers", "Shares, ranks and trends side by side"]),
        ("Seven color themes", ["Color-blind friendly, high contrast and print", "Light and dark backgrounds", "Or choose your own colors"]),
        ("Works on phones too", ["Layouts for phone, foldable and PC", "Pick charts and read values by keyboard", "Your data never leaves the report"])]}
ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="{0}" height="{0}"><rect width="192" height="192" rx="{1}" fill="#005fb8"/><g fill="#fff"><rect x="42" y="106" width="27" height="44" rx="5"/><rect x="80" y="46" width="28" height="104" rx="5"/><rect x="119" y="81" width="27" height="69" rx="5"/></g><rect x="27" y="65" width="138" height="9" fill="#ffb066"/></svg>'
CSS = """*{box-sizing:border-box;margin:0}body{width:1366px;height:768px;overflow:hidden;font-family:"Pretendard Variable",Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#1b1b1b;background:radial-gradient(700px 520px at 0 0,#cfe0f5,transparent 70%),#f3f6fb;word-break:keep-all}
.w{display:grid;grid-template-columns:372px 1fr;gap:36px;height:100%;padding:0 0 0 46px}.l{align-self:center}.l .n{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:700}h1{font-size:40px;line-height:1.22;letter-spacing:-.02em;margin:22px 0 22px}.q{display:block;background:#fff;border:1px solid #d5dde8;border-radius:12px 12px 12px 3px;padding:13px 16px;margin-top:11px;font-size:18px;line-height:1.42;box-shadow:0 3px 8px rgba(20,50,90,.07)}
.r{position:relative;height:768px;overflow:hidden}.r img{position:absolute;border:1px solid #c5cfdd;border-radius:10px;box-shadow:0 14px 36px rgba(20,50,90,.2);background:#fff}"""
def b64(x): return "data:image/png;base64," + base64.b64encode(x).decode()
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={"width": 300, "height": 300})
    g.set_content(f'<body style="margin:0">{ICON.format(300, 0)}</body>'); g.screenshot(path=OUT / "logo-300.png")
    for lang in ("ko", "en"):
        g = b.new_page(viewport={"width": 1366, "height": 1500}, device_scale_factor=1.5, locale="ko-KR" if lang == "ko" else "en-US"); g.goto(url); f = g.frame_locator("#frame"); f.locator(".sbd").wait_for(); g.add_style_tag(content=".top,nav{display:none!important}.shell{display:block!important}")
        def use(id, w):
            g.click(f"#samples [data-id={id}]"); g.click(f"#sizes [data-w='{w}']")
            if lang == "en":
                s = g.input_value("#text")
                for a, c in EN.items(): s = s.replace(a, c)
                g.fill("#text", s)
            g.wait_for_timeout(350)
        def pick(group, id): f.locator("[data-tab=ch]").click(); f.locator(f"[data-group={group}]").click(); f.locator(f"[data-chart={id}]").click(); g.wait_for_timeout(250)
        def look(theme, back): f.locator("[data-tab=co]").click(); f.locator(f"[data-back={back}]").click(); f.locator(f"[data-theme={theme}]").click(); g.wait_for_timeout(200)
        def shot(sel=".sbd"): f.locator("body").evaluate("(b, on) => { const s = document.getElementById('cut') ?? b.appendChild(Object.assign(document.createElement('style'), { id: 'cut' })); s.textContent = on ? '.pre details,.pre .warnbox,.pre .plot~*,.pre .key~.desc{display:none!important}' : ''; }", sel == ".pre"); g.mouse.move(2, 2); f.locator(".sbd").evaluate("() => document.activeElement?.blur()"); g.wait_for_timeout(200); return b64(f.locator(sel).first.screenshot())
        S = []
        use("ok", 1200); S.append([(shot(), "left:0;top:56px;width:884px")])
        pick("all", "area"); S.append([(shot(), "left:0;top:56px;width:884px")])
        use("shops", 390); pick("cmp", "stacked"); one = shot(".pre"); pick("cmp", "treemap"); two = shot(".pre"); pick("cmp", "bump"); three = shot(".pre"); pick("cmp", "glines"); four = shot(".pre")
        S.append([(x, f"left:{l}px;top:{t}px;width:362px;height:auto;max-height:358px;object-fit:cover;object-position:top") for x, l, t in ((one, 40, 14), (two, 456, 14), (four, 40, 396), (three, 456, 396))])
        use("ok", 390); T4 = []
        for th, back, ch, gr, l, t in (("base", "light", "line", "time", 40, 14), ("lav", "dark", "area", "time", 456, 14), ("cvd", "light", "bar", "time", 40, 396), ("contrast", "dark", "line", "time", 456, 396)):
            pick(gr, ch)
            ids = f.locator("[data-tab=co]"); ids.click(); names = f.locator("[data-theme]").evaluate_all("a => a.map(e => e.dataset.theme)"); th = th if th in names else names[{"cvd": 4, "contrast": 5}.get(th, 1)]
            look(th, back); T4.append((shot(".pre"), f"left:{l}px;top:{t}px;width:362px;height:auto;max-height:358px;object-fit:cover;object-position:top"))
        S.append(T4)
        look("base", "light"); f.locator("[data-tab=iv]").click(); pick("time", "line"); f.locator("[data-tab=iv]").click(); phone = shot(); use("month", 840); pick("cycle", "heat"); look("base", "dark"); f.locator("[data-tab=iv]").click(); fold = shot()
        S.append([(fold, "left:336px;top:56px;width:560px"), (phone, "left:0;top:56px;width:308px")])
        pg = b.new_page(viewport={"width": 1366, "height": 768})
        for i, ((title, notes), pics) in enumerate(zip(T[lang], S), 1):
            pg.set_content(f"<style>{CSS}</style><div class=w><div class=l><div class=n>{ICON.format(34, 40)}SIGNALBOARD</div><h1>{title}</h1>{''.join(f'<span class=q>{n}</span>' for n in notes)}</div><div class=r>{''.join(f'<img src={s} style={chr(34)}{st}{chr(34)}>' for s, st in pics)}</div></div>"); pg.wait_for_timeout(200)
            path = OUT / lang / f"{i}.png"; raw = pg.screenshot(); im = Image.open(io.BytesIO(raw)).convert("RGB"); im.save(path, optimize=True)
            if path.stat().st_size > 1024 * 1024: im.quantize(256).save(path, optimize=True)
            assert im.size == (1366, 768) and path.stat().st_size <= 1024 * 1024, path
            im.save(PUB / "img" / f"{lang}-{i}.webp", quality=84)
        print(lang, [round((OUT / lang / f"{i}.png").stat().st_size / 1024) for i in range(1, 6)])
    b.close()

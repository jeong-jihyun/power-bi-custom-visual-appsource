"""차트 112종 페이지 시험: 모든 차트를 크게 열어 글자 겹침과 잘림을 찾는다. 사용: python3 web/test/gallery.py [주소]"""
import http.server, functools, pathlib, sys, threading
from playwright.sync_api import sync_playwright
from serve import serve

CHECK = '''()=>{const s=document.querySelector('#big svg'),g=s.getBoundingClientRect(),t=[...s.querySelectorAll('text')].map(e=>[e.textContent,e.getBoundingClientRect()]),o=[];if(!s.querySelector('path,rect,circle,line,polyline,polygon,.big'))o.push('빈 그림');t.forEach(([x,a],i)=>{if(a.left<g.left-1||a.right>g.right+1||a.top<g.top-1||a.bottom>g.bottom+1)o.push('잘림:'+x);for(let j=i+1;j<t.length;j++){const b=t[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)o.push('겹침:'+x+'/'+t[j][0])}});return o}'''
base = sys.argv[1] if len(sys.argv) > 1 else ""
if not base:
    base = serve().rstrip("/")
bad = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((360, 780), (390, 844), (884, 1104), (1440, 900)):
        g = b.new_page(viewport={"width": w, "height": h}, locale="ko-KR"); g.on("pageerror", lambda e: bad.append(f"{w} 오류 {e}"))
        g.goto(base + "/charts"); g.wait_for_selector(".one")
        if g.locator(".one").count() != 112 or g.evaluate("document.documentElement.scrollWidth>innerWidth"): bad.append(f"{w} 목록")
        g.locator(".open").first.click()
        for _ in range(112):
            x = g.evaluate(CHECK)
            if x: bad.append(f"{w} {g.inner_text('#name')} {x[:3]}")
            if g.evaluate("document.querySelector('#dlg').scrollWidth > document.querySelector('#dlg').clientWidth + 1"): bad.append(f"{w} {g.inner_text('#name')} 창 넘침")
            g.click("#next")
        g.click("#mark"); g.click("#close"); g.reload(); g.wait_for_selector(".one")
        if g.locator("[data-g=star]").inner_text() != "별표 1": bad.append(f"{w} 별표가 남지 않음 {g.locator('[data-g=star]').inner_text()}")
        g.fill("#q", "산키"); g.locator(".open").first.click(); g.click("#use"); f = g.frame_locator("#frame"); f.locator(".pre svg[data-kind=sankey]").wait_for()
        if g.input_value("#chart") != "sankey" or not g.url.endswith("/"): bad.append(f"{w} 확인에서 써 보기")
        g.close()
    b.close()
print("\n".join(bad) or "갤러리 PASS: 112종 × 폭 4가지"); sys.exit(bool(bad))

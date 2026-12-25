"""시험용으로 만든 사이트(web/dist)를 연다. 먼저 web에서 npm run build를 한다."""
import functools, http.server, pathlib, threading
DIST = pathlib.Path(__file__).parents[1] / "dist"
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        at = super().translate_path(path)
        return at if pathlib.Path(at).exists() else str(DIST / "index.html")  # Vercel처럼 모르는 주소는 첫 페이지 파일로
def serve() -> str:
    if not (DIST / "index.html").exists(): raise SystemExit("web에서 npm run build를 먼저 해 주세요")
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=DIST))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_port}/"

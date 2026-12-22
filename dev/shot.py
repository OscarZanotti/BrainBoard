"""Screenshot di una pagina della repo a misura di telefono.
Uso: python3 dev/shot.py <percorso-relativo-con-query> <out.png> [larghezza altezza] [attesa_ms] ["js prima dello scatto"]
Esempio: python3 dev/shot.py "dev/gioco.html?game=torri&difficulty=hard" /tmp/torri.png 390 844 1200
Serve la root della repo su una porta libera, stampa gli errori di console."""
import sys, threading, http.server, socketserver, functools, socket, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 390
H = int(sys.argv[4]) if len(sys.argv) > 4 else 844
wait = int(sys.argv[5]) if len(sys.argv) > 5 else 1200
js = sys.argv[6] if len(sys.argv) > 6 else None
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
srv = socketserver.TCPServer(("127.0.0.1", port), functools.partial(Q, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs = []
    pg.on("console", lambda m: m.type in ("error", "warning") and errs.append(f"{m.type}: {m.text}"))
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.goto(f"http://127.0.0.1:{port}/{path.lstrip('/')}")
    pg.wait_for_timeout(wait)
    if js:
        r = pg.evaluate(js); pg.wait_for_timeout(900)
        if r is not None: print("js:", r)
    pg.screenshot(path=out)
    b.close()
srv.shutdown()
print("\n".join(errs) or "nessun errore di console")

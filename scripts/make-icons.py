"""Icone dell'app dalla geometria del cervello della lavagna (ui/shell-brain.js), disegnate a gesso in Chromium.
  python3 scripts/make-icons.py      → icon-home-180/192/512.png, icon-mask-512.png, icon.svg"""
import base64, functools, io, http.server, os, socketserver, threading
from PIL import Image
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=root)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r"""async ([S, scale, rounded]) => {
  const { geometry } = await import('/ui/shell-brain.js'), g = geometry(), C = { logica: '#6fb0ea', numeri: '#f2c14e', visuale: '#5fcf9f', memoria: '#b391ec', parole: '#f08fa9' };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  const bg = x.createRadialGradient(400, 300, 60, 512, 512, 760); bg.addColorStop(0, '#2f594f'); bg.addColorStop(1, '#16302b'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 1024);
  // aloni del cancellino
  x.lineCap = 'round'; for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(230,240,228,${.018 + rnd() * .02})`; x.lineWidth = 60 + rnd() * 70; x.beginPath(); const y = rnd() * 1024; x.moveTo(-50, y); x.quadraticCurveTo(512, y - 160 + rnd() * 120, 1080, y - 90); x.stroke(); }
  const k = 1024 * scale / 352, tx = p => 512 + (p[0] - 202) * k, ty = p => 512 + (p[1] - 131) * k;
  const path = (pts, close) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(tx(p), ty(p)) : x.moveTo(tx(p), ty(p))); if (close) x.closePath(); };
  // tronco e cervelletto, dietro
  const cream = '#f6efdc'; x.lineJoin = 'round';
  const cer = []; for (let a = 0; a < 6.3; a += .1) cer.push([306 + 44 * Math.cos(a), 218 + 25 * Math.sin(a)]);
  path(cer, true); x.fillStyle = '#21453d'; x.fill(); x.strokeStyle = cream; x.lineWidth = 6.4 * k; x.stroke();
  for (const [id, poly] of Object.entries(g.regions)) { path(poly, true); x.fillStyle = C[id]; x.fill();
    x.save(); x.clip(); x.lineWidth = 2.1 * k; x.strokeStyle = 'rgba(20,45,40,.17)'; for (let d = -400; d < 800; d += 8.5) { x.beginPath(); x.moveTo(tx([d, 300]), ty([d, 300])); x.lineTo(tx([d + 170, -20]), ty([d + 170, -20])); x.stroke(); } x.restore(); }
  x.strokeStyle = cream; x.lineWidth = 6 * k; for (const l of [g.central, g.sylv, g.po, g.broca]) { path(l); x.stroke(); }
  x.lineWidth = 9 * k; path(g.O0, true); x.stroke();
  // grana: il gesso lascia scoperta un po' di ardesia
  const im = x.getImageData(0, 0, 1024, 1024), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const lum = d[i] + d[i + 1] + d[i + 2], r = rnd(); const a = lum > 330 ? (r < .10 ? .34 : r * .10) : 0; if (a) { d[i] += (28 - d[i]) * a; d[i + 1] += (62 - d[i + 1]) * a; d[i + 2] += (54 - d[i + 2]) * a; } }
  x.putImageData(im, 0, 0);
  const o = document.createElement('canvas'); o.width = o.height = S; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high';
  if (rounded) { y.beginPath(); y.roundRect(0, 0, S, S, S * .22); y.clip(); }
  y.drawImage(c, 0, 0, S, S); return o.toDataURL('image/png').split(',')[1];
}"""
SVG = r"""async () => { const { geometry } = await import('/ui/shell-brain.js'), g = geometry(), C = { logica: '#6fb0ea', numeri: '#f2c14e', visuale: '#5fcf9f', memoria: '#b391ec', parole: '#f08fa9' };
  const k = 1.18, p = (pts, z) => 'M' + pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map(q => (256 + (q[0] - 202) * k).toFixed(0) + ' ' + (256 + (q[1] - 131) * k).toFixed(0)).join('L') + (z ? 'Z' : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><title>BrainBoard</title><rect width="512" height="512" rx="112" fill="#1d3b35"/><g stroke="#f6efdc" stroke-linejoin="round" stroke-linecap="round" stroke-width="9"><ellipse cx="379" cy="359" rx="52" ry="30" fill="#21453d"/>${Object.entries(g.regions).map(([id, r]) => `<path fill="${C[id]}" d="${p(r, true)}"/>`).join('')}<path fill="none" stroke-width="13" d="${p(g.O0, true)}"/></g></svg>\n`; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome')); pg = b.new_page(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/icon.svg')
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/legal/privacy-it.html')
    # iPhone arrotonda da solo e vuole l'icona piena; Android ritaglia la «maskable» (disegno nell'80% centrale)
    for name, args in {'icon-home-180': [180, .80, False], 'icon-home-192': [192, .82, True], 'icon-home-512': [512, .82, True], 'icon-mask-512': [512, .66, False]}.items():
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate(JS, args)))).convert('RGBA')
        im.quantize(160, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{root}/{name}.png') # palette: un quarto del peso
    open(f'{root}/icon.svg', 'w').write(pg.evaluate(SVG)); b.close()

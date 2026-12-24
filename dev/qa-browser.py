"""QA nel browser (non pubblicato): vince davvero la sfida di ogni gioco con tocchi reali, a 390×844 e 360×640,
con l'account sul Worker locale (dev/local-api.mjs: D1 finto + Google finto). Salva screenshot in OUT.

  node --experimental-sqlite dev/local-api.mjs 8788 &
  python3 dev/qa-browser.py http://localhost:8788 /tmp/qa
"""
import sys, os, json, time
from playwright.sync_api import sync_playwright

BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
os.makedirs(OUT, exist_ok=True)
IDS = ['torri', 'orbita', 'sentiero', 'nonogram', 'sudoku', 'circuito', 'bilancia', 'mosaico', 'somma', 'serie', 'frazioni',
       'eco', 'duo', 'lampo', 'anagrammi', 'lessico', 'alfabeto', 'corone', 'eclissi', 'riquadri', 'scala', 'filo']
errors, report = [], []
TAP_MS = 150

# Le «ricette» di vittoria, calcolate nella pagina dal generatore vero con il seed della sfida (come tests/gameplay-five-levels.mjs).
PLAN_JS = r"""async ([id, date]) => {
  const seedFrom = t => { let n = 2166136261; for (const c of t) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };
  const m = await import('./games/' + id + '.js');
  const P = (m.generatePuzzle || m.createPuzzle)(seedFrom(date + '|' + id), (await import('./scoring.js')).dailyDifficulty(id, date));
  const a = [], c = (s, i = 0) => a.push({ s, i }), w = ms => a.push({ wait: ms });
  switch (id) {
    case 'torri': for (const i of P.solution) c('.torri-cell', i); break;
    case 'orbita': for (let i = 0; i < P.solution.length; i++) if (!P.givens[i]) { c('.orbita-select', P.solution[i] - 1); c('.orbita-cell', i); } break;
    case 'sentiero': for (const i of P.solution.slice(1)) c('.sp-cell', i); break;
    case 'nonogram': for (const [i, v] of P.solution.flat().entries()) if (v) c('.ng-cell', i); break;
    case 'sudoku': for (const [i, v] of P.solution.flat().entries()) if (!P.givens.flat()[i]) { c('.sd-cell', i); c('.sd-key', v - 1); } break;
    case 'circuito': for (let i = 0; i < P.solution.length; i++) { let k = P.initial[i]; while (k !== P.solution[i]) { k = m.rotate(k); c('.circ-cell', i); } } break;
    case 'bilancia': { const order = P.solution.map((_, i) => i).sort((x, y) => P.solution[y] - P.solution[x]);
      order.forEach((v, i) => { c('.scale-token', v); c('.scale-place', i === 0 ? 0 : 2 * i - 1); }); a.push({ text: 'Verifica' }); break; }
    case 'mosaico': { w(6800); let t = P.initial.slice();
      for (let i = 0; i < t.length; i++) if (t[i] !== P.target[i]) { let j = t.indexOf(P.target[i], i + 1); if (j < 0) j = t.indexOf(P.target[i]); c('.mos-button', i); c('.mos-button', j); t = m.swapTiles(t, i, j); } break; }
    case 'somma': for (const r of P.rounds) { for (const i of r.solution) c('.smp-tile', i); w(700); } break;
    case 'serie': for (const r of P.rounds) { c('.srp-choice', r.choices.indexOf(r.answer)); w(700); } break;
    case 'frazioni': for (const r of P.rounds) { c('.frp-choice', r.solution); w(700); } break;
    case 'eco': for (const r of P) { c('.ecp-ctl'); w(4300); for (const i of r) c('.ecp-cell', i); w(900); } break;
    case 'duo': P.forEach((_, i) => { const j = P.findIndex((_, j) => m.isPair(P, i, j)); if (j > i) { c('.duo-tile', i); c('.duo-tile', j); w(150); } }); break;
    case 'lampo': for (const r of P) { c('.lampo-cell', r.target); w(600); } break;
    case 'anagrammi': P.rounds.forEach((r, ri) => { const used = new Set(); for (const ch of r.answer) { const i = r.letters.findIndex((v, i) => v === ch && !used.has(i)); used.add(i); c('.ana-tile', i); } if (ri < P.rounds.length - 1) { c('.ana-check'); w(500); } }); break;
    case 'lessico': P.rounds.forEach((r, ri) => { c('.lex-option', r.options.indexOf(r.answer)); if (ri < P.rounds.length - 1) { c('.lex-next'); w(300); } }); break;
    case 'corone': for (const i of P.solution) { c('.cr-cell', i); c('.cr-cell', i); } break;
    case 'eclissi': P.solution.forEach((v, i) => { if (!P.givens[i]) for (let k = 0; k < v; k++) c('.ec-cell', i); }); break;
    case 'riquadri': for (const q of P.solution) { c('.rq-cell', q.r * P.size + q.c); c('.rq-cell', (q.r + q.h - 1) * P.size + q.c + q.w - 1); } break;
    case 'scala': for (const r of P.rungs) { c('.sc-tile', r.at); c('.sc-key', r.keys.indexOf(r.letter)); w(150); } break;
    case 'filo': P.rounds.forEach((r, ri) => { c('.fl-option', r.options.indexOf(r.answer)); if (ri < P.rounds.length - 1) c('.fl-more'); }); break;
    case 'alfabeto': P.rounds.forEach((r, ri) => { r.answer.forEach((x, i) => { c('.alf-option', r.options.indexOf(x)); c('.alf-slot', i); }); if (ri < P.rounds.length - 1) { c('.alf-next', 1); w(300); } }); break;
  }
  return a;
}"""

def shot(pg, name):
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/{name}.png")

def check_layout(pg, label, playing=False):
    m = pg.evaluate("""() => { const a = document.querySelector('#app'); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      appOver: a ? a.scrollHeight - a.clientHeight : 0, small: [...document.querySelectorAll('#app button:not([disabled])')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height && Math.min(r.width, r.height) < 24; }).length } }""")
    if m['sw'] > m['cw'] + 1: errors.append(f"{label}: horizontal scroll {m['sw']}>{m['cw']}")
    if playing and m['appOver'] > 2: errors.append(f"{label}: play page scrolls by {m['appOver']}px")
    return m

def win(pg, gid, date, tag):
    pg.goto(f"{BASE}/#play/{gid}/daily/normal/{date}"); pg.wait_for_timeout(900)
    if '#result/' in pg.url: report.append(f"{tag} {gid}: already played"); return
    plan = pg.evaluate(PLAN_JS, [gid, date])
    check_layout(pg, f"{tag} {gid}", playing=True)
    shot(pg, f"{tag}-{gid}-play")
    t0 = time.time()
    for step in plan:
        if '#result/' in pg.url: break
        if 'wait' in step: pg.wait_for_timeout(step['wait']); continue
        if 'text' in step: pg.locator('#game-mount button', has_text=step['text']).first.click(); continue
        pg.locator('#game-mount ' + step['s']).nth(step['i']).click(timeout=8000)
        pg.wait_for_timeout(TAP_MS)  # ritmo «umano»: il server scarta i tempi sotto il minimo plausibile
    pg.wait_for_function("location.hash.startsWith('#result/')", timeout=15000)
    pg.wait_for_timeout(700)
    r = pg.evaluate("""(g) => { const all = JSON.parse(localStorage.getItem('brainboard:results:v1') || '[]'); return all.filter(x => x.gameId === g && x.mode === 'daily').pop(); }""", gid)
    assert r and r['errors'] == 0 and r['rulesVersion'] == 2, (gid, r)
    txt = pg.locator('#app').inner_text()
    if 'undefined' in txt or 'NaN' in txt: errors.append(f"{tag} {gid}: result page shows undefined/NaN")
    report.append(f"{tag} {gid}: won in {r['time']:.1f}s, {r['moves']} moves, 0 errors, accuracy {r['accuracy']}, {len(plan)} taps ({time.time()-t0:.0f}s)")
    if gid in ('torri', 'bilancia', 'alfabeto'): shot(pg, f"{tag}-{gid}-result")

def sql(pg, q):
    return pg.evaluate("q => fetch('/__dev/sql?q=' + encodeURIComponent(q)).then(r => r.json())", q)

import atexit
atexit.register(lambda: print('\n'.join(report)))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    def ctx(w, h):
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id="Europe/Rome", locale="it-IT", service_workers="block")
        pg = c.new_page()
        pg.on("console", lambda m: m.type == "error" and errors.append(f"console {w}x{h}: {m.text}"))
        pg.on("pageerror", lambda e: errors.append(f"pageerror {w}x{h}: {e}"))
        return c, pg

    # ---- 390×844: ospite gioca 8 sfide, poi accede, accetta le partite da ospite, gioca le altre 9 con l'account ----
    c, pg = ctx(390, 844)
    pg.goto(BASE + "/"); pg.wait_for_timeout(2500)
    today = pg.evaluate("() => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'); }")
    shot(pg, "390-home-empty")
    for gid in IDS[:8]: win(pg, gid, today, "390")
    pg.goto(BASE + "/#profile"); pg.wait_for_timeout(1500); shot(pg, "390-profile-guest")
    pg.locator('[data-account="login"]').click(); pg.wait_for_url("**/#account-new", timeout=10000); pg.wait_for_timeout(1200)
    shot(pg, "390-account-new")
    pg.locator('[data-check="age"]').click(); pg.locator('[data-check="terms"]').click()
    pg.fill('#signup-name', 'oscar_test'); pg.locator('#signup-form button[type="submit"]').click()
    pg.wait_for_url("**/#profile", timeout=10000); pg.wait_for_timeout(2000)
    assert pg.locator('[data-account="guest-accept"]').count() == 1, 'guest box shown'
    pg.locator('[data-account="guest-accept"]').scroll_into_view_if_needed(); shot(pg, "390-profile-guest-offer")
    assert sql(pg, "SELECT COUNT(*) AS n FROM results")[0]['n'] == 0, 'nothing uploaded before the answer'
    pg.locator('[data-account="guest-accept"]').click(); pg.wait_for_timeout(3500)
    n = sql(pg, "SELECT COUNT(*) AS n FROM results")[0]['n']; assert n == 8, n
    report.append("390: account created, guest prompt shown, 8 guest wins uploaded after «sì, aggiungile»")
    pg.select_option('#account-country', 'IT'); pg.wait_for_timeout(1200)
    shot(pg, "390-profile-account")
    for gid in IDS[8:]: win(pg, gid, today, "390")
    pg.wait_for_timeout(3500)
    rows = sql(pg, "SELECT game_id, difficulty, rules_version, scoring_version, hints, checks, score, accuracy, time FROM results ORDER BY rowid")
    assert len(rows) == len(IDS) and all(r['rules_version'] == 2 and r['scoring_version'] == 1 and r['score'] is not None for r in rows), rows
    local = pg.evaluate("() => Object.fromEntries(JSON.parse(localStorage.getItem('brainboard:results:v1')).map(r => [r.gameId, r]))")
    report.append("390: 22 results on the server (rules 2, scoring 1); server scores: " + ", ".join(f"{r['game_id']} {r['score']}" for r in rows))
    for gid, path in [("home", "/#home"), ("category", "/#category/logica"), ("practice", "/#practice/sudoku"), ("training", "/#training/sudoku"),
                      ("calendar", "/#calendar"), ("statistics", "/#statistics"), ("ranking", "/#ranking"), ("settings", "/#settings"), ("friends", "/#friends")]:
        pg.goto(BASE + path); pg.wait_for_timeout(1300); check_layout(pg, "390 " + gid); shot(pg, f"390-{gid}")
    pg.goto(BASE + "/legal/privacy-it.html"); pg.wait_for_timeout(500); check_layout(pg, "390 privacy"); shot(pg, "390-privacy")
    c.close()

    # ---- 360×640: secondo telefono, stesso account; vince la sfida di IERI di ogni gioco (dal calendario) ----
    c, pg = ctx(360, 640)
    pg.goto(BASE + "/#profile"); pg.wait_for_timeout(2000)
    pg.locator('[data-account="login"]').click(); pg.wait_for_url("**/#profile", timeout=10000); pg.wait_for_timeout(3000)
    pulled = pg.evaluate("() => JSON.parse(localStorage.getItem('brainboard:results:v1') || '[]').length")
    assert pulled == len(IDS), pulled
    assert pg.locator('[data-account="guest-accept"]').count() == 0
    report.append("360: same account on a new phone, 22 results pulled, no guest prompt (nothing local)")
    shot(pg, "360-profile-account")
    yesterday = pg.evaluate("() => { const d = new Date(); d.setDate(d.getDate() - 1); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'); }")
    for gid in IDS: win(pg, gid, yesterday, "360")
    pg.wait_for_timeout(3500)
    n = sql(pg, "SELECT COUNT(*) AS n FROM results")[0]['n']; assert n == 2 * len(IDS), n
    for gid, path in [("home", "/#home"), ("calendar", f"/#calendar/{yesterday}/day"), ("practice", "/#practice/eco"), ("statistics", "/#statistics"), ("settings", "/#settings")]:
        pg.goto(BASE + path); pg.wait_for_timeout(1300); check_layout(pg, "360 " + gid); shot(pg, f"360-{gid}")
    report.append("360: 22 more wins (yesterday's challenges), 44 results on the server")
    c.close(); b.close()

print("\nERRORS:" if errors else "\nno console errors, no horizontal scroll, play pages fit")
print("\n".join(errors))

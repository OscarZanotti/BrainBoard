"""QA dei 28 giochi della v0.12 (non pubblicato): apre ogni gioco dalla shell, lo vince con tocchi veri e salva schermate.
  python3 -m http.server 8080 &   python3 dev/qa-v12.py http://localhost:8080 /tmp/qa12 [larghezza altezza] [livelli] [giochi] [lingua]"""
import sys, os
from playwright.sync_api import sync_playwright
BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]; os.makedirs(OUT, exist_ok=True)
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (390, 844)
LEVELS = sys.argv[5].split(',') if len(sys.argv) > 5 else ['beginner', 'expert']
ONLY = sys.argv[6].split(',') if len(sys.argv) > 6 and sys.argv[6] else None
LANG = sys.argv[7] if len(sys.argv) > 7 else 'it-IT'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=True, is_mobile=True, locale=LANG, service_workers='block'); pg = c.new_page()
    bad = []; pg.on('pageerror', lambda e: bad.append('pageerror ' + str(e))); pg.on('console', lambda m: m.type == 'error' and bad.append('console ' + m.text))
    # il gioco viene creato con un seed casuale in allenamento: qui lo si fissa per conoscere la soluzione
    pg.goto(BASE + '/'); pg.wait_for_timeout(900)
    old = set('torri orbita circuito bilancia corone eclissi sentiero nonogram mosaico riquadri sudoku somma serie frazioni eco duo lampo anagrammi lessico alfabeto scala filo'.split())
    ids = ONLY or [i for i in pg.evaluate("async()=>Object.values((await import('./games/catalog.js')).CATALOG).flat().map(g=>g.id)") if i not in old]
    day = pg.evaluate("async()=>(await import('./calendar.js')).dateKey()")
    won = 0
    for g in ids:
        for lv in LEVELS:
            if LANG.startswith('en') and g in ('segreta', 'intreccio', 'cruciverba', 'contrari', 'proverbi'): continue
            plan = pg.evaluate("""async([id,lv])=>{const m=await import('./games/'+id+'.js');if(!m.game.__qa){m.game.__qa=m.game.create;m.game.create=(el,ctx)=>m.game.__qa(el,{...ctx,seed:42});}
              return (await import('./dev/ricette.js')).recipe(id,m,m.generatePuzzle(42,lv));}""", [g, lv])
            pg.evaluate('r=>{location.hash=r}', f'play/{g}/practice/{lv}/{day}'); pg.wait_for_selector('#game-mount .pp', timeout=8000); pg.wait_for_timeout(900)
            pg.screenshot(path=f'{OUT}/{g}-{lv}-1.png')
            m = pg.evaluate("""()=>{const a=document.querySelector('#game-mount'),q=[...a.querySelectorAll('button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width);const bd=a.querySelector('.pp-board'),st=a.querySelector('.pp-status').getBoundingClientRect();
              return {x:document.documentElement.scrollWidth-innerWidth,y:a.scrollHeight-a.clientHeight,by:bd.scrollHeight-bd.clientHeight,small:Math.round(Math.min(...q.map(r=>Math.min(r.width,r.height)))),off:Math.round(st.bottom-innerHeight),wide:Math.round(Math.max(...q.map(r=>r.right))-innerWidth)}}""")
            if m['x'] > 1 or m['y'] > 2 or m['by'] > 2 or m['small'] < 30 or m['off'] > 0 or m['wide'] > 0: bad.append(f'{g} {lv}: {m}')
            half = len(plan) // 2
            for k, st in enumerate(plan):
                if 'wait' in st: pg.wait_for_timeout(st['wait']); continue
                try: pg.locator('#game-mount ' + st['s']).nth(st['i']).click(timeout=3000, delay=5)
                except Exception as e: bad.append(f'{g} {lv}: passo {k} {st} {str(e)[:160]}'); break
                if k == half: pg.wait_for_timeout(250); pg.screenshot(path=f'{OUT}/{g}-{lv}-2.png')
            try:
                pg.wait_for_function("location.hash.startsWith('#result/')", timeout=6000)
                r = pg.evaluate("async()=>(await import('./data.js')).getResults()[0]"); r2 = pg.evaluate("g=>JSON.parse(localStorage.getItem('brainboard:results:v1')).filter(r=>r.gameId===g).at(-1)||JSON.parse(localStorage.getItem('brainboard:results:v1')).find(r=>r.gameId===g)", g)
                if not r2 or r2['errors']: bad.append(f'{g} {lv}: errori {r2}')
                won += 1
            except Exception: bad.append(f'{g} {lv}: non finito'); pg.screenshot(path=f'{OUT}/{g}-{lv}-fail.png')
    print(f'{W}x{H} {LANG}: vinte {won} partite'); print('\n'.join(bad) or 'nessun problema'); b.close()

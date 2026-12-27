"""Controllo dell'inglese nel browser (non pubblicato): apre ogni pagina e ogni gioco (17 × 5 livelli) in inglese,
usa indizi e qualche tocco, ed elenca le frasi rimaste senza traduzione. Salva qualche schermata in OUT.
  python3 -m http.server 8080 &   python3 dev/qa-i18n.py http://localhost:8080 /tmp/qa-en"""
import sys, os, json
from playwright.sync_api import sync_playwright
BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]; os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale='en-GB', service_workers='block'); pg = c.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '/'); pg.wait_for_timeout(1200)
    assert pg.evaluate('document.documentElement.lang') == 'en', 'english detected for a new visitor'
    ids = pg.evaluate("async()=>Object.entries((await import('./games/catalog.js')).CATALOG).filter(([k])=>k!=='parole').flatMap(([,l])=>l.map(g=>g.id))")
    def go(r, ms=250): pg.evaluate('r=>{location.hash=r}', r); pg.wait_for_timeout(ms)
    def seed():
        pg.evaluate("""async ids=>{const d=await import('./data.js'),k=(await import('./calendar.js')).dateKey,s=await import('./scoring.js');const y=new Date();y.setDate(y.getDate()-1);
          ids.forEach((g,i)=>{for(const t of [new Date(),y]){if(t!==y||i%2)d.saveResult({gameId:g,date:k(t),mode:'daily',difficulty:s.dailyDifficulty(g,k(t)),time:40+i*9,moves:12,errors:i%3,hints:i%2,checks:0,accuracy:90});}
          d.saveResult({gameId:g,date:k(new Date()),mode:'practice',difficulty:'hard',time:60,moves:9,errors:1,hints:1,checks:2,accuracy:89});});d.toggleFavorite('torri');}""", ids)
    pages = ['home', 'daily', 'calendar', 'favorites', 'friends', 'ranking', 'profile', 'statistics', 'settings', 'account-new', 'category/logica', 'category/visuale', 'category/numeri', 'category/memoria', 'statistics/torri'] + [f'practice/{g}' for g in ids] + [f'training/{g}' for g in ids]
    for round_ in ('vuoto', 'pieno'):
        if round_ == 'pieno': seed()
        for r in pages: go(r); pg.screenshot(path=f"{OUT}/{round_}-{r.replace('/', '-')}.png") if '/' not in r or r in ('practice/torri', 'category/logica') else None
        day = pg.evaluate("async()=>{const c=await import('./calendar.js');return c.dateKey()}")
        for v in ('day', 'week', 'year'): go(f'calendar/{day}/{v}')
    rid = pg.evaluate("async()=>(await import('./data.js')).getResults().filter(r=>r.mode==='daily').map(r=>[r.gameId,r.id])")
    for g, i in rid: go(f'result/{g}/{i}', 120)
    for g in ids:
        for lv in ('beginner', 'easy', 'normal', 'hard', 'expert'):
            go(f'play/{g}/practice/{lv}/{day}', 450)
            if lv in ('beginner', 'expert'): pg.screenshot(path=f'{OUT}/play-{g}-{lv}.png')
            for _ in range(2):
                pg.evaluate("document.querySelector('#game-hint:not([disabled])')?.click()"); pg.wait_for_timeout(530)
            pg.evaluate("""()=>{const q=[...document.querySelectorAll('#game-mount button:not([disabled])')];for(const b of q.slice(0,14).concat(q.slice(-4)))if(b.isConnected)b.click();}"""); pg.wait_for_timeout(120)
            over = pg.evaluate('document.documentElement.scrollWidth-innerWidth')
            if over > 1: errs.append(f'{g} {lv}: scroll orizzontale {over}')
    miss = pg.evaluate("async()=>[...(await import('./ui/i18n.js')).missing]")
    b.close()
print('senza traduzione:', len(miss)); print('\n'.join(miss)); print('errori:', errs)

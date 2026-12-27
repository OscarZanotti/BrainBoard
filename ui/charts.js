// v0.10 — grafici a gesso in SVG: funzioni che restituiscono markup, senza librerie. Un colore per serie, griglia leggera,
// etichette nei colori del testo. Ogni segno interrogabile porta data-tip; bindCharts mostra il valore al tocco, al passaggio e da tastiera.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = n => Math.round(n * 10) / 10;
const W = 360;
const wrap = (svg, h, label, cls = '') => `<div class="gchart ${cls}"><svg viewBox="0 0 ${W} ${h}" role="img" tabindex="0" aria-label="${esc(label)}">${svg}</svg><div class="chart-tip" role="status" hidden></div></div>`;

/** estremi «tondi» che contengono i dati, con un'ampiezza minima: due punti vicini non sembrano un crollo */
export function domain(values, { min = 0, max = 1100, span = 300, step = 100 } = {}) {
  let lo = Math.floor(Math.min(...values) / step) * step, hi = Math.ceil(Math.max(...values) / step) * step;
  while (hi - lo < span) { if (hi < max) hi += step; if (hi - lo < span && lo > min) lo -= step; if (hi >= max && lo <= min) break; }
  return [Math.max(min, lo), Math.min(max, hi)];
}
/** punti (valori singoli) + linea (tendenza). points: [{ y, trend, tip }] */
export function trendChart(points, { label, from = '', to = '', best = false }) {
  const H = 190, L = 34, R = 12, T = 14, B = 26, [lo, hi] = points.length ? domain(points.flatMap(p => [p.y, p.trend])) : [0, 1100]; // senza dati: solo la cornice
  const x = i => points.length === 1 ? (L + W - R) / 2 : L + 6 + i * (W - R - L - 12) / (points.length - 1), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = [lo, (lo + hi) / 2, hi].map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}"/><text class="tick" x="${L - 5}" y="${f1(y(v) + 4)}" text-anchor="end">${Math.round(v)}</text>`).join('');
  const line = points.length > 1 ? `<path class="line" d="M${points.map((p, i) => f1(x(i)) + ' ' + f1(y(p.trend))).join('L')}"/>` : '';
  const top = best ? points.reduce((b, p, i) => p.y > points[b].y ? i : b, 0) : -1, r = points.length > 60 ? 2 : points.length > 30 ? 2.8 : 3.6;
  const dots = points.map((p, i) => `<circle class="dot${i === top ? ' best' : ''}" cx="${f1(x(i))}" cy="${f1(y(p.y))}" r="${i === top ? 5 : r}" data-x="${f1(x(i))}" data-tip="${esc(p.tip)}"/>`).join('');
  const mark = top >= 0 && points.length > 2 ? `<text class="note-t" x="${f1(Math.min(W - 30, Math.max(L + 24, x(top))))}" y="${f1(Math.max(11, y(points[top].y) - 9))}" text-anchor="middle">★ ${Math.round(points[top].y)}</text>` : '';
  const last = points.at(-1), end = points.length > 1 && top !== points.length - 1 ? `<circle class="end" cx="${f1(x(points.length - 1))}" cy="${f1(y(last.trend))}" r="4"/>` : '';
  return wrap(`${ticks}${dots}${line}${end}${mark}<text class="tick" x="${L}" y="${H - 6}">${esc(from)}</text><text class="tick" x="${W - R}" y="${H - 6}" text-anchor="end">${esc(to)}</text><line class="cross" y1="${T}" y2="${H - B}" x1="0" x2="0" hidden/>`, H, label, 'trend');
}
/** radar da 0 a max: un raggio per voce (almeno 3). Le voci senza dati restano sul bordo con «—» e non deformano la figura */
export function radarChart(axes, { label, max = 1100, area = '' }) {
  const H = 272, CX = W / 2, CY = 138, R = 88, at = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / axes.length; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; };
  const poly = r => axes.map((_, i) => at(i, r).map(f1).join(',')).join(' ');
  const rings = [.25, .5, .75, 1].map(k => `<polygon class="grid" points="${poly(R * k)}"/>`).join('') + axes.map((_, i) => { const [x, y] = at(i, R); return `<line class="grid" x1="${CX}" y1="${CY}" x2="${f1(x)}" y2="${f1(y)}"/>`; }).join('');
  const pts = axes.map((a, i) => a.value === null ? null : at(i, R * Math.max(.02, a.value / max))), known = pts.filter(Boolean);
  const shape = known.length > 2 ? `<polygon class="shape" points="${known.map(p => p.map(f1).join(',')).join(' ')}"/>` : known.length === 2 ? `<path class="shape" d="M${known.map(p => p.map(f1).join(' ')).join('L')}"/>` : '';
  const dots = axes.map((a, i) => pts[i] ? `<circle class="corner" cx="${f1(pts[i][0])}" cy="${f1(pts[i][1])}" r="4.5" data-tip="${esc(a.tip)}"/>` : '').join('');
  const names = axes.map((a, i) => {
    const [x, y] = at(i, R + 15), side = Math.abs(x - CX) < 12 ? 'middle' : x > CX ? 'start' : 'end', dy = side !== 'middle' ? 0 : y < CY ? -14 : 12;
    return `<text class="ax" x="${f1(x)}" y="${f1(y + dy)}" text-anchor="${side}">${esc(a.name)}</text><text class="ax-v" x="${f1(x)}" y="${f1(y + dy + 17)}" text-anchor="${side}">${a.value === null ? '—' : Math.round(a.value)}</text>`;
  }).join('');
  return wrap(`${rings}${shape}${dots}${names}`, H, label, 'radar').replace('<div class="gchart', `<div${area ? ` data-area="${esc(area)}"` : ''} class="gchart`);
}
/** linea minuscola per le righe dei giochi */
export function sparkline(values) {
  if (values.length < 2) return '<svg class="spark" viewBox="0 0 80 26" aria-hidden="true"></svg>';
  const [lo, hi] = domain(values), x = i => 3 + i * 72 / (values.length - 1), y = v => 3 + (hi - v) / (hi - lo) * 20;
  return `<svg class="spark" viewBox="0 0 80 26" aria-hidden="true"><path class="line" d="M${values.map((v, i) => f1(x(i)) + ' ' + f1(y(v))).join('L')}"/><circle class="end" cx="${f1(x(values.length - 1))}" cy="${f1(y(values.at(-1)))}" r="2.8"/></svg>`;
}
/** barre a destra o a sinistra dello zero, già ordinate. rows: [{ name, value, text, nav, flat }] — righe vere, toccabili */
export function divergingBars(rows, label) {
  const max = Math.max(100, ...rows.map(r => Math.abs(r.value)));
  return `<ul class="diverge" aria-label="${esc(label)}">${rows.map(r => {
    const w = f1(Math.max(1, Math.abs(r.value) / max * 50));
    return `<li><button type="button" data-nav="${esc(r.nav)}"><span class="dv-n">${esc(r.name)}</span><span class="dv-track" aria-hidden="true"><i class="${r.flat ? 'flat' : r.value > 0 ? 'up' : 'down'}" style="${r.value > 0 ? 'left' : 'right'}:50%;width:${w}%"></i></span><span class="dv-v">${esc(r.text)}</span></button></li>`;
  }).join('')}</ul>`;
}
/** barre orizzontali da zero. rows: [{ name, value, text, sub, area, before }]; before = segno del valore di prima */
export function bars(rows, { max, label, cls = '' }) {
  const top = max || Math.max(1, ...rows.flatMap(r => [r.value || 0, r.before || 0]));
  return `<ul class="hbars ${cls}" aria-label="${esc(label)}">${rows.map(r => `<li${r.area ? ` data-area="${esc(r.area)}"` : ''}><span class="hb-n">${esc(r.name)}</span><span class="hb-track" aria-hidden="true">${r.value === null ? '' : `<i style="width:${f1(Math.max(.6, r.value / top * 100))}%"></i>`}${r.before === undefined || r.before === null ? '' : `<b style="left:${f1(r.before / top * 100)}%"></b>`}</span><span class="hb-v">${esc(r.text)}</span>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</li>`).join('')}</ul>`;
}
/** prima → adesso sulla stessa riga. rows: [{ name, from, to, text }] */
export function dumbbell(rows, { label, unit }) {
  const max = Math.max(...rows.flatMap(r => [r.from ?? 0, r.to ?? 0])) * 1.04, at = v => f1(v / max * 100);
  return `<ul class="dumb" aria-label="${esc(label)}">${rows.map(r => `<li><span class="hb-n">${esc(r.name)}</span><span class="db-track" aria-hidden="true">${r.from === null ? '' : `<u style="left:${at(Math.min(r.from, r.to))}%;width:${at(Math.abs(r.from - r.to))}%"></u><b style="left:${at(r.from)}%"></b>`}<i style="left:${at(r.to)}%"></i></span><span class="hb-v">${esc(r.text)}</span></li>`).join('')}</ul>${unit ? `<p class="analytics-caption">${esc(unit)}</p>` : ''}`;
}
/** settimane in colonna, giorni in riga: più gesso = più partite. days: [{ date, n, tip }] dal lunedì, null = futuro */
export function heatmap(days, { label, weekdays, months }) {
  const cols = Math.ceil(days.length / 7), L = 22, c = (W - L - 4) / cols, s = Math.min(26, c), H = 18 + 7 * s + 4, level = n => n === 0 ? 0 : n < 3 ? 1 : n < 5 ? 2 : n < 9 ? 3 : 4;
  const cells = days.map((d, i) => d ? `<rect class="h${level(d.n)}" x="${f1(L + Math.floor(i / 7) * c)}" y="${f1(18 + i % 7 * s)}" width="${f1(s - 3)}" height="${f1(s - 3)}" rx="4" data-tip="${esc(d.tip)}"/>` : '').join('');
  return wrap(`${weekdays.map((w, i) => i % 2 ? '' : `<text class="tick" x="${L - 8}" y="${f1(18 + i * s + s / 2 + 2)}" text-anchor="end">${esc(w)}</text>`).join('')}${months.map(m => `<text class="tick" x="${f1(L + m.col * c)}" y="11">${esc(m.name)}</text>`).join('')}${cells}`, Math.ceil(H), label, 'heat');
}
export function bindCharts(root) {
  for (const box of root.querySelectorAll?.('.gchart') || []) {
    const svg = box.querySelector('svg'), tip = box.querySelector('.chart-tip'), marks = [...box.querySelectorAll('[data-tip]')], cross = box.querySelector('.cross');
    if (!svg?.getBoundingClientRect || !marks.length) continue;
    let on = -1;
    const show = i => {
      marks[on]?.classList.remove('on'); on = i; const m = marks[i]; m.classList.add('on');
      tip.textContent = m.dataset.tip; tip.hidden = false;
      const b = box.getBoundingClientRect(), r = m.getBoundingClientRect(), half = tip.offsetWidth / 2, cx = r.left + r.width / 2 - b.left;
      tip.style.left = Math.min(b.width - half - 2, Math.max(half + 2, cx)) + 'px';
      const above = r.top - b.top - tip.offsetHeight - 8; tip.style.top = (above >= -14 ? above : r.bottom - b.top + 8) + 'px';
      if (cross) { cross.removeAttribute('hidden'); cross.setAttribute('x1', m.dataset.x); cross.setAttribute('x2', m.dataset.x); }
    };
    const hide = () => { marks[on]?.classList.remove('on'); on = -1; tip.hidden = true; cross?.setAttribute('hidden', ''); };
    const near = e => { // il segno più vicino: nei grafici a linea conta solo la x, così basta toccare vicino
      let best = -1, d = Infinity;
      marks.forEach((m, i) => { const r = m.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = cross ? 0 : r.top + r.height / 2 - e.clientY, q = dx * dx + dy * dy; if (q < d) { d = q; best = i; } });
      if (best >= 0 && best !== on) show(best);
    };
    svg.addEventListener('pointerdown', near); svg.addEventListener('pointermove', near);
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(on < 0 ? marks.length - 1 : Math.min(marks.length - 1, Math.max(0, on + (e.key === 'ArrowRight' ? 1 : -1)))); }
      else if (e.key === 'Escape' && on >= 0) { e.stopPropagation(); hide(); }
    });
  }
}

// Figure a gesso originali, su un foglio 100×100. Tratti: P spezzata, Z spezzata chiusa, S curva, O curva chiusa, C cerchio (cx cy rx ry).
import { L, draw, pen, CHALKS } from './base.js';
const SRC = `
casa|house|Z 20 45 80 45 80 88 20 88/P 12 48 50 14 88 48/P 42 88 42 64 58 64 58 88
albero|tree|C 50 36 28 25/P 44 61 44 90/P 56 61 56 90
sole|sun|C 50 50 17 17/P 50 12 50 24/P 50 76 50 88/P 12 50 24 50/P 76 50 88 50/P 23 23 31 31/P 69 69 77 77/P 23 77 31 69/P 69 31 77 23
luna|moon|O 62 12 36 26 28 52 42 78 72 86 54 66 50 40
stella|star|Z 50 10 61 38 91 40 67 58 76 88 50 71 24 88 33 58 9 40 39 38
cuore|heart|O 50 86 20 54 18 32 34 20 50 36 66 20 82 32 80 54
pesce|fish|O 12 50 34 30 60 34 74 50 60 66 34 70/Z 74 50 91 33 91 67/C 30 46 2 2
barca|boat|Z 12 66 88 66 72 86 28 86/P 48 66 48 12/Z 53 18 53 58 80 58
tazza|cup|Z 22 34 68 34 62 82 28 82/S 67 42 86 44 84 62 65 66/S 36 26 32 18 38 10/S 52 26 48 18 54 10
chiave|key|C 26 50 15 15/P 41 50 90 50/P 74 50 74 66/P 86 50 86 64
ombrello|umbrella|S 10 50 24 24 50 13 76 24 90 50/P 10 50 90 50/S 50 50 50 80 58 89 68 80
fiore|flower|C 50 34 8 8/C 50 17 9 8/C 67 30 9 8/C 60 49 9 8/C 40 49 9 8/C 33 30 9 8/P 50 58 50 92/S 50 80 62 78 70 66
mela|apple|O 50 34 30 28 17 48 28 78 50 85 72 78 83 48 70 28/S 50 34 52 20 60 12
automobile|car|Z 8 56 92 56 92 74 8 74/P 24 56 34 36 66 36 78 56/C 28 76 9 9/C 72 76 9 9
libro|book|Z 50 28 12 21 12 74 50 83/Z 50 28 88 21 88 74 50 83
campana|bell|S 18 74 32 60 34 34 50 20 66 34 68 60 82 74/P 18 74 82 74/C 50 82 6 6/P 50 20 50 11
lampadina|light bulb|C 50 38 25 25/P 41 62 41 78 59 78 59 62/P 44 87 56 87
orologio|clock|C 50 50 36 36/P 50 27 50 50 67 60
cappello|hat|P 32 66 35 24 65 24 68 66/P 10 67 90 67/P 33 55 67 55
fungo|mushroom|S 12 52 26 24 50 14 74 24 88 52/P 12 52 88 52/P 40 52 37 86 63 86 60 52
foglia|leaf|O 18 84 20 46 48 20 86 14 82 50 56 78/P 18 84 66 34
montagna|mountain|Z 6 84 38 22 56 56 66 42 94 84/P 28 42 38 48 48 41
bandiera|flag|P 26 92 26 10/Z 26 14 82 28 26 48
gelato|ice cream|C 50 32 21 20/Z 31 46 50 92 69 46
palloncino|balloon|C 50 36 23 27/S 50 63 43 74 57 82 50 95
gatto|cat|C 50 60 30 25/P 23 50 26 20 44 37/P 56 37 74 20 77 50/C 39 57 2 2/C 61 57 2 2/P 45 69 50 73 55 69
regalo|gift|Z 16 42 84 42 84 86 16 86/P 50 42 50 86/C 39 31 11 9/C 61 31 11 9
matita|pencil|Z 24 64 66 16 82 30 40 78/P 24 64 14 88 40 78
nuvola|cloud|O 24 70 12 56 24 42 38 26 58 26 70 38 86 44 88 62 74 71
corona|crown|Z 16 80 12 32 33 54 50 20 67 54 88 32 84 80
`;
export const FIGURES = SRC.trim().split('\n').map((line, i) => {
  const [it, en, d] = line.split('|');
  return { id: it, it, en, tint: CHALKS[i % 6], strokes: d.split('/').map(t => { const [k, ...n] = t.split(' '), v = n.map(Number); return [k, k === 'C' ? v : v.reduce((a, x, j) => (j % 2 ? a.at(-1).push(x) : a.push([x]), a), [])]; }) };
});
const byId = new Map(FIGURES.map(f => [f.id, f]));
export const figName = id => { const f = byId.get(id); return L(f.it, f.en); };
/** disegna la figura id in un quadrato di lato size con angolo in (x, y) */
export function figure(g, id, x, y, size, o = {}) {
  const f = byId.get(id), k = size / 100, q = pen('fig' + id), at = ([a, b]) => [x + a * k, y + b * k], color = o.color || f.tint;
  for (const [t, v] of f.strokes) {
    if (t === 'C') draw(g, q.circle(...at(v), v[2] * k, v[3] * k, { passes: 1 }), color);
    else if (t === 'S' || t === 'O') draw(g, q.curve(v.map(at), { passes: 1, per: 5, closed: t === 'O', j: .5 }), color);
    else { const a = v.map(at); if (t === 'Z') a.push(a[0]); for (let i = 1; i < a.length; i++) draw(g, q.line(...a[i - 1], ...a[i], { passes: 1, j: .6 }), color); }
  }
}

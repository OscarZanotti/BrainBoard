import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
// Frozen fingerprints of v0.2 commit 85033ae5cae2973424f91f05b260ae33844194cb.
const seeds=[0,1,2,7,100,12345,20261220,4294967295];
const snapshots={
  "alfabeto.js": [
    "generatePuzzle",
    "e4d177222a11e943e42c3361830b546a0063a5debafa3e8e5637c310c8f2bc4d"
  ],
  "anagrammi.js": [
    "generatePuzzle",
    "4e5fed7b0b6b3ab8bc9d0293ae7d2e7b17d9fddd6ece1d742d9fabddab4c4f3f"
  ],
  "bilancia.js": [
    "createPuzzle",
    "a93f31b22863d15d8bd382dc296d0186928f1a4b467b259c6e436a339a2b6959"
  ],
  "circuito.js": [
    "createPuzzle",
    "91a7057499f9eddadee60fa27044c7c3e2c5e63be00a00737a78bd3726430962"
  ],
  "duo.js": [
    "generatePuzzle",
    "d5aa6c800fc4e48aac5ef4ba778f8cc23dfc8730f1969ca26192d9bb76ff8e20"
  ],
  "eco.js": [
    "generatePuzzle",
    "a38b759a4291af07a6c02042a33581ffb508206080a4cf0d97fbb07314546e2b"
  ],
  "frazioni.js": [
    "generatePuzzle",
    "4f03c6fae11b95293ddcf78d5495949dcf10695bf37e425aceae00fde8b92ccc"
  ],
  "lampo.js": [
    "generatePuzzle",
    "ca6ce8aefaad9fb4d46eafccfd446a9f0111375cb9c10ccfd30286da51a5271d"
  ],
  "lessico.js": [
    "generatePuzzle",
    "0def3721570817205de8318add272cc8edabf859e312f39a91d62703eaa1979a"
  ],
  "mosaico.js": [
    "createPuzzle",
    "adf28c75274c7504ac3643b0b16e7943aa5bf58dcf5b354d442676369341e64c"
  ],
  "nonogram.js": [
    "generatePuzzle",
    "dac50cc5fc782d9cc55c3de09ce8111c4e1c49eae712202e4cccd811020be86e"
  ],
  "orbita.js": [
    "generatePuzzle",
    "211bb5e39398e2f2ce0f65a5542c6bf3d80e76160e398af76b1b62462555ec21"
  ],
  "sentiero.js": [
    "createPuzzle",
    "6b2fa46560a91220a49c3eedce8f6a4f80179a29caae9661402c199afef34e87"
  ],
  "serie.js": [
    "generatePuzzle",
    "21b54d66bcb1895a7717b38c0a776f66bf3fcea0072593ca28dd373c01158fd6"
  ],
  "somma.js": [
    "generatePuzzle",
    "84df1b36d8bcd032610738576f6438db7ae2c983e5b8363fe23d9e6066a0deca"
  ],
  "sudoku.js": [
    "generatePuzzle",
    "dee44311a5e83e8bff3c4ef7ddc5855bff6cc7f40604df286c49c02c7962efa9"
  ],
  "torri.js": [
    "generatePuzzle",
    "22c35b4c52558a67db76820e749c79ef3318444b212e45ba555fa70408d43b79"
  ]
};
// v0.6 Chalk Edition: eccezione DICHIARATA (decisione del proprietario, 21/12/2026). Sentiero ha regole nuove
// (tutte le caselle libere vanno attraversate; le caselle fuori dal percorso diventano ostacoli), quindi le sue
// 8 sfide normali cambiano. Non si conserva il vecchio generatore: i risultati passati restano (rulesVersion 1)
// ma la stessa data oggi genera la sfida nuova. Le nuove impronte di tutti i giochi e livelli: legacy-seeds-v4.mjs.
const CHANGED_IN_V06 = new Set(['sentiero.js']);
let kept = 0;
for(const [file,[generator,hash]] of Object.entries(snapshots)){
 const mod=await import(new URL('../games/'+file,import.meta.url));
 const normalized=seeds.map(seed=>mod[generator](seed,'normal'));
 const actual=createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
 if(CHANGED_IN_V06.has(file)){ assert.notEqual(actual,hash,file+' is listed as changed: remove it from CHANGED_IN_V06 if it matches again'); continue; }
 kept += seeds.length;
 assert.equal(actual,hash,file+' standard daily seed changed');
}
console.log(`PASS: ${kept} legacy daily puzzles (16 games) exactly match v0.2 fingerprints; Sentiero changed by declared decision (v0.6).`);

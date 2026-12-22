// v0.6 Chalk Edition — impronte congelate dei puzzle di tutti i 17 giochi nei 5 livelli (8 seed ciascuno, 680 puzzle).
// Generate dal branch feature/chalk-account il 21/12/2026. Proteggono la sfida giornaliera (normal) e l'allenamento:
// una modifica incompatibile richiede una nuova versione delle regole (RULES_VERSION in scoring.js) e una nuova
// suite di impronte, non la modifica di queste. Le impronte v0.2 restano in legacy-seeds-v3.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DIFFICULTIES, RULES_VERSION} from '../scoring.js';
const seeds=[0,1,2,7,100,12345,20261220,4294967295];
const snapshots={
 "alfabeto": [
  "generatePuzzle",
  {
   "beginner": "c1c15e198b4518113728547684d804c391bb5caa0a0f211cdfcdb96e59b0397d",
   "easy": "122d28d9ce20d0e517f22bed24ee8e41157f73d87d3d1bb90d3f289f2c0250c9",
   "normal": "e4d177222a11e943e42c3361830b546a0063a5debafa3e8e5637c310c8f2bc4d",
   "hard": "6222c4e84e684a47d745ee08981994096e1e67ab878f4d19280ac8cf4f02c6e2",
   "expert": "a17e718752aa4b7991c605949042e426896ada4cf2d65e527ad27bd8e2e46a7b"
  }
 ],
 "anagrammi": [
  "generatePuzzle",
  {
   "beginner": "2b6b6b06e9bede923b4870f57c0f2b272a6a0c2e4190b2e135e92aa1fa11ba38",
   "easy": "568405666ecb20062ef30ba59ddcebb9ba57f9bb8f3b2c1cf458266815308051",
   "normal": "4e5fed7b0b6b3ab8bc9d0293ae7d2e7b17d9fddd6ece1d742d9fabddab4c4f3f",
   "hard": "258b4effc2ae3c401916b44327af1aa74571ed3984313f698dcb0a45e5b45699",
   "expert": "1016237902009deb84c9c8f312c3fddf8ab6138049b7cc946688303de60d9d01"
  }
 ],
 "bilancia": [
  "createPuzzle",
  {
   "beginner": "c493e965eee419c55e3d7ae81f01b75ed8fbd3c885854e28f05271be3d08d76f",
   "easy": "d6088a9e0afa9ef5e3506768fa896d8a7ad1c93d312b30b449f880d03e8d78e3",
   "normal": "a93f31b22863d15d8bd382dc296d0186928f1a4b467b259c6e436a339a2b6959",
   "hard": "c8df55c8d942f43185b1a7861c37d9bbcac76ad09ca5dcab33c201916b784307",
   "expert": "3bffdeee929b566aee9a15c57d8e899af58b13032d37c123dd3c27ad41c954e2"
  }
 ],
 "circuito": [
  "createPuzzle",
  {
   "beginner": "7c4f903cf712f2c38b4b23abbde401f5327fed2f9fb16f11af56542e4890e9d8",
   "easy": "f7bb9d388a646fe286250febf03af062b6f7111962e9eaaf8c6585ab202882c3",
   "normal": "91a7057499f9eddadee60fa27044c7c3e2c5e63be00a00737a78bd3726430962",
   "hard": "dffa2728432f80ae34f69695d0af547922472d340c4593064deecfc27c521495",
   "expert": "24eccc3bb0a73f9cf779b9d491420672c7e683ad4cc7c0481a8bd70a19e8c339"
  }
 ],
 "duo": [
  "generatePuzzle",
  {
   "beginner": "c130cfb098a029a785e913232f337328f18fdca040736270d9f89ac89231e330",
   "easy": "87abda1aafe6ec1c6aebd17b54893b9fb3844c13b105c7b55ca926989952e00c",
   "normal": "d5aa6c800fc4e48aac5ef4ba778f8cc23dfc8730f1969ca26192d9bb76ff8e20",
   "hard": "105484f4e9e963aacaa1614211cd8e1901853d083fa8f4abbc53c281192fda92",
   "expert": "ccea9cb5b8716bb9c567dc9f380f8fa5713301b955c9afc77fa813bc44763eb6"
  }
 ],
 "eco": [
  "generatePuzzle",
  {
   "beginner": "92249f455169fc55ee55ecd6555cdc0ff8b0978a68bf9fb4bb111f9be85a6117",
   "easy": "a8c2b7cbabe97dd58ec00572759a8108b5bfb9a7402eecc84187e1582b9306f7",
   "normal": "a38b759a4291af07a6c02042a33581ffb508206080a4cf0d97fbb07314546e2b",
   "hard": "e6fa32e5926f78f3ec31481d8dee8e61b057a01e55a70cfaec529c296fa96c56",
   "expert": "ff13eae38dfe370cbfd5fe451f08aff0254799f8edaf271af347143207726bbb"
  }
 ],
 "frazioni": [
  "generatePuzzle",
  {
   "beginner": "14ad5287be872269e99e214a10503b0bea13afaba9ea015ad7271705f5c2679b",
   "easy": "7ef37bbdef1697052ee3346b7f746a2eec8631c2e5bb3762d75e72a3b344dcd7",
   "normal": "4f03c6fae11b95293ddcf78d5495949dcf10695bf37e425aceae00fde8b92ccc",
   "hard": "ea7cfd9d5e2a0880a244b2003bb5aa1ead1db4990ef5e0c01c3a7441c5a63c23",
   "expert": "054d7a14b17219092292601d5b2bea313b57b8985435f09de95ed8a27bc8f9a6"
  }
 ],
 "lampo": [
  "generatePuzzle",
  {
   "beginner": "7c2a8f17b34011de2a8d8409345ff3dcab46ab9841164b66d2bc68a942ce6ad6",
   "easy": "649536b0016aeba3a9a8bfaa6d86473b8067d97b61632ce0a67269b82b37c3b2",
   "normal": "ca6ce8aefaad9fb4d46eafccfd446a9f0111375cb9c10ccfd30286da51a5271d",
   "hard": "408bcccdea7d6917aaa73900faf5db6e263d0b3ce38fcfcf6909236eb20f6fd4",
   "expert": "021eadc0cfa1975ce1db1dbd1694d5149d2da20f1f21820158dd8ec9695db9e1"
  }
 ],
 "lessico": [
  "generatePuzzle",
  {
   "beginner": "a966f85dfa210fd9b3adac5b303f72a8119885eb206dd958de2e51874d28268d",
   "easy": "d0d52f7da5973b50f51ea1696399afdca91941a65b347886826dae2019e1b8f5",
   "normal": "0def3721570817205de8318add272cc8edabf859e312f39a91d62703eaa1979a",
   "hard": "1f70fdbd5636b0fbd2069238d281ee5b1bc11e8dc7d43e00368cb009e7588d4d",
   "expert": "e6f66a72f35cca7f964dd092982ccd5174b3e90f3a1ffc9739a7076b7533e632"
  }
 ],
 "mosaico": [
  "createPuzzle",
  {
   "beginner": "1f4d74dca763b1bb043cd8b5aadf0913904275c8ad7e453c39e0c8b62a3e1ce8",
   "easy": "893134d68e1453cc0ba5d3c8d8ee99024e93cf70f176730565118e4378566643",
   "normal": "adf28c75274c7504ac3643b0b16e7943aa5bf58dcf5b354d442676369341e64c",
   "hard": "3372bdc305089929cece2a0201699d7222dbc9ae872093bc6f14c10eb7bdeed7",
   "expert": "08f1837309ffeaa9bbcbfd9dc6491412fe5565a15341f661a3dcf2c3588a4ecd"
  }
 ],
 "nonogram": [
  "generatePuzzle",
  {
   "beginner": "8b80b9d95f693f1a2d064f2410d09dfa8afe330fcff834b700283398e7619e7b",
   "easy": "8b2e020cc7147fc5414e9b2d914b5150447d0ac0b15c7e761cd70813c249df58",
   "normal": "dac50cc5fc782d9cc55c3de09ce8111c4e1c49eae712202e4cccd811020be86e",
   "hard": "25f6ddd96082c0b023330bd21f6bc7ab65b58b9cf3ec918fa49a2ec6b32a7910",
   "expert": "5f525662069d05692a76ed20b8e4157885409cf523b05fd72a7e313c15643db3"
  }
 ],
 "orbita": [
  "generatePuzzle",
  {
   "beginner": "6cf117a935aab1791bae7be5a11b80bba2aa3ce2c5a4fbc692d8bd811cda2d82",
   "easy": "ffc276b18d6a03e837fe175d79b6cfa2b3a139ff8622995f6fd616fd7827c95f",
   "normal": "211bb5e39398e2f2ce0f65a5542c6bf3d80e76160e398af76b1b62462555ec21",
   "hard": "c2fb2d058ec1b22ed0d950387dc2baadce956d79c90e691f427edfb92d44c9c7",
   "expert": "9d11eae2d5f77c167e0d9e1b0d6cf6a790a9a8ea851d82badfdc3bf92af923f4"
  }
 ],
 "sentiero": [
  "createPuzzle",
  {
   "beginner": "944ea60601bc5c36484978a4bb2d83f58602eb7ab5424b4b0a04d2536c1ca501",
   "easy": "bd5d459b73be0a48df250ecf7b8e1f921ee25bdb37d841add13b1b571837c97e",
   "normal": "4bcebf4d6f7038907db3fd95e12ae3216e94d3d759738c6111ea8959cebb07a4",
   "hard": "88bb428715cc1093bddcd8913c3f297b5f6315cc00693dd144ef101a0a6bf648",
   "expert": "7370796afb557c2e7e09a00c70ca9f62d9b1743cd96cbae86f37c530e3951ad9"
  }
 ],
 "serie": [
  "generatePuzzle",
  {
   "beginner": "d5b29ced2e4721f75ade4e310344a8a33adc2baac2230ab8cdfb1a7e7f4cb22d",
   "easy": "c7a3a0e856f99d682a9ebdff369cc4d01d57605cd3efccefb321ff48c91f2a47",
   "normal": "21b54d66bcb1895a7717b38c0a776f66bf3fcea0072593ca28dd373c01158fd6",
   "hard": "55d0b9874aec14f5e50084a5ef6cd8f82bd9d965dbef8affe22c048903f1a266",
   "expert": "020af33342c3b5ee68f0b273e148b23ffa9fdcee32a1300a80353ce823c95392"
  }
 ],
 "somma": [
  "generatePuzzle",
  {
   "beginner": "465de5b9e9f143062ae17af2cee67670b6f5871fb3407a3941d580daa73d2666",
   "easy": "d4d6cc8adefd3b7a0e1b136a9b05d5a7638cfdb8541d2966137bed63b14f0b01",
   "normal": "84df1b36d8bcd032610738576f6438db7ae2c983e5b8363fe23d9e6066a0deca",
   "hard": "31c5ecae0417c8d15c50c11c6d581d42e53f074f71f9419b4026ff11fd52c597",
   "expert": "5814ab3d3d4535a68f5fd175543cd34274b51ca985ef7db5b45dfd6fc48c59d2"
  }
 ],
 "sudoku": [
  "generatePuzzle",
  {
   "beginner": "df42785f6ff5829e90bd419945895865143372c6e8eeb03ac5278534e56f1e2d",
   "easy": "94bdb0236c37f8af5413568880cbb1f7e8aed8630f53e8e93292e200b84d268c",
   "normal": "dee44311a5e83e8bff3c4ef7ddc5855bff6cc7f40604df286c49c02c7962efa9",
   "hard": "7b531323395b56b38d6c83832ee3a6b16293cfff463fd10210836dd510273d2f",
   "expert": "ba66ff367ef17222591ea78a0b65fe884dddf0e03ac34891612f996774fa1ba7"
  }
 ],
 "torri": [
  "generatePuzzle",
  {
   "beginner": "b18ffc2ae3d7ee822153082036f1dde64f694aa7d95a43ca923ebb6f691faa7e",
   "easy": "25344cd5dec470f75540b2847f24ed72023565da5901e4b89e98a84e08282e76",
   "normal": "22c35b4c52558a67db76820e749c79ef3318444b212e45ba555fa70408d43b79",
   "hard": "573452b97688492afcda5e20e5c41c63cb8f3684a31a18263df2bd582b704d46",
   "expert": "d3d6c6b1430512a42ae4b189581f996d979287cc1ceaa450f12f7173163421db"
  }
 ]
};
assert.equal(RULES_VERSION, 2, 'these fingerprints belong to rules version 2');
assert.deepEqual(Object.keys(Object.values(snapshots)[0][1]), [...DIFFICULTIES]);
let n=0;
for (const [game,[generator,byLevel]] of Object.entries(snapshots)) {
  const mod=await import(new URL('../games/'+game+'.js',import.meta.url));
  for (const [level,hash] of Object.entries(byLevel)) {
    const puzzles=seeds.map(seed=>mod[generator](seed,level));
    assert.equal(createHash('sha256').update(JSON.stringify(puzzles)).digest('hex'),hash,`${game} ${level}: puzzles changed`);
    n+=seeds.length;
  }
}
assert.equal(Object.keys(snapshots).length,17);
console.log(`PASS: ${n} puzzles (17 games × 5 levels × 8 seeds) match the v0.6 Chalk fingerprints.`);

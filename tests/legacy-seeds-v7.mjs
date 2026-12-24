// v0.7 — impronte congelate dei 5 giochi nuovi (5 livelli × 8 seed). Proteggono la sfida del giorno e l'archivio:
// cambiare un generatore, una lista di parole o di temi cambia le sfide già giocate. I 17 giochi precedenti sono in legacy-seeds-v4.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const seeds=[0,1,2,7,100,12345,20261220,4294967295];
const snapshots={
 "corone": {
  "beginner": "9975b53b6e09ee824df531ae98d6f0090ad54d588e2ff4bcb0f55f5ed4be0d6a",
  "easy": "73135bed35f056eddd7360c8eac8b1634a203bddeb3aad047c77193ad2bc40a5",
  "normal": "ff00e042754722081134529f87493f042f00071c0ab23df64ded5ac6624b8734",
  "hard": "4c1fabf5d27a54044f8ea1382b8dba59ff1770d76782a088ebe76d3d267dbb69",
  "expert": "e82844ddd7993da2ea4905de57ab5e9a42d82792741cd88c2bba1c6dc5c3c555"
 },
 "eclissi": {
  "beginner": "d17f4d19cb7d9fdefe77e037251465e428019fdac8f872290714e095b96b78fc",
  "easy": "42673d004be907d94fc55478e1bf2ad16a50f1418117a76fd8fd961dca8c7728",
  "normal": "9f5bfbf08dba889c6b141f43186116623e974929d605dc39c9add3d11104a54e",
  "hard": "59827682d70e3e99af3a4921d5d9bb39d41a07572c0e867f5791b239439231a6",
  "expert": "8843ac33419d7bb51b79455657005f78a83e93c7f5f0f0ccb83598dccb2aa123"
 },
 "riquadri": {
  "beginner": "a84891bbd22bede890f641eb94aedf167a1511addee17cb05eb998c127539004",
  "easy": "f539fe9b9a696ef9c0dd27435b28b13e78b720c38b48048c5973dbbac9f82584",
  "normal": "1eeafcbe48c0fbabbc162da2e080939f308466b4982a0819158fe7d4e4bc3e9f",
  "hard": "c7db93287dacbe02936761bd501ae167261d308d98062826c1ed033867668c48",
  "expert": "b5f0002181cf9fed9a7acbdb2029e7f348b3646cc9944455ce81a9fd4b57f43c"
 },
 "scala": {
  "beginner": "7fbefeb7f84373acf6ef4060cf4f21a0b9b81b5a57f4dce9276444a35a1f49c5",
  "easy": "ddf65fe207be7507a7449a52c2b032738f941d07bd204e64c07e66496508a0cc",
  "normal": "c49056a7acc98f8cfe3e39bc4eb4463a61bf9bdeb9a2ae837e90009916d0aa6a",
  "hard": "386a606ca4db0e10d902ceee2231b87ce0b1ad5bc49321190ab23def58e02d7f",
  "expert": "5c643a50bf5c58cec6c9bf9c53a060f28c21b0bf77666f04d0f83ae69e892a98"
 },
 "filo": {
  "beginner": "ce38e9e51d61ba1217845a8bac248d31005ffd48bf8dc03a8944d6c7e0942b70",
  "easy": "622f68a2886c795d21ef44a30072822630d365f01a3e71adea380dca35d7bd16",
  "normal": "09c842a4503d562ae896133b74f6c266dd2e1a735d5b9e0025c96e0188a913c4",
  "hard": "e92f2f64ab4e1775ee8bead1a2b2340aafc6b47673abedbbd7f6509718963473",
  "expert": "8c8767d89af1f492a3157bb92418d4fa71e93d0574b0978a7aa06b3f2f3e49da"
 }
};
for(const [game,levels] of Object.entries(snapshots)){
  const m=await import(new URL('../games/'+game+'.js',import.meta.url));
  for(const [level,hash] of Object.entries(levels))assert.equal(createHash('sha256').update(JSON.stringify(seeds.map(s=>m.generatePuzzle(s,level)))).digest('hex'),hash,`${game} ${level}: puzzles changed`);
}
console.log('PASS: 200 puzzles of the five v0.7 games match their fingerprints.');

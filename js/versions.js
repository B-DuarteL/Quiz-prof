// Versions d'un quiz (A et B) et signature imprimée sur les grilles.
// La version A suit l'ordre du quiz. La version B mélange l'ordre des questions et des propositions,
// de façon déterministe (toujours le même mélange pour un même quiz), pour limiter la copie.

const LETTRES = ["A", "B", "C", "D"];
export const NOMS_VERSIONS = ["A", "B"];

function hacher(s) {             // FNV-1a 32 bits
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function aleatoire(graine) {     // mulberry32
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function melanger(n, alea) {
  const t = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}
// Structure d'un quiz : ce qui fixe la géométrie de la grille (nombre de questions et de propositions).
export const structure = q => q.id + "|" + q.questions.map(x => x.p.length).join(",");

// Correspondance d'une version : ordreQ[i] = question d'origine en position i ;
// ordreP[i][j] = proposition d'origine affichée en j-ième position pour la question i de la version.
export function correspondance(q, v) {
  const n = q.questions.length;
  if (!v) return { ordreQ: [...Array(n).keys()], ordreP: q.questions.map(x => [...Array(x.p.length).keys()]) };
  const alea = aleatoire(hacher(structure(q) + "|v" + v));
  const ordreQ = melanger(n, alea);
  return { ordreQ, ordreP: ordreQ.map(k => melanger(q.questions[k].p.length, alea)) };
}
// Le quiz tel que le voit un élève de la version v (questions et propositions réordonnées).
export function quizVersion(q, v) {
  if (!v) return q;
  const { ordreQ, ordreP } = correspondance(q, v);
  return {
    ...q,
    questions: ordreQ.map((k, i) => {
      const x = q.questions[k];
      return { ...x, p: ordreP[i].map(j => x.p[j]), ok: x.ok ? LETTRES[ordreP[i].indexOf(LETTRES.indexOf(x.ok))] : "" };
    })
  };
}
// Réponses saisies dans l'ordre de la version v, remises dans l'ordre du quiz d'origine.
export function versOrigine(q, v, rep) {
  if (!v) return rep;
  const { ordreQ, ordreP } = correspondance(q, v);
  const sortie = Array(q.questions.length).fill("-");
  [...rep].forEach((c, i) => {
    if (i >= ordreQ.length) return;
    const j = LETTRES.indexOf(c);
    sortie[ordreQ[i]] = j >= 0 && j < ordreP[i].length ? LETTRES[ordreP[i][j]] : "-";
  });
  return sortie.join("");
}

/* ---------- Signature imprimée ---------- */
// 16 carrés le long du bas de la grille : 12 bits pour reconnaître le quiz et sa structure,
// 2 bits pour la version, 2 bits de contrôle. Une grille d'un autre quiz, ou d'une version
// modifiée depuis l'impression, est ainsi refusée au scan au lieu d'être lue de travers.
export const NB_BITS = 16;
export function signature(q, v) {
  const h = hacher(structure(q)) & 0xfff;
  const bits = [];
  for (let i = 0; i < 12; i++) bits.push((h >> i) & 1);
  bits.push(v & 1, (v >> 1) & 1);
  const uns = bits.reduce((a, b) => a + b, 0);
  bits.push(uns & 1, (uns >> 1) & 1);
  return bits;
}
export const codeLisible = q => (hacher(structure(q)) & 0xfff).toString(16).toUpperCase().padStart(3, "0");
// Lit des bits : renvoie la version (0 ou 1) si la signature correspond à ce quiz, sinon un motif d'erreur.
export function verifierSignature(q, bits) {
  const uns = bits.slice(0, 14).reduce((a, b) => a + b, 0);
  if (bits[14] !== (uns & 1) || bits[15] !== ((uns >> 1) & 1)) return { erreur: "illisible" };
  const v = bits[12] | (bits[13] << 1);
  const attendu = signature(q, v);
  for (let i = 0; i < 12; i++) if (attendu[i] !== bits[i]) return { erreur: "autre" };
  return { v };
}

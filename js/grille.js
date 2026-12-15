// Géométrie des grilles réponse imprimées, en millimètres.
// La même géométrie sert à imprimer la grille et à la relire au scanner : c'est la seule source.
// Quatre carrés noirs aux coins servent de repères ; celui du haut à gauche est évidé pour donner le sens.

import { signature, codeLisible, NB_BITS, NOMS_VERSIONS } from "./versions.js";
export const LETTRES = ["A", "B", "C", "D"];
export const BIT = 3.2;              // côté d'un carré de signature
export const LARGEUR = 184;           // largeur de la grille (A4 moins les marges)
export const REPERE = 9;              // côté des carrés repères
export const TROU = 4;                // côté du trou du repère haut gauche
export const CASE = 4.6;              // côté d'une case à cocher
const Y0 = 32;                        // haut de la première ligne de questions

export function geometrie(q) {
  const n = q.questions.length;
  const cols = n > 30 ? 2 : 1;
  const parCol = Math.ceil(n / cols);
  const pas = n <= 14 ? 6.6 : Math.min(7.6, 228 / parCol);
  const W = LARGEUR, H = Y0 + parCol * pas + 3 + REPERE;
  const largeurCol = (W - 12) / cols;
  const ecart = (largeurCol - 12) / 4;
  const lignes = q.questions.map((x, k) => {
    const c = Math.floor(k / parCol), r = k % parCol;
    const cx = 12 + c * largeurCol, cy = Y0 + r * pas + pas / 2;
    return {
      k, cx, cy, n: x.p.length,
      cases: LETTRES.slice(0, x.p.length).map((L, j) => {
        const bx = cx + 12 + j * ecart;
        return { L, forme: { x: bx, y: cy }, lettre: { x: bx + 4.6, y: cy }, x: bx + 10 + CASE / 2, y: cy };
      })
    };
  });
  const reperes = [
    { x: REPERE / 2, y: REPERE / 2 }, { x: W - REPERE / 2, y: REPERE / 2 },
    { x: W - REPERE / 2, y: H - REPERE / 2 }, { x: REPERE / 2, y: H - REPERE / 2 }
  ];
  // Signature : carrés alignés sur la rangée des repères du bas.
  const bits = Array.from({ length: NB_BITS }, (_, i) => ({ x: 26 + i * (W - 52) / (NB_BITS - 1), y: H - REPERE / 2 }));
  return { W, H, pas, lignes, reperes, bits, nom: { x: 10, y: 14.5, w: W - 20, h: 10.5 } };
}

const FORMES_SVG = {
  A: '<polygon points="50,8 95,90 5,90"/>', B: '<polygon points="50,3 97,50 50,97 3,50"/>',
  C: '<circle cx="50" cy="50" r="45"/>', D: '<rect x="9" y="9" width="82" height="82" rx="5"/>'
};
const echapper = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mm = v => (Math.round(v * 100) / 100) + "mm";

// HTML d'une grille, en positions absolues : ce qui s'imprime correspond exactement à la géométrie.
// v : numéro de version (0 pour A, 1 pour B) ; q est alors le quiz de cette version.
export function grilleHtml(q, corrige, v = 0, origine = q, versions = 1) {
  const g = geometrie(q);
  const meta = [q.classe, q.seance].filter(Boolean).map(echapper).join(", ");
  const tailleTexte = g.pas < 7 ? 10 : 10.5;
  let h = `<div class="g-grille" style="width:${mm(g.W)};height:${mm(g.H)}">`;
  g.reperes.forEach((p, k) => {
    h += `<i class="g-repere ${k === 0 ? "evide" : ""}" style="left:${mm(p.x - REPERE / 2)};top:${mm(p.y - REPERE / 2)}"></i>`;
  });
  h += `<div class="g-tete" style="left:${mm(REPERE + 3)};right:${mm(REPERE + 3)}"><span>${meta}</span><span>${echapper(q.titre)}</span></div>`;
  h += `<div class="g-titre">${corrige ? "Grille corrigée" : "Grille réponse"}</div>`;
  h += `<div class="g-version">${versions > 1 ? `<b>Version ${NOMS_VERSIONS[v]}</b>` : ""}<span>Code ${codeLisible(origine)}</span></div>`;
  signature(origine, v).forEach((b, i) => { if (b) h += `<i class="g-bit" style="left:${mm(g.bits[i].x - BIT / 2)};top:${mm(g.bits[i].y - BIT / 2)}"></i>`; });
  h += `<div class="g-noms" style="left:${mm(g.nom.x)};top:${mm(17.5)};width:${mm(g.nom.w)}">Nom <span></span> Prénom <span></span></div>`;
  h += `<div class="g-consigne">Pour chaque question, cochez une seule case. Ne marquez pas les carrés noirs.</div>`;
  g.lignes.forEach(l => {
    h += `<b class="g-num" style="left:${mm(l.cx)};top:${mm(l.cy)};font-size:${tailleTexte}pt">Q${l.k + 1}</b>`;
    l.cases.forEach(c => {
      const coche = corrige && q.questions[l.k].ok === c.L;
      h += `<svg class="g-forme" viewBox="0 0 100 100" style="left:${mm(c.forme.x)};top:${mm(c.forme.y)}">${FORMES_SVG[c.L]}</svg>`;
      h += `<span class="g-lettre" style="left:${mm(c.lettre.x)};top:${mm(c.lettre.y)};font-size:${tailleTexte}pt">${c.L}</span>`;
      h += `<span class="g-case ${coche ? "coche" : ""}" style="left:${mm(c.x - CASE / 2)};top:${mm(c.y - CASE / 2)}"></span>`;
    });
  });
  return h + "</div>";
}

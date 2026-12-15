// Import de questions depuis un fichier CSV (tableur), avec la même convention que l'éditeur :
// $...$ pour une formule, `...` pour du code, ```python ... ``` pour un bloc de code.
// Colonnes reconnues (l'ordre et les accents importent peu) :
//   enonce ; A ; B ; C ; D ; reponse ; correction ; erreur
// C et D peuvent rester vides (question à deux ou trois propositions).
// La réponse s'écrit A, B, C ou D (1 à 4 et le texte exact de la proposition sont aussi acceptés).

const LETTRES = ["A", "B", "C", "D"];

// Lecture CSV (RFC 4180) : guillemets, guillemets doublés, retours à la ligne dans une cellule.
export function decouperCSV(texte) {
  const t = texte.replace(/^﻿/, "");
  const sep = detecterSeparateur(t);
  const lignes = []; let ligne = [], cellule = "", guillemets = false, numero = 1, debutLigne = 1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemets) {
      if (c === '"') { if (t[i + 1] === '"') { cellule += '"'; i++; } else guillemets = false; }
      else { if (c === "\n") numero++; cellule += c; }
    } else if (c === '"' && cellule === "") guillemets = true;
    else if (c === sep) { ligne.push(cellule); cellule = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      ligne.push(cellule); cellule = "";
      if (ligne.some(x => x.trim() !== "")) lignes.push({ cellules: ligne, numero: debutLigne });
      ligne = []; numero++; debutLigne = numero;
    } else cellule += c;
  }
  ligne.push(cellule);
  if (ligne.some(x => x.trim() !== "")) lignes.push({ cellules: ligne, numero: debutLigne });
  return { lignes, sep };
}
function detecterSeparateur(t) {
  // On compte les séparateurs candidats sur la première ligne, hors guillemets.
  const compte = { ";": 0, ",": 0, "\t": 0 }; let g = false;
  for (const c of t) {
    if (c === '"') g = !g;
    else if (!g && c in compte) compte[c]++;
    else if (!g && c === "\n") break;
  }
  return Object.entries(compte).sort((a, b) => b[1] - a[1])[0][1] ? Object.entries(compte).sort((a, b) => b[1] - a[1])[0][0] : ";";
}

const sansAccent = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const ENTETES = {
  t: ["enonce", "question", "consigne", "intitule"],
  A: ["a", "propositiona", "reponsea", "choixa"], B: ["b", "propositionb", "reponseb", "choixb"],
  C: ["c", "propositionc", "reponsec", "choixc"], D: ["d", "propositiond", "reponsed", "choixd"],
  ok: ["reponse", "bonnereponse", "solution", "correcte", "juste"],
  calc: ["correction", "calcul", "justification", "explication"],
  piege: ["erreur", "piege", "erreuraeviter", "remarque"]
};
function lireEntete(cellules) {
  const carte = {};
  cellules.forEach((c, k) => {
    const n = sansAccent(c);
    for (const [cle, noms] of Object.entries(ENTETES)) if (noms.includes(n) && !(cle in carte)) carte[cle] = k;
  });
  return "t" in carte && "A" in carte && "B" in carte && "ok" in carte ? carte : null;
}
const POSITIONS = { t: 0, A: 1, B: 2, C: 3, D: 4, ok: 5, calc: 6, piege: 7 };

// Renvoie { questions, erreurs, avertissements } ; chaque erreur cite le numéro de ligne du fichier.
export function lireCSV(texte) {
  const { lignes } = decouperCSV(texte);
  const erreurs = [], questions = [];
  if (!lignes.length) return { questions, erreurs: [{ ligne: 0, m: "Le fichier est vide." }] };
  let carte = lireEntete(lignes[0].cellules), debut = 1;
  if (!carte) { carte = POSITIONS; debut = 0; }
  for (const { cellules, numero } of lignes.slice(debut)) {
    const v = cle => (carte[cle] !== undefined ? (cellules[carte[cle]] ?? "") : "").replace(/\r\n/g, "\n");
    const t = v("t").trim();
    const p = [v("A"), v("B"), v("C"), v("D")].map(x => x.trim());
    while (p.length > 2 && !p[p.length - 1]) p.pop();
    const pb = [];
    if (!t) pb.push("l'énoncé est vide");
    if (p.some(x => !x)) pb.push("une proposition est vide (seules C et D peuvent manquer, et D seulement si C manque aussi)");
    let ok = v("ok").trim();
    if (/^[1-4]$/.test(ok)) ok = LETTRES[+ok - 1];
    else if (/^[a-d]$/i.test(ok)) ok = ok.toUpperCase();
    else if (ok) { const j = p.findIndex(x => x === ok); ok = j >= 0 ? LETTRES[j] : ""; }
    if (!ok || LETTRES.indexOf(ok) >= p.length) pb.push("la bonne réponse doit être " + LETTRES.slice(0, Math.max(2, p.length)).join(", ").replace(/, ([A-D])$/, " ou $1"));
    if (pb.length) erreurs.push({ ligne: numero, m: pb.join(" ; ") });
    else questions.push({ t, p, ok, calc: v("calc").trim(), piege: v("piege").trim() });
  }
  return { questions, erreurs };
}

// Modèle à ouvrir dans un tableur : il montre la convention sur des exemples de maths et de NSI.
export function modeleCSV() {
  const lignes = [
    ["enonce", "A", "B", "C", "D", "reponse", "correction", "erreur"],
    ["Résoudre l'équation $2x + 3 = 7$.", "$x = 2$", "$x = 5$", "$x = -2$", "$x = \\frac{7}{2}$", "A", "$2x = 4$ donc $x = 2$", "$x = 5$ : ajouter 3 au lieu de le retrancher."],
    ["La dérivée de $f(x) = x^2$ est :", "$f'(x) = 2x$", "$f'(x) = x$", "$f'(x) = 2$", "", "A", "$(x^n)' = n x^{n-1}$", ""],
    ["Que vaut `s` après l'exécution de ce programme ?\n```python\ns = 0\nfor i in range(4):\n    s = s + i\n```", "6", "10", "4", "0", "A", "$0 + 1 + 2 + 3 = 6$", "10 : compter jusqu'à 4 inclus, alors que `range(4)` s'arrête à 3."],
    ["La fonction `len` renvoie le nombre d'éléments d'une liste.", "Vrai", "Faux", "", "", "A", "`len([4, 7, 1])` vaut 3.", ""],
    ["Quelle balise crée un lien en HTML ?", "`<a>`", "`<link>`", "`<href>`", "`<url>`", "A", "`<a href=\"page.html\">Lien</a>`", "`<link>` relie une feuille de style."]
  ];
  const cellule = c => /[";\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
  return "﻿" + lignes.map(l => l.map(cellule).join(";")).join("\r\n") + "\r\n";
}

// Quiz en classe : bibliothèque, éditeur, feuilles de réponse, correction et partage.
// Site statique pour GitHub Pages. Les quiz du dépôt sont dans quizzes/ ; ceux créés ici
// sont rangés dans la base du navigateur (voir donnees.js), sauvegardés dans un fichier,
// et se partagent par lien ou par fichier.

export const LETTRES = ["A", "B", "C", "D"];
export const FORMES = {
  A: '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,8 95,90 5,90"/></svg>',
  B: '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,3 97,50 50,97 3,50"/></svg>',
  C: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/></svg>',
  D: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="9" y="9" width="82" height="82" rx="5"/></svg>'
};
const NOMS_FORMES = { A: "triangle", B: "losange", C: "rond", D: "carré" };
const ICONES = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  plus3: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  feuille: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  noter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>',
  jouer: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  haut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  bas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  copie: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  equation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h3l3 7 5-16h7"/><path d="M14.5 12.5l5 5M19.5 12.5l-5 5"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/></svg>',
  moins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12"/></svg>',
  scanner: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16"/></svg>',
  importer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>',
  corbeille: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
import { typo, rendre, contientRiche, chargerRiche, texteSimple, enregistrerImages, imagesDe } from "./riche.js";
import { chargerDonnees, lire as lireD, ecrire as ecrireD, meta, majMeta, sauvegarde, comparer, restaurer, FORMAT,
  mettreALaCorbeille, restaurerDeLaCorbeille, viderDeLaCorbeille, corbeille, espaceUtilise } from "./donnees.js";
import { quizVersion, versOrigine, NOMS_VERSIONS } from "./versions.js";
import { insererDans } from "./saisie.js";
import { compresser, idImage, imagesDuPressePapiers } from "./images.js";
import { lireCSV, modeleCSV } from "./csv.js";
import { grilleHtml } from "./grille.js";
import { ouvrirScanner } from "./scan.js";
export { typo };
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vue = $("#vue");

/* ---------- Stockage ---------- */
const CLE_QUIZ = "quiz", CLE_NOTES = "notes";
const lire = (cle, defaut) => lireD(cle) ?? defaut;
const ecrire = (cle, val) => { ecrireD(cle, val); return true; };
let depot = [];          // quiz du dépôt GitHub (lecture seule)
let partage = null, codePartage = "";   // quiz reçu par un lien, pas encore ajouté

async function chargerDepot() {
  try {
    const liste = await (await fetch("quizzes/index.json", { cache: "no-cache" })).json();
    depot = (await Promise.all(liste.map(async f => {
      try { const q = await (await fetch("quizzes/" + f, { cache: "no-cache" })).json(); return normaliser(q, "depot"); }
      catch (e) { return null; }
    }))).filter(Boolean);
  } catch (e) { depot = []; }
}
const locaux = () => Object.values(lire(CLE_QUIZ, {})).map(q => normaliser(q, "local"));
function tous() { return [...locaux().sort((a, b) => (b.modifie || 0) - (a.modifie || 0)), ...depot]; }
function trouver(id) {
  if (partage && id === partage.id) return partage;
  return tous().find(q => q.id === id) || null;
}
function enregistrer(q) {
  const base = lire(CLE_QUIZ, {});
  q.modifie = Date.now();
  base[q.id] = nettoyer(q);
  return ecrire(CLE_QUIZ, base);
}
async function supprimer(id, titre) {
  await mettreALaCorbeille(id);
  toast("« " + titre + " » mis à la corbeille.", { texte: "Annuler", fn: async () => { await restaurerDeLaCorbeille(id); router(); } });
}
const nouvelId = () => "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function normaliser(q, source) {
  const n = {
    id: String(q.id || nouvelId()), titre: String(q.titre || "Quiz sans titre"), classe: String(q.classe || ""),
    seance: String(q.seance || ""), accroche: String(q.accroche || ""), base: Number.isFinite(+q.base) ? Math.min(19, Math.max(0, +q.base)) : 8,
    questions: (Array.isArray(q.questions) ? q.questions : []).map(x => {
      const p = (Array.isArray(x.p) ? x.p : []).slice(0, 4).map(v => String(v ?? ""));
      while (p.length < 2) p.push("");
      const ok = LETTRES.slice(0, p.length).includes(x.ok) ? x.ok : "";
      const coef = Number.isFinite(+x.coef) && +x.coef >= 0 ? Math.min(10, +x.coef) : 1;
      const tags = (Array.isArray(x.tags) ? x.tags : []).map(t => String(t).trim()).filter(Boolean).slice(0, 12);
      return { t: String(x.t || ""), p, ok, calc: String(x.calc || ""), piege: String(x.piege || ""), coef, tags };
    }),
    versions: q.versions === 2 ? 2 : 1,
    images: q.images && typeof q.images === "object" ? { ...q.images } : {},
    modifie: q.modifie || 0, source
  };
  enregistrerImages(n.images);
  return n;
}
// Copie enregistrable : sans la source, et sans les images que plus aucun texte n'utilise.
function nettoyer(q) {
  const { source, ...reste } = q;
  const utilisees = new Set(reste.questions.flatMap(x => [x.t, ...x.p, x.calc, x.piege].flatMap(imagesDe)));
  reste.images = Object.fromEntries(Object.entries(reste.images || {}).filter(([id]) => utilisees.has(id)));
  return reste;
}

export function problemes(q) {
  const liste = [];
  if (!q.questions.length) liste.push({ k: -1, m: "Le quiz n'a aucune question." });
  q.questions.forEach((x, k) => {
    const m = [];
    if (!x.t.trim()) m.push("l'énoncé est vide");
    if (x.p.some(p => !p.trim())) m.push("une proposition est vide");
    else if (new Set(x.p.map(p => p.trim())).size < x.p.length) m.push("deux propositions sont identiques");
    if (!x.ok || LETTRES.indexOf(x.ok) >= x.p.length) m.push("la bonne réponse n'est pas choisie");
    if (m.length) liste.push({ k, m: m.join(", ") });
  });
  return liste;
}
// Note sur 20 à partir des points obtenus (somme des coefficients des questions justes).
export const totalPoints = q => q.questions.reduce((a, x) => a + (x.coef ?? 1), 0) || 1;
export const noteSur20 = (q, points) => Math.round((q.base + (20 - q.base) * points / totalPoints(q)) * 4) / 4;
const fr = x => String(x).replace(".", ",");

/* ---------- Partage par lien ---------- */
function b64url(octets) {
  let s = ""; for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deb64url(s) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); const o = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o;
}
async function encoder(q) {
  const flux = new Blob([JSON.stringify(nettoyer(q))]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return b64url(new Uint8Array(await new Response(flux).arrayBuffer()));
}
async function decoder(code) {
  const flux = new Blob([deb64url(code)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return JSON.parse(await new Response(flux).text());
}
async function copierLien(q) {
  if (Object.keys(nettoyer(structuredClone(q)).images).length) {
    fenetre(`<h3>Ce quiz contient des images</h3><p>Elles sont trop lourdes pour tenir dans un lien. Envoyez plutôt le fichier du quiz : la personne l'ouvrira avec « Importer ».</p>`,
      [["Fermer", "second"], ["Télécharger le fichier", ""]]).then(r => { if (r.k === 1) telecharger(slug(q.titre) + ".json", JSON.stringify(nettoyer(q), null, 1), "application/json"); });
    return;
  }
  const url = location.origin + location.pathname + "#/partage/" + await encoder(q);
  try { await navigator.clipboard.writeText(url); toast("Lien copié. Il contient tout le quiz."); }
  catch (e) { fenetre(`<h3>Lien de partage</h3><p>Copiez ce lien : il contient tout le quiz.</p><textarea readonly>${esc(url)}</textarea>`, [["Fermer", "second"]]); }
}

/* ---------- Petits composants ---------- */
let minuteurToast = null;
// Message bref en bas d'écran ; action facultative (par exemple « Annuler »).
export function toast(msg, action) {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.texte)}</button>` : ""}`;
  t.classList.toggle("avec-action", !!action);
  if (action) t.querySelector("button").onclick = () => { t.classList.remove("vu"); action.fn(); };
  t.classList.add("vu");
  clearTimeout(minuteurToast); minuteurToast = setTimeout(() => t.classList.remove("vu"), action ? 6000 : 2600);
}
function fenetre(html, boutons = [], classe = "") {
  return new Promise(resoudre => {
    const v = document.createElement("div"); v.className = "voile";
    v.innerHTML = `<div class="panneau ${classe}" role="dialog" aria-modal="true">${html}<div class="actions">${boutons.map(([t, c], k) => `<button class="btn ${c || ""}" data-k="${k}">${t}</button>`).join("")}</div></div>`;
    const fermer = k => {
      document.removeEventListener("keydown", clavier); resoudre({ k, panneau: v });
      v.classList.add("ferme"); setTimeout(() => v.remove(), calmeUI ? 0 : 200);
    };
    const clavier = e => { if (e.key === "Escape") fermer(-1); };
    v.addEventListener("click", e => { if (e.target === v) fermer(-1); const b = e.target.closest("[data-k]"); if (b) fermer(+b.dataset.k); });
    document.addEventListener("keydown", clavier);
    document.body.appendChild(v);
    ($("textarea, input", v) || $("button", v)).focus();
  }).then(r => r);
}
function menu(ancre, items) {
  fermerMenus();
  const m = document.createElement("div"); m.className = "menu";
  m.innerHTML = items.map((it, k) => it === "-" ? "<hr>" : `<button data-k="${k}" class="${it[2] || ""}">${it[0]}</button>`).join("");
  document.body.appendChild(m);
  const r = ancre.getBoundingClientRect();
  m.style.top = (scrollY + r.bottom + 6) + "px";
  m.style.left = Math.max(12, Math.min(innerWidth - m.offsetWidth - 12, scrollX + r.right - m.offsetWidth)) + "px";
  m.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) { fermerMenus(); items[+b.dataset.k][1](); } });
  setTimeout(() => document.addEventListener("click", fermerMenus, { once: true }), 0);
  const premier = $("button", m); if (premier) premier.focus({ preventScroll: true });
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && $(".menu")) fermerMenus(); });
function fermerMenus() { $$(".menu").forEach(m => m.remove()); }
function telecharger(nom, contenu, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "quiz";
function artQuiz(q) {
  // Petite composition des quatre formes, propre à chaque quiz (rotation tirée du titre).
  let h = 0; for (const c of q.id + q.titre) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = k => ((h >> (k * 5)) % 24) - 12;
  return `<svg viewBox="0 0 200 120" aria-hidden="true">
    <g transform="translate(52 38) rotate(${r(0)})"><polygon points="0,-26 24,17 -24,17" fill="#FF3B30"/></g>
    <g transform="translate(120 34) rotate(${r(1)})"><polygon points="0,-25 25,0 0,25 -25,0" fill="#007AFF"/></g>
    <circle cx="80" cy="86" r="22" fill="#FFCC00"/>
    <g transform="translate(150 84) rotate(${r(2)})"><rect x="-20" y="-20" width="40" height="40" rx="4" fill="#34C759"/></g></svg>`;
}
const nomVT = id => "t-" + String(id).replace(/[^a-zA-Z0-9_-]/g, "_");
function teinte(q) {
  let h = 0; for (const c of q.id + q.titre) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return ["linear-gradient(160deg,#FFF1F0,#FBE3E1)", "linear-gradient(160deg,#EEF5FF,#DDEBFF)", "linear-gradient(160deg,#FFF9E6,#FDF0C8)", "linear-gradient(160deg,#EDFAF1,#D9F3E1)"][h % 4];
}
// Sous-barre propre à un quiz : titre, outils et bouton de projection.
function sousBarre(q, actif) {
  const sb = $("#sousbarre");
  if (!q) { sb.hidden = true; sb.innerHTML = ""; document.body.classList.remove("avec-sousbarre"); return; }
  const pb = problemes(q).length > 0;
  const onglet = (cle, nom, h) => `<a href="${h}" class="${actif === cle ? "ici" : ""}" ${actif === cle ? 'aria-current="page"' : ""}>${nom}</a>`;
  sb.innerHTML = `<div class="sousbarre-dedans">
    <div class="sb-titre"><b style="view-transition-name:${nomVT(q.id)}">${esc(typo(q.titre || "Nouveau quiz"))}</b><span class="etat-sauvegarde" id="etat"></span></div>
    <div class="sb-liens">
      ${onglet("modifier", q.source === "depot" ? "Modifier une copie" : "Modifier", "#/modifier/" + q.id)}
      ${onglet("feuilles", "Feuilles", "#/feuilles/" + q.id)}
      ${onglet("corriger", "Corriger", "#/corriger/" + q.id)}
      <a class="btn petit" id="sb-projeter" href="#/projeter/${esc(q.id)}" ${pb ? "disabled" : ""}>Projeter</a>
    </div></div>`;
  sb.hidden = false; document.body.classList.add("avec-sousbarre");
}
function liensBarre() {
  const ici = (location.hash.match(/^#\/([a-z]*)/) || [, ""])[1];
  const liens = [["Bibliothèque", "#/", ["", "modifier", "feuilles", "corriger", "partage"]], ["Banque de questions", "#/banque", ["banque"]], ["Sauvegarde", "#/sauvegarde", ["sauvegarde"]]];
  $("#barre-liens").innerHTML = liens.map(([t, h, pages]) => `<a href="${h}" ${pages.includes(ici) ? 'aria-current="page"' : ""}>${t}</a>`).join("");
}

/* ---------- Routeur ---------- */
const routes = [
  [/^#\/?$/, bibliotheque],
  [/^#\/modifier\/(.+)$/, editeur],
  [/^#\/feuilles\/(.+)$/, feuilles],
  [/^#\/corriger\/(.+)$/, corriger],
  [/^#\/projeter\/(.+)$/, projeter],
  [/^#\/partage\/(.+)$/, recevoir],
  [/^#\/sauvegarde$/, pageSauvegarde],
  [/^#\/banque$/, banque]
];
let quitterVue = null;
// Rang des pages : il donne le sens du glissement (vers l'avant ou vers l'arrière).
const RANG = { "": 0, partage: 0, banque: 0, sauvegarde: 0, modifier: 1, feuilles: 2, corriger: 3, projeter: 9 };
let rangActuel = 0, premierRendu = true, enCours = Promise.resolve();
const calmeUI = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Lance une mise à jour de l'affichage dans une transition de vue quand le navigateur la connaît.
// local = true : seule une partie de la page bouge (questions déplacées, aperçu des feuilles).
export function transition(maj, local = false) {
  if (!document.startViewTransition || calmeUI || document.hidden) { maj(); return Promise.resolve(); }
  const html = document.documentElement;
  if (local) html.classList.add("vt-local");
  try {
    const t = document.startViewTransition(maj);
    t.finished.catch(() => {}).finally(() => html.classList.remove("vt-local"));
    t.ready.catch(() => {});
    return t.updateCallbackDone.catch(() => {});
  } catch (e) { html.classList.remove("vt-local"); maj(); return Promise.resolve(); }
}
function router() { enCours = enCours.then(routerMaintenant, routerMaintenant); return enCours; }
async function routerMaintenant() {
  fermerMenus();
  const h = location.hash || "#/";
  const route = routes.find(([re]) => re.test(h));
  if (!route) { location.replace("#/"); return; }
  const m = h.match(route[0]);
  const rang = RANG[(h.match(/^#\/([a-z]+)/) || [, ""])[1]] ?? 0;
  const rendre = async () => {
    if (quitterVue) { const q = quitterVue; quitterVue = null; q(); }
    scrollTo(0, 0);
    await route[1](...m.slice(1).map(decodeURIComponent));
  };
  const anime = !premierRendu && rang !== 9 && rangActuel !== 9;
  document.documentElement.dataset.sens = rang > rangActuel ? "avant" : rang < rangActuel ? "arriere" : "meme";
  rangActuel = rang; premierRendu = false;
  if (anime) await transition(rendre); else await rendre();
}
addEventListener("hashchange", router);

/* ---------- Bibliothèque ---------- */
let dejaVu = false;
function bibliotheque() {
  document.title = "Quiz en classe";
  liensBarre();
  const liste = tous();
  sousBarre(null);
  vue.innerHTML = `
    <header class="heros ${dejaVu ? "" : "anime"}">
      <div class="heros-texte">
        <h1><span>Projetez.</span> <span>Ils cochent.</span> <span>Vous notez.</span></h1>
        <p>Le quiz s'affiche au tableau, chaque élève répond sur sa grille papier, et vous saisissez les copies pour obtenir les notes. Aucun téléphone en classe.</p>
      </div>
      <div class="heros-art" aria-hidden="true">
        <svg viewBox="0 0 400 320">
          <g class="f f1"><polygon points="110,40 186,172 34,172" fill="#FF3B30"/></g>
          <g class="f f2"><polygon points="292,22 368,98 292,174 216,98" fill="#007AFF"/></g>
          <g class="f f3"><circle cx="120" cy="240" r="64" fill="#FFCC00"/></g>
          <g class="f f4"><rect x="232" y="180" width="118" height="118" rx="12" fill="#34C759"/></g>
        </svg>
      </div>
    </header>
    ${bandeauSauvegarde()}
    <div class="section-tete">
      <h2>Bibliothèque</h2>
      <div class="actions">
        <button class="btn lien" id="modele">Modèle CSV</button>
        <button class="btn second" id="importer">${ICONES.importer}Importer</button>
        <button class="btn" id="nouveau">${ICONES.plus}Nouveau quiz</button>
      </div>
    </div>
    ${liste.length ? `<div class="grille-quiz">${liste.map(carte).join("")}</div>` :
      `<div class="biblio-vide"><h3>Aucun quiz pour l'instant</h3><p>Créez votre premier quiz ou importez un fichier.</p></div>`}
    <input type="file" id="fichier" accept=".csv,.json,text/csv,application/json" hidden>`;

  dejaVu = true;
  $("#nouveau").onclick = () => {
    const q = normaliser({ id: nouvelId(), titre: "", base: 8, questions: [{ p: ["", "", "", ""] }] }, "local");
    enregistrer(q); location.hash = "#/modifier/" + q.id;
  };
  $("#importer").onclick = () => $("#fichier").click();
  $("#modele").onclick = () => telecharger("modele-quiz.csv", modeleCSV(), "text/csv;charset=utf-8");
  $("#fichier").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    e.target.value = "";
    if (/\.csv$/i.test(f.name) || f.type === "text/csv") { importerCSV(f); return; }
    try {
      const brut = JSON.parse(await f.text());
      if (brut && brut.format === FORMAT) { restaurerFichier(brut); return; }
      if (!brut || !Array.isArray(brut.questions) || !brut.questions.length) throw new Error("pas un quiz");
      const q = normaliser(brut, "local");
      if (tous().some(x => x.id === q.id)) q.id = nouvelId();
      enregistrer(q); toast("« " + q.titre + " » ajouté à la bibliothèque."); bibliotheque();
    } catch (err) { toast("Ce fichier n'est pas un quiz valide."); }
  };
  $$(".carte").forEach(c => {
    const q = trouver(c.dataset.id);
    $("[data-plus]", c).onclick = e => {
      e.stopPropagation();
      const items = [];
      if (q.source === "local") items.push(["Modifier", () => location.hash = "#/modifier/" + q.id]);
      items.push([q.source === "local" ? "Dupliquer" : "Dupliquer pour modifier", () => {
        const copie = normaliser({ ...structuredClone(nettoyer(q)), id: nouvelId(), titre: q.titre + " (copie)" }, "local");
        enregistrer(copie); location.hash = "#/modifier/" + copie.id;
      }]);
      items.push("-");
      items.push(["Copier un lien de partage", () => copierLien(q)]);
      items.push(["Télécharger le fichier du quiz", () => telecharger(slug(q.titre) + ".json", JSON.stringify(nettoyer(q), null, 1), "application/json")]);
      if (q.source === "local") {
        items.push("-");
        items.push(["Supprimer", async () => {
          await supprimer(q.id, q.titre); bibliotheque();
        }, "rouge"]);
      }
      menu(e.currentTarget, items);
    };
  });
}
// Rappel discret quand des modifications ne sont dans aucun fichier de sauvegarde.
function bandeauSauvegarde() {
  const m = meta(), quiz = Object.keys(lire(CLE_QUIZ, {})).length;
  if (!quiz || (m.derniereSauvegarde && m.derniereSauvegarde >= (m.derniereModif || 0))) return "";
  const jours = m.derniereSauvegarde ? Math.floor((Date.now() - m.derniereSauvegarde) / 864e5) : null;
  if (jours !== null && jours < 3) return "";
  return `<div class="bandeau-sauvegarde" role="status">
    <div><b>${jours === null ? "Vos quiz et vos notes ne sont que dans ce navigateur." : `Dernière sauvegarde il y a ${jours} jours.`}</b>
    <span>Un fichier de sauvegarde les protège d'un nettoyage du navigateur et vous permet de les retrouver sur un autre ordinateur.</span></div>
    <a class="btn petit" href="#/sauvegarde">Sauvegarder</a></div>`;
}
// Import CSV : aperçu, erreurs ligne par ligne, puis création du quiz.
async function importerCSV(f) {
  let texte = await f.text();
  // Fichier enregistré par un vieux tableur en Windows-1252 : les accents sont illisibles en UTF-8.
  if (texte.includes("\ufffd")) texte = new TextDecoder("windows-1252").decode(await f.arrayBuffer());
  const { questions, erreurs } = lireCSV(texte);
  const nom = f.name.replace(/\.csv$/i, "").replace(/[-_]+/g, " ").trim();
  const n = questions.length;
  const html = `
    <h3>Importer « ${esc(f.name)} »</h3>
    <p>${n ? `${n} question${n > 1 ? "s" : ""} prête${n > 1 ? "s" : ""}` : "Aucune question lisible"}${erreurs.length ? `, ${erreurs.length} ligne${erreurs.length > 1 ? "s" : ""} à corriger dans le fichier` : ""}.</p>
    ${erreurs.length ? `<ul class="import-erreurs">${erreurs.slice(0, 8).map(x => `<li><b>Ligne ${x.ligne}</b> ${esc(x.m)}.</li>`).join("")}${erreurs.length > 8 ? `<li>et ${erreurs.length - 8} autres.</li>` : ""}</ul>` : ""}
    ${n ? `<div class="import-champs">
      <div class="champ"><label for="imp-titre">Titre</label><input type="text" id="imp-titre" value="${esc(nom.charAt(0).toUpperCase() + nom.slice(1))}"></div>
      <div class="champ"><label for="imp-classe">Classe</label><input type="text" id="imp-classe" placeholder="Première NSI"></div>
      <div class="champ"><label for="imp-seance">Séance ou chapitre</label><input type="text" id="imp-seance" placeholder="Chapitre 5"></div>
    </div>
    <div class="import-apercu">${questions.slice(0, 3).map((x, k) => `<div><span>${k + 1}</span><div class="rendu">${rendre(x.t)}</div></div>`).join("")}${n > 3 ? `<p>et ${n - 3} autre${n - 3 > 1 ? "s" : ""}.</p>` : ""}</div>` : ""}`;
  const r = await fenetre(html, n ? [["Annuler", "second"], [erreurs.length ? "Importer les " + n + " questions lisibles" : "Créer le quiz", ""]] : [["Fermer", "second"]], "panneau-large");
  if (r.k !== 1 || !n) return;
  const champ = id => $("#" + id, r.panneau).value.trim();
  const q = normaliser({ id: nouvelId(), titre: champ("imp-titre") || nom, classe: champ("imp-classe"), seance: champ("imp-seance"), base: 8, questions }, "local");
  enregistrer(q); toast("« " + q.titre + " » créé avec " + n + " question" + (n > 1 ? "s" : "") + ".");
  location.hash = "#/modifier/" + q.id;
}
function carte(q) {
  const n = q.questions.length, pb = problemes(q).length;
  const meta = [q.classe, q.seance].filter(Boolean).map(esc).join(", ");
  return `<article class="carte" data-id="${esc(q.id)}">
    <div class="carte-art" style="background:${teinte(q)}">${artQuiz(q)}</div>
    <div class="carte-corps">
      <div class="carte-meta">${meta ? `<span>${meta}</span>` : ""}<span class="pastille-src">${q.source === "depot" ? "Dépôt" : "Ce navigateur"}</span></div>
      <h3 style="view-transition-name:${nomVT(q.id)}">${esc(typo(q.titre || "Quiz sans titre"))}</h3>
      <div class="carte-qn">${n} question${n > 1 ? "s" : ""}${pb ? `, ${pb} à compléter` : ""}</div>
      <div class="carte-actions">
        <a class="btn petit" href="#/projeter/${esc(q.id)}" ${pb ? "disabled" : ""}>${ICONES.jouer}Projeter</a>
        ${pb ? `<a class="lien-fleche" href="#/modifier/${esc(q.id)}">Compléter</a>` :
          `<a class="lien-fleche" href="#/feuilles/${esc(q.id)}">Feuilles</a><a class="lien-fleche" href="#/corriger/${esc(q.id)}">Corriger</a>`}
        <span class="espace"></span>
        <button class="icone" data-plus aria-label="Plus d'actions">${ICONES.plus3}</button>
      </div>
    </div></article>`;
}

/* ---------- Éditeur ---------- */
function editeur(id) {
  let q = trouver(id);
  if (!q) { location.replace("#/"); return; }
  if (q.source !== "local") {
    q = normaliser({ ...structuredClone(nettoyer(q)), id: nouvelId(), titre: q.titre + " (copie)" }, "local");
    enregistrer(q); history.replaceState(null, "", "#/modifier/" + q.id);
    toast("Copie créée : le quiz du dépôt reste intact.");
  }
  document.title = "Modifier : " + (q.titre || "nouveau quiz");
  liensBarre();
  let attente = null;
  const etat = (t, ok) => { const e = $("#etat"); if (e) { e.textContent = t; e.classList.toggle("ok", ok); } };
  const sauver = () => {
    clearTimeout(attente); etat("Modification", false);
    attente = setTimeout(() => { attente = null; if (enregistrer(q)) { etat("Enregistré", true); verifier(); } }, 350);
  };
  // En quittant l'éditeur, une modification en attente est enregistrée tout de suite.
  quitterVue = () => { if (attente) { clearTimeout(attente); attente = null; enregistrer(q); } };
  const uids = new WeakMap(); let uidSuivant = 0;
  const uid = x => { if (!uids.has(x)) uids.set(x, ++uidSuivant); return uids.get(x); };
  sousBarre(q, "modifier"); etat("Enregistré", true);
  vue.innerHTML = `
    <header class="entete entete-edit">
      <div style="flex:1">
        <h1 class="visuel-cache">Modifier le quiz</h1>
        <label for="titre" class="visuel-cache">Titre du quiz</label>
        <input type="text" id="titre" class="titre-edit" placeholder="Titre du quiz" value="${esc(q.titre)}" autocomplete="off">
        <p>Enregistrement automatique. Cliquez sur une forme pour désigner la bonne réponse. Les boutons à droite de chaque champ insèrent une équation, du code ou une image ; une image se colle ou se dépose aussi directement dans un champ.</p>
      </div>
    </header>
    ${nbCopiesCorrigees(q.id) ? `<div class="info-correction" role="note">${nbCopiesCorrigees(q.id)} copie${nbCopiesCorrigees(q.id) > 1 ? "s sont" : " est"} déjà corrigée${nbCopiesCorrigees(q.id) > 1 ? "s" : ""}. Si vous changez une bonne réponse ou un coefficient, les notes ne bougent pas d'elles-mêmes : la page Corriger vous montrera les différences et vous laissera choisir le corrigé à appliquer.</div>` : ""}
    <section class="editeur-entete">
      <div class="champ"><label for="accroche">Phrase d'accueil projetée</label><input type="text" id="accroche" placeholder="Par défaut, le titre" value="${esc(q.accroche)}"></div>
      <div class="champ"><label for="classe">Classe</label><input type="text" id="classe" placeholder="CAP AAGA" value="${esc(q.classe)}"></div>
      <div class="champ"><label for="seance">Séance ou chapitre</label><input type="text" id="seance" placeholder="Séance 4" value="${esc(q.seance)}"></div>
      <div class="champ"><label for="base">Points de départ sur 20</label><input type="number" id="base" min="0" max="19" step="0.5" value="${q.base}"></div>
      <div class="champ large"><small id="bareme-texte" class="aide-bareme"></small></div>
    </section>
    <div id="questions"></div>
    <div class="ajouts"><button class="ajouter" id="ajouter">Ajouter une question</button><button class="btn lien" id="ajouter-csv">${ICONES.importer}Ajouter des questions depuis un CSV</button></div>
    <input type="file" id="fichier-image" accept="image/*" hidden>
    <input type="file" id="fichier-csv" accept=".csv,text/csv" hidden>`;

  ["titre", "accroche", "classe", "seance"].forEach(c => $("#" + c).addEventListener("input", e => {
    q[c] = e.target.value; sauver();
    if (c === "titre") $(".sb-titre b").textContent = typo(q.titre || "Nouveau quiz");
  }));
  $("#base").addEventListener("input", e => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) { q.base = Math.min(19, Math.max(0, v)); sauver(); bareme(); } });
  function bareme() {
    const n = q.questions.length;
    const hasard = q.questions.reduce((a, x) => a + (x.coef ?? 1) / x.p.length, 0), total = totalPoints(q);
    const uniforme = q.questions.every(x => (x.coef ?? 1) === (q.questions[0].coef ?? 1));
    $("#bareme-texte").textContent = n ? `Note sur 20 = ${fr(q.base)} + ${fr(Math.round((20 - q.base) / total * 100) / 100)} par point${uniforme ? "" : ` (${fr(total)} points en tout, selon les coefficients)`}. Un élève qui répond au hasard obtient environ ${fr(noteSur20(q, hasard))}.` : "";
  }
  const champRiche = (attr, valeur, placeholder, lignes, compact) => `
    <div class="champ-riche ${compact ? "compact" : ""}">
      <textarea ${attr} rows="${lignes}" placeholder="${placeholder}" spellcheck="true">${esc(valeur)}</textarea>
      <div class="outils" role="group" aria-label="Insérer">
        <button type="button" data-ins="math" title="Insérer une équation" aria-label="Insérer une équation">${ICONES.equation}</button>
        <button type="button" data-ins="code" title="Insérer du code" aria-label="Insérer du code">${ICONES.code}</button>
        <button type="button" data-ins="image" title="Insérer une image" aria-label="Insérer une image">${ICONES.image}</button>
      </div>
      <div class="apercu-riche" ${contientRiche(valeur) ? "" : "hidden"}>${contientRiche(valeur) ? rendre(valeur) : ""}</div>
    </div>`;
  function dessiner() {
    $("#questions").innerHTML = q.questions.map((x, k) => `
      <section class="q-edit" data-k="${k}" style="view-transition-name:qe-${uid(x)}">
        <div class="q-tete"><b>Question ${k + 1}</b>
          <button class="icone" data-a="haut" aria-label="Monter" ${k === 0 ? "disabled" : ""}>${ICONES.haut}</button>
          <button class="icone" data-a="bas" aria-label="Descendre" ${k === q.questions.length - 1 ? "disabled" : ""}>${ICONES.bas}</button>
          <button class="icone" data-a="dupliquer" aria-label="Dupliquer">${ICONES.copie}</button>
          <button class="icone" data-a="supprimer" aria-label="Supprimer">${ICONES.corbeille}</button>
        </div>
        ${champRiche('data-c="t"', x.t, "Énoncé de la question", 2, false)}
        <div class="props">${x.p.map((v, j) => { const L = LETTRES[j]; return `
          <div class="prop ${x.ok === L ? "juste" : ""}">
            <button class="choisir ${L}" data-ok="${L}" aria-label="Marquer la proposition ${L} (${NOMS_FORMES[L]}) comme bonne réponse" aria-pressed="${x.ok === L}">${FORMES[L]}</button>
            ${champRiche(`data-p="${j}"`, v, "Proposition " + L, 1, true)}
            ${j === x.p.length - 1 && x.p.length > 2 ? `<button class="retirer" data-a="retirer" aria-label="Retirer la proposition ${L}" title="Retirer la proposition ${L}">${ICONES.moins}</button>` : ""}
          </div>`; }).join("")}
          ${x.p.length < 4 ? `<button class="ajout-prop" data-a="ajouterProp">${ICONES.plus}Proposition ${LETTRES[x.p.length]}</button>` : ""}</div>
        <div class="q-plus">
          <div class="champ"><label>Correction affichée (facultatif)</label>${champRiche('data-c="calc"', x.calc, "Le calcul ou la justification projetée", 1, true)}</div>
          <div class="champ"><label>Erreur à éviter (facultatif)</label>${champRiche('data-c="piege"', x.piege, "L'erreur que vise une mauvaise proposition", 1, true)}</div>
        </div>
        <div class="q-meta">
          <div class="champ coef"><label for="coef-${k}">Coefficient</label><input type="number" id="coef-${k}" data-c="coef" min="0" max="10" step="0.5" value="${x.coef ?? 1}"></div>
          <div class="champ"><label for="tags-${k}">Étiquettes, séparées par des virgules (facultatif)</label><input type="text" id="tags-${k}" data-c="tags" placeholder="Pourcentages, calcul mental" value="${esc((x.tags || []).join(", "))}"></div>
        </div>
        <div class="problemes" hidden></div>
      </section>`).join("");
    $$("#questions textarea").forEach(ajuster);
    $$("#questions .champ-riche").forEach(reposer);
    bareme(); verifier();
  }
  // Un champ riche au repos affiche le rendu ; il repasse en saisie au clic ou au focus clavier.
  function reposer(c) {
    const ta = $("textarea", c);
    c.classList.toggle("repos", document.activeElement !== ta && contientRiche(ta.value));
  }
  $("#questions").addEventListener("pointerdown", e => {
    const ap = e.target.closest(".champ-riche.repos .apercu-riche"); if (!ap) return;
    e.preventDefault();
    const c = ap.closest(".champ-riche"), ta = $("textarea", c);
    c.classList.remove("repos"); ajuster(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  });
  $("#questions").addEventListener("focusin", e => {
    const c = e.target.closest(".champ-riche"); if (c && e.target.tagName === "TEXTAREA" && c.classList.contains("repos")) { c.classList.remove("repos"); ajuster(e.target); }
  });
  $("#questions").addEventListener("focusout", e => {
    const c = e.target.closest(".champ-riche"); if (!c || e.target.tagName !== "TEXTAREA") return;
    setTimeout(() => { if (!c.contains(document.activeElement) && c.isConnected) reposer(c); }, 0);
  });
  // Les champs grandissent avec leur contenu.
  function ajuster(ta) { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; }
  function verifier() {
    const pbs = problemes(q);
    $$(".q-edit").forEach(s => {
      const p = pbs.find(x => x.k === +s.dataset.k);
      s.classList.toggle("erreur", !!p && s.dataset.touche === "1");
      const z = $(".problemes", s); z.hidden = !(p && s.dataset.touche === "1"); z.textContent = p ? "À compléter : " + p.m + "." : "";
    });
    const bp = $("#sb-projeter"); if (bp) bp.toggleAttribute("disabled", pbs.length > 0);
  }
  $("#questions").addEventListener("input", e => {
    const s = e.target.closest(".q-edit"); if (!s) return;
    const x = q.questions[+s.dataset.k]; s.dataset.touche = "1";
    const c = e.target.dataset.c;
    if (c === "coef") { const v = parseFloat(e.target.value); if (Number.isFinite(v) && v >= 0) { x.coef = Math.min(10, v); bareme(); } }
    else if (c === "tags") x.tags = e.target.value.split(",").map(t => t.trim()).filter(Boolean).slice(0, 12);
    else if (c) x[c] = e.target.value;
    if (e.target.dataset.p) x.p[+e.target.dataset.p] = e.target.value;
    if (e.target.tagName === "TEXTAREA") {
      ajuster(e.target);
      const ap = e.target.closest(".champ-riche").querySelector(".apercu-riche");
      clearTimeout(e.target._apercu);
      e.target._apercu = setTimeout(() => {
        const riche = contientRiche(e.target.value);
        ap.hidden = !riche; ap.innerHTML = riche ? rendre(e.target.value) : "";
      }, 120);
    }
    sauver();
  });
  $("#questions").addEventListener("focusout", e => { const s = e.target.closest(".q-edit"); if (s) { s.dataset.touche = "1"; verifier(); } });
  $("#questions").addEventListener("click", e => {
    const s = e.target.closest(".q-edit"); if (!s) return;
    const k = +s.dataset.k, b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ins === "image") { cibleImage = $("textarea", b.closest(".champ-riche")); $("#fichier-image").click(); return; }
    if (b.dataset.ins) { insererDans($("textarea", b.closest(".champ-riche")), b.dataset.ins); return; }
    if (b.dataset.a === "ajouterProp" || b.dataset.a === "retirer") {
      const x = q.questions[k];
      if (b.dataset.a === "ajouterProp" && x.p.length < 4) x.p.push("");
      if (b.dataset.a === "retirer" && x.p.length > 2) {
        const avant = structuredClone(x), L = LETTRES[x.p.length - 1]; x.p.pop(); if (x.ok === L) x.ok = "";
        if (avant.p[avant.p.length - 1].trim()) toast(`Proposition ${L} retirée.`, { texte: "Annuler", fn: () => { Object.assign(x, avant); sauver(); transition(() => dessiner(), true); } });
      }
      sauver(); s.dataset.touche = "1";
      transition(() => { dessiner(); const n = $(`.q-edit[data-k="${k}"]`); n.dataset.touche = "1"; verifier();
        if (b.dataset.a === "ajouterProp") $(`[data-p="${x.p.length - 1}"]`, n).focus(); }, true);
      return;
    }
    if (b.dataset.ok) {
      q.questions[k].ok = b.dataset.ok;
      $$(".prop", s).forEach(p => { const L = $(".choisir", p).dataset.ok; p.classList.toggle("juste", L === b.dataset.ok); $(".choisir", p).setAttribute("aria-pressed", L === b.dataset.ok); });
      sauver(); return;
    }
    const a = b.dataset.a, Q = q.questions;
    if (a === "haut" && k > 0) [Q[k - 1], Q[k]] = [Q[k], Q[k - 1]];
    else if (a === "bas" && k < Q.length - 1) [Q[k + 1], Q[k]] = [Q[k], Q[k + 1]];
    else if (a === "dupliquer") Q.splice(k + 1, 0, structuredClone(Q[k]));
    else if (a === "supprimer") {
      const [retiree] = Q.splice(k, 1);
      toast(`Question ${k + 1} supprimée.`, { texte: "Annuler", fn: () => { Q.splice(k, 0, retiree); sauver(); transition(() => dessiner(), true); } });
    }
    else return;
    sauver();
    const touches = new Set($$(".q-edit").filter(s => s.dataset.touche === "1").map(s => q.questions.indexOf(ancien[+s.dataset.k])));
    transition(() => { dessiner(); touches.forEach(j => { const s = $(`.q-edit[data-k="${j}"]`); if (s) s.dataset.touche = "1"; }); verifier(); }, true);
  });
  let ancien = q.questions.slice();
  $("#questions").addEventListener("pointerdown", () => { ancien = q.questions.slice(); }, true);
  $("#questions").addEventListener("keydown", () => { ancien = q.questions.slice(); }, true);
  $("#ajouter").onclick = async () => {
    const prec = q.questions[q.questions.length - 1];
    q.questions.push({ t: "", p: Array(prec ? prec.p.length : 4).fill(""), ok: "", calc: "", piege: "", coef: 1, tags: prec ? [...prec.tags] : [] });
    sauver();
    await transition(() => dessiner(), true);
    const d = $$(".q-edit").pop(); d.scrollIntoView({ behavior: calmeUI ? "auto" : "smooth", block: "center" }); $("textarea", d).focus({ preventScroll: true });
  };
  // Images : bouton, collage depuis le presse-papiers, ou glisser-déposer dans un champ.
  let cibleImage = null;
  async function insererImages(champ, fichiers) {
    for (const f of fichiers) {
      try {
        const url = await compresser(f), id = idImage();
        q.images[id] = url; enregistrerImages({ [id]: url });
        const d = champ.selectionStart ?? champ.value.length;
        const avant = champ.value.slice(0, d);
        champ.setRangeText((avant && !/\s$/.test(avant) ? " " : "") + `![Figure](img:${id})`, d, champ.selectionEnd ?? d, "end");
        champ.dispatchEvent(new Event("input", { bubbles: true }));
      } catch (err) { toast("Cette image n'a pas pu être lue. Essayez un fichier PNG ou JPEG."); }
    }
    champ.focus();
  }
  $("#fichier-image").onchange = e => { const f = [...e.target.files]; e.target.value = ""; if (cibleImage && f.length) insererImages(cibleImage, f); };
  $("#questions").addEventListener("paste", e => {
    if (e.target.tagName !== "TEXTAREA") return;
    const f = imagesDuPressePapiers(e); if (!f.length) return;
    e.preventDefault(); insererImages(e.target, f);
  });
  $("#questions").addEventListener("dragover", e => { if (e.target.closest(".champ-riche") && [...(e.dataTransfer?.items || [])].some(i => i.kind === "file")) { e.preventDefault(); e.target.closest(".champ-riche").classList.add("depot"); } });
  $("#questions").addEventListener("dragleave", e => { const c = e.target.closest(".champ-riche"); if (c) c.classList.remove("depot"); });
  $("#questions").addEventListener("drop", e => {
    const c = e.target.closest(".champ-riche"); if (!c) return;
    c.classList.remove("depot");
    const f = [...(e.dataTransfer?.files || [])].filter(x => /^image\//.test(x.type)); if (!f.length) return;
    e.preventDefault(); c.classList.remove("repos"); insererImages($("textarea", c), f);
  });
  // Ajout de questions depuis un CSV, à la suite du quiz.
  $("#ajouter-csv").onclick = () => $("#fichier-csv").click();
  $("#fichier-csv").onchange = async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    let texte = await f.text();
    if (texte.includes("\ufffd")) texte = new TextDecoder("windows-1252").decode(await f.arrayBuffer());
    const { questions, erreurs } = lireCSV(texte);
    if (!questions.length) { toast("Aucune question lisible dans ce fichier."); return; }
    const r = await fenetre(`<h3>Ajouter ${questions.length} question${questions.length > 1 ? "s" : ""} ?</h3>
      <p>Elles seront placées à la suite des ${q.questions.length} questions du quiz.${erreurs.length ? ` ${erreurs.length} ligne${erreurs.length > 1 ? "s" : ""} illisible${erreurs.length > 1 ? "s" : ""} seront ignorée${erreurs.length > 1 ? "s" : ""} (${erreurs.slice(0, 4).map(x => "ligne " + x.ligne).join(", ")}).` : ""}</p>`,
      [["Annuler", "second"], ["Ajouter", ""]]);
    if (r.k !== 1) return;
    q.questions = q.questions.filter(x => x.t.trim() || x.p.some(p => p.trim()));
    q.questions.push(...normaliser({ questions }, "local").questions);
    sauver(); transition(() => dessiner(), true);
    toast(`${questions.length} question${questions.length > 1 ? "s" : ""} ajoutée${questions.length > 1 ? "s" : ""}.`);
  };
  dessiner();
  if (!q.titre) $("#titre").focus();
}
// Nombre de copies déjà corrigées pour un quiz.
function nbCopiesCorrigees(id) {
  const n = lire(CLE_NOTES, {})[id]; if (!n) return 0;
  return ((Array.isArray(n) ? n : n.lignes) || []).filter(l => l.rep && l.rep.trim()).length;
}

/* ---------- Feuilles de réponse ---------- */
function incomplet(q) {
  if (!problemes(q).length) return false;
  toast("Ce quiz a des questions à compléter."); location.replace("#/modifier/" + q.id); return true;
}
// Nombre de versions d'un quiz (1 ou 2). Pour un quiz du dépôt, le réglage reste dans ce navigateur.
export function versionsDe(q) { return q.source === "depot" ? ((meta().versions || {})[q.id] || 1) : (q.versions || 1); }
function changerVersions(q, v) {
  if (q.source === "depot") majMeta({ versions: { ...(meta().versions || {}), [q.id]: v } });
  else { q.versions = v; enregistrer(q); }
}
function feuilles(id) {
  const q = trouver(id); if (!q) { location.replace("#/"); return; }
  if (incomplet(q)) return;
  document.title = "Feuilles : " + q.titre;
  liensBarre(); sousBarre(q, "feuilles");
  const n = q.questions.length, deuxPossible = n <= 14;
  const r = { parPage: deuxPossible ? 2 : 1, exemplaires: 1, corrige: true, sujet: false, versions: versionsDe(q) };
  vue.innerHTML = `
    <header class="entete">
      <div><h1>Feuilles</h1><p>Grilles réponse, sujet papier et corrigé. Imprimez directement, ou choisissez « Enregistrer au format PDF » dans la fenêtre d'impression.</p></div>
      <div class="actions"><button class="btn" id="imprimer">Imprimer ou enregistrer en PDF</button></div>
    </header>
    <div class="feuilles-zone">
      <aside class="reglages" aria-label="Réglages d'impression">
        <div><h2 class="h-reglage">Contenu</h2>
          <div class="segments" id="sujet"><button data-v="0">Grilles seules</button><button data-v="1">Sujet et grilles</button></div>
          <small>Le sujet papier reprend les questions, formules, code et images : pour un absent, un tiers-temps ou une séance sans vidéoprojecteur.</small></div>
        <div><h2 class="h-reglage">Versions</h2>
          <div class="segments" id="versions"><button data-v="1">Une seule</button><button data-v="2">A et B</button></div>
          <small>La version B mélange l'ordre des questions et des propositions. Le scan reconnaît la version de chaque grille et remet les réponses dans l'ordre.</small></div>
        <div><h2 class="h-reglage">Grilles par feuille A4</h2>
          <div class="segments" id="parPage"><button data-v="1">Une</button><button data-v="2" ${deuxPossible ? "" : "disabled"}>Deux, à couper</button></div>
          <small>${deuxPossible ? "Deux grilles par feuille divisent les photocopies par deux." : "Plus de 14 questions : une grille par feuille."}</small></div>
        <div><h2 class="h-reglage"><label for="exemplaires">Feuilles de grilles par version</label></h2><input type="number" id="exemplaires" min="1" max="40" value="1">
          <small>Une seule suffit si vous photocopiez ensuite.</small></div>
        <label class="interrupteur">Ajouter le corrigé et le barème <input type="checkbox" id="corrige" checked></label>
        <p class="note-scan">Les carrés noirs et le code imprimé sous chaque grille permettent de la scanner. Réimprimez les grilles après avoir changé les questions ou leurs propositions.</p>
      </aside>
      <div class="apercu" id="apercu" style="view-transition-name:apercu"></div>
    </div>`;
  const maj = () => {
    $$("#parPage button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.v === r.parPage));
    $$("#sujet button").forEach(b => b.setAttribute("aria-pressed", !!+b.dataset.v === r.sujet));
    $$("#versions button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.v === r.versions));
    $("#apercu").innerHTML = pagesFeuilles(q, r);
  };
  const segment = (sel, f) => $(sel).onclick = e => { const b = e.target.closest("button"); if (b && !b.disabled) { f(+b.dataset.v); transition(maj, true); } };
  segment("#parPage", v => r.parPage = v);
  segment("#sujet", v => r.sujet = !!v);
  segment("#versions", v => { r.versions = v; changerVersions(q, v); });
  $("#exemplaires").oninput = e => { r.exemplaires = Math.min(40, Math.max(1, parseInt(e.target.value, 10) || 1)); maj(); };
  $("#corrige").onchange = e => { r.corrige = e.target.checked; transition(maj, true); };
  $("#imprimer").onclick = () => print();
  maj();
}
function formeGrise(L, pleine) {
  return FORMES[L].replace("<svg ", `<svg fill="${pleine ? "#000" : "#B5B5B5"}" stroke="#000" stroke-width="5" `);
}
const enTete = (q, droite) => `<div class="f-tete"><span>${[q.classe, q.seance].filter(Boolean).map(esc).join(", ")}</span><span>${droite}</span></div>`;
// Sujet papier d'une version : énoncés et propositions mis en forme, sur deux colonnes.
function sujetHtml(q, qv, v, V) {
  return `<div class="page-a4 page-libre"><div class="pleine f-sujet">
    ${enTete(q, V > 1 ? `<b>Version ${NOMS_VERSIONS[v]}</b>` : "Sujet")}
    <div class="f-titre">${esc(q.titre)}</div>
    <div class="s-noms">Nom <span></span> Prénom <span></span></div>
    <p class="s-consigne">Répondez sur la grille réponse${V > 1 ? ` de la version ${NOMS_VERSIONS[v]}` : ""} : pour chaque question, cochez une seule case.</p>
    <ol class="s-questions">${qv.questions.map(x => `<li><div class="s-enonce rendu">${rendre(x.t, { colorer: false })}</div>
      <ul class="s-props">${x.p.map((p, j) => `<li>${formeGrise(LETTRES[j], false).replace("<svg ", '<svg class="s-forme" ')}<b>${LETTRES[j]}</b><span class="rendu">${rendre(p, { colorer: false })}</span></li>`).join("")}</ul></li>`).join("")}</ol>
  </div></div>`;
}
function pagesFeuilles(q, r) {
  let html = "";
  for (let v = 0; v < r.versions; v++) {
    const qv = quizVersion(q, v);
    if (r.sujet) html += sujetHtml(q, qv, v, r.versions);
    const g = grilleHtml(qv, false, v, q, r.versions);
    for (let e = 0; e < r.exemplaires; e++) {
      html += r.parPage === 2
        ? `<div class="page-a4"><div class="demi">${g}</div><div class="demi">${g}</div></div>`
        : `<div class="page-a4"><div class="pleine">${g}</div></div>`;
    }
  }
  if (r.corrige) {
    const total = totalPoints(q), uniforme = q.questions.every(x => (x.coef ?? 1) === 1);
    const lignes = q.questions.map((x, k) => `<tr><td>${k + 1}</td><td>${formeGrise(x.ok, true).replace("<svg ", '<svg style="width:3.4mm;height:3.4mm;vertical-align:-.5mm" ')} ${x.ok}</td><td class="rendu">${rendre(x.p[LETTRES.indexOf(x.ok)], { colorer: false })}</td><td class="rendu">${rendre(x.calc, { colorer: false })}</td><td class="rendu">${rendre(x.piege, { colorer: false })}</td>${uniforme ? "" : `<td>${fr(x.coef ?? 1)}</td>`}</tr>`).join("");
    const pas = total <= 20 ? 1 : Math.ceil(total / 20);
    const ks = []; for (let k = 0; k <= total; k += pas) ks.push(k); if (ks[ks.length - 1] !== total) ks.push(total);
    const correspondanceB = r.versions > 1 ? (() => {
      const qb = quizVersion(q, 1);
      return `<h3>Version B</h3><div class="f-correspondance">${qb.questions.map((x, i) => `<span><b>B${i + 1}</b> ${x.ok}</span>`).join("")}</div>`;
    })() : "";
    html += `<div class="page-a4 page-libre"><div class="pleine f-corrige">
      ${enTete(q, "Corrigé et barème")}
      <div class="f-titre">${esc(q.titre)}${r.versions > 1 ? " (version A, ordre du quiz)" : ""}</div>
      <table class="f-table"><tr><th>Q</th><th>Réponse</th><th>Proposition</th><th>Correction</th><th>Erreur à éviter</th>${uniforme ? "" : "<th>Coef.</th>"}</tr>${lignes}</table>
      ${correspondanceB}
      <div class="f-bloc-bareme"><h3>Barème</h3>
      <div style="font-size:9.5pt">Note sur 20 = ${fr(q.base)} + ${fr(Math.round((20 - q.base) / total * 100) / 100)} par point${uniforme ? " (un point par bonne réponse)" : `, sur ${fr(total)} points`}. Une ligne avec deux cases cochées compte comme une réponse fausse.</div>
      <table class="f-bareme"><tr><td>Points</td>${ks.map(k => `<td>${fr(k)}</td>`).join("")}</tr><tr><td>Note sur 20</td>${ks.map(k => `<td>${fr(noteSur20(q, k))}</td>`).join("")}</tr></table></div>
    </div></div>`;
    for (let v = 0; v < r.versions; v++) {
      const g = grilleHtml(quizVersion(q, v), true, v, q, r.versions);
      html += r.parPage === 2 ? `<div class="page-a4"><div class="demi">${g}</div></div>` : `<div class="page-a4"><div class="pleine">${g}</div></div>`;
    }
  }
  return html;
}

/* ---------- Correction des copies ---------- */
// Corrigé d'un quiz tel qu'il sert à noter : bonnes réponses, coefficients, points de départ.
const corrigeDe = q => ({ ok: q.questions.map(x => x.ok), coef: q.questions.map(x => x.coef ?? 1), base: q.base, date: Date.now() });
function differences(a, b) {
  const d = [];
  if (a.ok.length !== b.ok.length) d.push(`le quiz est passé de ${a.ok.length} à ${b.ok.length} questions`);
  for (let i = 0; i < Math.min(a.ok.length, b.ok.length); i++) {
    if (a.ok[i] !== b.ok[i]) d.push(`question ${i + 1} : bonne réponse ${a.ok[i]} devenue ${b.ok[i]}`);
    if ((a.coef[i] ?? 1) !== (b.coef[i] ?? 1)) d.push(`question ${i + 1} : coefficient ${fr(a.coef[i] ?? 1)} devenu ${fr(b.coef[i] ?? 1)}`);
  }
  if (a.base !== b.base) d.push(`points de départ ${fr(a.base)} devenus ${fr(b.base)}`);
  return d;
}
function corriger(id) {
  const q = trouver(id); if (!q) { location.replace("#/"); return; }
  if (incomplet(q)) return;
  document.title = "Corriger : " + q.titre;
  liensBarre(); sousBarre(q, "corriger");
  const toutes = lire(CLE_NOTES, {});
  const brut = toutes[q.id];
  const dossier = Array.isArray(brut) ? { lignes: brut } : (brut || { lignes: [] });
  // Le corrigé de référence est figé à la première copie : les notes ne changent jamais en silence.
  if (!dossier.cle && (dossier.lignes || []).some(l => l.rep)) dossier.cle = corrigeDe(q);
  const cle = () => dossier.cle || corrigeDe(q);
  const n = () => cle().ok.length;
  // Les espaces servent seulement à grouper les lettres ; un tiret ou un point marque une question sans réponse.
  const lettres = s => String(s).toUpperCase().replace(/[^ABCD.\-]/g, "").replace(/\./g, "-").slice(0, n());
  const quizNote = () => { const c = cle(); return { base: c.base, questions: c.ok.map((ok, i) => ({ ok, coef: c.coef[i] ?? 1 })) }; };
  const origine = l => versOrigine(q, l.v || 0, l.rep);
  const points = l => { const c = cle(), r = origine(l); return c.ok.reduce((a, ok, i) => a + (r[i] === ok ? (c.coef[i] ?? 1) : 0), 0); };
  const bonnes = l => { const c = cle(), r = origine(l); return c.ok.filter((ok, i) => r[i] === ok).length; };
  const complet = l => l.rep.length === n();
  // La version d'une copie est toujours conservée : celle lue sur la grille fait foi, même si le quiz
  // est repassé à une seule version depuis.
  let lignes = (dossier.lignes || []).map(l => ({ nom: String(l.nom || ""), rep: lettres(String(l.rep || "")), v: l.v === 1 ? 1 : 0, date: l.date || 0 }));
  const V = Math.max(versionsDe(q), lignes.some(l => l.v === 1) ? 2 : 1);
  const garder = () => {
    dossier.lignes = lignes.filter(l => l.nom.trim() || l.rep.trim());
    if (!dossier.cle && dossier.lignes.some(l => l.rep)) dossier.cle = corrigeDe(q);
    toutes[q.id] = dossier; ecrire(CLE_NOTES, toutes);
  };
  const uniforme = () => cle().coef.every(c => c === 1);

  vue.innerHTML = `
    <header class="entete">
      <div><h1>Corriger les copies</h1><p>Scannez les grilles pour tout remplir automatiquement, ou tapez pour chaque élève les lettres cochées dans l'ordre de sa grille, par exemple ACBD. Un tiret pour une question sans réponse ou avec deux cases.</p></div>
      <div class="actions">
        <button class="btn second" id="liste">Coller la liste de la classe</button>
        <button class="btn second" id="csv">Exporter les notes</button>
        <button class="btn" id="scanner">${ICONES.scanner}Scanner des copies</button>
      </div>
    </header>
    <div id="bandeau-corrige"></div>
    <div class="notes-barre"><div class="resume" id="resume"></div></div>
    <div class="tableau"><table>
      <caption class="visuel-cache">Copies corrigées</caption>
      <thead><tr><th scope="col" style="width:28%">Élève</th>${V > 1 ? '<th scope="col">Version</th>' : ""}<th scope="col">Réponses cochées</th><th scope="col">Détail</th><th scope="col" style="text-align:right">Bonnes</th><th scope="col" style="text-align:right">Note</th><th scope="col"><span class="visuel-cache">Retirer</span></th></tr></thead>
      <tbody id="corps"></tbody></table></div>
    <p class="aide-saisie">Entrée passe à l'élève suivant.${V > 1 ? " Choisissez la version écrite sur la grille : les réponses sont remises dans l'ordre du quiz pour la note." : ""}</p>
    <h2 class="section">Réussite par question</h2>
    <div class="stats"><div class="barres" id="barres"></div></div>`;

  function bandeau() {
    const z = $("#bandeau-corrige");
    if (!dossier.cle || !lignes.some(l => l.rep)) { z.innerHTML = ""; return; }
    const d = differences(dossier.cle, corrigeDe(q));
    if (!d.length) { z.innerHTML = ""; return; }
    z.innerHTML = `<div class="bandeau-corrige" role="status"><div><b>Le quiz a changé depuis la saisie des copies.</b>
      <span>Les notes ci-dessous utilisent toujours le corrigé d'origine. Changements : ${esc(d.slice(0, 6).join(" ; "))}${d.length > 6 ? ", et d'autres" : ""}.</span></div>
      <button class="btn petit" id="appliquer">Appliquer le nouveau corrigé</button></div>`;
    $("#appliquer").onclick = () => {
      const ancienne = dossier.cle; dossier.cle = corrigeDe(q);
      lignes.forEach(l => l.rep = lettres(l.rep)); garder(); tout();
      toast("Nouveau corrigé appliqué : les notes sont recalculées.", { texte: "Annuler", fn: () => { dossier.cle = ancienne; garder(); tout(); } });
    };
  }
  function ligneHtml(l, k) {
    const r = origine(l), c = cle(), N = n();
    const puces = c.ok.map((ok, j) => `<i class="${j < l.rep.length ? (r[j] === ok ? "bon" : "faux") : ""}"></i>`).join("");
    const choixV = V > 1 ? `<td><div class="segments mini" data-c="v">${NOMS_VERSIONS.map((nv, i) => `<button type="button" data-v="${i}" aria-pressed="${(l.v || 0) === i}" aria-label="Version ${nv}">${nv}</button>`).join("")}</div></td>` : "";
    return `<tr data-k="${k}">
      <td><input type="text" data-c="nom" placeholder="Nom de l'élève" aria-label="Nom de l'élève" value="${esc(l.nom)}"></td>
      ${choixV}
      <td><input type="text" class="rep-saisie" data-c="rep" maxlength="${N}" aria-label="Réponses cochées" placeholder="${"·".repeat(Math.min(N, 12))}" value="${esc(l.rep)}" autocomplete="off" spellcheck="false"></td>
      <td><div class="puces">${puces}</div></td>
      <td class="note">${l.rep ? (uniforme() ? bonnes(l) + " / " + N : fr(points(l)) + " / " + fr(totalPoints(quizNote())) + " pts") : ""}</td>
      <td class="note">${complet(l) ? fr(noteSur20(quizNote(), points(l))) : ""}</td>
      <td><button class="icone" data-suppr aria-label="Retirer cette ligne" style="background:none">${ICONES.corbeille}</button></td></tr>`;
  }
  const colonnesCalculees = () => V > 1 ? [3, 4, 5] : [2, 3, 4];
  function majLigne(tr, k) {
    const t = document.createElement("tbody"); t.innerHTML = ligneHtml(lignes[k], k);
    colonnesCalculees().forEach(i => tr.children[i].innerHTML = t.firstElementChild.children[i].innerHTML);
  }
  function tout() {
    if (!lignes.length || lignes[lignes.length - 1].nom || lignes[lignes.length - 1].rep) lignes.push({ nom: "", rep: "", v: 0, date: 0 });
    $("#corps").innerHTML = lignes.map(ligneHtml).join("");
    stats(); bandeau();
  }
  function stats() {
    const finies = lignes.filter(l => l.rep && complet(l)), qn = quizNote();
    const notes = finies.map(l => noteSur20(qn, points(l)));
    const moy = notes.length ? Math.round(notes.reduce((a, b) => a + b, 0) / notes.length * 100) / 100 : null;
    $("#resume").innerHTML = `<div><b>${finies.length}</b><span>${finies.length > 1 ? "copies saisies" : "copie saisie"}</span></div><div><b>${moy === null ? "–" : fr(moy)}</b><span>moyenne sur 20</span></div>`;
    $("#barres").innerHTML = cle().ok.map((ok, j) => {
      const t = finies.length ? finies.filter(l => origine(l)[j] === ok).length / finies.length : 0;
      return `<div class="barre-q"><div class="colonne"><i class="${t < .5 && finies.length ? "faible" : ""}" style="height:${Math.round(t * 100)}%"></i></div><b>${finies.length ? Math.round(t * 100) + " %" : "–"}</b>Q${j + 1}</div>`;
    }).join("");
  }
  $("#corps").addEventListener("input", e => {
    const tr = e.target.closest("tr"), k = +tr.dataset.k, c = e.target.dataset.c;
    if (!c) return;
    if (c === "rep") { const v = lettres(e.target.value); if (v !== e.target.value) e.target.value = v; lignes[k].date = Date.now(); }
    lignes[k][c] = e.target.value; garder();
    const ancien = tr.querySelector("[data-c=" + c + "]"), pos = ancien.selectionStart;
    majLigne(tr, k);
    if (k === lignes.length - 1 && (lignes[k].nom || lignes[k].rep)) {
      lignes.push({ nom: "", rep: "", v: 0, date: 0 }); const t = document.createElement("tbody"); t.innerHTML = ligneHtml(lignes[k + 1], k + 1); $("#corps").appendChild(t.firstElementChild);
    }
    ancien.setSelectionRange(pos, pos); stats(); bandeau();
  });
  $("#corps").addEventListener("keydown", e => {
    if (e.key !== "Enter" || !e.target.dataset.c) return;
    e.preventDefault();
    const tr = e.target.closest("tr"), suivant = tr.nextElementSibling;
    if (e.target.dataset.c === "nom") $("[data-c=rep]", tr).focus();
    else if (suivant) $(lignes[+suivant.dataset.k].nom ? "[data-c=rep]" : "[data-c=nom]", suivant).focus();
  });
  $("#corps").addEventListener("click", e => {
    const bv = e.target.closest("[data-c=v] button");
    if (bv) {
      const tr = bv.closest("tr"), k = +tr.dataset.k;
      lignes[k].v = +bv.dataset.v; lignes[k].date = Date.now(); garder();
      tr.querySelectorAll("[data-c=v] button").forEach(x => x.setAttribute("aria-pressed", x === bv));
      majLigne(tr, k); stats(); return;
    }
    if (!e.target.closest("[data-suppr]")) return;
    const k = +e.target.closest("tr").dataset.k, [retiree] = lignes.splice(k, 1); garder(); tout();
    if (retiree.nom || retiree.rep) toast(`${retiree.nom || "Copie"} retirée.`, { texte: "Annuler", fn: () => { lignes.splice(k, 0, retiree); garder(); tout(); } });
  });
  $("#liste").onclick = async () => {
    const r = await fenetre(`<h3>Liste de la classe</h3><p>Un élève par ligne, copié depuis votre logiciel de vie scolaire ou un tableur.</p><label class="visuel-cache" for="noms">Noms des élèves</label><textarea id="noms" placeholder="Dupont Léa&#10;Martin Inès"></textarea>`, [["Annuler", "second"], ["Ajouter les élèves", ""]]);
    if (r.k !== 1) return;
    const noms = $("#noms", r.panneau).value.split(/\r?\n/).map(s => s.split("\t")[0].trim()).filter(Boolean);
    const deja = new Set(lignes.map(l => l.nom.trim().toLowerCase()));
    lignes = lignes.filter(l => l.nom.trim() || l.rep.trim());
    noms.forEach(nm => { if (!deja.has(nm.toLowerCase())) lignes.push({ nom: nm, rep: "", v: 0, date: 0 }); });
    garder(); tout(); toast(noms.length > 1 ? noms.length + " élèves ajoutés." : "1 élève ajouté.");
    const p = $("#corps [data-c=rep]"); if (p) p.focus();
  };
  $("#scanner").onclick = async () => {
    const connus = lignes.filter(l => l.nom.trim() && !l.rep).map(l => l.nom.trim());
    const tousNoms = lignes.filter(l => l.nom.trim()).map(l => l.nom.trim());
    const lus = await ouvrirScanner({ ...q, versions: V }, connus.length ? connus : tousNoms);
    if (!lus || !lus.length) return;
    lignes = lignes.filter(l => l.nom.trim() || l.rep.trim());
    let deja = 0;
    lus.forEach(({ nom, rep, v }) => {
      const l = lignes.find(x => x.nom.trim().toLowerCase() === nom.toLowerCase());
      const donnees = { rep: lettres(rep), v: v === 1 ? 1 : 0, date: Date.now() };
      if (l) { Object.assign(l, donnees); deja++; } else lignes.push({ nom, ...donnees });
    });
    garder();
    // Une grille B lue alors que le quiz n'avait qu'une version : on affiche la colonne des versions.
    if (V === 1 && lus.some(l => l.v === 1)) { corriger(id); } else tout();
    toast(`${lus.length} copie${lus.length > 1 ? "s" : ""} ajoutée${lus.length > 1 ? "s" : ""}` + (deja && deja < lus.length ? `, dont ${deja} déjà dans la liste` : "") + ".");
  };
  $("#csv").onclick = () => {
    const l = lignes.filter(x => x.nom.trim() || x.rep.trim());
    if (!l.length) { toast("Aucune copie saisie pour l'instant."); return; }
    const qn = quizNote();
    const csv = "﻿Élève;" + (V > 1 ? "Version;" : "") + "Réponses;Points;Note sur 20\n" + l.map(x => {
      const ok = complet(x);
      return [x.nom, ...(V > 1 ? [NOMS_VERSIONS[x.v || 0]] : []), x.rep, ok ? fr(points(x)) : "", ok ? fr(noteSur20(qn, points(x))) : ""].map(v => `"${String(v).replace(/"/g, '""')}"`).join(";");
    }).join("\n");
    telecharger("notes-" + slug(q.titre) + ".csv", csv, "text/csv;charset=utf-8");
  };
  tout();
  const premier = $("#corps [data-c=nom]"); if (premier && !lignes[0].nom) premier.focus();
}

/* ---------- Sauvegarde, restauration, corbeille ---------- */
const dateLongue = t => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) + " à " + new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const octets = n => n < 1e6 ? Math.round(n / 1e3) + " ko" : fr(Math.round(n / 1e5) / 10) + " Mo";
async function pageSauvegarde() {
  document.title = "Sauvegarde"; liensBarre(); sousBarre(null);
  const m = meta(), nbQuiz = Object.keys(lire(CLE_QUIZ, {})).length;
  const nbCopies = Object.values(lire(CLE_NOTES, {})).reduce((a, n) => a + ((Array.isArray(n) ? n : n.lignes) || []).filter(l => l.rep).length, 0);
  const aJour = m.derniereSauvegarde && m.derniereSauvegarde >= (m.derniereModif || 0);
  const corb = corbeille();
  vue.innerHTML = `
    <header class="entete"><div><h1>Sauvegarde</h1>
      <p>Vos quiz et vos notes sont rangés dans ce navigateur. Un fichier de sauvegarde les protège et vous permet de les retrouver sur un autre ordinateur : rangez-le sur une clé USB, dans un Drive ou dans Classroom.</p></div></header>
    <div class="cartes-reglages">
      <section class="carte-reglage">
        <h2>Fichier de sauvegarde</h2>
        <p class="etat-sauvegarde-page ${aJour ? "ok" : "attention"}">${m.derniereSauvegarde ? (aJour ? "À jour. " : "Des modifications ne sont pas encore sauvegardées. ") + "Dernière sauvegarde le " + dateLongue(m.derniereSauvegarde) + "." : "Aucune sauvegarde pour l'instant."}</p>
        <p>${nbQuiz} quiz créé${nbQuiz > 1 ? "s" : ""} ici et ${nbCopies} copie${nbCopies > 1 ? "s" : ""} corrigée${nbCopies > 1 ? "s" : ""}, images comprises.</p>
        <div class="actions"><button class="btn" id="sauver">Télécharger une sauvegarde</button></div>
      </section>
      <section class="carte-reglage">
        <h2>Restaurer</h2>
        <p>Reprenez une sauvegarde, par exemple sur un autre ordinateur. Avant de rien changer, le site vous montre ce qu'elle contient et ce qui serait remplacé.</p>
        <div class="actions"><button class="btn second" id="restaurer">Choisir un fichier de sauvegarde</button></div>
        <input type="file" id="fichier-sauvegarde" accept=".json,application/json" hidden>
      </section>
      <section class="carte-reglage">
        <h2>Espace de stockage</h2>
        <p id="espace">Calcul en cours.</p>
      </section>
      <section class="carte-reglage large">
        <h2>Corbeille</h2>
        ${corb.length ? `<p>Un quiz supprimé reste ici 30 jours, avec ses notes.</p><ul class="liste-corbeille">${corb.map(c => `
          <li data-id="${esc(c.quiz.id)}"><div><b>${esc(c.quiz.titre || "Quiz sans titre")}</b><span>Supprimé le ${dateLongue(c.date)}${c.notes ? ", avec ses notes" : ""}</span></div>
          <button class="btn second petit" data-restaurer>Restaurer</button><button class="btn danger petit" data-effacer>Supprimer définitivement</button></li>`).join("")}</ul>`
          : `<p>La corbeille est vide.</p>`}
      </section>
    </div>`;
  $("#sauver").onclick = async () => {
    const jour = new Date().toISOString().slice(0, 10);
    telecharger(`quiz-en-classe-sauvegarde-${jour}.json`, JSON.stringify(sauvegarde()), "application/json");
    await majMeta({ derniereSauvegarde: Date.now() });
    toast("Sauvegarde téléchargée. Rangez-la en lieu sûr."); pageSauvegarde();
  };
  $("#restaurer").onclick = () => $("#fichier-sauvegarde").click();
  $("#fichier-sauvegarde").onchange = async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try { const brut = JSON.parse(await f.text()); if (brut.format !== FORMAT) throw new Error(); restaurerFichier(brut); }
    catch (err) { toast("Ce fichier n'est pas une sauvegarde de Quiz en classe."); }
  };
  $$(".liste-corbeille li").forEach(li => {
    const id = li.dataset.id;
    $("[data-restaurer]", li).onclick = async () => { await restaurerDeLaCorbeille(id); toast("Quiz restauré."); pageSauvegarde(); };
    $("[data-effacer]", li).onclick = async () => {
      const r = await fenetre(`<h3>Supprimer définitivement ?</h3><p>Le quiz et ses notes seront effacés de ce navigateur. Une sauvegarde faite auparavant les contient encore.</p>`, [["Annuler", "second"], ["Supprimer définitivement", ""]]);
      if (r.k === 1) { await viderDeLaCorbeille(id); pageSauvegarde(); }
    };
  });
  const e = await espaceUtilise();
  let protege = false; try { protege = await navigator.storage.persisted(); } catch (er) { /* inconnu */ }
  const z = $("#espace");
  if (z) z.textContent = (e ? `${octets(e.utilise)} utilisés sur ${octets(e.total)} disponibles. ` : "") +
    (protege ? "Le navigateur s'est engagé à ne pas effacer ces données de lui-même." : "Le navigateur peut effacer ces données s'il manque de place : gardez une sauvegarde récente.");
}
async function restaurerFichier(s) {
  const c = comparer(s), n = Object.keys(s.quiz || {}).length;
  const r = await fenetre(`<h3>Restaurer la sauvegarde du ${dateLongue(s.date)}</h3>
    <p>Elle contient ${n} quiz et les notes de ${c.notes} quiz.</p>
    <ul class="resume-restauration">
      <li><b>${c.nouveaux}</b> quiz absent${c.nouveaux > 1 ? "s" : ""} de ce navigateur</li>
      <li><b>${c.plusRecents}</b> plus récent${c.plusRecents > 1 ? "s" : ""} que la version d'ici</li>
      <li><b>${c.plusAnciens}</b> plus ancien${c.plusAnciens > 1 ? "s" : ""} que la version d'ici</li>
      <li><b>${c.identiques}</b> identique${c.identiques > 1 ? "s" : ""}</li></ul>
    <p>Fusionner garde, pour chaque quiz et chaque copie, la version la plus récente. Remplacer efface d'abord tout ce qui est dans ce navigateur.</p>`,
    [["Annuler", "second"], ["Tout remplacer", "second"], ["Fusionner", ""]], "panneau-large");
  if (r.k < 1) return;
  if (r.k === 1) {
    const ok = await fenetre(`<h3>Tout remplacer ?</h3><p>Les quiz et les notes actuels de ce navigateur seront effacés et remplacés par ceux de la sauvegarde.</p>`, [["Annuler", "second"], ["Remplacer", ""]]);
    if (ok.k !== 1) return;
  }
  await restaurer(s, r.k === 1 ? "remplacer" : "fusionner");
  Object.values(lire(CLE_QUIZ, {})).forEach(q => enregistrerImages(q.images));
  toast("Sauvegarde restaurée."); location.hash = "#/"; router();
}

/* ---------- Banque de questions ---------- */
function banque() {
  document.title = "Banque de questions"; liensBarre(); sousBarre(null);
  const toutes = tous().flatMap(q => q.questions.map((x, k) => ({ q, x, k })));
  const etiquettes = [...new Set(toutes.flatMap(e => e.x.tags))].sort((a, b) => a.localeCompare(b, "fr"));
  const choisies = new Set();
  let filtreTag = "", recherche = "";
  vue.innerHTML = `
    <header class="entete"><div><h1>Banque de questions</h1>
      <p>Toutes les questions de vos quiz, à rechercher par mot ou par étiquette pour composer un nouveau quiz ou compléter un quiz existant.</p></div></header>
    <div class="banque-outils">
      <label class="recherche"><span class="visuel-cache">Rechercher</span><input type="search" id="recherche" placeholder="Rechercher dans les énoncés et les propositions" autocomplete="off"></label>
      <div class="filtres" role="group" aria-label="Étiquettes">${etiquettes.length ? `<button class="filtre" data-tag="" aria-pressed="true">Toutes</button>` + etiquettes.map(t => `<button class="filtre" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join("") : ""}</div>
    </div>
    <div class="banque-liste" id="banque-liste"></div>
    <div class="barre-selection" id="barre-selection" hidden>
      <span id="nb-choisies"></span>
      <button class="btn second petit" id="ajouter-a">Ajouter à un quiz</button>
      <button class="btn petit" id="creer">Créer un quiz</button>
    </div>`;
  const correspond = e => {
    if (filtreTag && !e.x.tags.includes(filtreTag)) return false;
    if (!recherche) return true;
    const texte = (texteSimple(e.x.t) + " " + e.x.p.map(texteSimple).join(" ") + " " + e.q.titre + " " + e.x.tags.join(" ")).toLowerCase();
    return recherche.split(/\s+/).every(m => texte.includes(m));
  };
  const cle = e => e.q.id + ":" + e.k;
  function dessiner() {
    const vues = toutes.filter(correspond);
    $("#banque-liste").innerHTML = vues.length ? vues.slice(0, 300).map(e => `
      <label class="banque-item ${choisies.has(cle(e)) ? "choisie" : ""}" data-cle="${esc(cle(e))}">
        <input type="checkbox" ${choisies.has(cle(e)) ? "checked" : ""} aria-label="Choisir cette question">
        <div class="bi-corps">
          <div class="bi-enonce rendu">${rendre(e.x.t)}</div>
          <div class="bi-props">${e.x.p.map((p, j) => `<span class="${LETTRES[j] === e.x.ok ? "juste" : ""}">${FORMES[LETTRES[j]]}<span class="rendu">${rendre(p, { colorer: false })}</span></span>`).join("")}</div>
          <div class="bi-meta"><span>${esc(e.q.titre)}, question ${e.k + 1}</span>${e.x.tags.map(t => `<i>${esc(t)}</i>`).join("")}</div>
        </div></label>`).join("") : `<div class="biblio-vide"><h3>Aucune question trouvée</h3><p>Essayez un autre mot ou une autre étiquette.</p></div>`;
    majSelection();
  }
  function majSelection() {
    $("#barre-selection").hidden = !choisies.size;
    $("#nb-choisies").textContent = choisies.size > 1 ? `${choisies.size} questions choisies` : "1 question choisie";
  }
  const questionsChoisies = () => toutes.filter(e => choisies.has(cle(e))).map(e => {
    const x = structuredClone(e.x);
    // Les images utilisées voyagent avec la question.
    const imgs = {}; [x.t, ...x.p, x.calc, x.piege].flatMap(imagesDe).forEach(id => { if (e.q.images[id]) imgs[id] = e.q.images[id]; });
    return { x, imgs };
  });
  $("#banque-liste").addEventListener("change", e => {
    const item = e.target.closest(".banque-item"); if (!item) return;
    if (e.target.checked) choisies.add(item.dataset.cle); else choisies.delete(item.dataset.cle);
    item.classList.toggle("choisie", e.target.checked); majSelection();
  });
  let attente = null;
  $("#recherche").addEventListener("input", e => { clearTimeout(attente); attente = setTimeout(() => { recherche = e.target.value.trim().toLowerCase(); dessiner(); }, 120); });
  $$(".filtre").forEach(b => b.onclick = () => { filtreTag = b.dataset.tag; $$(".filtre").forEach(x => x.setAttribute("aria-pressed", x === b)); dessiner(); });
  $("#creer").onclick = () => {
    const qs = questionsChoisies();
    const q = normaliser({ id: nouvelId(), titre: "", base: 8, questions: qs.map(c => c.x), images: Object.assign({}, ...qs.map(c => c.imgs)) }, "local");
    enregistrer(q); toast(`Quiz créé avec ${qs.length} question${qs.length > 1 ? "s" : ""}.`); location.hash = "#/modifier/" + q.id;
  };
  $("#ajouter-a").onclick = e => {
    const cibles = locaux().sort((a, b) => (b.modifie || 0) - (a.modifie || 0)).slice(0, 15);
    if (!cibles.length) { toast("Créez d'abord un quiz dans ce navigateur."); return; }
    menu(e.currentTarget, cibles.map(c => [esc(c.titre || "Quiz sans titre"), () => {
      const qs = questionsChoisies(), q = trouver(c.id);
      q.questions.push(...qs.map(x => x.x)); Object.assign(q.images, ...qs.map(x => x.imgs));
      enregistrer(q); toast(`${qs.length} question${qs.length > 1 ? "s" : ""} ajoutée${qs.length > 1 ? "s" : ""} à « ${q.titre} ».`);
      location.hash = "#/modifier/" + q.id;
    }]));
  };
  dessiner();
}

/* ---------- Projection ---------- */
async function projeter(id) {
  const q = trouver(id); if (!q) { location.replace("#/"); return; }
  if (incomplet(q)) return;
  document.title = "Projection : " + q.titre; sousBarre(null);
  const { lancerProjection } = await import("./projection.js");
  quitterVue = lancerProjection(q, () => { location.hash = q.id === "partage" ? "#/partage/" + codePartage : "#/"; });
}

/* ---------- Quiz reçu par un lien ---------- */
async function recevoir(code) {
  liensBarre(); sousBarre(null);
  try { partage = normaliser(await decoder(code), "partage"); partage.id = "partage"; codePartage = code; }
  catch (e) { vue.innerHTML = `<header class="entete"><div><h1>Lien illisible</h1><p>Ce lien de partage est incomplet. Demandez à la personne de vous le renvoyer en entier.</p></div></header>`; return; }
  const q = partage;
  vue.innerHTML = `
    <header class="entete"><div><h1>Quiz reçu</h1><p>Quelqu'un vous a partagé ce quiz. Ajoutez-le à votre bibliothèque pour le garder, le modifier et corriger les copies.</p></div></header>
    <div class="grille-quiz"><article class="carte"><div class="carte-art">${artQuiz(q)}</div><div class="carte-corps">
      <div class="carte-meta">${esc([q.classe, q.seance].filter(Boolean).join(", "))}</div>
      <h3>${esc(q.titre)}</h3><div class="carte-qn">${q.questions.length} questions</div>
      <div class="carte-actions"><button class="btn petit" id="ajouter">Ajouter à ma bibliothèque</button><a class="btn second petit" href="#/projeter/partage">Projeter</a></div>
    </div></article></div>`;
  $("#ajouter").onclick = () => {
    const copie = normaliser({ ...structuredClone(nettoyer(q)), id: nouvelId() }, "local");
    enregistrer(copie); partage = null; toast("Ajouté à votre bibliothèque."); location.hash = "#/";
  };
}

/* ---------- Démarrage ---------- */
(async () => {
  await chargerDonnees(() => toast("Enregistrement impossible : l'espace du navigateur est peut-être plein. Faites une sauvegarde."));
  Object.values(lire(CLE_QUIZ, {})).forEach(q => enregistrerImages(q.images));
  await Promise.all([chargerDepot(), chargerRiche()]);
  // Accès en lecture pour les tests automatiques.
  window.quizEnClasse = { donnees: () => ({ quiz: lire(CLE_QUIZ, {}), notes: lire(CLE_NOTES, {}), corbeille: corbeille() }) };
  router();
})();

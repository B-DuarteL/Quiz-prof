// Quiz en classe : bibliothèque, éditeur, feuilles de réponse, correction et partage.
// Site statique pour GitHub Pages. Les quiz du dépôt sont dans quizzes/ ; ceux créés ici
// restent dans ce navigateur (localStorage) et se partagent par lien ou par fichier.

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
  corbeille: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
// Espaces insécables de la typographie française devant % € : ; ? !
export const typo = s => String(s ?? "").replace(/ ([%;?!])/g, "\u202f$1").replace(/ ([€:])/g, "\u00a0$1");
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vue = $("#vue");

/* ---------- Stockage ---------- */
const CLE_QUIZ = "quizenclasse.quiz.v1", CLE_NOTES = "quizenclasse.notes.v1";
const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch (e) { return defaut; } };
const ecrire = (cle, val) => { try { localStorage.setItem(cle, JSON.stringify(val)); return true; } catch (e) { toast("Impossible d'enregistrer dans ce navigateur."); return false; } };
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
function supprimer(id) { const base = lire(CLE_QUIZ, {}); delete base[id]; ecrire(CLE_QUIZ, base); }
const nouvelId = () => "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function normaliser(q, source) {
  const n = {
    id: String(q.id || nouvelId()), titre: String(q.titre || "Quiz sans titre"), classe: String(q.classe || ""),
    seance: String(q.seance || ""), accroche: String(q.accroche || ""), base: Number.isFinite(+q.base) ? Math.min(19, Math.max(0, +q.base)) : 8,
    questions: (Array.isArray(q.questions) ? q.questions : []).map(x => ({
      t: String(x.t || ""), p: LETTRES.map((L, j) => String((x.p || [])[j] ?? "")),
      ok: LETTRES.includes(x.ok) ? x.ok : "", calc: String(x.calc || ""), piege: String(x.piege || "")
    })),
    modifie: q.modifie || 0, source
  };
  return n;
}
function nettoyer(q) {
  const { source, ...reste } = q;
  return reste;
}

export function problemes(q) {
  const liste = [];
  if (!q.questions.length) liste.push({ k: -1, m: "Le quiz n'a aucune question." });
  q.questions.forEach((x, k) => {
    const m = [];
    if (!x.t.trim()) m.push("l'énoncé est vide");
    if (x.p.some(p => !p.trim())) m.push("une proposition est vide");
    else if (new Set(x.p.map(p => p.trim())).size < 4) m.push("deux propositions sont identiques");
    if (!x.ok) m.push("la bonne réponse n'est pas choisie");
    if (m.length) liste.push({ k, m: m.join(", ") });
  });
  return liste;
}
export const noteSur20 = (q, bonnes) => {
  const n = q.questions.length || 1;
  return Math.round((q.base + (20 - q.base) * bonnes / n) * 4) / 4;
};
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
  const url = location.origin + location.pathname + "#/partage/" + await encoder(q);
  try { await navigator.clipboard.writeText(url); toast("Lien copié. Il contient tout le quiz."); }
  catch (e) { fenetre(`<h3>Lien de partage</h3><p>Copiez ce lien : il contient tout le quiz.</p><textarea readonly>${esc(url)}</textarea>`, [["Fermer", "second"]]); }
}

/* ---------- Petits composants ---------- */
let minuteurToast = null;
export function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("vu");
  clearTimeout(minuteurToast); minuteurToast = setTimeout(() => t.classList.remove("vu"), 2600);
}
function fenetre(html, boutons = []) {
  return new Promise(resoudre => {
    const v = document.createElement("div"); v.className = "voile";
    v.innerHTML = `<div class="panneau" role="dialog" aria-modal="true">${html}<div class="actions">${boutons.map(([t, c], k) => `<button class="btn ${c || ""}" data-k="${k}">${t}</button>`).join("")}</div></div>`;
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
function liensBarre(liens) { $("#barre-liens").innerHTML = liens.map(([t, h]) => `<a href="${h}">${t}</a>`).join(""); }

/* ---------- Routeur ---------- */
const routes = [
  [/^#\/?$/, bibliotheque],
  [/^#\/modifier\/(.+)$/, editeur],
  [/^#\/feuilles\/(.+)$/, feuilles],
  [/^#\/corriger\/(.+)$/, corriger],
  [/^#\/projeter\/(.+)$/, projeter],
  [/^#\/partage\/(.+)$/, recevoir]
];
let quitterVue = null;
// Rang des pages : il donne le sens du glissement (vers l'avant ou vers l'arrière).
const RANG = { "": 0, partage: 0, modifier: 1, feuilles: 2, corriger: 3, projeter: 9 };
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
  liensBarre([["Bibliothèque", "#/"]]);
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
    <div class="section-tete">
      <h2>Bibliothèque</h2>
      <div class="actions">
        <button class="btn second" id="importer">Importer un fichier</button>
        <button class="btn" id="nouveau">${ICONES.plus}Nouveau quiz</button>
      </div>
    </div>
    ${liste.length ? `<div class="grille-quiz">${liste.map(carte).join("")}</div>` :
      `<div class="vide"><h3>Aucun quiz pour l'instant</h3><p>Créez votre premier quiz ou importez un fichier.</p></div>`}
    <input type="file" id="fichier" accept=".json,application/json" hidden>`;

  dejaVu = true;
  $("#nouveau").onclick = () => {
    const q = normaliser({ id: nouvelId(), titre: "", base: 8, questions: [{}] }, "local");
    enregistrer(q); location.hash = "#/modifier/" + q.id;
  };
  $("#importer").onclick = () => $("#fichier").click();
  $("#fichier").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const brut = JSON.parse(await f.text());
      if (!brut || !Array.isArray(brut.questions) || !brut.questions.length) throw new Error("pas un quiz");
      const q = normaliser(brut, "local");
      if (tous().some(x => x.id === q.id)) q.id = nouvelId();
      enregistrer(q); toast("« " + q.titre + " » ajouté à la bibliothèque."); bibliotheque();
    } catch (err) { toast("Ce fichier n'est pas un quiz valide."); }
    e.target.value = "";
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
          const r = await fenetre(`<h3>Supprimer « ${esc(q.titre)} » ?</h3><p>Le quiz et les notes saisies seront effacés de ce navigateur.</p>`, [["Annuler", "second"], ["Supprimer", ""]]);
          if (r.k === 1) { supprimer(q.id); const n = lire(CLE_NOTES, {}); delete n[q.id]; ecrire(CLE_NOTES, n); bibliotheque(); toast("Quiz supprimé."); }
        }, "rouge"]);
      }
      menu(e.currentTarget, items);
    };
  });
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
  liensBarre([["Bibliothèque", "#/"]]);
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
        <label for="titre" class="visuel-cache">Titre du quiz</label>
        <input type="text" id="titre" class="titre-edit" placeholder="Titre du quiz" value="${esc(q.titre)}" autocomplete="off">
        <p>Enregistrement automatique. Cliquez sur une forme pour désigner la bonne réponse.</p>
      </div>
    </header>
    <section class="editeur-entete">
      <div class="champ"><label for="accroche">Phrase d'accueil projetée</label><input type="text" id="accroche" placeholder="Par défaut, le titre" value="${esc(q.accroche)}"></div>
      <div class="champ"><label for="classe">Classe</label><input type="text" id="classe" placeholder="CAP AAGA" value="${esc(q.classe)}"></div>
      <div class="champ"><label for="seance">Séance ou chapitre</label><input type="text" id="seance" placeholder="Séance 4" value="${esc(q.seance)}"></div>
      <div class="champ"><label for="base">Points de départ sur 20</label><input type="number" id="base" min="0" max="19" step="0.5" value="${q.base}"></div>
      <div class="champ large"><small id="bareme-texte" class="aide-bareme"></small></div>
    </section>
    <div id="questions"></div>
    <button class="ajouter" id="ajouter">Ajouter une question</button>`;

  ["titre", "accroche", "classe", "seance"].forEach(c => $("#" + c).addEventListener("input", e => {
    q[c] = e.target.value; sauver();
    if (c === "titre") $(".sb-titre b").textContent = typo(q.titre || "Nouveau quiz");
  }));
  $("#base").addEventListener("input", e => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) { q.base = Math.min(19, Math.max(0, v)); sauver(); bareme(); } });
  function bareme() {
    const n = q.questions.length;
    $("#bareme-texte").textContent = n ? `Note sur 20 = ${fr(q.base)} + ${fr(Math.round((20 - q.base) / n * 100) / 100)} par bonne réponse. Un élève qui répond au hasard obtient environ ${fr(noteSur20(q, n / 4))}.` : "";
  }
  function dessiner() {
    $("#questions").innerHTML = q.questions.map((x, k) => `
      <section class="q-edit" data-k="${k}" style="view-transition-name:qe-${uid(x)}">
        <div class="q-tete"><b>Question ${k + 1}</b>
          <button class="icone" data-a="haut" aria-label="Monter" ${k === 0 ? "disabled" : ""}>${ICONES.haut}</button>
          <button class="icone" data-a="bas" aria-label="Descendre" ${k === q.questions.length - 1 ? "disabled" : ""}>${ICONES.bas}</button>
          <button class="icone" data-a="dupliquer" aria-label="Dupliquer">${ICONES.copie}</button>
          <button class="icone" data-a="supprimer" aria-label="Supprimer">${ICONES.corbeille}</button>
        </div>
        <textarea rows="2" data-c="t" placeholder="Énoncé de la question">${esc(x.t)}</textarea>
        <div class="props">${LETTRES.map((L, j) => `
          <div class="prop ${x.ok === L ? "juste" : ""}">
            <button class="choisir ${L}" data-ok="${L}" aria-label="Marquer la proposition ${L} (${NOMS_FORMES[L]}) comme bonne réponse" aria-pressed="${x.ok === L}">${FORMES[L]}</button>
            <input type="text" data-p="${j}" placeholder="Proposition ${L}" value="${esc(x.p[j])}">
            <span class="marque-juste">Bonne réponse</span>
          </div>`).join("")}</div>
        <div class="q-plus">
          <div class="champ"><label>Correction affichée (facultatif)</label><input type="text" data-c="calc" placeholder="Le calcul ou la justification projetée" value="${esc(x.calc)}"></div>
          <div class="champ"><label>Erreur à éviter (facultatif)</label><input type="text" data-c="piege" placeholder="L'erreur que vise une mauvaise proposition" value="${esc(x.piege)}"></div>
        </div>
        <div class="problemes" hidden></div>
      </section>`).join("");
    bareme(); verifier();
  }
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
    if (e.target.dataset.c) x[e.target.dataset.c] = e.target.value;
    if (e.target.dataset.p) x.p[+e.target.dataset.p] = e.target.value;
    sauver();
  });
  $("#questions").addEventListener("focusout", e => { const s = e.target.closest(".q-edit"); if (s) { s.dataset.touche = "1"; verifier(); } });
  $("#questions").addEventListener("click", e => {
    const s = e.target.closest(".q-edit"); if (!s) return;
    const k = +s.dataset.k, b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ok) {
      q.questions[k].ok = b.dataset.ok;
      $$(".prop", s).forEach(p => { const L = $(".choisir", p).dataset.ok; p.classList.toggle("juste", L === b.dataset.ok); $(".choisir", p).setAttribute("aria-pressed", L === b.dataset.ok); });
      sauver(); return;
    }
    const a = b.dataset.a, Q = q.questions;
    if (a === "haut" && k > 0) [Q[k - 1], Q[k]] = [Q[k], Q[k - 1]];
    else if (a === "bas" && k < Q.length - 1) [Q[k + 1], Q[k]] = [Q[k], Q[k + 1]];
    else if (a === "dupliquer") Q.splice(k + 1, 0, structuredClone(Q[k]));
    else if (a === "supprimer") Q.splice(k, 1);
    else return;
    sauver();
    const touches = new Set($$(".q-edit").filter(s => s.dataset.touche === "1").map(s => q.questions.indexOf(ancien[+s.dataset.k])));
    transition(() => { dessiner(); touches.forEach(j => { const s = $(`.q-edit[data-k="${j}"]`); if (s) s.dataset.touche = "1"; }); verifier(); }, true);
  });
  let ancien = q.questions.slice();
  $("#questions").addEventListener("pointerdown", () => { ancien = q.questions.slice(); }, true);
  $("#questions").addEventListener("keydown", () => { ancien = q.questions.slice(); }, true);
  $("#ajouter").onclick = async () => {
    q.questions.push({ t: "", p: ["", "", "", ""], ok: "", calc: "", piege: "" });
    sauver();
    await transition(() => dessiner(), true);
    const d = $$(".q-edit").pop(); d.scrollIntoView({ behavior: calmeUI ? "auto" : "smooth", block: "center" }); $("textarea", d).focus({ preventScroll: true });
  };
  dessiner();
  if (!q.titre) $("#titre").focus();
}

/* ---------- Feuilles de réponse ---------- */
function incomplet(q) {
  if (!problemes(q).length) return false;
  toast("Ce quiz a des questions à compléter."); location.replace("#/modifier/" + q.id); return true;
}
function feuilles(id) {
  const q = trouver(id); if (!q) { location.replace("#/"); return; }
  if (incomplet(q)) return;
  document.title = "Feuilles : " + q.titre;
  liensBarre([["Bibliothèque", "#/"]]); sousBarre(q, "feuilles");
  const n = q.questions.length, deuxPossible = n <= 14;
  const r = { parPage: deuxPossible ? 2 : 1, exemplaires: 1, corrige: true };
  vue.innerHTML = `
    <header class="entete">
      <div><h1>Feuilles de réponse</h1><p>Imprimez directement, ou choisissez « Enregistrer au format PDF » dans la fenêtre d'impression.</p></div>
      <div class="actions"><button class="btn" id="imprimer">Imprimer ou enregistrer en PDF</button></div>
    </header>
    <div class="feuilles-zone">
      <aside class="reglages">
        <div><h4>Grilles par feuille A4</h4>
          <div class="segments" id="parPage"><button data-v="1">Une</button><button data-v="2" ${deuxPossible ? "" : "disabled"}>Deux, à couper</button></div>
          <small>${deuxPossible ? "Deux grilles par feuille divisent les photocopies par deux." : "Plus de 14 questions : une grille par feuille."}</small></div>
        <div><h4>Nombre de feuilles élèves</h4><input type="number" id="exemplaires" min="1" max="40" value="1">
          <small>Une seule suffit si vous photocopiez ensuite.</small></div>
        <label class="interrupteur">Ajouter le corrigé et le barème <input type="checkbox" id="corrige" checked></label>
      </aside>
      <div class="apercu" id="apercu" style="view-transition-name:apercu"></div>
    </div>`;
  const maj = () => {
    $$("#parPage button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.v === r.parPage));
    $("#apercu").innerHTML = pagesFeuilles(q, r);
  };
  $("#parPage").onclick = e => { const b = e.target.closest("button"); if (b && !b.disabled && +b.dataset.v !== r.parPage) { r.parPage = +b.dataset.v; transition(maj, true); } };
  $("#exemplaires").oninput = e => { r.exemplaires = Math.min(40, Math.max(1, parseInt(e.target.value, 10) || 1)); maj(); };
  $("#corrige").onchange = e => { r.corrige = e.target.checked; transition(maj, true); };
  $("#imprimer").onclick = () => print();
  maj();
}
function formeGrise(L, pleine) {
  return FORMES[L].replace("<svg ", `<svg fill="${pleine ? "#000" : "#B5B5B5"}" stroke="#000" stroke-width="5" `);
}
function grille(q, corrige) {
  const n = q.questions.length, cols = n > 30 ? 2 : 1;
  const parCol = Math.ceil(n / cols);
  const haut = n <= 14 ? 7.6 : Math.min(8, 230 / parCol);
  const lignes = q.questions.map((x, k) => `<div class="f-ligne" style="height:${haut}mm"><b>Q${k + 1}</b>${LETTRES.map(L =>
    `<span class="f-rep">${formeGrise(L, false)}${L}<span class="f-case ${corrige && x.ok === L ? "coche" : ""}"></span></span>`).join("")}</div>`).join("");
  const meta = [q.classe, q.seance].filter(Boolean).map(esc).join(", ");
  return `<div class="f-tete"><span>${meta}</span><span>${esc(q.titre)}</span></div>
    <div class="f-titre">${corrige ? "Grille corrigée" : "Grille réponse"}</div>
    <div class="f-noms">Nom <span></span> Prénom <span></span></div>
    <div class="f-consigne">Pour chaque question, cochez une seule case.</div>
    <div class="f-lignes" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${parCol},auto);grid-auto-flow:column">${lignes}</div>`;
}
function pagesFeuilles(q, r) {
  let html = "";
  for (let e = 0; e < r.exemplaires; e++) {
    html += r.parPage === 2
      ? `<div class="page-a4"><div class="demi">${grille(q, false)}</div><div class="demi">${grille(q, false)}</div></div>`
      : `<div class="page-a4"><div class="pleine">${grille(q, false)}</div></div>`;
  }
  if (r.corrige) {
    const n = q.questions.length;
    const lignes = q.questions.map((x, k) => `<tr><td>${k + 1}</td><td>${formeGrise(x.ok, true).replace("<svg ", '<svg style="width:3.4mm;height:3.4mm;vertical-align:-.5mm" ')} ${x.ok}</td><td>${esc(typo(x.p[LETTRES.indexOf(x.ok)]))}</td><td>${esc(typo(x.calc))}</td><td>${esc(typo(x.piege))}</td></tr>`).join("");
    const pas = n <= 20 ? 1 : Math.ceil(n / 20);
    const ks = []; for (let k = 0; k <= n; k += pas) ks.push(k); if (ks[ks.length - 1] !== n) ks.push(n);
    html += `<div class="page-a4 page-libre"><div class="pleine f-corrige">
      <div class="f-tete"><span>${[q.classe, q.seance].filter(Boolean).map(esc).join(", ")}</span><span>Corrigé et barème</span></div>
      <div class="f-titre">${esc(q.titre)}</div>
      <table class="f-table"><tr><th>Q</th><th>Réponse</th><th>Proposition</th><th>Correction</th><th>Erreur à éviter</th></tr>${lignes}</table>
      <div class="f-bloc-bareme"><h3>Barème</h3>
      <div style="font-size:9.5pt">Note sur 20 = ${fr(q.base)} + ${fr(Math.round((20 - q.base) / n * 100) / 100)} par bonne réponse. Une ligne avec deux cases cochées compte comme une réponse fausse.</div>
      <table class="f-bareme"><tr><td>Bonnes réponses</td>${ks.map(k => `<td>${k}</td>`).join("")}</tr><tr><td>Note sur 20</td>${ks.map(k => `<td>${fr(noteSur20(q, k))}</td>`).join("")}</tr></table></div>
    </div></div>`;
    html += r.parPage === 2
      ? `<div class="page-a4"><div class="demi">${grille(q, true)}</div></div>`
      : `<div class="page-a4"><div class="pleine">${grille(q, true)}</div></div>`;
  }
  return html;
}

/* ---------- Correction des copies ---------- */
function corriger(id) {
  const q = trouver(id); if (!q) { location.replace("#/"); return; }
  if (incomplet(q)) return;
  document.title = "Corriger : " + q.titre;
  liensBarre([["Bibliothèque", "#/"]]); sousBarre(q, "corriger");
  const n = q.questions.length;
  // Les espaces servent seulement à grouper les lettres ; un tiret ou un point marque une question sans réponse.
  const lettres = s => s.toUpperCase().replace(/[^ABCD.\-]/g, "").replace(/\./g, "-").slice(0, n);
  const score = rep => [...rep.slice(0, n)].reduce((s, c, k) => s + (c === q.questions[k].ok ? 1 : 0), 0);
  const toutes = lire(CLE_NOTES, {});
  let lignes = (toutes[q.id] || []).map(l => ({ nom: String(l.nom || ""), rep: lettres(String(l.rep || "")) }));
  const garder = () => { toutes[q.id] = lignes.filter(l => l.nom.trim() || l.rep.trim()); ecrire(CLE_NOTES, toutes); };

  vue.innerHTML = `
    <header class="entete">
      <div><h1>Corriger les copies</h1><p>Pour chaque élève, tapez les lettres cochées dans l'ordre des questions, par exemple ACBD. Un tiret pour une question sans réponse ou avec deux cases. Les espaces sont ignorés.</p></div>
      <div class="actions">
        <button class="btn second" id="liste">Coller la liste de la classe</button>
        <button class="btn" id="csv">Exporter les notes</button>
      </div>
    </header>
    <div class="notes-barre"><div class="resume" id="resume"></div></div>
    <div class="tableau"><table>
      <thead><tr><th style="width:30%">Élève</th><th>Réponses cochées</th><th>Détail</th><th style="text-align:right">Bonnes</th><th style="text-align:right">Note</th><th></th></tr></thead>
      <tbody id="corps"></tbody></table></div>
    <p class="aide-saisie">Entrée passe à l'élève suivant. Les notes restent dans ce navigateur.</p>
    <h2 class="section">Réussite par question</h2>
    <div class="stats"><div class="barres" id="barres"></div></div>`;

  function ligneHtml(l, k) {
    const rep = l.rep, b = score(rep);
    const puces = q.questions.map((x, j) => `<i class="${j < rep.length ? (rep[j] === x.ok ? "bon" : "faux") : ""}"></i>`).join("");
    const complet = rep.length === n;
    return `<tr data-k="${k}">
      <td><input type="text" data-c="nom" placeholder="Nom de l'élève" value="${esc(l.nom)}"></td>
      <td><input type="text" class="rep-saisie" data-c="rep" maxlength="${n}" placeholder="${"·".repeat(Math.min(n, 12))}" value="${esc(rep)}" autocomplete="off" spellcheck="false"></td>
      <td><div class="puces">${puces}</div></td>
      <td class="note">${rep ? b + " / " + n : ""}</td>
      <td class="note">${complet ? fr(noteSur20(q, b)) : ""}</td>
      <td><button class="icone" data-suppr aria-label="Retirer cette ligne" style="background:none">${ICONES.corbeille}</button></td></tr>`;
  }
  function tout() {
    if (!lignes.length || lignes[lignes.length - 1].nom || lignes[lignes.length - 1].rep) lignes.push({ nom: "", rep: "" });
    $("#corps").innerHTML = lignes.map(ligneHtml).join("");
    stats();
  }
  function stats() {
    const finies = lignes.filter(l => l.rep.length === n);
    const notes = finies.map(l => noteSur20(q, score(l.rep)));
    const moy = notes.length ? Math.round(notes.reduce((a, b) => a + b, 0) / notes.length * 100) / 100 : null;
    $("#resume").innerHTML = `<div><b>${finies.length}</b><span>${finies.length > 1 ? "copies saisies" : "copie saisie"}</span></div><div><b>${moy === null ? "–" : fr(moy)}</b><span>moyenne sur 20</span></div>`;
    $("#barres").innerHTML = q.questions.map((x, j) => {
      const t = finies.length ? finies.filter(l => l.rep[j] === x.ok).length / finies.length : 0;
      return `<div class="barre-q"><div class="colonne"><i class="${t < .5 && finies.length ? "faible" : ""}" style="height:${Math.round(t * 100)}%"></i></div><b>${finies.length ? Math.round(t * 100) + " %" : "–"}</b>Q${j + 1}</div>`;
    }).join("");
  }
  $("#corps").addEventListener("input", e => {
    const tr = e.target.closest("tr"), k = +tr.dataset.k, c = e.target.dataset.c;
    if (c === "rep") { const v = lettres(e.target.value); if (v !== e.target.value) e.target.value = v; }
    lignes[k][c] = e.target.value; garder();
    const ancien = tr.querySelector("[data-c=" + c + "]"), pos = ancien.selectionStart;
    const nouveau = document.createElement("tbody"); nouveau.innerHTML = ligneHtml(lignes[k], k);
    // On ne remplace que les cellules calculées pour ne pas perdre le curseur.
    [2, 3, 4].forEach(i => tr.children[i].innerHTML = nouveau.firstElementChild.children[i].innerHTML);
    if (k === lignes.length - 1 && (lignes[k].nom || lignes[k].rep)) {
      lignes.push({ nom: "", rep: "" }); const t = document.createElement("tbody"); t.innerHTML = ligneHtml(lignes[k + 1], k + 1); $("#corps").appendChild(t.firstElementChild);
    }
    ancien.setSelectionRange(pos, pos); stats();
  });
  $("#corps").addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const tr = e.target.closest("tr"), suivant = tr.nextElementSibling;
    if (e.target.dataset.c === "nom") $("[data-c=rep]", tr).focus();
    else if (suivant) $(lignes[+suivant.dataset.k].nom ? "[data-c=rep]" : "[data-c=nom]", suivant).focus();
  });
  $("#corps").addEventListener("click", e => {
    if (!e.target.closest("[data-suppr]")) return;
    lignes.splice(+e.target.closest("tr").dataset.k, 1); garder(); tout();
  });
  $("#liste").onclick = async () => {
    const r = await fenetre(`<h3>Liste de la classe</h3><p>Un élève par ligne, copié depuis votre logiciel de vie scolaire ou un tableur.</p><textarea id="noms" placeholder="Dupont Léa&#10;Martin Inès"></textarea>`, [["Annuler", "second"], ["Ajouter les élèves", ""]]);
    if (r.k !== 1) return;
    const noms = $("#noms", r.panneau).value.split(/\r?\n/).map(s => s.split("\t")[0].trim()).filter(Boolean);
    const deja = new Set(lignes.map(l => l.nom.trim().toLowerCase()));
    lignes = lignes.filter(l => l.nom.trim() || l.rep.trim());
    noms.forEach(nm => { if (!deja.has(nm.toLowerCase())) lignes.push({ nom: nm, rep: "" }); });
    garder(); tout(); toast(noms.length > 1 ? noms.length + " élèves ajoutés." : "1 élève ajouté.");
    const p = $("#corps [data-c=rep]"); if (p) p.focus();
  };
  $("#csv").onclick = () => {
    const l = lignes.filter(x => x.nom.trim() || x.rep.trim());
    if (!l.length) { toast("Aucune copie saisie pour l'instant."); return; }
    const csv = "﻿Élève;Réponses;Bonnes réponses;Note sur 20\n" + l.map(x => {
      const b = score(x.rep), complet = x.rep.length === n;
      return [x.nom, x.rep, complet ? b : "", complet ? fr(noteSur20(q, b)) : ""].map(v => `"${String(v).replace(/"/g, '""')}"`).join(";");
    }).join("\n");
    telecharger("notes-" + slug(q.titre) + ".csv", csv, "text/csv;charset=utf-8");
  };
  tout();
  const premier = $("#corps [data-c=nom]"); if (premier && !lignes[0].nom) premier.focus();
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
  liensBarre([["Bibliothèque", "#/"]]); sousBarre(null);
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
(async () => { await chargerDepot(); router(); })();

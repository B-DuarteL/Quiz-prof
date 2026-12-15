// Fenêtres de saisie : une équation sans écrire de LaTeX, et du code avec coloration.
import { LANGAGES, codeHtml, rendre, morceauAuCurseur, chargerRiche } from "./riche.js";

const MATHLIVE = "https://cdn.jsdelivr.net/npm/mathlive@0.105.3/mathlive.min.mjs";
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
let mathlive = null;
function chargerMathLive() {
  if (!mathlive) mathlive = import(MATHLIVE).then(m => {
    try { m.MathfieldElement.soundsDirectory = null; m.MathfieldElement.plonkSound = null; } catch (e) { /* sans son */ }
    // Dossier des polices donné explicitement : certains navigateurs le déduisent mal de l'adresse du module.
    try { m.MathfieldElement.fontsDirectory = MATHLIVE.replace(/[^/]+$/, "fonts"); } catch (e) { /* polices par défaut */ }
    return m;
  }).catch(() => null);
  return mathlive;
}
const echapper = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Feuille modale commune, au style des fenêtres du site.
function feuille(classe, html) {
  const v = document.createElement("div");
  v.className = "voile";
  v.innerHTML = `<div class="panneau ${classe}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(v);
  const fermer = () => { v.classList.add("ferme"); setTimeout(() => v.remove(), calme ? 0 : 200); };
  return { v, p: v.firstElementChild, fermer };
}
function segments(el, valeur, change) {
  el.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === valeur));
  el.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    el.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    change(b.dataset.v);
  });
}

/* ---------- Équation ---------- */
const RACCOURCIS = [
  ["\\frac{a}{b}", "\\frac{#@}{#?}", "Fraction"], ["x^{n}", "#@^{#?}", "Puissance"], ["x_{n}", "#@_{#?}", "Indice"],
  ["\\sqrt{x}", "\\sqrt{#?}", "Racine carrée"], ["\\sqrt[n]{x}", "\\sqrt[#?]{#?}", "Racine n-ième"],
  ["\\vec{u}", "\\vec{#?}", "Vecteur"], ["\\overrightarrow{AB}", "\\overrightarrow{#?}", "Vecteur AB"],
  ["\\sum_{k=0}^{n}", "\\sum_{#?}^{#?}", "Somme"], ["\\int_a^b", "\\int_{#?}^{#?}#?\\,\\mathrm{d}x", "Intégrale"],
  ["\\lim_{x\\to a}", "\\lim_{#?\\to #?}", "Limite"], ["\\binom{n}{k}", "\\binom{#?}{#?}", "Coefficient binomial"],
  ["\\begin{cases}a\\\\b\\end{cases}", "\\begin{cases}#?\\\\#?\\end{cases}", "Système"],
  ["\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}", "\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}", "Matrice"],
  ["|x|", "\\left|#?\\right|", "Valeur absolue"], ["\\times", "\\times", "Multiplié par"], ["\\div", "\\div", "Divisé par"],
  ["\\leq", "\\leq", "Inférieur ou égal"], ["\\geq", "\\geq", "Supérieur ou égal"], ["\\neq", "\\neq", "Différent de"],
  ["\\approx", "\\approx", "Environ égal"], ["\\pi", "\\pi", "Pi"], ["\\infty", "\\infty", "Infini"],
  ["\\in", "\\in", "Appartient à"], ["\\mathbb{R}", "\\mathbb{R}", "Réels"], ["\\Rightarrow", "\\Rightarrow", "Implique"],
  ["\\alpha", "\\alpha", "Alpha"], ["\\Delta", "\\Delta", "Delta"], ["^\\circ", "^{\\circ}", "Degré"]
];

export async function ouvrirEquation({ latex = "", bloc = false } = {}) {
  await chargerRiche();
  const ML = await chargerMathLive();
  return new Promise(resoudre => {
    const { v, p, fermer } = feuille("feuille-saisie", `
      <div class="fs-tete"><h3>Équation</h3>
        <div class="segments petit" data-mode><button data-v="ligne">Dans la phrase</button><button data-v="bloc">Sur sa ligne</button></div></div>
      <p class="fs-aide">${ML ? "Tapez directement : / pour une fraction, ^ pour une puissance, _ pour un indice, sqrt pour une racine. Les flèches déplacent le curseur." : "L'éditeur visuel n'a pas pu se charger : écrivez la formule en LaTeX, l'aperçu se met à jour en direct."}</p>
      <div class="fs-zone-math">${ML ? `<math-field class="fs-math" math-virtual-keyboard-policy="manual"></math-field>` : `<textarea class="fs-latex" rows="3" spellcheck="false"></textarea><div class="fs-apercu"></div>`}</div>
      <div class="fs-raccourcis">${RACCOURCIS.map(([vue, , nom], k) => `<button class="puce-math" data-k="${k}" title="${nom}" aria-label="${nom}">${rendre("$" + vue + "$")}</button>`).join("")}</div>
      <div class="actions"><button class="btn second" data-annuler>Annuler</button><button class="btn" data-ok>${latex ? "Mettre à jour" : "Insérer"}</button></div>`);
    let mode = bloc ? "bloc" : "ligne";
    segments(p.querySelector("[data-mode]"), mode, x => mode = x);
    const mf = p.querySelector("math-field"), ta = p.querySelector(".fs-latex");
    // Les cases vides laissées par l'éditeur visuel ne doivent pas finir dans le texte.
    const sansCases = l => l.replace(/\\placeholder(\[[^\]]*\])?\{[^}]*\}/g, "");
    const valeur = () => {
      if (!mf) return ta.value.trim();
      let l = ""; try { l = mf.getValue("latex-without-placeholders"); } catch (e) { l = mf.value; }
      return sansCases(l || "").trim();
    };
    if (mf) {
      mf.value = latex;
      mf.smartFence = true; mf.smartSuperscript = true;
      try { mf.inlineShortcuts = { ...mf.inlineShortcuts, "<=": "\\leq", ">=": "\\geq", "!=": "\\neq", "*": "\\times" }; } catch (e) { /* raccourcis par défaut */ }
      setTimeout(() => mf.focus(), 60);
    } else {
      ta.value = latex;
      const maj = () => { p.querySelector(".fs-apercu").innerHTML = valeur() ? rendre("$" + valeur() + "$") : ""; };
      ta.addEventListener("input", maj); maj(); setTimeout(() => ta.focus(), 60);
    }
    p.querySelector(".fs-raccourcis").addEventListener("click", e => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      const ins = RACCOURCIS[+b.dataset.k][1];
      if (mf) { mf.executeCommand(["insert", ins, { selectionMode: "placeholder", focus: true }]); mf.focus(); }
      else {
        const brut = ins.replace(/#@/g, "").replace(/#\?/g, "");
        const d = ta.selectionStart; ta.setRangeText(brut, d, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); ta.focus();
      }
    });
    const finir = r => { document.removeEventListener("keydown", clavier, true); fermer(); resoudre(r); };
    const valider = () => { const l = valeur(); finir(l ? { latex: l, bloc: mode === "bloc" } : null); };
    const clavier = e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finir(null); }
      else if (e.key === "Enter" && (e.metaKey || e.ctrlKey || (mf && e.target === mf))) { e.preventDefault(); valider(); }
    };
    document.addEventListener("keydown", clavier, true);
    p.querySelector("[data-annuler]").onclick = () => finir(null);
    p.querySelector("[data-ok]").onclick = valider;
    v.addEventListener("pointerdown", e => { if (e.target === v) finir(null); });
  });
}

/* ---------- Code ---------- */
const INDENT = "    ";
export async function ouvrirCode({ code = "", lang = "python", bloc = true } = {}) {
  await chargerRiche();
  return new Promise(resoudre => {
    const { v, p, fermer } = feuille("feuille-saisie feuille-code", `
      <div class="fs-tete"><h3>Code</h3>
        <div class="fs-options">
          <label class="menu-local"><span class="visuel-cache">Langage</span>
            <select data-lang>${LANGAGES.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
          <div class="segments petit" data-mode><button data-v="ligne">Dans la phrase</button><button data-v="bloc">Bloc</button></div>
        </div></div>
      <div class="editeur-code">
        <div class="ec-lignes" aria-hidden="true"></div>
        <div class="ec-pile">
          <pre class="ec-rendu" aria-hidden="true"><code class="hljs"></code></pre>
          <textarea class="ec-saisie" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code"></textarea>
        </div>
      </div>
      <p class="fs-aide">Tab indente, Maj + Tab désindente, Entrée garde l'indentation. ${navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} + Entrée pour insérer.</p>
      <div class="actions"><button class="btn second" data-annuler>Annuler</button><button class="btn" data-ok>${code ? "Mettre à jour" : "Insérer"}</button></div>`);
    const ta = p.querySelector(".ec-saisie"), rendu = p.querySelector(".ec-rendu code"), lignes = p.querySelector(".ec-lignes");
    const sel = p.querySelector("[data-lang]");
    sel.value = LANGAGES.some(([k]) => k === lang) ? lang : "texte";
    let mode = bloc ? "bloc" : "ligne";
    segments(p.querySelector("[data-mode]"), mode, x => { mode = x; });
    ta.value = code;
    const maj = () => {
      // Le dernier saut de ligne doit rester visible dans la couche colorée.
      rendu.innerHTML = codeHtml(ta.value, sel.value) + "\n";
      const n = ta.value.split("\n").length;
      lignes.innerHTML = Array.from({ length: n }, (_, k) => `<span>${k + 1}</span>`).join("");
    };
    const synchro = () => { rendu.parentElement.scrollTop = ta.scrollTop; rendu.parentElement.scrollLeft = ta.scrollLeft; lignes.scrollTop = ta.scrollTop; };
    ta.addEventListener("input", maj); ta.addEventListener("scroll", synchro); sel.addEventListener("change", () => { maj(); ta.focus(); });
    maj(); setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 60);

    ta.addEventListener("keydown", e => {
      const val = ta.value, d = ta.selectionStart, f = ta.selectionEnd;
      if (e.key === "Tab") {
        e.preventDefault();
        const debutLigne = val.lastIndexOf("\n", d - 1) + 1;
        if (d === f && !e.shiftKey) { ta.setRangeText(INDENT, d, f, "end"); }
        else {
          const finBloc = f; const bloc = val.slice(debutLigne, finBloc);
          const nouv = e.shiftKey ? bloc.replace(/^( {1,4}|\t)/gm, "") : bloc.replace(/^/gm, INDENT);
          ta.setRangeText(nouv, debutLigne, finBloc, "select");
          if (d === f) { const ecart = nouv.length - bloc.length; ta.setSelectionRange(Math.max(debutLigne, d + ecart), Math.max(debutLigne, d + ecart)); }
        }
        maj();
      } else if (e.key === "Enter" && !(e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        const debutLigne = val.lastIndexOf("\n", d - 1) + 1;
        const ligne = val.slice(debutLigne, d);
        let indent = (ligne.match(/^[ \t]*/) || [""])[0];
        const avant = ligne.trimEnd();
        const ouvre = sel.value === "python" ? /[:[({]$/ : /[{[(]$/;
        if (ouvre.test(avant)) indent += INDENT;
        ta.setRangeText("\n" + indent, d, f, "end");
        // Accolade fermante juste après le curseur : on la renvoie à la ligne, au bon niveau.
        if (/^[}\])]/.test(val.slice(f)) && /[{[(]$/.test(avant)) {
          const pos = ta.selectionStart; ta.setRangeText("\n" + indent.slice(INDENT.length), pos, pos, "start");
        }
        maj();
      } else if (e.key === "}" ) {
        const debutLigne = val.lastIndexOf("\n", d - 1) + 1;
        if (/^[ \t]+$/.test(val.slice(debutLigne, d)) && d === f) {
          e.preventDefault();
          const ind = val.slice(debutLigne, d).replace(/( {1,4}|\t)$/, "");
          ta.setRangeText(ind + "}", debutLigne, d, "end"); maj();
        }
      }
    });
    const finir = r => { document.removeEventListener("keydown", clavier, true); fermer(); resoudre(r); };
    const valider = () => {
      const c = ta.value.replace(/\s+$/, "");
      if (!c) { finir(null); return; }
      finir({ code: c, lang: sel.value, bloc: mode === "bloc" || c.includes("\n") || c.includes("`") });
    };
    const clavier = e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finir(null); }
      else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); valider(); }
    };
    document.addEventListener("keydown", clavier, true);
    p.querySelector("[data-annuler]").onclick = () => finir(null);
    p.querySelector("[data-ok]").onclick = valider;
    v.addEventListener("pointerdown", e => { if (e.target === v) finir(null); });
  });
}

/* ---------- Insertion dans un champ ---------- */
// Ouvre la bonne fenêtre pour le champ, en reprenant la formule ou le code sous le curseur.
export async function insererDans(champ, quoi) {
  const pos = champ.selectionStart ?? champ.value.length;
  const existant = morceauAuCurseur(champ.value, pos, quoi === "math" ? ["math", "mathbloc"] : ["code", "codebloc"]);
  let d = champ.selectionStart ?? champ.value.length, f = champ.selectionEnd ?? d;
  let texte;
  if (quoi === "math") {
    const r = await ouvrirEquation(existant ? { latex: existant.v, bloc: existant.type === "mathbloc" } : { latex: d !== f ? "" : "" });
    if (!r) { champ.focus(); return false; }
    texte = r.bloc ? `$$${r.latex}$$` : `$${r.latex}$`;
  } else {
    const selection = d !== f && !existant ? champ.value.slice(d, f) : "";
    const r = await ouvrirCode(existant ? { code: existant.v, lang: existant.lang || champ.dataset.dernierLangage || "python", bloc: existant.type === "codebloc" }
      : { code: selection, lang: champ.dataset.dernierLangage || "python", bloc: selection.includes("\n") || champ.dataset.c === "t" });
    if (!r) { champ.focus(); return false; }
    champ.dataset.dernierLangage = r.lang;
    if (r.bloc) {
      const avant = existant ? champ.value.slice(0, existant.debut) : champ.value.slice(0, d);
      const apres = existant ? champ.value.slice(existant.fin) : champ.value.slice(f);
      texte = (avant && !avant.endsWith("\n") ? "\n" : "") + "```" + (r.lang === "texte" ? "" : r.lang) + "\n" + r.code + "\n```" + (apres && !apres.startsWith("\n") ? "\n" : "");
    } else texte = "`" + r.code + "`";
  }
  if (existant) { d = existant.debut; f = existant.fin; }
  champ.focus();
  champ.setRangeText(texte, d, f, "end");
  champ.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

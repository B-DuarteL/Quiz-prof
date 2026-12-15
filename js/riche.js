// Contenu riche : mathématiques et code dans les énoncés, les propositions et les corrections.
// Convention d'écriture, la même partout (éditeur, fichiers de quiz, import CSV) :
//   $x^2$            une formule dans la phrase
//   $$\frac{a}{b}$$  une formule sur sa propre ligne
//   `len(t)`         du code dans la phrase
//   ```python        un bloc de code (langage facultatif)
//   ...
//   ```
//   \$               un vrai symbole dollar
//   ![légende](img:x) une image rangée avec le quiz

const CDN = {
  katex: "https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.mjs",
  hljs: "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.11.1/es/highlight.min.js"
};

export const LANGAGES = [
  ["python", "Python"], ["javascript", "JavaScript"], ["html", "HTML"], ["css", "CSS"],
  ["c", "C"], ["cpp", "C++"], ["java", "Java"], ["sql", "SQL"], ["bash", "Shell"], ["texte", "Texte"]
];
const ALIAS = { py: "python", js: "javascript", html: "xml", htm: "xml", xml: "xml", "c++": "cpp", sh: "bash", shell: "bash", txt: "plaintext", texte: "plaintext", text: "plaintext" };

let katex = null, hljs = null;
// Images de tous les quiz connus, par identifiant (le texte ne contient que la référence).
const IMAGES = new Map();
export function enregistrerImages(images) { for (const [id, url] of Object.entries(images || {})) if (/^data:image\//.test(url)) IMAGES.set(id, url); }
export const imageUrl = id => IMAGES.get(id) || "";
let charge = null;
// Charge les deux bibliothèques une seule fois. Sans réseau, le texte reste lisible (source affichée).
export function chargerRiche() {
  if (!charge) {
    const delai = ms => new Promise(r => setTimeout(r, ms));
    charge = Promise.race([
      Promise.allSettled([import(CDN.katex), import(CDN.hljs)]).then(([k, h]) => {
        if (k.status === "fulfilled") katex = k.value.default || k.value;
        if (h.status === "fulfilled") hljs = h.value.default || h.value;
      }),
      delai(6000)
    ]);
  }
  return charge;
}

const echapper = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Espaces insécables de la typographie française, appliquées au texte seulement.
export const typo = s => String(s ?? "").replace(/ ([%;?!])/g, " $1").replace(/ ([€:»])/g, " $1").replace(/« /g, "« ");

// Découpe un texte en morceaux : texte, math (en ligne ou en bloc), code (en ligne ou en bloc).
export function decouper(src) {
  const s = String(src ?? "");
  const morceaux = [];
  let i = 0, texte = "";
  let debutTexte = 0;
  const pousserTexte = finTexte => { if (texte) { morceaux.push({ type: "texte", v: texte, debut: debutTexte, fin: finTexte }); texte = ""; } };
  const pousser = (m, debut, fin) => { pousserTexte(debut); morceaux.push({ ...m, debut, fin }); debutTexte = fin; };
  while (i < s.length) {
    const c = s[i];
    if (!texte) debutTexte = i;
    if (c === "\\" && s[i + 1] === "$") { texte += "$"; i += 2; continue; }
    if (s.startsWith("```", i)) {
      const finLigne = s.indexOf("\n", i + 3);
      const fin = finLigne < 0 ? -1 : s.indexOf("```", finLigne);
      if (fin > 0) {
        const lang = s.slice(i + 3, finLigne).trim().toLowerCase();
        let code = s.slice(finLigne + 1, fin);
        if (code.endsWith("\n")) code = code.slice(0, -1);
        const d = i; i = fin + 3; if (s[i] === "\n") i++;
        pousser({ type: "codebloc", lang, v: code }, d, i);
        continue;
      }
    }
    if (c === "!" && s[i + 1] === "[") {
      const m = /^!\[([^\]\n]*)\]\(img:([A-Za-z0-9_-]+)\)/.exec(s.slice(i));
      if (m) { const d = i; i += m[0].length; pousser({ type: "image", alt: m[1], v: m[2] }, d, i); continue; }
    }
    if (c === "`") {
      const fin = s.indexOf("`", i + 1);
      if (fin > i + 1 && !s.slice(i + 1, fin).includes("\n")) { const d = i; i = fin + 1; pousser({ type: "code", v: s.slice(d + 1, fin) }, d, i); continue; }
    }
    if (s.startsWith("$$", i)) {
      const fin = s.indexOf("$$", i + 2);
      if (fin > i + 2) { const d = i; i = fin + 2; pousser({ type: "mathbloc", v: s.slice(d + 2, fin).trim() }, d, i); continue; }
    }
    if (c === "$") {
      let j = i + 1;
      while (j < s.length && !(s[j] === "$" && s[j - 1] !== "\\")) j++;
      if (j < s.length && j > i + 1 && !s.slice(i + 1, j).includes("\n")) { const d = i; i = j + 1; pousser({ type: "math", v: s.slice(d + 1, j) }, d, i); continue; }
    }
    texte += c; i++;
  }
  pousserTexte(s.length);
  return morceaux;
}
// Le morceau de math ou de code qui contient la position du curseur, s'il y en a un.
export function morceauAuCurseur(src, pos, types) {
  return decouper(src).find(m => types.includes(m.type) && pos > m.debut && pos < m.fin) || null;
}
export const contientRiche = s => decouper(s).some(m => m.type !== "texte");

function mathHtml(tex, bloc) {
  if (katex) {
    try { return katex.renderToString(tex, { displayMode: bloc, throwOnError: false, strict: "ignore", output: "html" }); }
    catch (e) { /* on retombe sur la source */ }
  }
  return `<span class="r-math-source">${echapper(tex)}</span>`;
}
export function codeHtml(code, lang, colorer = true) {
  const l = ALIAS[lang] || lang;
  if (colorer && hljs && l && l !== "plaintext" && hljs.getLanguage(l)) {
    try { return hljs.highlight(code, { language: l, ignoreIllegals: true }).value; } catch (e) { /* texte brut */ }
  }
  return echapper(code);
}

// Rend un texte en HTML. options.colorer = false : code sans coloration (sur les tuiles de couleur).
export function rendre(src, options = {}) {
  const { colorer = true } = options;
  return decouper(src).map(m => {
    if (m.type === "texte") return echapper(typo(m.v)).replace(/\n/g, "<br>");
    if (m.type === "math") return `<span class="r-math">${mathHtml(m.v, false)}</span>`;
    if (m.type === "mathbloc") return `<span class="r-mathbloc">${mathHtml(m.v, true)}</span>`;
    if (m.type === "code") return `<code class="r-code">${echapper(m.v)}</code>`;
    if (m.type === "image") {
      const url = IMAGES.get(m.v);
      return url ? `<img class="r-image" src="${url}" alt="${echapper(m.alt || "Figure")}">` : `<span class="r-image-absente">Image introuvable</span>`;
    }
    const nom = (LANGAGES.find(([k]) => k === m.lang) || [, ""])[1];
    return `<pre class="r-bloc" data-lang="${echapper(nom)}"><code class="hljs">${codeHtml(m.v, m.lang, colorer)}</code></pre>`;
  }).join("");
}
// Version texte, sans mise en forme : pour les titres d'onglet et les listes.
export function texteSimple(src) {
  return decouper(src).map(m => m.type === "image" ? "[figure]" : m.v).join("").replace(/\s+/g, " ").trim();
}

export const imagesDe = src => decouper(src).filter(m => m.type === "image").map(m => m.v);

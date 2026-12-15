// Lecture automatique des grilles réponse, à partir de photos ou d'un PDF de scanner.
// Tout se passe dans le navigateur : aucune image ne quitte l'ordinateur.
// Principe : on repère les quatre carrés noirs des coins, on en déduit la perspective,
// puis on mesure l'encre dans chaque case, aux positions connues de la grille.
import { geometrie, CASE, LETTRES, BIT } from "./grille.js";
import { quizVersion, verifierSignature, NOMS_VERSIONS } from "./versions.js";

const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
const PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
const COTE_MAX = 2200;
const ECART_FOND = 4.4;       // écart (mm) entre un carré du code et le papier blanc voisin

/* ---------- Fichiers vers images ---------- */
async function versCanvas(source, l, h) {
  const k = Math.min(1, COTE_MAX / Math.max(l, h));
  const c = document.createElement("canvas");
  c.width = Math.round(l * k); c.height = Math.round(h * k);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}
function toutBlanc(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data;
  for (let k = 0; k < d.length; k += 4 * 53) if (d[k] < 200) return false;
  return true;
}
export async function imagesDepuis(fichiers, progression = () => {}) {
  const images = [];
  for (const f of fichiers) {
    try {
      if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
        const pdfjs = await import(PDFJS);
        pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        const octets = new Uint8Array(await f.arrayBuffer());
        // Sans OffscreenCanvas : Safari rend sinon certaines pages scannées entièrement blanches.
        const ouvrir = () => pdfjs.getDocument({ data: octets.slice(), isOffscreenCanvasSupported: false }).promise;
        let doc = await ouvrir();
        for (let p = 1; p <= doc.numPages; p++) {
          progression(`Ouverture de « ${f.name} », page ${p} sur ${doc.numPages}`);
          let c = null;
          // Safari peut rendre la toute première page blanche : on rouvre alors le document.
          for (let essai = 0; essai < 3 && !c; essai++) {
            const page = await doc.getPage(p);
            const v1 = page.getViewport({ scale: 1 });
            const vp = page.getViewport({ scale: Math.min(4, COTE_MAX / Math.max(v1.width, v1.height)) });
            const toile = document.createElement("canvas"); toile.width = Math.round(vp.width); toile.height = Math.round(vp.height);
            const ctx = toile.getContext("2d", { willReadFrequently: true });
            await page.render({ canvasContext: ctx, viewport: vp, background: "#ffffff" }).promise;
            if (!toutBlanc(ctx, toile.width, toile.height)) c = toile;
            else if (essai < 2) { await doc.destroy(); doc = await ouvrir(); }
            else c = toile;
          }
          images.push({ nom: doc.numPages > 1 ? `${f.name}, page ${p}` : f.name, canvas: c });
        }
      } else {
        progression(`Ouverture de « ${f.name} »`);
        const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
        images.push({ nom: f.name, canvas: await versCanvas(bmp, bmp.width, bmp.height) });
        bmp.close && bmp.close();
      }
    } catch (e) {
      images.push({ nom: f.name, erreur: "Ce fichier n'a pas pu être ouvert. Utilisez une photo JPEG ou PNG, ou un PDF." });
    }
  }
  return images;
}

/* ---------- Analyse d'image ---------- */
function niveauxDeGris(canvas) {
  const { width: w, height: h } = canvas;
  const d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  return { g, w, h, rgba: d };
}
// Seuil local : un pixel est sombre s'il l'est nettement plus que son voisinage (résiste aux ombres).
function binariser({ g, w, h }) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let ligne = 0;
    for (let x = 0; x < w; x++) { ligne += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + ligne; }
  }
  const r = Math.max(15, Math.round(Math.min(w, h) / 14));
  const noir = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      const moy = s / ((x1 - x0) * (y1 - y0));
      noir[y * w + x] = g[y * w + x] < moy * .72 && g[y * w + x] < 160 ? 1 : 0;
    }
  }
  return noir;
}
// Composantes connexes des pixels sombres ; on ne garde que celles qui ressemblent à un carré plein.
function carresPleins(noir, w, h) {
  const vu = new Uint8Array(w * h), pile = new Int32Array(w * h);
  const minCote = Math.min(w, h) / 70, res = [];
  for (let depart = 0; depart < noir.length; depart++) {
    if (!noir[depart] || vu[depart]) continue;
    let n = 0, sp = 0, sx = 0, sy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    pile[sp++] = depart; vu[depart] = 1;
    while (sp) {
      const p = pile[--sp], x = p % w, y = (p - x) / w;
      n++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && noir[p - 1] && !vu[p - 1]) { vu[p - 1] = 1; pile[sp++] = p - 1; }
      if (x < w - 1 && noir[p + 1] && !vu[p + 1]) { vu[p + 1] = 1; pile[sp++] = p + 1; }
      if (y > 0 && noir[p - w] && !vu[p - w]) { vu[p - w] = 1; pile[sp++] = p - w; }
      if (y < h - 1 && noir[p + w] && !vu[p + w]) { vu[p + w] = 1; pile[sp++] = p + w; }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (bw < minCote || bh < minCote) continue;
    const rapport = bw / bh, remplissage = n / (bw * bh);
    if (rapport < .5 || rapport > 2 || remplissage < .5) continue;
    const cx = sx / n, cy = sy / n;
    // Le repère du haut à gauche est évidé : son centre est clair.
    const c = Math.round(cy) * w + Math.round(cx);
    res.push({ cx, cy, aire: n, bw, bh, evide: !noir[c] });
  }
  return res.sort((a, b) => b.aire - a.aire).slice(0, 14);
}

/* ---------- Perspective ---------- */
// Homographie qui envoie les points src (millimètres) sur les points dst (pixels).
function homographie(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  // Élimination de Gauss avec pivot partiel.
  for (let c = 0; c < 8; c++) {
    let m = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
    [A[c], A[m]] = [A[m], A[c]]; [b[c], b[m]] = [b[m], b[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return (x, y) => { const d = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]; };
}
const ordreHoraire = pts => {
  const cx = pts.reduce((s, p) => s + p.cx, 0) / 4, cy = pts.reduce((s, p) => s + p.cy, 0) / 4;
  return pts.slice().sort((a, b) => Math.atan2(a.cy - cy, a.cx - cx) - Math.atan2(b.cy - cy, b.cx - cx));
};
const dist = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy);

// Liste les quadruplets de repères plausibles : un seul évidé, tailles proches, proportions de la grille.
function quadruplets(cands, rapportAttendu) {
  const liste = [], aireMax = cands.length ? cands[0].aire : 1;
  const n = cands.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
    const q = [cands[a], cands[b], cands[c], cands[d]];
    if (q.filter(p => p.evide).length !== 1) continue;
    const aires = q.map(p => p.aire);
    if (Math.min(...aires) / Math.max(...aires) < .3) continue;
    let o = ordreHoraire(q);
    const k = o.findIndex(p => p.evide); o = [...o.slice(k), ...o.slice(0, k)];
    const largeur = (dist(o[0], o[1]) + dist(o[3], o[2])) / 2, hauteur = (dist(o[0], o[3]) + dist(o[1], o[2])) / 2;
    if (!largeur || !hauteur) continue;
    // Le repère doit être petit devant la grille : on écarte des quadruplets de cases voisines.
    const cote = Math.sqrt(Math.max(...aires));
    if (cote > largeur / 8) continue;
    // Proportions de la grille, tailles semblables, et préférence pour les plus grands carrés de l'image.
    const ecart = Math.abs(Math.log((largeur / hauteur) / rapportAttendu)) + .3 * (1 - Math.min(...aires) / Math.max(...aires))
      + .4 * (1 - Math.min(...aires) / aireMax);
    if (Math.abs(Math.log((largeur / hauteur) / rapportAttendu)) < .35) liste.push({ ecart, o });
  }
  return liste.sort((a, b) => a.ecart - b.ecart).slice(0, 60);
}

function echantillonneur({ g, w, h }) {
  return (x, y) => {
    if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return 255;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = y0 * w + x0;
    return g[i] * (1 - fx) * (1 - fy) + g[i + 1] * fx * (1 - fy) + g[i + w] * (1 - fx) * fy + g[i + w + 1] * fx * fy;
  };
}
// Image redressée d'une zone de la grille (en millimètres), pour l'aperçu et le nom.
function redresser(img, H, x, y, l, hmm, pxParMm, type = "image/jpeg") {
  const c = document.createElement("canvas");
  c.width = Math.round(l * pxParMm); c.height = Math.round(hmm * pxParMm);
  const ctx = c.getContext("2d"), out = ctx.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
    const [u, v] = H(x + i / pxParMm, y + j / pxParMm);
    const xi = Math.round(u), yi = Math.round(v), o = (j * c.width + i) * 4;
    if (xi < 0 || yi < 0 || xi >= img.w || yi >= img.h) { out.data[o] = out.data[o + 1] = out.data[o + 2] = 255; }
    else { const s = (yi * img.w + xi) * 4; out.data[o] = img.rgba[s]; out.data[o + 1] = img.rgba[s + 1]; out.data[o + 2] = img.rgba[s + 2]; }
    out.data[o + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

// Lit toutes les grilles d'une image (une ou deux par page). Renvoie une liste de résultats.
export function lireImage(canvas, q) {
  // Les deux versions ont la même hauteur de grille : les repères se cherchent avec la géométrie de la version A.
  const geoA = geometrie(q);
  let geo = geoA;
  const img = niveauxDeGris(canvas);
  const noir = binariser(img);
  let cands = carresPleins(noir, img.w, img.h);
  const lu = echantillonneur(img);
  const resultats = [];
  let tropPetite = false;
  // Vérifie qu'une perspective tombe bien sur la grille : le contour des cases doit être sombre
  // là où la géométrie l'attend. Écarte les faux repères (taches, objets sur la table).
  const verifier = H => {
    let bons = 0, total = 0;
    // Les cases A et B existent dans toutes les versions : on contrôle celles-là.
    geoA.lignes.forEach(l => l.cases.slice(0, 2).forEach(c => {
      total++;
      const fond = (lu(...H(c.x, c.y - geoA.pas / 2)) + lu(...H(c.x, c.y + geoA.pas / 2))) / 2;
      let bord = 0, n = 0;
      for (let t = -.4; t <= .4; t += .2) {
        for (const [dx, dy] of [[t, -.5], [t, .5], [-.5, t], [.5, t]]) { bord += lu(...H(c.x + dx * CASE, c.y + dy * CASE)); n++; }
      }
      if (bord / n < fond * .82) bons++;
    }));
    return bons / total;
  };
  for (let essai = 0; essai < 2; essai++) {
    let choisi = null;
    for (const r of quadruplets(cands, (geoA.W - 9) / (geoA.H - 9))) {
      const H = homographie(geoA.reperes.map(p => [p.x, p.y]), r.o.map(p => [p.cx, p.cy]));
      const [ax, ay] = H(geoA.W / 2, geoA.H / 2), [bx, by] = H(geoA.W / 2 + 1, geoA.H / 2);
      const pxmm = Math.hypot(bx - ax, by - ay);
      if (pxmm < 2.2) { if (essai === 0 && r.ecart < .3) tropPetite = true; continue; }
      if (verifier(H) >= .7) { choisi = { r, H }; break; }
    }
    if (!choisi) break;
    const { r, H } = choisi;
    cands = cands.filter(c => !r.o.includes(c));
    // Signature imprimée sous la grille : bon quiz, bonne structure, et numéro de version.
    const bits = geoA.bits.map(b => {
      // Fond de papier mesuré entre deux carrés du code.
      const fondB = Math.max(lu(...H(b.x + ECART_FOND, b.y)), lu(...H(b.x - ECART_FOND, b.y)));
      let fonce = 0, N = 5;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const [u, v] = H(b.x - BIT * .25 + BIT * .5 * i / (N - 1), b.y - BIT * .25 + BIT * .5 * j / (N - 1));
        if (lu(u, v) < Math.max(120, fondB) * .6) fonce++;
      }
      return fonce > N * N / 2 ? 1 : 0;
    });
    const sig = verifierSignature(q, bits);
    if (sig.erreur) {
      resultats.push({ haut: Math.min(...r.o.map(p => p.cy)), erreur: sig.erreur === "autre"
        ? "Cette grille appartient à un autre quiz, ou à une version de ce quiz modifiée depuis l'impression (questions ou propositions). Saisissez-la à la main, ou réimprimez les grilles."
        : "Le code imprimé sous la grille est illisible (bande du bas masquée, pliée ou griffonnée). Saisissez cette copie à la main." });
      continue;
    }
    const v = sig.v;
    geo = geometrie(quizVersion(q, v));
    const remplissage = (x, y) => {
      // Fond de papier mesuré juste au-dessus et au-dessous de la case.
      const blanc = Math.max(120, (lu(...H(x, y - geo.pas / 2)) + lu(...H(x, y + geo.pas / 2)) + lu(...H(x - CASE, y - geo.pas / 2))) / 3);
      const cote = CASE * .62, N = 11; let fonce = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const [u, v] = H(x - cote / 2 + cote * i / (N - 1), y - cote / 2 + cote * j / (N - 1));
        if (lu(u, v) < blanc * .72) fonce++;
      }
      return fonce / (N * N);
    };
    const lignes = geo.lignes.map(l => {
      const f = l.cases.map(c => remplissage(c.x, c.y));
      const tri = f.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]);
      const [m, jm] = tri[0], s = tri[1][0];
      let lettre = "-", doute = false;
      if (m < .06) { doute = m > .035; }
      else if (s >= .06 && s > .5 * m) { doute = true; }
      else { lettre = LETTRES[jm]; doute = m < .12 || s > .045; }
      return { lettre, doute, f, choisie: lettre === "-" ? -1 : jm };
    });
    // Aperçu redressé avec les cases lues, et bandeau du nom.
    const k = 3.4, apercu = redresser(img, H, 0, 0, geo.W, geo.H, k);
    const ctx = apercu.getContext("2d");
    geo.lignes.forEach((l, i) => {
      const r2 = lignes[i];
      l.cases.forEach((c, j) => {
        const lueIci = r2.choisie === j, douteIci = r2.doute && r2.f[j] >= .035;
        if (!lueIci && !douteIci) return;
        ctx.lineWidth = 2.2; ctx.strokeStyle = r2.doute ? "#FF9500" : "#34C759";
        ctx.beginPath(); ctx.arc(c.x * k, c.y * k, CASE * .85 * k, 0, Math.PI * 2); ctx.stroke();
      });
    });
    const nom = redresser(img, H, geo.nom.x, geo.nom.y, geo.nom.w, geo.nom.h, 5);
    resultats.push({
      haut: Math.min(...r.o.map(p => p.cy)), v,
      rep: lignes.map(l => l.lettre).join(""),
      doutes: lignes.map((l, i) => l.doute ? i : -1).filter(i => i >= 0),
      apercu: apercu.toDataURL("image/jpeg", .82), nom: nom.toDataURL("image/jpeg", .85)
    });
  }
  resultats.sort((a, b) => a.haut - b.haut);
  if (!resultats.length && tropPetite) resultats.push({ erreur: "La grille est trop petite sur la photo : rapprochez-vous pour qu'elle remplisse le cadre." });
  if (!resultats.length) resultats.push({ erreur: "Aucune grille trouvée : vérifiez que les quatre carrés noirs des coins sont visibles et nets, et que la grille est celle de ce quiz." });
  return resultats;
}

/* ---------- Fenêtre de scan ---------- */
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const echapper = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICONE_SCAN = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15V9a3 3 0 0 1 3-3h6M33 6h6a3 3 0 0 1 3 3v6M42 33v6a3 3 0 0 1-3 3h-6M15 42H9a3 3 0 0 1-3-3v-6"/><path d="M6 24h36"/></svg>';

// Ouvre la fenêtre de scan. noms : élèves déjà connus (liste de la classe).
// Renvoie une liste de { nom, rep } à ajouter, ou null si l'enseignant annule.
export function ouvrirScanner(q, noms = []) {
  return new Promise(resoudre => {
    const v = document.createElement("div");
    v.className = "voile";
    v.innerHTML = `<div class="panneau panneau-scan" role="dialog" aria-modal="true" aria-labelledby="scan-titre">
      <h3 id="scan-titre">Scanner les copies</h3>
      <div data-etape="depot">
        <p>Photos des grilles ou PDF du photocopieur : chaque grille est lue automatiquement, puis vous vérifiez avant d'ajouter les notes. Les images restent sur cet ordinateur.</p>
        <label class="zone-depot" tabindex="0">
          <span class="zd-icone">${ICONE_SCAN}</span>
          <b>Déposez les photos ou le PDF ici</b>
          <span>ou cliquez pour choisir des fichiers</span>
          <input type="file" data-fichiers accept="image/*,application/pdf" multiple hidden>
        </label>
        <ul class="conseils"><li>La grille à plat, bien éclairée, sans ombre forte.</li><li>Les quatre carrés noirs des coins visibles en entier.</li><li>Une ou deux grilles par photo ou par page.</li></ul>
      </div>
      <div data-etape="lecture" hidden><div class="progres-scan"><i></i></div><p class="etat-scan" aria-live="polite"></p></div>
      <div data-etape="resultats" hidden>
        <div class="scan-resume"></div>
        <datalist id="scan-noms">${noms.map(n => `<option value="${echapper(n)}">`).join("")}</datalist>
        <div class="scan-liste"></div>
      </div>
      <div class="actions"><button class="btn second" data-annuler>Annuler</button><button class="btn" data-ajouter hidden></button></div>
    </div>`;
    document.body.appendChild(v);
    const p = v.firstElementChild, $ = s => p.querySelector(s);
    let resultats = [];
    const fermer = r => {
      document.removeEventListener("keydown", clavier, true);
      v.classList.add("ferme"); setTimeout(() => v.remove(), calme ? 0 : 200); resoudre(r);
    };
    const clavier = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermer(null); } };
    document.addEventListener("keydown", clavier, true);
    $("[data-annuler]").onclick = () => fermer(null);
    const etape = nom => p.querySelectorAll("[data-etape]").forEach(x => x.hidden = x.dataset.etape !== nom);

    async function traiter(fichiers) {
      if (!fichiers.length) return;
      etape("lecture");
      const barre = $(".progres-scan i"), etat = $(".etat-scan");
      const images = await imagesDepuis(fichiers, m => etat.textContent = m);
      resultats = [];
      for (let k = 0; k < images.length; k++) {
        etat.textContent = `Lecture de ${images[k].nom} (${k + 1} sur ${images.length})`;
        barre.style.width = Math.round((k + .5) / images.length * 100) + "%";
        await new Promise(r => setTimeout(r, 16));
        if (images[k].erreur) { resultats.push({ source: images[k].nom, erreur: images[k].erreur }); continue; }
        let lus;
        try { lus = lireImage(images[k].canvas, q); } catch (e) { lus = [{ erreur: "Cette image n'a pas pu être lue." }]; }
        lus.forEach((r, j) => resultats.push({ source: images[k].nom + (lus.length > 1 ? ` (grille ${j + 1})` : ""), ...r }));
      }
      barre.style.width = "100%";
      afficher();
    }
    function afficher() {
      etape("resultats");
      const lues = resultats.filter(r => !r.erreur), aVerifier = lues.filter(r => r.doutes.length).length;
      $(".scan-resume").innerHTML = `<b>${lues.length} grille${lues.length > 1 ? "s" : ""} lue${lues.length > 1 ? "s" : ""}</b>` +
        (aVerifier ? `<span class="a-verifier">${aVerifier} à vérifier</span>` : lues.length ? `<span class="sans-doute">Aucun doute</span>` : "") +
        (noms.length && lues.length ? `<button class="btn lien" data-ordre>Nommer dans l'ordre de la liste</button>` : "");
      $(".scan-liste").innerHTML = resultats.map((r, k) => r.erreur ? `
        <div class="scan-carte echec"><div class="sc-info"><b>${echapper(r.source)}</b><p>${echapper(r.erreur)}</p></div></div>` : `
        <div class="scan-carte" data-k="${k}">
          <img class="sc-apercu" src="${r.apercu}" alt="Grille lue : ${echapper(r.source)}">
          <div class="sc-info">
            <img class="sc-nom" src="${r.nom}" alt="Nom écrit par l'élève">
            <label class="visuel-cache" for="sc-nom-${k}">Nom de l'élève</label>
            <input type="text" id="sc-nom-${k}" data-nom list="scan-noms" placeholder="Nom de l'élève" autocomplete="off" value="${echapper(r.nomSaisi || "")}">
            <label class="visuel-cache" for="sc-rep-${k}">Réponses lues</label>
            <input type="text" id="sc-rep-${k}" data-rep class="rep-saisie" value="${r.rep}" maxlength="${q.questions.length}" spellcheck="false" autocomplete="off">
            <div class="sc-puces">${[...r.rep].map((c, i) => `<i class="${r.doutes.includes(i) ? "doute" : c === "-" ? "sans-reponse" : ""}" title="Question ${i + 1}">${c}</i>`).join("")}</div>
            ${(q.versions || 1) > 1 || r.v ? `<span class="sc-version">Version ${NOMS_VERSIONS[r.v || 0]}</span>` : ""}
            <p class="sc-etat">${r.doutes.length ? `À vérifier : question${r.doutes.length > 1 ? "s" : ""} ${r.doutes.map(i => i + 1).join(", ")}. Un tiret signifie aucune case ou deux cases cochées.` : "Lecture sûre."} <span>${echapper(r.source)}</span></p>
          </div>
        </div>`).join("");
      const btn = $("[data-ajouter]");
      btn.hidden = !lues.length; btn.textContent = lues.length > 1 ? `Ajouter les ${lues.length} copies` : "Ajouter la copie";
      const ordre = $("[data-ordre]");
      if (ordre) ordre.onclick = () => {
        p.querySelectorAll(".scan-carte[data-k] [data-nom]").forEach((inp, i) => { if (i < noms.length) inp.value = noms[i]; });
      };
      p.querySelectorAll(".scan-carte[data-k] [data-rep]").forEach(inp => inp.addEventListener("input", () => {
        const val = inp.value.toUpperCase().replace(/[^ABCD.\-]/g, "").replace(/\./g, "-").slice(0, q.questions.length);
        if (val !== inp.value) inp.value = val;
      }));
      const premier = p.querySelector("[data-nom]"); if (premier) premier.focus();
    }
    $("[data-ajouter]").onclick = () => {
      const sortie = [];
      p.querySelectorAll(".scan-carte[data-k]").forEach((c, i) => {
        const r = resultats[+c.dataset.k];
        sortie.push({ nom: c.querySelector("[data-nom]").value.trim() || `Copie scannée ${i + 1}`, rep: c.querySelector("[data-rep]").value, v: r.v || 0 });
      });
      fermer(sortie);
    };
    const zone = $(".zone-depot"), entree = $("[data-fichiers]");
    entree.onchange = () => traiter([...entree.files]);
    zone.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); entree.click(); } });
    ["dragenter", "dragover"].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add("survol"); }));
    ["dragleave", "drop"].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove("survol"); }));
    zone.addEventListener("drop", e => traiter([...e.dataTransfer.files]));
    v.addEventListener("pointerdown", e => { if (e.target === v) fermer(null); });
  });
}
// Fonctions internes exposées pour les tests.
export const _interne = { niveauxDeGris, binariser, carresPleins, quadruplets, homographie };

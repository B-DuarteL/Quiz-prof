// Stockage des données de l'enseignant : quiz, notes, corbeille, réglages.
// Base IndexedDB du navigateur (grande capacité, images comprises), avec une copie en mémoire
// pour des lectures immédiates. Le navigateur est prié de ne jamais l'effacer de lui-même.
// Si IndexedDB est indisponible (navigation privée de certains navigateurs), on retombe sur localStorage.

const BASE = "quizenclasse", MAGASIN = "donnees";
const ANCIENNES_CLES = { quiz: "quizenclasse.quiz.v1", notes: "quizenclasse.notes.v1" };
const cache = { quiz: {}, notes: {}, corbeille: [], meta: {} };
let db = null, modeSecours = false, surErreur = () => {};

function ouvrirBase() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.onblocked = () => ko(new Error("base bloquée"));
  });
}
const lireIDB = cle => new Promise((ok, ko) => {
  const r = db.transaction(MAGASIN).objectStore(MAGASIN).get(cle);
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const ecrireIDB = (cle, val) => new Promise((ok, ko) => {
  const t = db.transaction(MAGASIN, "readwrite");
  t.objectStore(MAGASIN).put(val, cle);
  t.oncomplete = () => ok(); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error);
});

export async function chargerDonnees(signalerErreur) {
  surErreur = signalerErreur || surErreur;
  try {
    db = await ouvrirBase();
    for (const cle of Object.keys(cache)) { const v = await lireIDB(cle); if (v !== undefined) cache[cle] = v; }
    // Première ouverture après la mise à jour : on reprend les données de l'ancien stockage.
    if (!cache.meta.migre) {
      for (const [cle, ancienne] of Object.entries(ANCIENNES_CLES)) {
        try {
          const v = JSON.parse(localStorage.getItem(ancienne) || "null");
          if (v && typeof v === "object") cache[cle] = cle === "notes" ? { ...v, ...cache.notes } : { ...v, ...cache.quiz };
        } catch (e) { /* ancienne donnée illisible : ignorée */ }
      }
      cache.meta.migre = Date.now();
      await Promise.all(Object.keys(cache).map(c => ecrireIDB(c, cache[c])));
    }
  } catch (e) {
    modeSecours = true; db = null;
    for (const cle of Object.keys(cache)) {
      try { const v = JSON.parse(localStorage.getItem("quizenclasse." + cle + ".v2") || "null"); if (v) cache[cle] = v; } catch (er) { /* rien */ }
    }
    if (!cache.meta.migre) {
      try { cache.quiz = JSON.parse(localStorage.getItem(ANCIENNES_CLES.quiz) || "{}"); cache.notes = JSON.parse(localStorage.getItem(ANCIENNES_CLES.notes) || "{}"); } catch (er) { /* rien */ }
      cache.meta.migre = Date.now();
    }
  }
  demanderPersistance();
  return { modeSecours };
}

// Demande au navigateur de garder ces données même quand l'espace disque manque.
// Jamais attendue : Firefox pose la question à l'utilisateur, et le site ne doit pas rester bloqué.
// On ne la pose que lorsqu'il y a des quiz à protéger.
let persistanceDemandee = false;
export function demanderPersistance() {
  if (persistanceDemandee || !Object.keys(cache.quiz).length) return;
  persistanceDemandee = true;
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist().catch(() => {}); }).catch(() => {});
  } catch (e) { /* facultatif */ }
}
export const lire = cle => cache[cle];
export function ecrire(cle, val) {
  cache[cle] = val;
  if (cle === "quiz") demanderPersistance();
  if (cle !== "meta") cache.meta.derniereModif = Date.now();
  const tache = db ? Promise.all([ecrireIDB(cle, val), cle !== "meta" ? ecrireIDB("meta", cache.meta) : null])
    : new Promise((ok, ko) => { try { localStorage.setItem("quizenclasse." + cle + ".v2", JSON.stringify(val)); localStorage.setItem("quizenclasse.meta.v2", JSON.stringify(cache.meta)); ok(); } catch (e) { ko(e); } });
  return tache.then(() => true, e => { surErreur(e); return false; });
}
export const meta = () => cache.meta;
export function majMeta(m) { Object.assign(cache.meta, m); return ecrire("meta", cache.meta); }

export async function espaceUtilise() {
  try { const e = await navigator.storage.estimate(); return { utilise: e.usage || 0, total: e.quota || 0 }; } catch (e) { return null; }
}

/* ---------- Fichier de sauvegarde ---------- */
export const FORMAT = "quiz-en-classe-sauvegarde";
export function sauvegarde() {
  return { format: FORMAT, version: 1, date: new Date().toISOString(), quiz: cache.quiz, notes: cache.notes, corbeille: cache.corbeille };
}
// Compare une sauvegarde aux données actuelles, sans rien modifier.
export function comparer(s) {
  const r = { nouveaux: 0, plusRecents: 0, plusAnciens: 0, identiques: 0, notes: 0 };
  for (const [id, q] of Object.entries(s.quiz || {})) {
    const ici = cache.quiz[id];
    if (!ici) r.nouveaux++;
    else if ((q.modifie || 0) > (ici.modifie || 0)) r.plusRecents++;
    else if ((q.modifie || 0) < (ici.modifie || 0)) r.plusAnciens++;
    else r.identiques++;
  }
  r.notes = Object.keys(s.notes || {}).length;
  return r;
}
// Fusion : pour chaque quiz, la version la plus récente gagne ; pour les notes, élève par élève.
export async function restaurer(s, mode) {
  if (mode === "remplacer") {
    cache.quiz = s.quiz || {}; cache.notes = s.notes || {}; cache.corbeille = s.corbeille || [];
  } else {
    for (const [id, q] of Object.entries(s.quiz || {})) if (!cache.quiz[id] || (q.modifie || 0) > (cache.quiz[id].modifie || 0)) cache.quiz[id] = q;
    for (const [id, n] of Object.entries(s.notes || {})) {
      const ici = cache.notes[id];
      if (!ici) { cache.notes[id] = n; continue; }
      const a = Array.isArray(ici) ? { lignes: ici } : ici, b = Array.isArray(n) ? { lignes: n } : n;
      const parNom = new Map((a.lignes || []).map(l => [l.nom.trim().toLowerCase(), l]));
      for (const l of b.lignes || []) {
        const k = l.nom.trim().toLowerCase(), x = parNom.get(k);
        if (!x || (l.date || 0) > (x.date || 0)) parNom.set(k, l);
      }
      cache.notes[id] = { ...a, cle: a.cle || b.cle, lignes: [...parNom.values()] };
    }
    const ids = new Set(cache.corbeille.map(c => c.quiz.id));
    for (const c of s.corbeille || []) if (!ids.has(c.quiz.id) && !cache.quiz[c.quiz.id]) cache.corbeille.push(c);
  }
  await Promise.all(["quiz", "notes", "corbeille"].map(c => ecrire(c, cache[c])));
  await majMeta({ derniereSauvegarde: Date.now() });
}

/* ---------- Corbeille ---------- */
const TRENTE_JOURS = 30 * 864e5;
export function mettreALaCorbeille(id) {
  const q = cache.quiz[id]; if (!q) return;
  cache.corbeille = cache.corbeille.filter(c => Date.now() - c.date < TRENTE_JOURS && c.quiz.id !== id);
  cache.corbeille.unshift({ date: Date.now(), quiz: q, notes: cache.notes[id] || null });
  delete cache.quiz[id]; delete cache.notes[id];
  return Promise.all([ecrire("quiz", cache.quiz), ecrire("notes", cache.notes), ecrire("corbeille", cache.corbeille)]);
}
export function restaurerDeLaCorbeille(id) {
  const k = cache.corbeille.findIndex(c => c.quiz.id === id); if (k < 0) return;
  const [c] = cache.corbeille.splice(k, 1);
  cache.quiz[id] = c.quiz; if (c.notes) cache.notes[id] = c.notes;
  return Promise.all([ecrire("quiz", cache.quiz), ecrire("notes", cache.notes), ecrire("corbeille", cache.corbeille)]);
}
export function viderDeLaCorbeille(id) {
  cache.corbeille = cache.corbeille.filter(c => c.quiz.id !== id);
  return ecrire("corbeille", cache.corbeille);
}
export const corbeille = () => cache.corbeille.filter(c => Date.now() - c.date < TRENTE_JOURS);

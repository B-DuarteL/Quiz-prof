// Projection d'un quiz en classe : déroulé, chrono, correction, et scène 3D (three.js).
// Les élèves répondent sur papier ; seul l'ordinateur de l'enseignant affiche ce mode.
import { LETTRES, FORMES, esc as echapper, typo } from "./app.js";
import { rendre } from "./riche.js";
const esc = s => echapper(typo(s));

const COULEURS = { A: "#FF453A", B: "#0A84FF", C: "#FFD60A", D: "#30D158" };
const TOUR = 2 * Math.PI * 45;

export function lancerProjection(q, quitter) {
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reglages = { duree: 60, mode: "fin" };
  const racine = document.createElement("div");
  racine.id = "projection";
  racine.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <div class="pj" role="main" aria-label="Projection du quiz">
      <div class="pj-haut"><button class="quitter" data-quitter>Quitter la projection</button>
        <div class="pj-nav" data-nav hidden>
          <button data-a="prec" aria-label="Question précédente"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
          <button data-a="pause" aria-label="Mettre le chrono en pause"><svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg></button>
          <button data-a="suiv" class="suiv"><span data-suiv>Passer la question</span><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
        </div>
        <span class="progres" data-progres></span></div>
      <section class="pj-ecran pj-accueil actif" data-ecran="accueil">
        <div>
          <p class="surtitre">${esc([q.classe, q.seance].filter(Boolean).join(", "))}</p>
          <h1>${esc(q.accroche || q.titre)}</h1>
          <p>${q.questions.length} questions. Pour chaque question, cochez une seule case sur votre grille, au stylo.</p>
          <div class="pj-reglage"><span>Temps par question</span><div class="pj-seg" data-reglage="duree">
            ${[30, 45, 60, 90].map(v => `<button data-v="${v}" aria-pressed="${v === 60}">${v} s</button>`).join("")}</div></div>
          <div class="pj-reglage"><span>Correction</span><div class="pj-seg" data-reglage="mode">
            <button data-v="fin" aria-pressed="true">À la fin</button><button data-v="direct" aria-pressed="false">Après chaque question</button></div></div>
          <button class="pj-go" data-go>Commencer</button>
          <p class="pj-touches">Espace, flèche droite ou N : passer à la suite. Flèche gauche : retour. P : pause. + et - : 15 secondes. F : plein écran. Échap : quitter.</p>
        </div>
        <div class="ancre"></div>
      </section>
      <section class="pj-ecran pj-question" data-ecran="question">
        <div class="pj-tete-q"><p class="pj-num" data-num></p><div class="pj-enonce" data-enonce></div></div>
        <div class="pj-milieu">
          <div class="pj-gauche">
            <div class="anneau" data-anneau><svg viewBox="0 0 100 100"><circle class="fond" cx="50" cy="50" r="45"/><circle class="arc" cx="50" cy="50" r="45" style="stroke-dasharray:${TOUR}"/></svg><b data-secondes></b></div>
            <div class="pj-explication" data-explication></div>
          </div>
          <div class="ancre"></div>
        </div>
        <div class="pj-reps" data-reps></div>
      </section>
      <section class="pj-ecran pj-decompte" data-ecran="decompte">
        <b data-decompte></b><div class="ancre"></div>
      </section>
      <section class="pj-ecran pj-pause" data-ecran="pause">
        <div><h2>Posez vos stylos</h2><p>Les grilles sont ramassées. On corrige ensemble, question par question.</p></div>
        <div class="ancre"></div>
      </section>
      <section class="pj-ecran pj-bilan" data-ecran="bilan">
        <h2>Les bonnes réponses</h2><div class="pj-grille-bilan" data-bilan></div>
      </section>
    </div>`;
  document.body.appendChild(racine);
  document.body.classList.add("projection");
  const $ = s => racine.querySelector(s);

  let etapes = [], i = -1, reste = 0, minuterie = null, enPause = false, compte = null;
  const scene = scene3D(racine.querySelector("canvas"), calme);

  function construire() {
    etapes = [];
    q.questions.forEach((x, k) => {
      etapes.push({ type: "question", k, revele: false });
      if (reglages.mode === "direct") etapes.push({ type: "question", k, revele: true });
    });
    if (reglages.mode === "fin") {
      etapes.push({ type: "pause" });
      q.questions.forEach((x, k) => etapes.push({ type: "question", k, revele: true }));
    }
    etapes.push({ type: "bilan" });
  }
  function montrer(nom) { racine.querySelectorAll(".pj-ecran").forEach(s => s.classList.toggle("actif", s.dataset.ecran === nom)); }
  function progres(k) {
    $("[data-progres]").innerHTML = q.questions.map((x, j) => `<i class="${j === k ? "ici" : (k < 0 || j < k ? "fait" : "")}"></i>`).join("");
  }
  function afficher() {
    arreter();
    const e = etapes[i];
    $("[data-nav]").hidden = false;
    $("[data-a=prec]").disabled = i === 0;
    $("[data-a=suiv]").disabled = i === etapes.length - 1;
    $("[data-suiv]").textContent = e.type === "question" && !e.revele ? "Passer la question" : "Suivant";
    if (e.type === "question") {
      const x = q.questions[e.k];
      montrer("question");
      $("[data-ecran=question]").classList.toggle("revele", e.revele);
      progres(e.k);
      $("[data-num]").innerHTML = e.revele ? `Correction de la question ${e.k + 1}` : `Question ${e.k + 1} <span>sur ${q.questions.length}</span>`;
      $("[data-enonce]").innerHTML = rendre(x.t);
      $("[data-reps]").className = "pj-reps n" + x.p.length;
      $("[data-reps]").innerHTML = x.p.map((p, j) => {
        const L = LETTRES[j];
        return `<div class="pj-rep ${L} ${L === x.ok ? "juste" : "faux"}" style="--k:${j}">${FORMES[L]}<span class="lettre">${L}</span><div class="pj-rep-texte">${rendre(p, { colorer: false })}</div></div>`;
      }).join("");
      $("[data-explication]").innerHTML = (x.calc ? `<div class="calcul">${rendre(x.calc)}</div>` : `<div class="calcul">Réponse ${x.ok}</div>`) +
        (x.piege ? `<div class="piege"><b>Erreur à éviter.</b> ${rendre(x.piege)}</div>` : "");
      ajusterTextes();
      const sec = $("[data-ecran=question]");
      sec.classList.remove("entree");
      if (!e.revele) { void sec.offsetWidth; sec.classList.add("entree"); }
      scene.nombre(x.p.length);
      if (e.revele) { scene.reveler(x.ok); carillon(); } else { scene.question(); lancer(); }
      $("[data-a=pause]").hidden = e.revele;
    } else if (e.type === "pause") {
      montrer("pause"); progres(-1); scene.rassembler(); $("[data-a=pause]").hidden = true;
    } else {
      montrer("bilan"); progres(-1); scene.fond(); $("[data-a=pause]").hidden = true;
      $("[data-bilan]").classList.toggle("serre", q.questions.length > 24);
      $("[data-bilan]").innerHTML = q.questions.map((x, k) =>
        `<div><span>${k + 1}</span><b style="color:${COULEURS[x.ok]};display:flex">${FORMES[x.ok].replace("<svg ", '<svg fill="currentColor" ')}</b>${x.ok}</div>`).join("");
    }
    requestAnimationFrame(() => scene.ancrer());
  }

  // Réduit la taille du texte jusqu'à ce que l'énoncé, les réponses et la correction tiennent à l'écran.
  function ajusterTextes() {
    const vh = innerHeight / 100;
    const reduire = (els, depart, mini, deborde) => {
      let t = depart;
      els.forEach(el => el.style.fontSize = t * vh + "px");
      while (t > mini && els.some(deborde)) { t -= .2; els.forEach(el => el.style.fontSize = t * vh + "px"); }
    };
    // Débordement réel : en hauteur, ou une formule ou un bloc de code plus large que sa place.
    // (On ne regarde pas scrollWidth : la couche d'accessibilité de KaTeX le fausse.)
    // La hauteur permise est le max-height de l'élément (ou la hauteur de son parent) : une fraction
    // qui dépasse légèrement de sa ligne n'est pas un débordement.
    const permise = el => { const m = parseFloat(getComputedStyle(el).maxHeight); return Number.isFinite(m) && !/%$/.test(getComputedStyle(el).maxHeight) ? m : el.parentElement.clientHeight; };
    const deborde = el => {
      if (el.scrollHeight > permise(el) + 1) return true;
      const droite = el.getBoundingClientRect().right + 1;
      return [...el.querySelectorAll(".katex-html, .r-bloc code, .r-code")].some(x => x.getBoundingClientRect().right > droite);
    };
    const en = $("[data-enonce]");
    reduire([en], 5.2, 2.2, deborde);
    const tuiles = [...racine.querySelectorAll(".pj-rep-texte")];
    reduire(tuiles, 3.7, 1.6, deborde);
    const ex = $("[data-explication]");
    if (ex.offsetParent) reduire([ex], 2.6, 1.2, deborde);
  }
  addEventListener("resize", ajusterTextes);
  function lancer() {
    reste = reglages.duree; enPause = false; dessiner();
    minuterie = setInterval(() => {
      if (enPause) return;
      reste = Math.max(0, reste - 1); dessiner();
      if (reste <= 5 && reste > 0) bip(660, .07);
      if (reste === 0) { bip(330, .4); arreter(); scene.secouer(); }
    }, 1000);
  }
  function arreter() { if (minuterie) clearInterval(minuterie); minuterie = null; }
  function dessiner() {
    const a = $("[data-anneau]");
    a.classList.toggle("fini", reste === 0);
    a.classList.toggle("urgent", reste <= 10);
    a.classList.toggle("pause", enPause && reste > 0);
    const bp = $("[data-a=pause]");
    bp.disabled = !minuterie; bp.classList.toggle("actif", enPause);
    bp.setAttribute("aria-label", enPause ? "Reprendre le chrono" : "Mettre le chrono en pause");
    bp.innerHTML = enPause ? '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" class="plein"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>';
    $("[data-secondes]").textContent = reste === 0 ? "Temps écoulé" : reste;
    a.querySelector(".arc").style.strokeDashoffset = TOUR * (1 - reste / reglages.duree);
  }

  let audio = null;
  function bip(f, d, quand = 0) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + quand;
      o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + d);
    } catch (err) { /* pas de son */ }
  }
  const carillon = () => { bip(784, .25); bip(1047, .35, .12); };

  racine.querySelectorAll(".pj-seg").forEach(seg => seg.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b) return;
    seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    const v = b.dataset.v; reglages[seg.dataset.reglage] = isNaN(v) ? v : +v;
  }));
  // Un court décompte avant la première question, que l'on peut sauter.
  function demarrer() {
    construire();
    if (calme) { i = 0; afficher(); return; }
    montrer("decompte"); progres(-1); requestAnimationFrame(() => { scene.rassembler(); scene.ancrer(); });
    let n = 3; const el = $("[data-decompte]");
    const tic = () => {
      if (n === 0) { finDecompte(); return; }
      el.textContent = n; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
      bip(n === 1 ? 784 : 523, .14); n--;
    };
    tic(); compte = setInterval(tic, 800);
  }
  function finDecompte() { clearInterval(compte); compte = null; i = 0; afficher(); }
  $("[data-go]").addEventListener("click", demarrer);
  $("[data-quitter]").addEventListener("click", () => quitter());
  function avancer() { if (i < etapes.length - 1) { i++; afficher(); } }
  function reculer() { if (i > 0) { i--; afficher(); } }
  function basculerPause() { if (minuterie) { enPause = !enPause; dessiner(); } }
  $("[data-nav]").addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b || b.disabled) return;
    ({ prec: reculer, pause: basculerPause, suiv: avancer })[b.dataset.a]();
    b.blur();
  });

  function clavier(ev) {
    const k = ev.key;
    if (k === "Escape") { if (!document.fullscreenElement) quitter(); return; }
    if (k === "f" || k === "F") {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen();
      return;
    }
    if (compte) { if (k === " " || k === "ArrowRight" || k === "Enter" || k === "n" || k === "N") { ev.preventDefault(); finDecompte(); } return; }
    if (i < 0) return;
    if (k === " " || k === "ArrowRight" || k === "PageDown" || k === "Enter" || k === "n" || k === "N") { ev.preventDefault(); avancer(); }
    else if (k === "ArrowLeft" || k === "PageUp") { reculer(); }
    else if (k === "p" || k === "P") { basculerPause(); }
    else if (k === "+" || k === "=") { if (minuterie) { reste += 15; dessiner(); } }
    else if (k === "-") { if (minuterie) { reste = Math.max(1, reste - 15); dessiner(); } }
  }
  document.addEventListener("keydown", clavier);
  requestAnimationFrame(() => scene.ancrer());

  return function nettoyer() {
    arreter(); clearInterval(compte); document.removeEventListener("keydown", clavier); removeEventListener("resize", ajusterTextes);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    document.body.classList.remove("projection");
    // Fondu de sortie, puis on libère la scène 3D.
    racine.classList.add("sortie");
    setTimeout(() => { scene.detruire(); racine.remove(); }, calme ? 0 : 320);
  };
}

/* ---------- Scène 3D ---------- */
// Sans WebGL ou si three.js ne se charge pas, ces fonctions ne font rien : le quiz reste utilisable.
function scene3D(canvas, calme) {
  const api = { accueil() {}, question() {}, reveler() {}, secouer() {}, rassembler() {}, fond() {}, ancrer() {}, nombre() {}, detruire() { arret = true; } };
  let arret = false;
  // On vérifie d'abord que WebGL existe : sans lui, pas de 3D et aucun message d'erreur.
  const essai = document.createElement("canvas");
  let gl = null; try { gl = essai.getContext("webgl2") || essai.getContext("webgl"); } catch (e) { gl = null; }
  if (gl) { const perte = gl.getExtension("WEBGL_lose_context"); if (perte) perte.loseContext(); import("three").then(T => { if (!arret) construire(T); }).catch(() => {}); }

  function construire(T) {
    let rendu;
    try { rendu = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
    rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    rendu.outputColorSpace = T.SRGBColorSpace;
    const monde = new T.Scene();
    const camera = new T.PerspectiveCamera(40, 1, .1, 100); camera.position.set(0, 0, 14);
    monde.add(new T.HemisphereLight(0xffffff, 0x101216, 1.25));
    const cle = new T.DirectionalLight(0xffffff, 2.6); cle.position.set(4, 7, 9); monde.add(cle);
    const contre = new T.DirectionalLight(0xbcd4ff, 1.4); contre.position.set(-7, -2, -5); monde.add(contre);

    const geos = { A: new T.ConeGeometry(1.05, 1.75, 3), B: new T.OctahedronGeometry(1.12), C: new T.IcosahedronGeometry(.95, 5), D: new T.BoxGeometry(1.45, 1.45, 1.45) };
    const matiere = (L, op = 1) => new T.MeshPhysicalMaterial({ color: COULEURS[L], roughness: .3, metalness: 0, clearcoat: .6, clearcoatRoughness: .25, flatShading: L !== "C", transparent: true, opacity: op });

    const heros = LETTRES.map((L, j) => {
      const m = new T.Mesh(geos[L], matiere(L));
      m.userData = { L, j, pos: new T.Vector3(0, -12, 0), cible: new T.Vector3(), ech: 0, echCible: 1, tour: Math.random() * 6, vitesse: .4, secousse: 0, opacite: 1 };
      monde.add(m); return m;
    });
    const essaim = [];
    for (let n = 0; n < 40; n++) {
      const L = LETTRES[n % 4], m = new T.Mesh(geos[L], matiere(L, .22));
      m.scale.setScalar(.12 + Math.random() * .2);
      m.position.set((Math.random() - .5) * 30, (Math.random() - .5) * 18, -6 - Math.random() * 14);
      m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      m.userData = { v: .12 + Math.random() * .3, r: (Math.random() - .5) * .6 };
      monde.add(m); essaim.push(m);
    }
    const NP = 240, posP = new Float32Array(NP * 3), vitP = new Float32Array(NP * 3);
    const geoP = new T.BufferGeometry(); geoP.setAttribute("position", new T.BufferAttribute(posP, 3));
    const matP = new T.PointsMaterial({ size: .14, transparent: true, opacity: 0, depthWrite: false });
    monde.add(new T.Points(geoP, matP));
    let vieGerbe = 0, centre = new T.Vector3(0, -14, 0), taille = 4, etat = "accueil", juste = null;

    function versMonde(x, y) {
      const v = new T.Vector3((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, .5).unproject(camera);
      v.sub(camera.position).normalize();
      return camera.position.clone().add(v.multiplyScalar(-camera.position.z / v.z));
    }
    function ancrer() {
      camera.updateMatrixWorld();
      const a = canvas.parentElement.querySelector(".pj-ecran.actif .ancre");
      if (a) {
        const r = a.getBoundingClientRect();
        centre = versMonde(r.left + r.width / 2, r.top + r.height / 2);
        taille = Math.min(versMonde(0, r.top).y - versMonde(0, r.bottom).y, (versMonde(r.right, 0).x - versMonde(r.left, 0).x) * .8);
      }
      placer();
    }
    let nb = 4;
    function placer() {
      const d = taille * .27;
      heros.forEach(m => {
        const u = m.userData, col = u.j % 2, lig = Math.floor(u.j / 2);
        u.opacite = 1;
        if ((etat === "question" || etat === "revele") && u.j >= nb) { u.cible.set(centre.x, centre.y - taille * 1.4, -2); u.echCible = taille * .05; u.opacite = 0; return; }
        if (etat === "revele") {
          if (u.L === juste) { u.cible.copy(centre); u.echCible = taille * .34; u.vitesse = 5; }
          else { u.cible.set(centre.x + (col ? 1 : -1) * d * 1.6, centre.y - taille * 1.4, -2); u.echCible = taille * .08; u.opacite = 0; }
        } else if (etat === "rassembler") {
          u.cible.set(centre.x + (u.j - 1.5) * taille * .32, centre.y + Math.sin(u.j) * .3, 0); u.echCible = taille * .13;
        } else if (etat === "fond") {
          u.cible.set((u.j - 1.5) * 6, -12, -10); u.echCible = .5; u.opacite = 0;
        } else {
          if (etat === "question" && nb === 2) u.cible.set(centre.x + (col ? d : -d), centre.y, 0);
          else if (etat === "question" && nb === 3) u.cible.set(centre.x + (u.j - 1) * d * 1.25, centre.y + (u.j === 1 ? d * .5 : -d * .3), 0);
          else u.cible.set(centre.x + (col ? d : -d), centre.y + (lig ? -d : d), 0);
          u.echCible = taille * (etat === "accueil" ? .2 : .16);
        }
      });
    }
    function exploser(L) {
      if (calme) return;
      matP.color.set(COULEURS[L]);
      for (let n = 0; n < NP; n++) {
        posP.set([centre.x, centre.y, 0], 3 * n);
        const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), s = 3 + Math.random() * 6;
        vitP.set([s * Math.sin(ph) * Math.cos(th), s * Math.cos(ph) + 2.5, s * Math.sin(ph) * Math.sin(th)], 3 * n);
      }
      geoP.attributes.position.needsUpdate = true; vieGerbe = 1.6;
    }
    Object.assign(api, {
      accueil() { etat = "accueil"; placer(); }, question() { etat = "question"; placer(); }, nombre(n) { nb = n; },
      reveler(L) { etat = "revele"; juste = L; placer(); setTimeout(() => exploser(L), 350); },
      secouer() { heros.forEach(m => m.userData.secousse = .7); },
      rassembler() { etat = "rassembler"; placer(); }, fond() { etat = "fond"; placer(); }, ancrer,
      detruire() { arret = true; removeEventListener("resize", redim); rendu.dispose(); }
    });
    function redim() { rendu.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); ancrer(); }
    addEventListener("resize", redim); redim();

    let avant = performance.now(), temps = 0;
    (function boucle(t) {
      if (arret) return;
      const dt = Math.min(.05, ((t || avant) - avant) / 1000); avant = t || avant; temps += dt;
      const lissage = calme ? 1 : 1 - Math.exp(-dt * 4);
      heros.forEach(m => {
        const u = m.userData;
        u.pos.lerp(u.cible, lissage); u.ech += (u.echCible - u.ech) * lissage;
        m.material.opacity += (u.opacite - m.material.opacity) * lissage; m.visible = m.material.opacity > .02;
        const flotte = calme ? 0 : Math.sin(temps * 1.3 + u.j * 1.7) * .012 * taille;
        const sec = u.secousse > 0 ? Math.sin(temps * 60) * u.secousse * .25 : 0; u.secousse = Math.max(0, u.secousse - dt);
        m.position.set(u.pos.x + sec, u.pos.y + flotte, u.pos.z); m.scale.setScalar(u.ech);
        if (!calme) {
          u.vitesse += ((etat === "revele" && u.L === juste ? .9 : .4) - u.vitesse) * (1 - Math.exp(-dt * 1.5));
          u.tour += dt * u.vitesse; m.rotation.set(Math.sin(u.tour * .7) * .5, u.tour, 0);
        }
      });
      if (!calme) essaim.forEach(m => {
        m.position.y += m.userData.v * dt; if (m.position.y > 10) m.position.y = -10;
        m.rotation.x += m.userData.r * dt; m.rotation.y += m.userData.r * dt * .8;
      });
      if (vieGerbe > 0) {
        vieGerbe -= dt;
        for (let n = 0; n < NP; n++) {
          vitP[3 * n + 1] -= 6 * dt;
          posP[3 * n] += vitP[3 * n] * dt; posP[3 * n + 1] += vitP[3 * n + 1] * dt; posP[3 * n + 2] += vitP[3 * n + 2] * dt;
        }
        geoP.attributes.position.needsUpdate = true; matP.opacity = Math.max(0, Math.min(1, vieGerbe));
      } else matP.opacity = 0;
      rendu.render(monde, camera);
      requestAnimationFrame(boucle);
    })();
    api.accueil(); ancrer();
  }
  return api;
}

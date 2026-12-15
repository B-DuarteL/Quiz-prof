// Images dans les questions : réduites et compressées avant d'être rangées avec le quiz.
const COTE_MAX = 1400;

// Renvoie une URL data: compacte (JPEG ou PNG, le plus léger des deux), ou lève une erreur.
export async function compresser(fichier) {
  if (!/^image\//.test(fichier.type)) throw new Error("pas une image");
  let source;
  try { source = await createImageBitmap(fichier); }
  catch (e) {
    // Repli pour les formats que createImageBitmap ne lit pas (SVG notamment).
    source = await new Promise((ok, ko) => {
      const img = new Image(); img.onload = () => ok(img); img.onerror = ko; img.src = URL.createObjectURL(fichier);
    });
  }
  const l = source.width || source.naturalWidth, h = source.height || source.naturalHeight;
  if (!l || !h) throw new Error("image vide");
  const k = Math.min(1, COTE_MAX / Math.max(l, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(l * k)); c.height = Math.max(1, Math.round(h * k));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);   // fond blanc : lisible au projecteur et à l'impression
  ctx.drawImage(source, 0, 0, c.width, c.height);
  const png = c.toDataURL("image/png"), jpeg = c.toDataURL("image/jpeg", .86);
  // Un schéma (peu de couleurs) est plus léger et plus net en PNG ; une photo, en JPEG.
  return png.length < jpeg.length * 1.15 ? png : jpeg;
}
export const idImage = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const imagesDuPressePapiers = e => [...(e.clipboardData?.items || [])].filter(i => i.kind === "file" && /^image\//.test(i.type)).map(i => i.getAsFile()).filter(Boolean);

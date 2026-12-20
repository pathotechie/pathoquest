// Image prep: rename to topic_module_nn.webp and compress to about 200 KB, in the browser.
export function fileNameFor(topic, module, n) {
  const slug = s => String(s).toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `${slug(topic)}_${slug(module)}_${String(n).padStart(2, '0')}.webp`;
}

/** WebP at quality 0.85 stepping down to 0.45 until <= targetKB; if still too big, shrink the longest side (1600 → 800 px). */
export async function compressToWebP(file, targetKB = 200) {
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas');
  let blob;
  for (let side = 1600; side >= 800; side = Math.round(side * 0.8)) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    for (let q = 0.85; q >= 0.449; q -= 0.1) {
      blob = await new Promise(r => c.toBlob(r, 'image/webp', q));
      if (blob.size <= targetKB * 1024) return blob;
    }
  }
  return blob;
}

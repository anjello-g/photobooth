/** Client-side cache for template overlay PNGs. */
const cache = new Map<string, HTMLImageElement | Promise<HTMLImageElement>>();

export function loadOverlay(src: string): Promise<HTMLImageElement> {
  const hit = cache.get(src);
  if (hit instanceof HTMLImageElement) return Promise.resolve(hit);
  if (hit) return hit;

  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      cache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load overlay: ${src}`));
    img.src = src;
  });
  cache.set(src, p);
  return p;
}

export function getOverlaySync(src: string): HTMLImageElement | null {
  const hit = cache.get(src);
  return hit instanceof HTMLImageElement ? hit : null;
}

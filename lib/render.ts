import type { BackgroundDef, FontSpec, Rect, StripOptions, TemplateDef } from '@/types';
import { getBackground } from './backgrounds';
import { roundRectPath } from './canvas-utils';
import { drawOrnament, drawRays } from './decor';
import { getOverlaySync } from './overlay-cache';
import { OVERLAYS } from './overlay-manifest';
import { getTemplate } from './templates';

export interface RenderParams {
  options: StripOptions;
  images: (HTMLImageElement | null)[];
  width: number;
  height: number;
}

export interface Layout {
  unit: number;
  margin: number;
  gap: number;
  sprocket: number;
  slots: Rect[];
  header: Rect | null;
  footer: Rect | null;
}

export function computeLayout(tpl: TemplateDef, w: number, h: number, opts: StripOptions): Layout {
  const u = Math.min(w, h) / 100;
  const film = tpl.frame === 'film';
  const s = opts.spacing;
  const margin = (film ? 3 : 5) * u * (0.7 + 0.3 * s);
  const gap = 3 * u * s;
  const sprocket = film ? 9 * u : 0;
  const hb = opts.headerText.trim() ? 12 * u : 0;
  const fb = opts.footerText.trim() ? 14 * u : 0;

  const x0 = margin + sprocket;
  const areaW = w - 2 * x0;
  const top = margin + (hb ? hb + gap * 0.6 : 0);
  const bottom = h - margin - (fb ? fb + gap * 0.6 : 0);
  const areaH = bottom - top;
  const cw = Math.max(1, (areaW - gap * (tpl.cols - 1)) / tpl.cols);
  const ch = Math.max(1, (areaH - gap * (tpl.rows - 1)) / tpl.rows);

  const slots: Rect[] = [];
  for (let r = 0; r < tpl.rows; r++) {
    for (let c = 0; c < tpl.cols; c++) {
      slots.push({ x: x0 + c * (cw + gap), y: top + r * (ch + gap), w: cw, h: ch });
    }
  }

  return {
    unit: u,
    margin,
    gap,
    sprocket,
    slots,
    header: hb ? { x: x0, y: margin, w: areaW, h: hb } : null,
    footer: fb ? { x: x0, y: h - margin - fb, w: areaW, h: fb } : null,
  };
}

export function resolveSlotImages<T>(imgs: T[], selection: number[], count: number): (T | null)[] {
  const order = effectiveSelection(imgs.length, selection, count);
  if (order.length === 0) return Array.from({ length: count }, () => null);
  return Array.from({ length: count }, (_, i) => imgs[order[i % order.length]] ?? null);
}

export function effectiveSelection(photoTotal: number, selection: number[], count: number): number[] {
  const valid = selection.filter((i) => i >= 0 && i < photoTotal);
  const order = valid.length ? valid : Array.from({ length: photoTotal }, (_, i) => i);
  return order.slice(0, count);
}

const DOT_RADIUS = { small: 0.011, medium: 0.019, large: 0.03 } as const;

function paintBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: BackgroundDef,
  opts: StripOptions,
): void {
  if (bg.kind === 'gradient' && bg.gradientTo) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, bg.base);
    g.addColorStop(1, bg.gradientTo);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = bg.base;
  }
  ctx.fillRect(0, 0, w, h);
  if (bg.kind !== 'polka') return;

  const size = opts.dotSize ?? bg.dotSize ?? 'medium';
  const r = Math.min(w, h) * DOT_RADIUS[size];
  const pitch = (r * 4.4) / Math.max(0.3, opts.dotDensity);
  const staggered = opts.staggered ?? bg.staggered ?? false;
  const colors = opts.dotColor ? [opts.dotColor] : (bg.dots ?? ['#ffffff']);
  const rowH = staggered ? pitch * 0.866 : pitch;

  let row = 0;
  for (let y = pitch / 2; y < h + pitch; y += rowH, row++) {
    const offset = staggered && row % 2 ? pitch / 2 : 0;
    let col = 0;
    for (let x = pitch / 2 + offset; x < w + pitch; x += pitch, col++) {
      ctx.fillStyle = colors[(row + col) % colors.length];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function fontString(font: FontSpec, size: number): string {
  return `${font.style ?? 'normal'} ${font.weight} ${size}px ${font.family}`;
}

function drawBand(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  text: string,
  font: FontSpec,
  bg: BackgroundDef,
  u: number,
): void {
  const t = text.trim();
  if (!t) return;
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const pad = u * 3;
  const orn = rect.h * 0.4;

  let size = rect.h * 0.64;
  ctx.font = fontString(font, size);
  let tw = ctx.measureText(t).width;
  const maxW = rect.w * (bg.decor === 'none' ? 0.96 : 0.74) - (bg.plate ? pad * 2 : 0);
  if (tw > maxW) {
    size = (size * maxW) / tw;
    ctx.font = fontString(font, size);
    tw = ctx.measureText(t).width;
  }

  if (bg.plate) {
    const pw = tw + pad * 2;
    const ph = rect.h * 0.92;
    roundRectPath(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = bg.plate;
    ctx.fill();
  }

  ctx.fillStyle = bg.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t, cx, cy + size * 0.04);

  if (bg.decor !== 'none') {
    const half = tw / 2 + (bg.plate ? pad : 0);
    const room = rect.w / 2 - half;
    if (room > orn * 2.4) {
      const ox = room / 2;
      drawOrnament(ctx, bg.decor, rect.x + ox, cy, orn, bg.accent, 'left');
      drawOrnament(ctx, bg.decor, rect.x + rect.w - ox, cy, orn, bg.accent, 'right');
    }
  }
}

function drawSprockets(ctx: CanvasRenderingContext2D, w: number, h: number, L: Layout): void {
  const u = L.unit;
  const hw = 3.6 * u;
  const hh = 5 * u;
  const pitch = 9 * u;
  ctx.fillStyle = '#e9dfc7';
  const xs = [L.margin + (L.sprocket - hw) / 2, w - L.margin - (L.sprocket + hw) / 2];
  for (const x of xs) {
    for (let y = L.margin; y + hh <= h - L.margin; y += pitch) {
      roundRectPath(ctx, x, y, hw, hh, u * 0.9);
      ctx.fill();
    }
  }
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  slot: Rect,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(slot.x, slot.y, slot.w, slot.h);
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    const ir = img.naturalWidth / img.naturalHeight;
    const tr = slot.w / slot.h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (ir > tr) {
      sw = sh * tr;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = sw / tr;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h);
  } else {
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
  }
  ctx.restore();
}

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  slot: Rect,
  borderW: number,
  radius: number,
  borderColor: string,
  u: number,
): void {
  if (borderW > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = u * 1.2;
    ctx.shadowOffsetY = u * 0.4;
    roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, radius);
    ctx.fillStyle = borderColor;
    ctx.fill();
    ctx.restore();
  }

  const inner: Rect = {
    x: slot.x + borderW,
    y: slot.y + borderW,
    w: Math.max(1, slot.w - 2 * borderW),
    h: Math.max(1, slot.h - 2 * borderW),
  };

  ctx.save();
  roundRectPath(ctx, inner.x, inner.y, inner.w, inner.h, Math.max(0, radius - borderW * 0.3));
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    const ir = img.naturalWidth / img.naturalHeight;
    const tr = inner.w / inner.h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (ir > tr) {
      sw = sh * tr;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = sw / tr;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, inner.x, inner.y, inner.w, inner.h);
  } else {
    ctx.fillStyle = '#d9cdb4';
    ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
  }
  ctx.restore();
}

function drawFrameLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  L: Layout,
  frame: TemplateDef['frame'],
  bg: BackgroundDef,
): void {
  const u = L.unit;
  ctx.strokeStyle = bg.accent;
  if (frame === 'line') {
    ctx.lineWidth = 0.45 * u;
    const i = L.margin * 0.42;
    ctx.strokeRect(i, i, w - 2 * i, h - 2 * i);
  } else if (frame === 'double') {
    ctx.lineWidth = 0.5 * u;
    let i = L.margin * 0.3;
    ctx.strokeRect(i, i, w - 2 * i, h - 2 * i);
    ctx.lineWidth = 0.25 * u;
    i = L.margin * 0.55;
    ctx.strokeRect(i, i, w - 2 * i, h - 2 * i);
  }
}

/** Draw using a design PNG overlay so the strip matches the mockup exactly. */
function renderOverlayStrip(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  overlayId: string,
  images: (HTMLImageElement | null)[],
): void {
  const meta = OVERLAYS[overlayId as keyof typeof OVERLAYS];
  if (!meta) return;

  const overlay = getOverlaySync(meta.src);
  // Fill warm paper behind in case overlay has transparency
  ctx.fillStyle = '#F8F6F1';
  ctx.fillRect(0, 0, w, h);

  // Photos first into slot regions (under the white windows of the art)
  // Actually art is opaque white in slots — draw overlay first then photos on top of slots.
  if (overlay) {
    ctx.drawImage(overlay, 0, 0, w, h);
  }

  meta.slots.forEach((s, i) => {
    const slot: Rect = {
      x: s.x * w,
      y: s.y * h,
      w: s.w * w,
      h: s.h * h,
    };
    drawCoverPhoto(ctx, images[i] ?? null, slot);
  });
}

/**
 * Draws a finished photostrip onto `canvas`.
 * Overlay templates use the design mockup PNGs so art matches exactly.
 */
export function renderStrip(canvas: HTMLCanvasElement, p: RenderParams): void {
  const { options, images, width: w, height: h } = p;
  const tpl = getTemplate(options.templateId);
  const bg = getBackground(options.backgroundId);

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (tpl.overlayId) {
    renderOverlayStrip(ctx, w, h, tpl.overlayId, images);
    return;
  }

  paintBackground(ctx, w, h, bg, options);
  if (bg.rays) drawRays(ctx, w, h, bg.accent);

  const L = computeLayout(tpl, w, h, options);
  if (tpl.frame === 'film') drawSprockets(ctx, w, h, L);

  const borderW = Math.max(0, options.borderWidth) * L.unit * 0.9;
  const radius = tpl.photoRadius * L.unit;

  L.slots.forEach((slot, i) => {
    drawPhoto(ctx, images[i] ?? null, slot, borderW, radius, bg.photoBorder, L.unit);
  });

  if (L.header) drawBand(ctx, L.header, options.headerText, bg.headerFont, bg, L.unit);
  if (L.footer) drawBand(ctx, L.footer, options.footerText, bg.footerFont, bg, L.unit);
  drawFrameLines(ctx, w, h, L, tpl.frame, bg);
}

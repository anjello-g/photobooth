'use client';

import { useEffect, useRef, useState } from 'react';
import { loadOverlay } from '@/lib/overlay-cache';
import { OVERLAYS } from '@/lib/overlay-manifest';
import { getPreset } from '@/lib/presets';
import { renderStrip } from '@/lib/render';
import { getTemplate } from '@/lib/templates';
import type { StripOptions } from '@/types';

interface StripCanvasProps {
  options: StripOptions;
  images: (HTMLImageElement | null)[];
  maxSize: number;
  label?: string;
}

/** Live preview — same engine as export. Loads design overlay PNGs when needed. */
export function StripCanvas({ options, images, maxSize, label }: StripCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [overlayReady, setOverlayReady] = useState(0);
  const tpl = getTemplate(options.templateId);
  const preset = getPreset(options.presetId);

  // Overlay templates render at the art's native pixel size so previews stay sharp.
  let w = preset.width;
  let h = preset.height;
  if (tpl.overlayId && tpl.overlayId in OVERLAYS) {
    const meta = OVERLAYS[tpl.overlayId as keyof typeof OVERLAYS];
    w = meta.w;
    h = meta.h;
  }

  // Backing-store size follows the screen's pixel ratio (retina iPads need 2x).
  const [dpr, setDpr] = useState(1);
  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio || 1, 3));
  }, []);

  const scale = Math.min(1, (maxSize * dpr) / Math.max(w, h));
  const dw = Math.round(w * scale);
  const dh = Math.round(h * scale);

  useEffect(() => {
    let cancelled = false;
    if (!tpl.overlayId || !(tpl.overlayId in OVERLAYS)) {
      setOverlayReady((n) => n + 1);
      return;
    }
    const src = OVERLAYS[tpl.overlayId as keyof typeof OVERLAYS].src;
    void loadOverlay(src).then(() => {
      if (!cancelled) setOverlayReady((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [tpl.overlayId]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const id = requestAnimationFrame(() =>
      renderStrip(canvas, { options, images, width: dw, height: dh }),
    );
    return () => cancelAnimationFrame(id);
  }, [options, images, dw, dh, overlayReady]);

  return (
    <canvas
      ref={ref}
      width={dw}
      height={dh}
      style={{ aspectRatio: `${dw} / ${dh}`, maxWidth: '100%', height: 'auto' }}
      role="img"
      aria-label={label ?? 'Photostrip preview'}
    />
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useBooth } from '@/components/BoothProvider';
import FullscreenButton from '@/components/FullscreenButton';
import { StripCanvas } from '@/components/templates/StripCanvas';
import { TemplatePicker } from '@/components/templates/TemplatePicker';
import { Segmented } from '@/components/ui/Segmented';
import { BACKGROUNDS, COLLECTIONS, getBackground } from '@/lib/backgrounds';
import { canShareFiles, downloadBlob, EXTENSION, exportCanvas, shareBlob, type ExportFormat } from '@/lib/export';
import { loadImage } from '@/lib/images';
import { getPreset, PPI, PRESETS } from '@/lib/presets';
import { loadOverlay } from '@/lib/overlay-cache';
import { OVERLAYS } from '@/lib/overlay-manifest';
import { effectiveSelection, renderStrip, resolveSlotImages } from '@/lib/render';
import { defaultOptions, getTemplate, photoCount, PHRASES } from '@/lib/templates';
import type { PhotoFilter, PolkaDotSize, StripOptions, TemplateDef } from '@/types';

export default function EditorPage() {
  const router = useRouter();
  const { photos, selection, setSelection, options, setOptions, startOver } = useBooth();

  const [imgs, setImgs] = useState<HTMLImageElement[]>([]);
  const [format, setFormat] = useState<ExportFormat>('jpeg');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);

  const template = getTemplate(options.templateId);
  const background = getBackground(options.backgroundId);
  const preset = getPreset(options.presetId);
  const count = photoCount(template);

  // Nothing to edit yet: send the guest to the camera.
  useEffect(() => {
    if (photos.length === 0) router.replace('/capture');
  }, [photos.length, router]);

  useEffect(() => {
    setCanShare(canShareFiles());
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all(photos.map(loadImage))
      .then((loaded) => alive && setImgs(loaded))
      .catch(() => alive && setMessage('One of your photos could not be loaded. Please retake your photos.'));
    return () => {
      alive = false;
    };
  }, [photos]);

  const slotImages = useMemo(() => resolveSlotImages(imgs, selection, count), [imgs, selection, count]);
  const chosen = useMemo(() => effectiveSelection(photos.length, selection, count), [photos.length, selection, count]);

  const patch = useCallback(
    (changes: Partial<StripOptions>) => setOptions((o) => ({ ...o, ...changes })),
    [setOptions],
  );

  const selectTemplate = useCallback(
    (t: TemplateDef) => setOptions(defaultOptions(t)),
    [setOptions],
  );

  const togglePhoto = (index: number) => {
    const base = chosen;
    if (base.includes(index)) {
      if (base.length > 1) setSelection(base.filter((i) => i !== index));
      return;
    }
    const next = [...base, index];
    setSelection(next.length > count ? next.slice(next.length - count) : next);
  };

  const render = async (): Promise<{ blob: Blob; filename: string }> => {
    const canvas = document.createElement('canvas');
    let width = preset.width;
    let height = preset.height;
    if (template.overlayId && template.overlayId in OVERLAYS) {
      const meta = OVERLAYS[template.overlayId as keyof typeof OVERLAYS];
      await loadOverlay(meta.src);
      // Export at the high-res overlay pixel size for max quality
      width = meta.w;
      height = meta.h;
    }
    renderStrip(canvas, { options, images: slotImages, width, height });
    const blob = await exportCanvas(canvas, format, PPI);
    return { blob, filename: `photobooth-${Date.now()}.${EXTENSION[format]}` };
  };

  const onDownload = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { blob, filename } = await render();
      downloadBlob(blob, filename);
      setMessage('Saved! Check your downloads or Photos.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not create the image.');
    } finally {
      setBusy(false);
    }
  };

  const onShare = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { blob, filename } = await render();
      const result = await shareBlob(blob, filename, 'PHOTOBOOTH');
      if (result === 'unsupported') setMessage('Sharing is not supported here. Use Download instead.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not share the image.');
    } finally {
      setBusy(false);
    }
  };

  if (photos.length === 0) return null;

  return (
    <main className="screen editor">
      <header className="topbar">
        <Link href="/capture" className="btn btn-ghost btn-sm">
          ← Retake photos
        </Link>
        <h1 className="topbar-title">Make your strip</h1>
        <FullscreenButton />
      </header>

      <div className="editor-grid">
        <section className="preview editor-main" aria-label="Strip preview">
          <StripCanvas options={options} images={slotImages} maxSize={1400} label="Your finished photostrip" />
          <p className="preview-meta">
            {preset.label} · {preset.width} × {preset.height} px · {PPI} PPI
          </p>
        </section>

        <aside className="controls editor-side">
          <details className="group" open>
            <summary>1 · Template</summary>
            <TemplatePicker imgs={imgs} selection={selection} selectedId={options.templateId} onSelect={selectTemplate} />
          </details>

          {photos.length > 1 && (
            <details className="group" open>
              <summary>2 · Photos</summary>
              <p className="hint">
                Tap photos to choose which ones go in the strip ({count} {count === 1 ? 'slot' : 'slots'}).
              </p>
              <div className="pick-row">
                {photos.map((src, i) => {
                  const slot = chosen.indexOf(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      className={'pick' + (slot >= 0 ? ' on' : '')}
                      aria-pressed={slot >= 0}
                      aria-label={`Photo ${i + 1}${slot >= 0 ? `, slot ${slot + 1}` : ''}`}
                      onClick={() => togglePhoto(i)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" />
                      {slot >= 0 && <span className="pick-badge">{slot + 1}</span>}
                    </button>
                  );
                })}
              </div>
            </details>
          )}

          <details className="group" open>
            <summary>3 · Text</summary>
            <label className="field">
              <span className="field-label">Header</span>
              <input
                className="input"
                type="text"
                value={options.headerText}
                maxLength={40}
                onChange={(e) => patch({ headerText: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">Footer</span>
              <input
                className="input"
                type="text"
                value={options.footerText}
                maxLength={40}
                onChange={(e) => patch({ footerText: e.target.value })}
              />
            </label>
            <div className="chips" aria-label="Suggested phrases">
              {PHRASES.map((p) => (
                <button key={p} type="button" className="chip" onClick={() => patch({ footerText: p })}>
                  {p}
                </button>
              ))}
            </div>
          </details>

          <details className="group">
            <summary>4 · Style</summary>
            <label className="field">
              <span className="field-label">Photo filter</span>
              <select
                className="input"
                value={options.filter ?? 'none'}
                onChange={(e) => patch({ filter: e.target.value as PhotoFilter })}
              >
                <option value="none">None</option>
                <option value="grayscale">Grayscale</option>
                <option value="sepia">Sepia</option>
                <option value="vintage">Vintage</option>
                <option value="cool">Cool</option>
                <option value="warm">Warm</option>
                <option value="contrast">High Contrast</option>
                <option value="soft">Soft</option>
              </select>
            </label>

            <label className="field">
              <span className="field-label">Background</span>
              <select
                className="input"
                value={options.backgroundId}
                onChange={(e) =>
                  patch({
                    backgroundId: e.target.value,
                    dotColor: null,
                    dotSize: null,
                    staggered: null,
                    customBgColor: null,
                  })
                }
              >
                {COLLECTIONS.map((c) => (
                  <optgroup key={c.id} label={c.name}>
                    {BACKGROUNDS.filter((b) => b.collection === c.id).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            {/* Extra controls for plain (non-overlay) templates */}
            {!template.overlayId && (
              <>
                <div className="field">
                  <span className="field-label">Custom background colour</span>
                  <div className="row">
                    <input
                      type="color"
                      aria-label="Custom background colour"
                      value={options.customBgColor ?? background.base}
                      onChange={(e) => patch({ customBgColor: e.target.value })}
                    />
                    {options.customBgColor && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => patch({ customBgColor: null })}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <div className="field">
                  <span className="field-label">Custom text colour</span>
                  <div className="row">
                    <input
                      type="color"
                      aria-label="Custom text colour"
                      value={options.customTextColor ?? background.text}
                      onChange={(e) => patch({ customTextColor: e.target.value })}
                    />
                    {options.customTextColor && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => patch({ customTextColor: null })}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <label className="field">
                  <span className="field-label">Header font</span>
                  <select
                    className="input"
                    value={options.customHeaderFont ?? ''}
                    onChange={(e) =>
                      patch({ customHeaderFont: e.target.value || null })
                    }
                  >
                    <option value="">Default ({background.headerFont.family.split(',')[0]})</option>
                    <option value="Georgia, 'Times New Roman', serif">Georgia (serif)</option>
                    <option value="'Playfair Display', Georgia, serif">Playfair Display</option>
                    <option value="'Courier New', Courier, monospace">Courier (typewriter)</option>
                    <option value="Impact, Haettenschweiler, sans-serif">Impact</option>
                    <option value="'Brush Script MT', cursive">Brush Script</option>
                    <option value="Manrope, system-ui, sans-serif">Manrope (sans)</option>
                    <option value="'Segoe UI', system-ui, sans-serif">Segoe UI</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Footer font</span>
                  <select
                    className="input"
                    value={options.customFooterFont ?? ''}
                    onChange={(e) =>
                      patch({ customFooterFont: e.target.value || null })
                    }
                  >
                    <option value="">Default ({background.footerFont.family.split(',')[0]})</option>
                    <option value="Georgia, 'Times New Roman', serif">Georgia (serif)</option>
                    <option value="'Playfair Display', Georgia, serif">Playfair Display</option>
                    <option value="'Courier New', Courier, monospace">Courier (typewriter)</option>
                    <option value="Impact, Haettenschweiler, sans-serif">Impact</option>
                    <option value="'Brush Script MT', cursive">Brush Script</option>
                    <option value="Manrope, system-ui, sans-serif">Manrope (sans)</option>
                    <option value="'Segoe UI', system-ui, sans-serif">Segoe UI</option>
                  </select>
                </label>
              </>
            )}

            {background.kind === 'polka' && (
              <>
                <Segmented<PolkaDotSize>
                  label="Dot size"
                  value={options.dotSize ?? background.dotSize ?? 'medium'}
                  options={[
                    { value: 'small', label: 'Small' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'large', label: 'Large' },
                  ]}
                  onChange={(v) => patch({ dotSize: v })}
                />
                <Segmented
                  label="Pattern"
                  value={options.staggered ?? background.staggered ?? false}
                  options={[
                    { value: false, label: 'Regular' },
                    { value: true, label: 'Staggered' },
                  ]}
                  onChange={(v) => patch({ staggered: v })}
                />
                <label className="field">
                  <span className="field-label">Dot density</span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.8}
                    step={0.1}
                    value={options.dotDensity}
                    onChange={(e) => patch({ dotDensity: Number(e.target.value) })}
                  />
                </label>
                <div className="field">
                  <span className="field-label">Dot colour</span>
                  <div className="row">
                    <input
                      type="color"
                      aria-label="Dot colour"
                      value={options.dotColor ?? background.dots?.[0] ?? '#ffffff'}
                      onChange={(e) => patch({ dotColor: e.target.value })}
                    />
                    {options.dotColor && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => patch({ dotColor: null })}>
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            <label className="field">
              <span className="field-label">Spacing</span>
              <input
                type="range"
                min={0.4}
                max={2}
                step={0.1}
                value={options.spacing}
                onChange={(e) => patch({ spacing: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              <span className="field-label">Photo borders</span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={options.borderWidth}
                onChange={(e) => patch({ borderWidth: Number(e.target.value) })}
              />
            </label>
          </details>

          <details className="group" open>
            <summary>5 · Save</summary>
            <label className="field">
              <span className="field-label">Print size</span>
              <select className="input" value={options.presetId} onChange={(e) => patch({ presetId: e.target.value })}>
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <Segmented<ExportFormat>
              label="Format"
              value={format}
              options={[
                { value: 'jpeg', label: 'JPEG' },
                { value: 'png', label: 'PNG' },
              ]}
              onChange={setFormat}
            />
            <div className="stack">
              <button type="button" className="btn btn-primary btn-xl" onClick={onDownload} disabled={busy}>
                {busy ? 'Working…' : 'Download'}
              </button>
              {canShare && (
                <button type="button" className="btn btn-secondary" onClick={onShare} disabled={busy}>
                  Share / AirDrop
                </button>
              )}
            </div>
            {message && (
              <p className="hint" role="status">
                {message}
              </p>
            )}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                startOver();
                router.push('/');
              }}
            >
              Done — next guest
            </button>
          </details>
        </aside>
      </div>
    </main>
  );
}

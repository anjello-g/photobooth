'use client';

import { useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useBooth } from '@/components/BoothProvider';
import FullscreenButton from '@/components/FullscreenButton';
import { Segmented } from '@/components/ui/Segmented';
import type { CaptureAspect, CaptureSettings } from '@/types';
import { useCamera, type CameraStatus } from './useCamera';

type Phase = 'setup' | 'running' | 'review';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const STATUS_COPY: Record<Exclude<CameraStatus, 'ready' | 'starting'>, { title: string; body: string }> = {
  denied: {
    title: 'Camera access is blocked',
    body: 'Allow camera access for this site (on iPad: Settings → Safari → Camera, or the "aA" menu in the address bar), then try again.',
  },
  unavailable: {
    title: 'No camera found',
    body: 'This device has no usable camera, or another app is using it. Close other camera apps and try again.',
  },
  insecure: {
    title: 'A secure connection is required',
    body: 'Browsers only allow camera access on https:// pages (or localhost). Open the Vercel link instead of a plain http address.',
  },
  error: {
    title: 'The camera could not start',
    body: 'Something went wrong while starting the camera. Try again, or reload the page.',
  },
};

export default function CaptureBooth() {
  const router = useRouter();
  const { photos, setPhotos, setSelection, settings, setSettings } = useBooth();
  const mirror = settings.facing === 'user';
  const camera = useCamera(settings.facing);

  const [phase, setPhase] = useState<Phase>(photos.length > 0 ? 'review' : 'setup');
  const [countdown, setCountdown] = useState<number | null>(null);
  /** Unique key per tick so each number mounts fresh and old overlays never stack. */
  const [cdKey, setCdKey] = useState(0);
  const [flash, setFlash] = useState(0);
  const [planned, setPlanned] = useState(settings.count);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cancelled = useRef(false);

  const set = <K extends keyof CaptureSettings>(key: K, value: CaptureSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  /** Takes photos for the given slots, one after another, each with its own countdown. */
  const runSequence = async (slots: number[], base: string[]) => {
    cancelled.current = false;
    setError(null);
    setPhase('running');
    // A single retake keeps showing every existing slot; a fresh session shows one slot per planned photo.
    setPlanned(slots.length === 1 && base.length > 0 ? base.length : slots.length);

    const next = [...base];
    for (let n = 0; n < slots.length; n++) {
      const slot = slots[n];
      setActiveSlot(slot);

      for (let s = settings.countdown; s > 0; s--) {
        setCountdown(s);
        setCdKey((k) => k + 1);
        await sleep(1000);
        if (cancelled.current) return abort(base, slots.length > 1);
      }
      // Explicitly clear so the overlay unmounts; key already advanced so nothing reuses.
      setCountdown(null);

      try {
        next[slot] = camera.capture(settings.aspect, mirror);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not take the photo');
        return abort(base, slots.length > 1);
      }
      setPhotos([...next]);
      setFlash((f) => f + 1);

      if (n < slots.length - 1) {
        await sleep(Math.max(0.8, settings.interval) * 1000);
        if (cancelled.current) return abort(base, true);
      }
    }

    setActiveSlot(null);
    setSelection([]);
    setPhase('review');
  };

  /** Leaves a running sequence. A cancelled full session is discarded; a cancelled retake keeps the old photos. */
  const abort = (base: string[], fullSession: boolean) => {
    setCountdown(null);
    setActiveSlot(null);
    if (fullSession) {
      setPhotos([]);
      setPhase('setup');
    } else {
      setPhotos(base);
      setPhase('review');
    }
  };

  const startSession = () => {
    void runSequence(
      Array.from({ length: settings.count }, (_, i) => i),
      [],
    );
  };

  const retakeOne = (index: number) => {
    void runSequence([index], photos);
  };

  const ready = camera.status === 'ready';
  const ratio = settings.aspect.split(':').map(Number).reduce((a, b) => a / b);
  const stageStyle = { '--ar': ratio, aspectRatio: String(ratio) } as CSSProperties;
  // Setup shows empty slots matching the chosen photo count; running keeps the count it started with.
  const slotCount = phase === 'review' ? photos.length : phase === 'setup' ? settings.count : planned;

  return (
    <main className="screen booth">
      <header className="topbar">
        <Link href="/" className="btn btn-ghost btn-sm">
          ← Home
        </Link>
        <h1 className="topbar-title">Photobooth</h1>
        <FullscreenButton />
      </header>

      <div className="booth-grid">
        <section className="stage-wrap" aria-label="Camera preview">
          <div className="stage" style={stageStyle}>
            <video
              ref={camera.videoRef}
              className="camera-video"
              style={{ transform: mirror ? 'scaleX(-1)' : undefined }}
              autoPlay
              playsInline
              muted
              disablePictureInPicture
            />

            {camera.status === 'starting' && <div className="stage-note">Starting camera…</div>}

            {camera.status !== 'starting' && camera.status !== 'ready' && (
              <div className="stage-note stage-problem" role="alert">
                <strong>{STATUS_COPY[camera.status].title}</strong>
                <span>{STATUS_COPY[camera.status].body}</span>
                <button type="button" className="btn btn-primary" onClick={() => void camera.retry()}>
                  Try again
                </button>
              </div>
            )}

            {countdown !== null && (
              <div className="countdown" aria-live="assertive" key={cdKey}>
                {countdown}
              </div>
            )}
            {flash > 0 && <div className="flash" key={flash} aria-hidden="true" />}
          </div>

          {phase === 'running' && activeSlot !== null && (
            <p className="stage-caption" aria-live="polite">
              Photo {activeSlot + 1} of {planned} — smile!
            </p>
          )}
          {error && (
            <p className="stage-caption error" role="alert">
              {error}
            </p>
          )}
        </section>

        <aside className="side booth-side">
          {slotCount > 0 && (
            <div className="thumbs" aria-label="Your photos">
              {Array.from({ length: slotCount }, (_, i) => (
                <div key={i} className={'thumb' + (activeSlot === i ? ' active' : '')}>
                  {photos[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photos[i]} alt={`Photo ${i + 1}`} />
                  ) : (
                    <span className="thumb-empty">{i + 1}</span>
                  )}
                  {phase === 'review' && photos[i] && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm thumb-retake"
                      onClick={() => retakeOne(i)}
                      disabled={!ready}
                    >
                      Retake
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {phase === 'setup' && (
            <div className="panel">
              <Segmented
                label="Photos in your strip"
                value={settings.count}
                options={[1, 2, 3, 4, 6].map((n) => ({ value: n, label: String(n) }))}
                onChange={(v) => set('count', v)}
              />
              <Segmented
                label="Countdown"
                value={settings.countdown}
                options={[3, 5, 10].map((n) => ({ value: n, label: `${n}s` }))}
                onChange={(v) => set('countdown', v)}
              />
              <Segmented
                label="Pause between photos"
                value={settings.interval}
                options={[1, 2, 4].map((n) => ({ value: n, label: `${n}s` }))}
                onChange={(v) => set('interval', v)}
              />
              <Segmented<CaptureAspect>
                label="Photo shape"
                value={settings.aspect}
                options={[
                  { value: '4:3', label: 'Wide' },
                  { value: '3:4', label: 'Tall' },
                  { value: '1:1', label: 'Square' },
                ]}
                onChange={(v) => set('aspect', v)}
              />
              <Segmented
                label="Camera"
                value={settings.facing}
                options={[
                  { value: 'user', label: 'Front' },
                  { value: 'environment', label: 'Rear' },
                ]}
                onChange={(v) => set('facing', v)}
              />
              <button type="button" className="btn btn-primary btn-xl" onClick={startSession} disabled={!ready}>
                Take {settings.count === 1 ? 'photo' : `${settings.count} photos`}
              </button>
            </div>
          )}

          {phase === 'running' && (
            <div className="panel">
              <p className="hint">Get ready — the countdown is running.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  cancelled.current = true;
                }}
              >
                Cancel
              </button>
            </div>
          )}

          {phase === 'review' && (
            <div className="panel">
              <button type="button" className="btn btn-primary btn-xl" onClick={() => router.push('/editor')}>
                Choose a template →
              </button>
              <button type="button" className="btn btn-secondary" onClick={startSession} disabled={!ready}>
                Retake all photos
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setPhotos([]);
                  setPhase('setup');
                }}
              >
                Change settings
              </button>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

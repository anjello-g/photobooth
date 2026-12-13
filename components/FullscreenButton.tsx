'use client';

import { useEffect, useState } from 'react';

type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

/** Full-screen toggle, shown only where the browser supports it (iPad Safari does; iPhone does not). */
export default function FullscreenButton() {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = document.documentElement as FullscreenElement;
    setSupported(Boolean(el.requestFullscreen || el.webkitRequestFullscreen));
    const onChange = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  if (!supported) return null;

  const toggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const el = document.documentElement as FullscreenElement;
        await (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.());
      }
    } catch {
      // Full screen is a nicety; ignore refusals.
    }
  };

  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={toggle} aria-pressed={active}>
      {active ? 'Exit full screen' : 'Full screen'}
    </button>
  );
}

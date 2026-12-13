'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CaptureAspect, FacingMode } from '@/types';

export type CameraStatus = 'starting' | 'ready' | 'denied' | 'unavailable' | 'insecure' | 'error';

const MAX_CAPTURE_SIDE = 2048;

export function useCamera(facing: FacingMode) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Bumped on every start/stop so a slow getUserMedia() call can tell it has been superseded
  // (React strict mode, camera flips, leaving the page).
  const tokenRef = useRef(0);
  const [status, setStatus] = useState<CameraStatus>('starting');

  const stop = useCallback(() => {
    tokenRef.current += 1;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const start = useCallback(async () => {
    stop();
    const token = tokenRef.current;

    if (!window.isSecureContext) {
      setStatus('insecure');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unavailable');
      return;
    }

    setStatus('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      });
      if (token !== tokenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stop();
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined); // the autoplay attribute is the fallback
      if (token === tokenRef.current) setStatus('ready');
    } catch (err) {
      if (token !== tokenRef.current) return;
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'SecurityError') setStatus('denied');
      else if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError')
        setStatus('unavailable');
      else setStatus('error');
    }
  }, [facing, stop]);

  useEffect(() => {
    void start();
    return stop;
  }, [start, stop]);

  /** Grabs the current frame, centre-cropped to `aspect`, as a JPEG data URL. */
  const capture = useCallback((aspect: CaptureAspect, mirror: boolean): string => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) throw new Error('The camera is not ready yet');

    const [aw, ah] = aspect.split(':').map(Number);
    const target = aw / ah;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    let sw = vw;
    let sh = vh;
    if (vw / vh > target) sw = vh * target;
    else sh = vw / target;
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;

    const scale = Math.min(1, MAX_CAPTURE_SIDE / Math.max(sw, sh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not read the camera frame');
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.92);
  }, []);

  return { videoRef, status, retry: start, capture };
}

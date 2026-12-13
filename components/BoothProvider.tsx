'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { defaultOptions, TEMPLATES } from '@/lib/templates';
import type { CaptureSettings, StripOptions } from '@/types';

export const DEFAULT_SETTINGS: CaptureSettings = {
  facing: 'user',
  count: 4,
  countdown: 3,
  interval: 2,
  aspect: '4:3',
};

interface BoothContextValue {
  /** Captured photos as JPEG data URLs. Held in memory only. */
  photos: string[];
  setPhotos: Dispatch<SetStateAction<string[]>>;
  /** Photo indexes the guest chose for the strip, in slot order (empty = first N photos). */
  selection: number[];
  setSelection: Dispatch<SetStateAction<number[]>>;
  settings: CaptureSettings;
  setSettings: Dispatch<SetStateAction<CaptureSettings>>;
  options: StripOptions;
  setOptions: Dispatch<SetStateAction<StripOptions>>;
  /** Clears photos and choices so the next guest starts fresh. */
  startOver: () => void;
}

const BoothContext = createContext<BoothContextValue | null>(null);

export function BoothProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [selection, setSelection] = useState<number[]>([]);
  const [settings, setSettings] = useState<CaptureSettings>(DEFAULT_SETTINGS);
  const [options, setOptions] = useState<StripOptions>(() => defaultOptions(TEMPLATES[0]));

  const startOver = useCallback(() => {
    setPhotos([]);
    setSelection([]);
    setOptions(defaultOptions(TEMPLATES[0]));
  }, []);

  const value = useMemo(
    () => ({ photos, setPhotos, selection, setSelection, settings, setSettings, options, setOptions, startOver }),
    [photos, selection, settings, options, startOver],
  );

  return <BoothContext.Provider value={value}>{children}</BoothContext.Provider>;
}

export function useBooth(): BoothContextValue {
  const ctx = useContext(BoothContext);
  if (!ctx) throw new Error('useBooth must be used inside <BoothProvider>');
  return ctx;
}

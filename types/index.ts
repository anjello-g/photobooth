export type FacingMode = 'user' | 'environment';
export type CaptureAspect = '4:3' | '3:4' | '1:1';

export interface CaptureSettings {
  facing: FacingMode;
  count: number;
  countdown: number;
  interval: number;
  aspect: CaptureAspect;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Template / background style families — not seasonal event IDs. */
export type CollectionId =
  | 'classic'
  | 'minimal'
  | 'editorial'
  | 'polka'
  | 'film'
  | 'soft'
  | 'dark'
  | 'event';

export type DecorKind = 'none' | 'leaves' | 'pumpkins' | 'cross' | 'stars' | 'hearts';
export type PolkaDotSize = 'small' | 'medium' | 'large';
export type FrameKind = 'none' | 'line' | 'double' | 'film';

export interface FontSpec {
  family: string;
  weight: string;
  style?: 'normal' | 'italic';
}

export interface BackgroundDef {
  id: string;
  name: string;
  collection: CollectionId;
  kind: 'solid' | 'gradient' | 'polka';
  base: string;
  gradientTo?: string;
  dots?: string[];
  dotSize?: PolkaDotSize;
  staggered?: boolean;
  text: string;
  accent: string;
  photoBorder: string;
  plate?: string;
  decor: DecorKind;
  rays?: boolean;
  headerFont: FontSpec;
  footerFont: FontSpec;
}

export interface PrintPreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface TemplateDef {
  id: string;
  name: string;
  description: string;
  collection: CollectionId;
  cols: number;
  rows: number;
  presetId: string;
  backgroundId: string;
  frame: FrameKind;
  photoRadius: number;
  header: string;
  footer: string;
  /** When set, strip is composed from the design PNG overlay + photo slots. */
  overlayId?: string;
}

export type PhotoFilter =
  | 'none'
  | 'grayscale'
  | 'sepia'
  | 'vintage'
  | 'cool'
  | 'warm'
  | 'contrast'
  | 'soft';

export interface StripOptions {
  templateId: string;
  presetId: string;
  backgroundId: string;
  headerText: string;
  footerText: string;
  spacing: number;
  borderWidth: number;
  dotColor: string | null;
  dotSize: PolkaDotSize | null;
  dotDensity: number;
  staggered: boolean | null;
  /** Photo filter applied to all slot images */
  filter: PhotoFilter;
  /** Custom solid background color (overrides background when set) */
  customBgColor: string | null;
  /** Custom text color */
  customTextColor: string | null;
  /** Custom header font family */
  customHeaderFont: string | null;
  /** Custom footer font family */
  customFooterFont: string | null;
}

export type ExportFormat = 'png' | 'jpeg';

export const MIME: Record<ExportFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
};

export const EXTENSION: Record<ExportFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
};

// ---- 300 PPI metadata -------------------------------------------------------
// Canvas exports carry no print resolution, so we patch it into the encoded bytes:
// a pHYs chunk for PNG and the JFIF density fields for JPEG.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function setPngPpi(buf: Uint8Array, ppi: number): Uint8Array {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (buf.length < 33 || sig.some((b, i) => buf[i] !== b)) return buf;

  const ppm = Math.round(ppi / 0.0254); // pixels per metre
  const chunk = new Uint8Array(21); // length(4) + "pHYs"(4) + data(9) + crc(4)
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));

  // The IHDR chunk always ends at byte 33; pHYs must come before the image data.
  const out = new Uint8Array(buf.length + chunk.length);
  out.set(buf.subarray(0, 33), 0);
  out.set(chunk, 33);
  out.set(buf.subarray(33), 33 + chunk.length);
  return out;
}

function setJpegPpi(buf: Uint8Array, ppi: number): Uint8Array {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const hi = (ppi >> 8) & 0xff;
  const lo = ppi & 0xff;

  const hasJfif =
    buf[2] === 0xff &&
    buf[3] === 0xe0 &&
    buf[6] === 0x4a &&
    buf[7] === 0x46 &&
    buf[8] === 0x49 &&
    buf[9] === 0x46 &&
    buf[10] === 0;
  if (hasJfif) {
    const out = buf.slice();
    out[13] = 1; // units: dots per inch
    out[14] = hi;
    out[15] = lo;
    out[16] = hi;
    out[17] = lo;
    return out;
  }

  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, hi, lo, hi, lo, 0x00, 0x00,
  ]);
  const out = new Uint8Array(buf.length + app0.length);
  out.set(buf.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(buf.subarray(2), 2 + app0.length);
  return out;
}

// ---- Encoding, saving, sharing ---------------------------------------------

function canvasToBlob(canvas: HTMLCanvasElement, format: ExportFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the image'))),
      MIME[format],
      quality,
    );
  });
}

/** Encodes the canvas as PNG or JPEG with print-resolution metadata. */
export async function exportCanvas(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  ppi = 300,
  quality = 0.95,
): Promise<Blob> {
  const blob = await canvasToBlob(canvas, format, quality);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const patched = format === 'png' ? setPngPpi(bytes, ppi) : setJpegPpi(bytes, ppi);
  return new Blob([new Uint8Array(patched)], { type: MIME[format] });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [new File([''], 'test.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/** Opens the native share sheet (AirDrop, Messages, Save to Photos...) where supported. */
export async function shareBlob(
  blob: Blob,
  filename: string,
  title: string,
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  const file = new File([blob], filename, { type: blob.type });
  if (typeof navigator.canShare !== 'function' || !navigator.canShare({ files: [file] })) {
    return 'unsupported';
  }
  try {
    await navigator.share({ files: [file], title });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    throw err;
  }
}

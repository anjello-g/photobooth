import type { DecorKind } from '@/types';
import { roundRectPath } from './canvas-utils';

export function drawLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.95, -size * 0.45, size * 0.8, size * 0.55, 0, size);
  ctx.bezierCurveTo(-size * 0.8, size * 0.55, -size * 0.95, -size * 0.45, 0, -size);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = Math.max(1, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.9);
  ctx.lineTo(0, size * 1.15);
  ctx.stroke();
  ctx.restore();
}

export function drawPumpkin(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  const shade = '#c9620f';
  const body = '#e07a1f';
  const lobes: [number, number, string][] = [
    [-0.45, 0.55, shade],
    [0.45, 0.55, shade],
    [-0.22, 0.58, body],
    [0.22, 0.58, body],
    [0, 0.5, body],
  ];
  for (const [dx, rx, color] of lobes) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx + dx * s, cy + s * 0.1, rx * s, s * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5d7a2a';
  roundRectPath(ctx, cx - s * 0.09, cy - s * 0.95, s * 0.18, s * 0.34, s * 0.05);
  ctx.fill();
}

export function drawCross(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
): void {
  const t = s * 0.2;
  ctx.fillStyle = color;
  roundRectPath(ctx, cx - t / 2, cy - s / 2, t, s, t * 0.25);
  ctx.fill();
  roundRectPath(ctx, cx - s * 0.33, cy - s / 2 + s * 0.28, s * 0.66, t, t * 0.25);
  ctx.fill();
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  const spikes = 5;
  const outer = size;
  const inner = size * 0.4;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Simple heart for soft / teen templates. */
export function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size;
  ctx.moveTo(cx, cy + s * 0.35);
  ctx.bezierCurveTo(cx, cy, cx - s, cy - s * 0.1, cx - s, cy - s * 0.45);
  ctx.bezierCurveTo(cx - s, cy - s * 0.85, cx - s * 0.15, cy - s * 0.95, cx, cy - s * 0.55);
  ctx.bezierCurveTo(cx + s * 0.15, cy - s * 0.95, cx + s, cy - s * 0.85, cx + s, cy - s * 0.45);
  ctx.bezierCurveTo(cx + s, cy - s * 0.1, cx, cy, cx, cy + s * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawRays(ctx: CanvasRenderingContext2D, w: number, h: number, color: string): void {
  const ox = w / 2;
  const oy = -h * 0.05;
  const len = h * 1.4;
  const n = 10;
  const spread = Math.PI * 0.46;
  const start = Math.PI / 2 - spread / 2;
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i += 2) {
    const a0 = start + (spread * i) / n;
    const a1 = start + (spread * (i + 1)) / n;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + len * Math.cos(a0), oy + len * Math.sin(a0));
    ctx.lineTo(ox + len * Math.cos(a1), oy + len * Math.sin(a1));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawOrnament(
  ctx: CanvasRenderingContext2D,
  kind: DecorKind,
  cx: number,
  cy: number,
  size: number,
  accent: string,
  side: 'left' | 'right',
): void {
  const dir = side === 'left' ? 1 : -1;
  switch (kind) {
    case 'leaves':
      drawLeaf(ctx, cx - dir * size * 0.3, cy, size, dir * -0.5, '#A96D42');
      drawLeaf(ctx, cx + dir * size * 0.4, cy + size * 0.1, size * 0.8, dir * 0.6, '#C48A4A');
      break;
    case 'pumpkins':
      if (side === 'left') {
        drawPumpkin(ctx, cx, cy + size * 0.1, size * 0.9);
      } else {
        drawLeaf(ctx, cx - size * 0.3, cy, size * 0.9, 0.5, '#A96D42');
        drawLeaf(ctx, cx + size * 0.4, cy + size * 0.1, size * 0.7, -0.6, '#C48A4A');
      }
      break;
    case 'cross':
      drawCross(ctx, cx, cy, size * 1.5, accent);
      break;
    case 'stars':
      drawStar(ctx, cx, cy, size * 0.5, accent);
      drawStar(ctx, cx + dir * size * 0.55, cy + size * 0.15, size * 0.28, accent);
      break;
    case 'hearts':
      drawHeart(ctx, cx, cy, size * 0.55, accent);
      drawHeart(ctx, cx + dir * size * 0.5, cy + size * 0.12, size * 0.32, accent);
      break;
    default:
      break;
  }
}

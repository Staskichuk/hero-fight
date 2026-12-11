import { GROUND_Y, WORLD_H, WORLD_W } from './constants';

export function drawArena(
  ctx: CanvasRenderingContext2D,
  time: number,
  camX: number,
  camY: number,
  skyFlash: number,
  superTint: number,
  bossAccent: string,
): void {
  ctx.save();
  ctx.translate(-camX, -camY);

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  const pulse = 0.5 + Math.sin(time * 0.7) * 0.5;
  if (superTint > 0) {
    sky.addColorStop(0, mix('#1a0540', '#ff40c8', superTint));
    sky.addColorStop(0.5, mix('#3a1080', '#40f0ff', superTint * 0.7));
    sky.addColorStop(1, mix('#ff6b35', '#ffe066', superTint * 0.5));
  } else {
    sky.addColorStop(0, mix('#0b1a3a', '#1a0a40', pulse * 0.3));
    sky.addColorStop(0.45, mix('#1e3a6e', bossAccent, 0.15));
    sky.addColorStop(1, '#f0a060');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(-100, -100, WORLD_W + 200, WORLD_H + 200);

  if (skyFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${skyFlash * 0.7})`;
    ctx.fillRect(-100, -100, WORLD_W + 200, WORLD_H + 200);
  }

  // Far mountains (parallax)
  ctx.fillStyle = '#1a2848';
  drawMountains(ctx, time * 4, 0.3, 180, '#152038');
  ctx.fillStyle = '#243656';
  drawMountains(ctx, time * 8, 0.55, 120, '#1e2e4a');

  // Clouds
  for (let i = 0; i < 6; i++) {
    const cx = ((time * (12 + i * 3) + i * 220) % (WORLD_W + 200)) - 100;
    const cy = 60 + i * 28 + Math.sin(time + i) * 8;
    drawCloud(ctx, cx, cy, 40 + i * 6, `rgba(255,255,255,${0.08 + (i % 3) * 0.03})`);
  }

  // Floating sparks in sky
  for (let i = 0; i < 24; i++) {
    const sx = (Math.sin(time * 0.4 + i * 1.7) * 0.5 + 0.5) * WORLD_W;
    const sy = (Math.cos(time * 0.3 + i * 2.1) * 0.5 + 0.5) * (GROUND_Y - 80);
    ctx.fillStyle = `rgba(255,220,120,${0.15 + (i % 4) * 0.05})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Arena floor
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H);
  floor.addColorStop(0, '#5a3a28');
  floor.addColorStop(0.2, '#3d2818');
  floor.addColorStop(1, '#1a1008');
  ctx.fillStyle = floor;
  ctx.fillRect(-50, GROUND_Y, WORLD_W + 100, WORLD_H - GROUND_Y + 50);

  // Floor pattern
  ctx.strokeStyle = 'rgba(255,180,80,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const lx = i * 90 - ((time * 20) % 90);
    ctx.beginPath();
    ctx.moveTo(lx, GROUND_Y);
    ctx.lineTo(lx - 40, WORLD_H);
    ctx.stroke();
  }

  // Center arena glow strip
  const strip = ctx.createLinearGradient(0, GROUND_Y - 4, WORLD_W, GROUND_Y - 4);
  strip.addColorStop(0, 'transparent');
  strip.addColorStop(0.5, bossAccent);
  strip.addColorStop(1, 'transparent');
  ctx.fillStyle = strip;
  ctx.globalAlpha = 0.35 + Math.sin(time * 3) * 0.1;
  ctx.fillRect(0, GROUND_Y - 6, WORLD_W, 6);
  ctx.globalAlpha = 1;

  // Near debris / rocks
  ctx.fillStyle = '#2a1a10';
  for (let i = 0; i < 8; i++) {
    const rx = 80 + i * 155;
    ctx.beginPath();
    ctx.ellipse(rx, GROUND_Y + 18, 28 + (i % 3) * 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMountains(
  ctx: CanvasRenderingContext2D,
  offset: number,
  parallax: number,
  baseH: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-50, GROUND_Y);
  for (let i = 0; i <= 20; i++) {
    const x = (i / 20) * WORLD_W - offset * parallax;
    const h = baseH * (0.4 + Math.abs(Math.sin(i * 0.9 + parallax * 3)) * 0.8);
    ctx.lineTo(x, GROUND_Y - h);
  }
  ctx.lineTo(WORLD_W + 50, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.arc(x + r * 0.5, y - 4, r * 0.45, 0, Math.PI * 2);
  ctx.arc(x - r * 0.45, y + 2, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function mix(a: string, b: string, t: number): string {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  if (!pa || !pb) return a;
  const r = Math.round(pa.r + (pb.r - pa.r) * t);
  const g = Math.round(pa.g + (pb.g - pa.g) * t);
  const bl = Math.round(pa.b + (pb.b - pa.b) * t);
  return `rgb(${r},${g},${bl})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return null;
  return { r: parseInt(m[1]!, 16), g: parseInt(m[2]!, 16), b: parseInt(m[3]!, 16) };
}

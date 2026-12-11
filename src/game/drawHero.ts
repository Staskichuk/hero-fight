import { GROUND_Y } from './constants';
import type { AfterImage } from './types';

export interface HeroDrawState {
  x: number;
  y: number;
  facing: 1 | -1;
  breath: number;
  cloakPhase: number;
  velX: number;
  velY: number;
  onGround: boolean;
  punching: boolean;
  punchT: number;
  blocking: boolean;
  blockPulse: number;
  supering: boolean;
  flipAngle: number;
  scalePunch: number;
  hurtFlash: number;
  afterimages: AfterImage[];
}

export function drawHero(
  ctx: CanvasRenderingContext2D,
  h: HeroDrawState,
  portrait: HTMLImageElement | null,
  time: number,
): void {
  for (const a of h.afterimages) {
    const alpha = (a.life / a.maxLife) * 0.35;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(a.x, a.y);
    ctx.scale(a.facing * a.scale, a.scale);
    ctx.rotate(a.rotation);
    drawHeroBody(ctx, 0, 0, portrait, time, 0.6, false, false, 0, 0, true);
    ctx.restore();
  }

  const lean = Math.max(-0.25, Math.min(0.25, h.velX / 420)) * h.facing;
  const bob = Math.sin(h.breath) * (h.onGround ? 4 : 0);
  const punchScale = h.scalePunch;
  const airSpin = h.flipAngle;

  ctx.save();
  ctx.translate(h.x, h.y + bob);
  ctx.scale(h.facing * punchScale, punchScale);
  ctx.rotate(lean + airSpin);

  if (h.hurtFlash > 0) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 40) * 0.25;
  }

  drawHeroBody(
    ctx,
    0,
    0,
    portrait,
    time,
    1,
    h.punching,
    h.blocking,
    h.punchT,
    h.cloakPhase,
    false,
  );

  if (h.blocking) {
    drawShield(ctx, h.blockPulse, time);
  }

  ctx.restore();

  if (h.supering) {
    ctx.save();
    ctx.translate(h.x, h.y - 40);
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 90);
    g.addColorStop(0, 'rgba(255,255,200,0.9)');
    g.addColorStop(0.4, 'rgba(80,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,0,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHeroBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  portrait: HTMLImageElement | null,
  time: number,
  alpha: number,
  punching: boolean,
  blocking: boolean,
  punchT: number,
  cloakPhase: number,
  ghost: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Cloak
  const flutter = Math.sin(cloakPhase) * 10 + Math.sin(cloakPhase * 1.7) * 6;
  const flutter2 = Math.cos(cloakPhase * 1.3) * 8;
  ctx.beginPath();
  ctx.moveTo(-8, -20);
  ctx.quadraticCurveTo(-30 - flutter, 10, -45 - flutter2, 70 + Math.sin(cloakPhase) * 8);
  ctx.quadraticCurveTo(-20, 55, -5, 35);
  ctx.quadraticCurveTo(5, 50, 12, 40);
  ctx.quadraticCurveTo(18 + flutter * 0.3, 10, 8, -18);
  ctx.closePath();
  const cloakGrad = ctx.createLinearGradient(-40, -20, 20, 80);
  cloakGrad.addColorStop(0, ghost ? '#66aaff' : '#1e3dff');
  cloakGrad.addColorStop(0.5, ghost ? '#4488ff' : '#0a1a88');
  cloakGrad.addColorStop(1, ghost ? '#2244aa' : '#050840');
  ctx.fillStyle = cloakGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Legs
  const legSpread = punching ? 8 : 12;
  const legBob = Math.sin(time * 8) * (ghost ? 0 : 2);
  drawLimb(ctx, -legSpread, 35, -legSpread - 4, 78 + legBob, 12, '#1a2255');
  drawLimb(ctx, legSpread, 35, legSpread + 6, 78 - legBob, 12, '#1a2255');
  // Boots
  ctx.fillStyle = '#ffd24a';
  roundRect(ctx, -legSpread - 14, 74 + legBob, 22, 10, 3);
  roundRect(ctx, legSpread - 4, 74 - legBob, 22, 10, 3);

  // Torso
  const torsoGrad = ctx.createLinearGradient(-25, -30, 25, 40);
  torsoGrad.addColorStop(0, '#3d6bff');
  torsoGrad.addColorStop(0.5, '#1a3dcc');
  torsoGrad.addColorStop(1, '#0d1f77');
  ctx.fillStyle = torsoGrad;
  roundRect(ctx, -22, -28, 44, 66, 14);

  // Chest emblem
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(10, 0);
  ctx.lineTo(0, 14);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff6b0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Belt
  ctx.fillStyle = '#ffd24a';
  roundRect(ctx, -24, 28, 48, 8, 2);
  ctx.fillStyle = '#fff';
  roundRect(ctx, -6, 26, 12, 12, 3);

  // Arms
  if (punching) {
    const reach = 30 + punchT * 55;
    drawLimb(ctx, 10, -5, reach, -8, 14, '#2a4dff');
    // Fist flash
    const fistX = reach + 8;
    const flash = ctx.createRadialGradient(fistX, -8, 2, fistX, -8, 28);
    flash.addColorStop(0, '#fff');
    flash.addColorStop(0.4, '#ffe066');
    flash.addColorStop(1, 'rgba(255,100,0,0)');
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(fistX, -8, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffee88';
    ctx.beginPath();
    ctx.arc(fistX, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    // Back arm
    drawLimb(ctx, -16, 0, -28, 18, 11, '#1a3dcc');
  } else if (blocking) {
    drawLimb(ctx, -18, -5, -8, 10, 13, '#2a4dff');
    drawLimb(ctx, 8, -5, 18, 10, 13, '#2a4dff');
  } else {
    drawLimb(ctx, -18, -2, -26, 22 + Math.sin(time * 3) * 3, 12, '#2a4dff');
    drawLimb(ctx, 16, -2, 28, 20 + Math.cos(time * 3) * 3, 12, '#2a4dff');
  }

  // Medallion head with portrait
  drawMedallion(ctx, 0, -48, portrait, ghost);

  ctx.restore();
}

export function drawHeroShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  airHeight: number,
): void {
  const scale = Math.max(0.35, 1 - airHeight / 280);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 10, 38 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  portrait: HTMLImageElement | null,
  ghost: boolean,
): void {
  const r = 28;
  // Outer glow
  const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r + 14);
  glow.addColorStop(0, 'rgba(255,220,80,0.35)');
  glow.addColorStop(1, 'rgba(255,180,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();

  // Shield shape (slightly taller medallion)
  ctx.beginPath();
  ctx.moveTo(cx, cy - r - 4);
  ctx.bezierCurveTo(cx + r + 6, cy - r, cx + r + 4, cy + 8, cx, cy + r + 6);
  ctx.bezierCurveTo(cx - r - 4, cy + 8, cx - r - 6, cy - r, cx, cy - r - 4);
  ctx.closePath();
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, '#fff6a0');
  rim.addColorStop(0.35, '#ffd24a');
  rim.addColorStop(0.7, '#ff9f1c');
  rim.addColorStop(1, '#ffe066');
  ctx.fillStyle = rim;
  ctx.fill();

  // Inner clip circle for face
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy - 2, r - 5, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#6ec6ff';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (portrait && portrait.complete && portrait.naturalWidth > 0) {
    // Focus on upper face
    const iw = portrait.naturalWidth;
    const ih = portrait.naturalHeight;
    const side = Math.min(iw, ih * 0.85);
    const sx = (iw - side) / 2;
    const sy = ih * 0.08;
    ctx.drawImage(portrait, sx, sy, side, side, cx - (r - 5), cy - (r - 3), (r - 5) * 2, (r - 5) * 2);
  } else {
    ctx.fillStyle = '#ffcc99';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Neon ring
  ctx.strokeStyle = ghost ? '#88ccff' : '#fff8c0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, r - 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80,200,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, r - 2, 0, Math.PI * 2);
  ctx.stroke();
}

function drawShield(ctx: CanvasRenderingContext2D, pulse: number, time: number): void {
  const r = 58 + Math.sin(pulse) * 6;
  const g = ctx.createRadialGradient(0, 0, 20, 0, 0, r);
  g.addColorStop(0, 'rgba(120,255,255,0.15)');
  g.addColorStop(0.6, 'rgba(80,200,255,0.28)');
  g.addColorStop(1, 'rgba(40,120,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(180,255,255,${0.55 + Math.sin(time * 12) * 0.25})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  // Hex accents
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + time * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

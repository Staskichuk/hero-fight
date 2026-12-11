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
    drawHeroBody(ctx, portrait, time, {
      ...h,
      punching: false,
      blocking: false,
      supering: false,
      punchT: 0,
      cloakPhase: a.life * 4,
    }, true);
    ctx.restore();
  }

  const lean = Math.max(-0.22, Math.min(0.22, h.velX / 420)) * h.facing;
  const bob = Math.sin(h.breath) * (h.onGround ? 3.5 : 0);
  const punchScale = h.scalePunch;
  const airSpin = h.flipAngle;

  ctx.save();
  ctx.translate(h.x, h.y + bob);
  ctx.scale(h.facing * punchScale, punchScale);
  ctx.rotate(lean + airSpin);

  if (h.hurtFlash > 0) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 40) * 0.25;
  }

  drawHeroBody(ctx, portrait, time, h, false);

  if (h.blocking) {
    drawShield(ctx, h.blockPulse, time);
  }

  ctx.restore();

  if (h.supering) {
    ctx.save();
    ctx.translate(h.x, h.y - 40);
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 100);
    g.addColorStop(0, 'rgba(255,255,200,0.9)');
    g.addColorStop(0.35, 'rgba(80,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,0,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHeroBody(
  ctx: CanvasRenderingContext2D,
  portrait: HTMLImageElement | null,
  time: number,
  h: HeroDrawState,
  ghost: boolean,
): void {
  ctx.save();
  ctx.globalAlpha = ghost ? 0.6 : 1;

  const moving = h.onGround && Math.abs(h.velX) > 40;
  const walk = moving ? time * 10 * Math.sign(Math.abs(h.velX) || 1) : h.breath * 0.6;
  const walkAmp = moving ? 1 : 0.15;

  // Cloak
  const flutter = Math.sin(h.cloakPhase) * 10 + Math.sin(h.cloakPhase * 1.7) * 6;
  const flutter2 = Math.cos(h.cloakPhase * 1.3) * 8;
  ctx.beginPath();
  ctx.moveTo(-8, -18);
  ctx.quadraticCurveTo(-32 - flutter, 12, -48 - flutter2, 78 + Math.sin(h.cloakPhase) * 8);
  ctx.quadraticCurveTo(-20, 58, -4, 38);
  ctx.quadraticCurveTo(6, 52, 14, 42);
  ctx.quadraticCurveTo(20 + flutter * 0.3, 12, 10, -16);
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

  // Legs (jointed)
  drawHeroLegs(ctx, walk, walkAmp, h, ghost);

  // Torso
  const torsoGrad = ctx.createLinearGradient(-25, -30, 25, 40);
  torsoGrad.addColorStop(0, '#3d6bff');
  torsoGrad.addColorStop(0.5, '#1a3dcc');
  torsoGrad.addColorStop(1, '#0d1f77');
  ctx.fillStyle = torsoGrad;
  roundRect(ctx, -22, -26, 44, 62, 14);

  // Chest emblem (gold like medallion)
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(10, 2);
  ctx.lineTo(0, 16);
  ctx.lineTo(-10, 2);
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

  // Arms (jointed)
  drawHeroArms(ctx, walk, walkAmp, h, ghost, time);

  // Medallion head with portrait — face stays undistorted
  drawMedallion(ctx, 0, -48, portrait, ghost);

  ctx.restore();
}

function drawHeroLegs(
  ctx: CanvasRenderingContext2D,
  walk: number,
  walkAmp: number,
  h: HeroDrawState,
  ghost: boolean,
): void {
  const hipY = 32;
  const suit = ghost ? '#334488' : '#1a2255';
  const suitHi = ghost ? '#5577bb' : '#2a3a88';
  const boot = '#ffd24a';

  let lSwing = Math.sin(walk) * 26 * walkAmp;
  let rSwing = Math.sin(walk + Math.PI) * 26 * walkAmp;
  let lKnee = 18 + Math.max(0, Math.sin(walk)) * 14 * walkAmp;
  let rKnee = 18 + Math.max(0, Math.sin(walk + Math.PI)) * 14 * walkAmp;

  if (!h.onGround) {
    // Dynamic airborne pose
    lSwing = -28;
    rSwing = 32;
    lKnee = 36;
    rKnee = 22;
  }
  if (h.punching) {
    lSwing = -10;
    rSwing = 18;
    lKnee = 20;
    rKnee = 16;
  }
  if (h.blocking) {
    lSwing = -12;
    rSwing = 12;
    lKnee = 14;
    rKnee = 14;
  }
  if (h.supering) {
    lSwing = -22;
    rSwing = 22;
    lKnee = 12;
    rKnee = 12;
  }

  drawJointedLimb(ctx, -10, hipY, lSwing, 34, lKnee, 14, suit, suitHi, boot, true);
  drawJointedLimb(ctx, 10, hipY, rSwing, 34, rKnee, 14, suit, suitHi, boot, true);
}

function drawHeroArms(
  ctx: CanvasRenderingContext2D,
  walk: number,
  walkAmp: number,
  h: HeroDrawState,
  ghost: boolean,
  time: number,
): void {
  const shoulderY = -8;
  const suit = ghost ? '#4466cc' : '#2a4dff';
  const suitHi = ghost ? '#6688ee' : '#5a7dff';
  const glove = '#ffd24a';

  if (h.punching) {
    const reach = 38 + Math.min(1, h.punchT) * 58;
    // Lead punch arm stretched forward
    drawArmSegment(ctx, 12, shoulderY, reach, -10, 15, suit, suitHi, glove, true);
    // Fist flash
    const fistX = reach + 10;
    const flash = ctx.createRadialGradient(fistX, -10, 2, fistX, -10, 30);
    flash.addColorStop(0, '#fff');
    flash.addColorStop(0.4, '#ffe066');
    flash.addColorStop(1, 'rgba(255,100,0,0)');
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(fistX, -10, 30, 0, Math.PI * 2);
    ctx.fill();
    // Rear arm back
    drawArmSegment(ctx, -14, shoulderY + 2, -30, 22, 12, suit, suitHi, glove, false);
    return;
  }

  if (h.blocking) {
    // Arms forward holding energy shield
    drawArmSegment(ctx, -14, shoulderY, 8, -6, 13, suit, suitHi, glove, true);
    drawArmSegment(ctx, 12, shoulderY, 22, -4, 13, suit, suitHi, glove, true);
    return;
  }

  if (h.supering) {
    // Powerful stance, both arms thrust forward
    drawArmSegment(ctx, -12, shoulderY - 4, 48, -18, 14, suit, suitHi, glove, true);
    drawArmSegment(ctx, 12, shoulderY - 2, 56, -8, 15, suit, suitHi, glove, true);
    const eg = ctx.createRadialGradient(58, -10, 2, 58, -10, 28);
    eg.addColorStop(0, '#fff');
    eg.addColorStop(0.4, '#80ffff');
    eg.addColorStop(1, 'rgba(255,0,200,0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(58, -10, 28, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (!h.onGround) {
    // Arms out in jump
    drawArmSegment(ctx, -14, shoulderY, -34, -16, 12, suit, suitHi, glove, false);
    drawArmSegment(ctx, 14, shoulderY, 36, -12, 12, suit, suitHi, glove, false);
    return;
  }

  // Walk / idle: arms opposite to legs
  const lSwing = Math.sin(walk + Math.PI) * 22 * walkAmp;
  const rSwing = Math.sin(walk) * 22 * walkAmp;
  const idle = Math.sin(time * 3) * 3;
  drawArmSegment(ctx, -14, shoulderY, -18 + lSwing * 0.35, 18 + lSwing * 0.55 + idle, 12, suit, suitHi, glove, false);
  drawArmSegment(ctx, 14, shoulderY, 20 + rSwing * 0.35, 16 + rSwing * 0.55 - idle, 12, suit, suitHi, glove, false);
}

/** Draw a two-segment leg with boot. swingX is horizontal foot offset. */
function drawJointedLimb(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  swingX: number,
  thighLen: number,
  shinLen: number,
  width: number,
  color: string,
  highlight: string,
  bootColor: string,
  withBoot: boolean,
): void {
  const kneeX = hx + swingX * 0.35;
  const kneeY = hy + thighLen;
  const footX = hx + swingX;
  const footY = hy + thighLen + shinLen - Math.abs(swingX) * 0.15;

  // Thigh
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();
  ctx.strokeStyle = highlight;
  ctx.lineWidth = width * 0.35;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();

  // Shin
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 0.9;
  ctx.beginPath();
  ctx.moveTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();

  // Knee joint
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.arc(kneeX, kneeY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (withBoot) {
    ctx.fillStyle = bootColor;
    roundRect(ctx, footX - 12, footY - 4, 22, 11, 3);
  }
}

function drawArmSegment(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  width: number,
  color: string,
  highlight: string,
  gloveColor: string,
  fist: boolean,
): void {
  const mx = (sx + ex) / 2 + (ey - sy) * 0.08;
  const my = (sy + ey) / 2 - (ex - sx) * 0.08;

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(mx, my);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.strokeStyle = highlight;
  ctx.lineWidth = width * 0.35;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(mx, my);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Elbow
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Glove / fist
  ctx.fillStyle = gloveColor;
  ctx.beginPath();
  ctx.arc(ex, ey, fist ? 9 : 7, 0, Math.PI * 2);
  ctx.fill();
  if (fist) {
    ctx.strokeStyle = '#fff6b0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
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
  const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r + 14);
  glow.addColorStop(0, 'rgba(255,220,80,0.35)');
  glow.addColorStop(1, 'rgba(255,180,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();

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

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy - 2, r - 5, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#6ec6ff';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (portrait && portrait.complete && portrait.naturalWidth > 0) {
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
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + time * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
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

import type { BossConfig } from './types';
import { GROUND_Y } from './constants';

export interface BossDrawState {
  x: number;
  y: number;
  facing: 1 | -1;
  config: BossConfig;
  telegraph: number;
  attackKind: string | null;
  anim: number;
  hurtFlash: number;
  pullActive: boolean;
  beamActive: boolean;
  beamTargetX: number;
  beamTargetY: number;
}

export function drawBoss(ctx: CanvasRenderingContext2D, b: BossDrawState, time: number): void {
  ctx.save();
  if (b.hurtFlash > 0) {
    ctx.globalAlpha = 0.5 + Math.sin(time * 50) * 0.3;
  }

  if (b.config.id === 'wither') {
    drawWither(ctx, b, time);
  } else {
    drawTripod(ctx, b, time);
  }

  ctx.restore();

  // Shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  const sw = b.config.id === 'wither' ? 90 : 70;
  ctx.beginPath();
  ctx.ellipse(b.x, GROUND_Y + 12, sw, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWither(ctx: CanvasRenderingContext2D, b: BossDrawState, time: number): void {
  const { x, y } = b;
  const bob = Math.sin(time * 2.2) * 8;
  const pulse = 1 + Math.sin(time * 3) * 0.03;

  // Orbiting blocks
  for (let i = 0; i < 8; i++) {
    const a = time * 1.4 + (i / 8) * Math.PI * 2;
    const ox = Math.cos(a) * (70 + (i % 3) * 18);
    const oy = Math.sin(a * 1.3) * 40 + bob;
    const size = 14 + (i % 3) * 4;
    ctx.fillStyle = i % 2 === 0 ? '#6b8f3a' : '#7a6a55';
    ctx.fillRect(x + ox - size / 2, y - 40 + oy - size / 2, size, size);
    ctx.strokeStyle = '#2a1a30';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + ox - size / 2, y - 40 + oy - size / 2, size, size);
    // pixel highlight
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + ox - size / 2 + 2, y - 40 + oy - size / 2 + 2, 4, 4);
  }

  // Body mass
  ctx.save();
  ctx.translate(x, y - 50 + bob);
  ctx.scale(pulse, pulse);

  const bodyGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 90);
  bodyGrad.addColorStop(0, '#5a2a78');
  bodyGrad.addColorStop(0.5, '#2a1038');
  bodyGrad.addColorStop(1, '#100818');
  ctx.fillStyle = bodyGrad;
  roundPoly(ctx, 0, 0, 78, 10);

  // Pixel crust
  for (let i = 0; i < 12; i++) {
    const px = ((i * 37) % 60) - 30;
    const py = ((i * 53) % 50) - 25;
    ctx.fillStyle = i % 3 === 0 ? '#3d1a50' : '#1a0a22';
    ctx.fillRect(px, py, 10, 10);
  }

  // Three heads
  drawWitherHead(ctx, 0, -55, 1.15, time, b.telegraph > 0);
  drawWitherHead(ctx, -48, -30, 0.9, time + 1, b.telegraph > 0 && b.attackKind === 'projectile');
  drawWitherHead(ctx, 48, -30, 0.9, time + 2, b.telegraph > 0 && b.attackKind === 'pull');

  // Core eye glow
  const core = ctx.createRadialGradient(0, 10, 2, 0, 10, 28);
  core.addColorStop(0, '#fff');
  core.addColorStop(0.3, '#e0a0ff');
  core.addColorStop(1, 'rgba(120,0,200,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 10, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Pull beam telegraph / active
  if (b.pullActive || (b.telegraph > 0 && b.attackKind === 'pull')) {
    const strength = b.pullActive ? 1 : b.telegraph;
    ctx.save();
    ctx.globalAlpha = 0.25 + strength * 0.45;
    const beam = ctx.createLinearGradient(x, y - 80, b.beamTargetX, b.beamTargetY);
    beam.addColorStop(0, '#e0a0ff');
    beam.addColorStop(1, 'rgba(180,60,255,0)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = 18 * strength;
    ctx.beginPath();
    ctx.moveTo(x, y - 80);
    ctx.lineTo(b.beamTargetX, b.beamTargetY);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWitherHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  s: number,
  time: number,
  charging: boolean,
): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(s, s);
  ctx.fillStyle = '#1a0a22';
  ctx.fillRect(-18, -18, 36, 36);
  ctx.fillStyle = '#3a2050';
  ctx.fillRect(-14, -14, 28, 28);

  const eyeGlow = charging ? 1 : 0.55 + Math.sin(time * 5) * 0.2;
  ctx.fillStyle = `rgba(255,80,255,${eyeGlow})`;
  ctx.fillRect(-10, -4, 8, 8);
  ctx.fillRect(2, -4, 8, 8);
  ctx.fillStyle = '#fff';
  ctx.fillRect(-8, -2, 4, 4);
  ctx.fillRect(4, -2, 4, 4);

  // Jaw
  ctx.fillStyle = '#2a1438';
  ctx.fillRect(-12, 10, 24, 10);
  if (charging) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(255,180,255,0.8)');
    g.addColorStop(1, 'rgba(180,0,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTripod(ctx: CanvasRenderingContext2D, b: BossDrawState, time: number): void {
  const { x } = b;
  const sway = Math.sin(time * 1.6) * 6;

  // Legs (3 articulated)
  const legBaseY = GROUND_Y;
  const hipY = GROUND_Y - 220 + Math.sin(time * 2) * 4;
  const legs = [
    { angle: -0.55 + sway * 0.01, length: 210 },
    { angle: 0.1, length: 200 },
    { angle: 0.65 - sway * 0.01, length: 210 },
  ];

  for (const leg of legs) {
    const midX = x + Math.sin(leg.angle) * leg.length * 0.45;
    const midY = hipY + Math.cos(leg.angle) * leg.length * 0.35;
    const footX = x + Math.sin(leg.angle) * leg.length * 0.85;
    const footY = legBaseY;

    ctx.strokeStyle = '#4a5560';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.3, hipY);
    ctx.lineTo(midX, midY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    ctx.strokeStyle = '#8a9aaa';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.3, hipY);
    ctx.lineTo(midX, midY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Joints
    ctx.fillStyle = '#ff3b2f';
    ctx.beginPath();
    ctx.arc(midX, midY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a3038';
    ctx.beginPath();
    ctx.ellipse(footX, footY, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smoke under body
  for (let i = 0; i < 5; i++) {
    const sx = x + Math.sin(time * 2 + i) * 30;
    const sy = hipY + 20 + i * 8;
    ctx.fillStyle = `rgba(80,80,90,${0.15 + (i % 3) * 0.05})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 14 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cockpit / head
  ctx.save();
  ctx.translate(x + sway, hipY - 40);

  // Hood
  const hood = ctx.createLinearGradient(-40, -50, 40, 40);
  hood.addColorStop(0, '#3a4450');
  hood.addColorStop(0.5, '#1a1f24');
  hood.addColorStop(1, '#0a0c10');
  ctx.fillStyle = hood;
  ctx.beginPath();
  ctx.moveTo(-45, 20);
  ctx.lineTo(-35, -40);
  ctx.quadraticCurveTo(0, -65, 35, -40);
  ctx.lineTo(45, 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ff3b2f';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Spotlight / eye
  const charging = b.telegraph > 0;
  const eyeR = 18 + (charging ? b.telegraph * 8 : Math.sin(time * 4) * 2);
  const eyeGrad = ctx.createRadialGradient(0, -10, 2, 0, -10, eyeR);
  eyeGrad.addColorStop(0, '#fff6e0');
  eyeGrad.addColorStop(0.3, '#ffaa55');
  eyeGrad.addColorStop(0.7, '#ff3b2f');
  eyeGrad.addColorStop(1, 'rgba(255,40,20,0)');
  ctx.fillStyle = eyeGrad;
  ctx.beginPath();
  ctx.arc(0, -10, eyeR, 0, Math.PI * 2);
  ctx.fill();

  // Lens ring
  ctx.strokeStyle = '#c0d0e0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -10, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Heat beam
  if (b.beamActive || (b.telegraph > 0 && b.attackKind === 'beam')) {
    const strength = b.beamActive ? 1 : b.telegraph * 0.6;
    const x1 = x + sway;
    const y1 = hipY - 50;
    ctx.save();
    ctx.globalAlpha = 0.35 + strength * 0.55;
    const beam = ctx.createLinearGradient(x1, y1, b.beamTargetX, b.beamTargetY);
    beam.addColorStop(0, '#fff');
    beam.addColorStop(0.2, '#ffaa55');
    beam.addColorStop(0.6, '#ff3b2f');
    beam.addColorStop(1, 'rgba(255,40,0,0.1)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = (b.beamActive ? 36 : 16) * strength;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(b.beamTargetX, b.beamTargetY);
    ctx.stroke();

    if (b.beamActive) {
      // Scorch at ground
      ctx.fillStyle = 'rgba(255,80,20,0.45)';
      ctx.beginPath();
      ctx.ellipse(b.beamTargetX, GROUND_Y, 40, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function roundPoly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const rr = r * (0.85 + ((i * 17) % 10) * 0.02);
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

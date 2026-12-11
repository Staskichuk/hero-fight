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
  moveSpeed: number;
}

export function drawBoss(ctx: CanvasRenderingContext2D, b: BossDrawState, time: number): void {
  ctx.save();
  if (b.hurtFlash > 0) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 50) * 0.3;
  }

  if (b.config.id === 'wither') {
    drawWither(ctx, b, time);
  } else {
    drawTripod(ctx, b, time);
  }

  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  const sw = b.config.id === 'wither' ? 100 : 78;
  ctx.beginPath();
  ctx.ellipse(b.x, GROUND_Y + 12, sw, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ───────────────── Wither Storm ───────────────── */

function drawWither(ctx: CanvasRenderingContext2D, b: BossDrawState, time: number): void {
  const { x, y } = b;
  const bob = Math.sin(time * 2.1) * 10;
  const attackReach =
    b.pullActive || b.attackKind === 'melee' || (b.telegraph > 0 && b.attackKind === 'pull')
      ? 0.55 + (b.pullActive ? 0.45 : b.telegraph * 0.5)
      : 0;

  // Purple volumetric aura
  ctx.save();
  const aura = ctx.createRadialGradient(x, y - 70 + bob, 20, x, y - 50 + bob, 160);
  aura.addColorStop(0, 'rgba(180,60,255,0.45)');
  aura.addColorStop(0.45, 'rgba(100,20,180,0.22)');
  aura.addColorStop(1, 'rgba(40,0,80,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y - 55 + bob, 160, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tentacles behind body
  drawTentacles(ctx, x, y - 40 + bob, time, attackReach, b.facing, true);

  // Orbiting debris blocks
  for (let i = 0; i < 7; i++) {
    const a = time * 1.25 + (i / 7) * Math.PI * 2;
    const ox = Math.cos(a) * (78 + (i % 3) * 16);
    const oy = Math.sin(a * 1.35) * 36 + bob;
    const size = 12 + (i % 3) * 4;
    ctx.fillStyle = i % 2 === 0 ? '#3a2a48' : '#1a1020';
    ctx.fillRect(x + ox - size / 2, y - 50 + oy - size / 2, size, size);
    ctx.strokeStyle = '#0a0610';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + ox - size / 2, y - 50 + oy - size / 2, size, size);
    if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(180,80,255,0.35)';
      ctx.fillRect(x + ox - size / 2 + 2, y - 50 + oy - size / 2 + 2, 4, 4);
    }
  }

  ctx.save();
  ctx.translate(x, y - 55 + bob);

  // Tapered charcoal body (hovering column)
  drawWitherBody(ctx, time);

  // Horn stubs
  ctx.fillStyle = '#151018';
  ctx.beginPath();
  ctx.moveTo(-22, -78);
  ctx.lineTo(-30, -118);
  ctx.lineTo(-10, -82);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -78);
  ctx.lineTo(30, -118);
  ctx.lineTo(10, -82);
  ctx.fill();

  // Three heads
  const chargeCenter = b.telegraph > 0;
  const chargeLeft = b.telegraph > 0 && b.attackKind === 'projectile';
  const chargeRight = b.telegraph > 0 && (b.attackKind === 'pull' || b.attackKind === 'melee');
  drawWitherHead(ctx, 0, -88, 1.2, time, chargeCenter || b.pullActive);
  drawWitherHead(ctx, -52, -52, 0.95, time + 0.7, chargeLeft);
  drawWitherHead(ctx, 52, -52, 0.95, time + 1.4, chargeRight);

  // Core glow under heads
  const core = ctx.createRadialGradient(0, 8, 2, 0, 8, 36);
  core.addColorStop(0, '#fff');
  core.addColorStop(0.25, '#e080ff');
  core.addColorStop(1, 'rgba(100,0,180,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 8, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Front tentacles
  drawTentacles(ctx, x, y - 40 + bob, time + 1.1, attackReach, b.facing, false);

  // Pull / attack beams from heads
  if (b.pullActive || (b.telegraph > 0 && (b.attackKind === 'pull' || b.attackKind === 'projectile'))) {
    const strength = b.pullActive ? 1 : b.telegraph;
    const origins = [
      { ox: 0, oy: -88 },
      { ox: -52, oy: -52 },
      { ox: 52, oy: -52 },
    ];
    ctx.save();
    for (const o of origins) {
      ctx.globalAlpha = 0.2 + strength * 0.4;
      const beam = ctx.createLinearGradient(x + o.ox, y - 55 + bob + o.oy, b.beamTargetX, b.beamTargetY);
      beam.addColorStop(0, '#f0a0ff');
      beam.addColorStop(0.5, 'rgba(160,40,255,0.7)');
      beam.addColorStop(1, 'rgba(120,0,200,0)');
      ctx.strokeStyle = beam;
      ctx.lineWidth = 12 * strength;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + o.ox, y - 55 + bob + o.oy);
      ctx.lineTo(b.beamTargetX, b.beamTargetY);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawWitherBody(ctx: CanvasRenderingContext2D, time: number): void {
  // Main mass — irregular charcoal / purple blocks
  const bodyGrad = ctx.createRadialGradient(0, -10, 10, 0, 20, 95);
  bodyGrad.addColorStop(0, '#4a2068');
  bodyGrad.addColorStop(0.4, '#1a0e24');
  bodyGrad.addColorStop(1, '#08040c');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -95);
  ctx.bezierCurveTo(70, -70, 85, -10, 55, 55);
  ctx.bezierCurveTo(25, 110, 8, 145, 0, 165);
  ctx.bezierCurveTo(-8, 145, -25, 110, -55, 55);
  ctx.bezierCurveTo(-85, -10, -70, -70, 0, -95);
  ctx.closePath();
  ctx.fill();

  // Blocky crust
  for (let i = 0; i < 18; i++) {
    const px = ((i * 41) % 70) - 35;
    const py = ((i * 59) % 120) - 70;
    ctx.fillStyle = i % 3 === 0 ? '#2a1838' : '#100818';
    ctx.fillRect(px, py, 11, 11);
  }

  // Soft purple rim light
  ctx.strokeStyle = `rgba(180,80,255,${0.25 + Math.sin(time * 3) * 0.1})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -95);
  ctx.bezierCurveTo(70, -70, 85, -10, 55, 55);
  ctx.stroke();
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

  // Skull block
  ctx.fillStyle = '#121016';
  ctx.fillRect(-20, -22, 40, 38);
  ctx.fillStyle = '#2a2030';
  ctx.fillRect(-16, -18, 32, 30);

  // Single glowing purple eye (reference style)
  const eyeGlow = charging ? 1 : 0.65 + Math.sin(time * 5) * 0.25;
  const eg = ctx.createRadialGradient(0, -4, 1, 0, -4, 18);
  eg.addColorStop(0, '#fff');
  eg.addColorStop(0.35, `rgba(220,80,255,${eyeGlow})`);
  eg.addColorStop(1, 'rgba(120,0,200,0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(0, -4, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d050ff';
  ctx.fillRect(-7, -10, 14, 14);
  ctx.fillStyle = '#fff';
  ctx.fillRect(-3, -6, 6, 6);

  // Jaw + teeth
  ctx.fillStyle = '#1a1018';
  ctx.fillRect(-16, 12, 32, 12);
  ctx.fillStyle = '#f0e8f8';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(-12 + i * 6, 12, 4, 7);
  }

  if (charging) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    g.addColorStop(0, 'rgba(255,180,255,0.9)');
    g.addColorStop(1, 'rgba(160,0,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTentacles(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  attackReach: number,
  facing: 1 | -1,
  behind: boolean,
): void {
  const specs = behind
    ? [
        { baseAng: -2.4, len: 110, segs: 8, phase: 0.0, thick: 14 },
        { baseAng: -1.9, len: 125, segs: 9, phase: 0.8, thick: 12 },
        { baseAng: 1.9, len: 120, segs: 9, phase: 1.6, thick: 12 },
        { baseAng: 2.4, len: 108, segs: 8, phase: 2.4, thick: 14 },
      ]
    : [
        { baseAng: -1.2, len: 100, segs: 8, phase: 0.4, thick: 13 },
        { baseAng: 0.0, len: 115, segs: 9, phase: 1.2, thick: 15 },
        { baseAng: 1.2, len: 100, segs: 8, phase: 2.0, thick: 13 },
      ];

  for (const t of specs) {
    let px = cx;
    let py = cy;
    const reachBias = attackReach * facing * 0.7;
    for (let i = 0; i < t.segs; i++) {
      const u = i / t.segs;
      const wave = Math.sin(time * 3.2 + t.phase + u * 4.2) * (0.35 + u * 0.45);
      const ang = t.baseAng + wave + reachBias * (0.3 + u * 0.9);
      const segLen = t.len / t.segs;
      const nx = px + Math.cos(ang) * segLen;
      const ny = py + Math.sin(ang) * segLen;
      const thick = t.thick * (1 - u * 0.55);

      ctx.strokeStyle = u < 0.5 ? '#1a1020' : '#2a1838';
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      // Segment joint
      ctx.fillStyle = '#0c0810';
      ctx.beginPath();
      ctx.arc(nx, ny, thick * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Purple tip glow on last segment when attacking
      if (i === t.segs - 1 && attackReach > 0.2) {
        const g = ctx.createRadialGradient(nx, ny, 1, nx, ny, 18);
        g.addColorStop(0, 'rgba(220,120,255,0.85)');
        g.addColorStop(1, 'rgba(120,0,200,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(nx, ny, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      px = nx;
      py = ny;
    }
  }
}

/* ───────────────── Tripod ───────────────── */

function drawTripod(ctx: CanvasRenderingContext2D, b: BossDrawState, time: number): void {
  const { x } = b;
  const walking = Math.abs(b.moveSpeed) > 12;
  const step = walking ? time * 5.5 : time * 1.4;
  const bodyBob = Math.sin(step * 2) * (walking ? 7 : 3);
  const hipY = GROUND_Y - 250 + bodyBob;
  const sway = Math.sin(step) * (walking ? 5 : 3);

  // Three articulated legs with walk cycle
  const legDefs = [
    { side: -1, phase: 0, z: 0 },
    { side: 0, phase: Math.PI * 0.66, z: -1 },
    { side: 1, phase: Math.PI * 1.33, z: 0 },
  ];

  // Draw back leg first
  const ordered = [...legDefs].sort((a, c) => a.z - c.z);
  for (const leg of ordered) {
    drawTripodLeg(ctx, x + sway * 0.2, hipY, leg.side, step + leg.phase, walking, b.facing);
  }

  // Soft smoke under chassis
  for (let i = 0; i < 4; i++) {
    const sx = x + Math.sin(time * 1.8 + i) * 28;
    const sy = hipY + 28 + i * 7;
    ctx.fillStyle = `rgba(60,60,70,${0.12 + (i % 3) * 0.04})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 12 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chassis / cobra hood head
  ctx.save();
  ctx.translate(x + sway, hipY - 28);
  ctx.scale(b.facing, 1);

  // Undercarriage joints
  ctx.fillStyle = '#1a1c20';
  ctx.fillRect(-18, 10, 36, 28);
  ctx.strokeStyle = '#3a4048';
  ctx.lineWidth = 2;
  ctx.strokeRect(-18, 10, 36, 28);

  // Tail spike
  ctx.strokeStyle = '#2a3038';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-55, -8);
  ctx.stroke();

  // Flat wedge hood (reference silhouette)
  const hood = ctx.createLinearGradient(-70, -30, 50, 30);
  hood.addColorStop(0, '#2a2e34');
  hood.addColorStop(0.45, '#121418');
  hood.addColorStop(1, '#0a0c10');
  ctx.fillStyle = hood;
  ctx.beginPath();
  ctx.moveTo(55, 8);
  ctx.lineTo(40, -18);
  ctx.lineTo(10, -36);
  ctx.lineTo(-50, -28);
  ctx.lineTo(-70, -6);
  ctx.lineTo(-55, 22);
  ctx.lineTo(20, 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a4450';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Magenta / purple side lights along hood
  const glowPulse = 0.65 + Math.sin(time * 6) * 0.35;
  const lights = [
    { x: -48, y: -8 },
    { x: -28, y: -18 },
    { x: -8, y: -24 },
    { x: 12, y: -20 },
    { x: 30, y: -8 },
  ];
  for (const L of lights) {
    const lg = ctx.createRadialGradient(L.x, L.y, 1, L.x, L.y, 14);
    lg.addColorStop(0, `rgba(255,120,255,${glowPulse})`);
    lg.addColorStop(0.4, `rgba(200,40,220,${0.55 * glowPulse})`);
    lg.addColorStop(1, 'rgba(120,0,160,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(L.x, L.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,160,255,${glowPulse})`;
    ctx.beginPath();
    ctx.moveTo(L.x - 5, L.y);
    ctx.lineTo(L.x, L.y - 6);
    ctx.lineTo(L.x + 5, L.y);
    ctx.lineTo(L.x, L.y + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Front lens / heat beam emitter
  const charging = b.telegraph > 0;
  const eyeR = 14 + (charging ? b.telegraph * 10 : Math.sin(time * 4) * 2);
  const eyeGrad = ctx.createRadialGradient(42, 0, 1, 42, 0, eyeR + 8);
  eyeGrad.addColorStop(0, '#fff');
  eyeGrad.addColorStop(0.3, charging ? '#ff88ff' : '#ffaa66');
  eyeGrad.addColorStop(0.7, charging ? '#cc22aa' : '#ff3b2f');
  eyeGrad.addColorStop(1, 'rgba(255,40,20,0)');
  ctx.fillStyle = eyeGrad;
  ctx.beginPath();
  ctx.arc(42, 0, eyeR + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a20';
  ctx.beginPath();
  ctx.arc(42, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c0d0e0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = charging ? '#ffe0ff' : '#ffcc88';
  ctx.beginPath();
  ctx.arc(42, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Attack beam / pulse
  if (b.beamActive || (b.telegraph > 0 && (b.attackKind === 'beam' || b.attackKind === 'projectile'))) {
    const strength = b.beamActive ? 1 : b.telegraph * 0.65;
    const x1 = x + sway + b.facing * 42;
    const y1 = hipY - 28;
    ctx.save();
    ctx.globalAlpha = 0.35 + strength * 0.55;
    const beam = ctx.createLinearGradient(x1, y1, b.beamTargetX, b.beamTargetY);
    beam.addColorStop(0, '#fff');
    beam.addColorStop(0.2, '#ff99ff');
    beam.addColorStop(0.55, '#ff3b2f');
    beam.addColorStop(1, 'rgba(255,40,0,0.1)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = (b.beamActive ? 38 : 16) * strength;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(b.beamTargetX, b.beamTargetY);
    ctx.stroke();
    // Outer pulse ring at emitter
    ctx.strokeStyle = `rgba(255,120,255,${0.5 * strength})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x1, y1, 18 + strength * 20, 0, Math.PI * 2);
    ctx.stroke();
    if (b.beamActive) {
      ctx.fillStyle = 'rgba(255,80,40,0.45)';
      ctx.beginPath();
      ctx.ellipse(b.beamTargetX, GROUND_Y, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawTripodLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  side: number,
  phase: number,
  walking: boolean,
  facing: 1 | -1,
): void {
  const lift = walking ? Math.max(0, Math.sin(phase)) * 42 : 0;
  const stride = walking ? Math.cos(phase) * 48 * facing : side * 8;
  const baseSpread = side * 95;
  const footX = hipX + baseSpread + stride;
  const footY = GROUND_Y - lift;

  // Two-joint IK-ish: hip -> knee -> foot
  const kneeX = hipX + baseSpread * 0.45 + stride * 0.35 + side * 10;
  const kneeY = hipY + 95 - lift * 0.55 + Math.abs(side) * 8;

  // Outer metal
  ctx.strokeStyle = '#3a424c';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();

  // Inner highlight
  ctx.strokeStyle = '#6a7480';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();

  // Joint hubs
  for (const [jx, jy, r] of [
    [hipX, hipY, 10],
    [kneeX, kneeY, 9],
    [footX, footY - 4, 7],
  ] as const) {
    ctx.fillStyle = '#1a1e24';
    ctx.beginPath();
    ctx.arc(jx, jy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c050c8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(jx, jy, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Foot pad
  ctx.fillStyle = '#151820';
  ctx.beginPath();
  ctx.ellipse(footX, GROUND_Y - lift + 2, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

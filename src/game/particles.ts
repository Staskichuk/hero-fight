import type { Floater, Particle, Shockwave } from './types';

export function spawnBurst(
  particles: Particle[],
  x: number,
  y: number,
  count: number,
  color: string,
  type: Particle['type'] = 'spark',
  speed = 220,
): void {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.9);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (type === 'dust' ? 40 : 0),
      life: 0.35 + Math.random() * 0.55,
      maxLife: 0.9,
      size: type === 'block' ? 8 + Math.random() * 10 : 3 + Math.random() * 6,
      color,
      type,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 10,
      gravity: type === 'smoke' ? -40 : type === 'confetti' ? 180 : 520,
    });
  }
}

export function spawnDust(
  particles: Particle[],
  x: number,
  y: number,
  facing: number,
): void {
  for (let i = 0; i < 10; i++) {
    particles.push({
      x: x - facing * 10 + (Math.random() - 0.5) * 30,
      y,
      vx: -facing * (40 + Math.random() * 80) + (Math.random() - 0.5) * 40,
      vy: -20 - Math.random() * 50,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      size: 6 + Math.random() * 10,
      color: `rgba(210,180,140,${0.4 + Math.random() * 0.4})`,
      type: 'dust',
      rot: 0,
      rotSpeed: 0,
      gravity: 80,
    });
  }
}

export function spawnConfetti(particles: Particle[], w: number): void {
  const colors = ['#ff3b5c', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#9b5de5'];
  for (let i = 0; i < 80; i++) {
    particles.push({
      x: Math.random() * w,
      y: -20 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 160,
      vy: 80 + Math.random() * 160,
      life: 2.5 + Math.random() * 1.5,
      maxLife: 4,
      size: 5 + Math.random() * 8,
      color: colors[i % colors.length]!,
      type: 'confetti',
      rot: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 12,
      gravity: 120,
    });
  }
}

export function spawnShockwave(
  waves: Shockwave[],
  x: number,
  y: number,
  maxRadius: number,
  color: string,
): void {
  waves.push({
    x,
    y,
    radius: 10,
    maxRadius,
    life: 0.45,
    maxLife: 0.45,
    color,
  });
}

export function addFloater(
  floaters: Floater[],
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
): void {
  floaters.push({
    x: x + (Math.random() - 0.5) * 40,
    y,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
    scale,
    vy: -90 - Math.random() * 40,
  });
}

export function updateParticles(particles: Particle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]!;
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.rot += p.rotSpeed * dt;
    if (p.type === 'smoke') {
      p.size += 18 * dt;
      p.vx *= 0.98;
    }
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updateFloaters(floaters: Floater[], dt: number): void {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]!;
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= 0.96;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

export function updateShockwaves(waves: Shockwave[], dt: number): void {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]!;
    w.life -= dt;
    const t = 1 - w.life / w.maxLife;
    w.radius = w.maxRadius * t;
    if (w.life <= 0) waves.splice(i, 1);
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = a;
    if (p.type === 'block') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else if (p.type === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.type === 'smoke' || p.type === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawFloaters(ctx: CanvasRenderingContext2D, floaters: Floater[]): void {
  for (const f of floaters) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(f.x, f.y);
    ctx.scale(f.scale * (1 + (1 - a) * 0.4), f.scale * (1 + (1 - a) * 0.4));
    ctx.font = '900 28px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1a0a20';
    ctx.fillStyle = f.color;
    ctx.strokeText(f.text, 0, 0);
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}

export function drawShockwaves(ctx: CanvasRenderingContext2D, waves: Shockwave[]): void {
  for (const w of waves) {
    const a = Math.max(0, w.life / w.maxLife);
    ctx.save();
    ctx.strokeStyle = w.color;
    ctx.globalAlpha = a * 0.85;
    ctx.lineWidth = 6 * a;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.radius, w.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

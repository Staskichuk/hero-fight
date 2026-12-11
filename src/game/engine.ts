import { audio } from './audio';
import { getBoss } from './bosses';
import {
  FLOAT_LABELS,
  FINAL_HIT_STOP_MS,
  GROUND_Y,
  HERO_ASSET_CANDIDATES,
  HERO_GRAVITY,
  HERO_JUMP,
  HERO_MAX_HP,
  HERO_PUNCH_DAMAGE,
  HERO_SPEED,
  HERO_SUPER_DAMAGE,
  HIT_STOP_MS,
  SUPER_COST,
  SUPER_HIT_STOP_MS,
  WORLD_H,
  WORLD_W,
} from './constants';
import { drawArena } from './drawArena';
import { drawBoss, type BossDrawState } from './drawBosses';
import { drawHero, drawHeroShadow, type HeroDrawState } from './drawHero';
import {
  addFloater,
  drawFloaters,
  drawParticles,
  drawShockwaves,
  spawnBurst,
  spawnConfetti,
  spawnDust,
  spawnShockwave,
  updateFloaters,
  updateParticles,
  updateShockwaves,
} from './particles';
import type {
  AfterImage,
  BeamFx,
  BossConfig,
  FightBalance,
  Floater,
  GamePhase,
  HudSnapshot,
  InputState,
  Particle,
  Projectile,
  Shockwave,
} from './types';

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export class FightEngine {
  phase: GamePhase = 'select';
  boss: BossConfig | null = null;
  input: InputState = {
    left: false,
    right: false,
    jump: false,
    punch: false,
    block: false,
    super: false,
  };

  private portrait: HTMLImageElement | null = null;
  private fightsPlayed = 0;
  private balance: FightBalance = {
    guaranteedWin: true,
    heroBuff: true,
    damageMul: 1.6,
    superChargeMul: 1.8,
    bossDamageMul: 0.55,
  };

  // Hero
  private hx = 280;
  private hy = GROUND_Y;
  private hvx = 0;
  private hvy = 0;
  private hFacing: 1 | -1 = 1;
  private hHp = HERO_MAX_HP;
  private superMeter = 0;
  private onGround = true;
  private breath = 0;
  private cloakPhase = 0;
  private punchCd = 0;
  private punching = false;
  private punchT = 0;
  private punchHit = false;
  private blocking = false;
  private blockPulse = 0;
  private supering = false;
  private superT = 0;
  private flipAngle = 0;
  private scalePunch = 1;
  private hurtFlash = 0;
  private jumpPressed = false;
  private punchPressed = false;
  private superPressed = false;
  private afterimages: AfterImage[] = [];

  // Boss
  private bx = 900;
  private by = GROUND_Y;
  private bvx = 0;
  private bFacing: 1 | -1 = -1;
  private bHp = 1000;
  private bMaxHp = 1000;
  private bAnim = 0;
  private bHurt = 0;
  private attackCd = 1.2;
  private windup = 0;
  private activeAtk = 0;
  private currentAtkIdx = -1;
  private telegraph = 0;
  private pullActive = false;
  private beamActive = false;
  private invuln = 0;

  // FX
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private projectiles: Projectile[] = [];
  private beams: BeamFx[] = [];
  private shocks: Shockwave[] = [];
  private camShake = 0;
  private hitStop = 0;
  private skyFlash = 0;
  private superTint = 0;
  private time = 0;
  private introT = 0;
  private resultT = 0;
  private finalBlow = false;
  private orbitBlocks: { a: number; r: number; s: number; c: string }[] = [];

  introText = '';
  resultText = '';
  muted = false;

  private listeners = new Set<() => void>();

  constructor() {
    void this.loadPortrait();
  }

  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }

  private async loadPortrait(): Promise<void> {
    for (const src of HERO_ASSET_CANDIDATES) {
      const img = new Image();
      img.src = src;
      const ok = await new Promise<boolean>((resolve) => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
      });
      if (ok) {
        this.portrait = img;
        this.notify();
        return;
      }
    }
  }

  getPortrait(): HTMLImageElement | null {
    return this.portrait;
  }

  getHud(): HudSnapshot {
    return {
      heroHp: this.hHp,
      heroMaxHp: HERO_MAX_HP,
      bossHp: this.bHp,
      bossMaxHp: this.bMaxHp,
      superMeter: this.superMeter,
      bossName: this.boss?.nameRu ?? '',
      phase: this.phase,
      muted: this.muted,
      introText: this.introText,
      resultText: this.resultText,
    };
  }

  setMuted(m: boolean): void {
    this.muted = m;
    audio.setMuted(m);
    this.notify();
  }

  selectBoss(id: string): void {
    this.boss = getBoss(id);
    this.startFight();
  }

  private rollBalance(): void {
    if (this.fightsPlayed === 0) {
      this.balance = {
        guaranteedWin: true,
        heroBuff: true,
        damageMul: 1.85,
        superChargeMul: 2.2,
        bossDamageMul: 0.4,
      };
      return;
    }
    const heroMode = Math.random() < 0.9;
    this.balance = heroMode
      ? {
          guaranteedWin: false,
          heroBuff: true,
          damageMul: 1.55,
          superChargeMul: 1.7,
          bossDamageMul: 0.65,
        }
      : {
          guaranteedWin: false,
          heroBuff: false,
          damageMul: 1,
          superChargeMul: 1,
          bossDamageMul: 1.15,
        };
  }

  private startFight(): void {
    if (!this.boss) return;
    this.rollBalance();
    this.fightsPlayed += 1;

    this.hx = 280;
    this.hy = GROUND_Y;
    this.hvx = 0;
    this.hvy = 0;
    this.hFacing = 1;
    this.hHp = HERO_MAX_HP;
    this.superMeter = 25;
    this.onGround = true;
    this.punching = false;
    this.supering = false;
    this.blocking = false;
    this.hurtFlash = 0;
    this.flipAngle = 0;
    this.scalePunch = 1;
    this.afterimages = [];

    this.bx = 960;
    this.by = GROUND_Y;
    this.bvx = 0;
    this.bFacing = -1;
    this.bMaxHp = this.boss.maxHp;
    this.bHp = this.bMaxHp;
    this.attackCd = 1.5;
    this.windup = 0;
    this.activeAtk = 0;
    this.currentAtkIdx = -1;
    this.telegraph = 0;
    this.pullActive = false;
    this.beamActive = false;
    this.bHurt = 0;
    this.invuln = 0;

    this.particles = [];
    this.floaters = [];
    this.projectiles = [];
    this.beams = [];
    this.shocks = [];
    this.camShake = 0;
    this.hitStop = 0;
    this.skyFlash = 0;
    this.superTint = 0;
    this.finalBlow = false;
    this.resultT = 0;
    this.orbitBlocks = Array.from({ length: 8 }, (_, i) => ({
      a: (i / 8) * Math.PI * 2,
      r: 70 + (i % 3) * 16,
      s: 12 + (i % 3) * 4,
      c: i % 2 === 0 ? '#6b8f3a' : '#7a6a55',
    }));

    this.phase = 'intro';
    this.introT = 2.2;
    this.introText = 'RUNDE 1 — KJØR!';
    audio.introWhoosh();
    if (this.boss.roarCue === 'wither') audio.witherRoar();
    else audio.tripodSiren();
    this.notify();
  }

  backToSelect(): void {
    this.phase = 'select';
    this.boss = null;
    this.input = {
      left: false,
      right: false,
      jump: false,
      punch: false,
      block: false,
      super: false,
    };
    this.punching = false;
    this.supering = false;
    this.blocking = false;
    this.pullActive = false;
    this.beamActive = false;
    this.windup = 0;
    this.activeAtk = 0;
    this.currentAtkIdx = -1;
    this.telegraph = 0;
    this.hitStop = 0;
    this.projectiles = [];
    this.beams = [];
    this.notify();
  }

  rematch(): void {
    if (!this.boss) return;
    this.startFight();
  }

  update(dt: number): void {
    if (this.phase === 'select') return;

    this.time += dt;

    if (this.hitStop > 0) {
      this.hitStop -= dt * 1000;
      this.skyFlash = Math.max(0, this.skyFlash - dt * 2);
      return;
    }

    if (this.phase === 'intro') {
      this.introT -= dt;
      this.updateAmbient(dt);
      if (this.introT <= 0) {
        this.phase = 'fight';
        this.notify();
      }
      return;
    }

    if (this.phase === 'victory' || this.phase === 'defeat') {
      this.resultT += dt;
      this.updateAmbient(dt);
      updateParticles(this.particles, dt);
      updateFloaters(this.floaters, dt);
      updateShockwaves(this.shocks, dt);
      this.camShake = Math.max(0, this.camShake - dt * 8);
      this.skyFlash = Math.max(0, this.skyFlash - dt);
      return;
    }

    // fight
    this.updateHero(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateBeams(dt);
    this.updateAmbient(dt);
    updateParticles(this.particles, dt);
    updateFloaters(this.floaters, dt);
    updateShockwaves(this.shocks, dt);

    this.camShake = Math.max(0, this.camShake - dt * 10);
    this.skyFlash = Math.max(0, this.skyFlash - dt * 2.5);
    this.superTint = Math.max(0, this.superTint - dt * 0.7);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    this.bHurt = Math.max(0, this.bHurt - dt);
    this.invuln = Math.max(0, this.invuln - dt);

    this.checkEnd();
  }

  private updateAmbient(dt: number): void {
    this.breath += dt * 4;
    this.cloakPhase += dt * (4 + Math.abs(this.hvx) * 0.02);
    this.blockPulse += dt * 8;
    this.bAnim += dt;
    for (const ob of this.orbitBlocks) {
      ob.a += dt * 1.4;
    }
  }

  private updateHero(dt: number): void {
    this.blocking = this.input.block && !this.punching && !this.supering && this.onGround;

    if (this.blocking) {
      if (Math.floor(this.time * 4) !== Math.floor((this.time - dt) * 4)) {
        audio.shieldHum();
      }
    }

    // Movement
    let move = 0;
    if (!this.supering && !this.punching) {
      if (this.input.left) move -= 1;
      if (this.input.right) move += 1;
    }
    const target = move * HERO_SPEED;
    this.hvx += (target - this.hvx) * Math.min(1, dt * 12);
    if (move !== 0 && !this.blocking) this.hFacing = move > 0 ? 1 : -1;

    // Jump
    if (this.input.jump && !this.jumpPressed && this.onGround && !this.blocking && !this.supering) {
      this.hvy = HERO_JUMP;
      this.onGround = false;
      this.flipAngle = 0;
      audio.jump();
      spawnDust(this.particles, this.hx, GROUND_Y, this.hFacing);
      spawnShockwave(this.shocks, this.hx, GROUND_Y + 4, 60, 'rgba(255,255,255,0.5)');
    }
    this.jumpPressed = this.input.jump;

    // Gravity
    if (!this.onGround) {
      this.hvy += HERO_GRAVITY * dt;
      this.flipAngle += dt * Math.PI * 2.4 * this.hFacing;
    }

    this.hx += this.hvx * dt;
    this.hy += this.hvy * dt;

    if (this.hy >= GROUND_Y) {
      if (!this.onGround && this.hvy > 80) {
        audio.land();
        spawnDust(this.particles, this.hx, GROUND_Y, this.hFacing);
        spawnShockwave(this.shocks, this.hx, GROUND_Y + 4, 70, 'rgba(210,180,140,0.6)');
        this.camShake = Math.max(this.camShake, 4);
      }
      this.hy = GROUND_Y;
      this.hvy = 0;
      this.onGround = true;
      this.flipAngle = 0;
    }

    this.hx = clamp(this.hx, 60, WORLD_W - 60);

    // Afterimages while moving fast
    if (Math.abs(this.hvx) > 160 || !this.onGround) {
      if (Math.random() < dt * 18) {
        this.afterimages.push({
          x: this.hx,
          y: this.hy,
          facing: this.hFacing,
          life: 0.22,
          maxLife: 0.22,
          scale: 0.95,
          rotation: this.flipAngle,
        });
      }
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i]!;
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }

    // Punch
    this.punchCd = Math.max(0, this.punchCd - dt);
    if (
      this.input.punch &&
      !this.punchPressed &&
      this.punchCd <= 0 &&
      !this.blocking &&
      !this.supering
    ) {
      this.punching = true;
      this.punchT = 0;
      this.punchHit = false;
      this.punchCd = 0.38;
      this.scalePunch = 1.18;
      this.hvx += this.hFacing * 220;
      audio.punch();
      spawnBurst(this.particles, this.hx + this.hFacing * 50, this.hy - 40, 8, '#ffe066', 'spark', 280);
    }
    this.punchPressed = this.input.punch;

    if (this.punching) {
      this.punchT += dt / 0.18;
      this.scalePunch += (1 - this.scalePunch) * dt * 10;
      if (!this.punchHit && this.punchT > 0.25 && this.punchT < 1.1) {
        this.tryHeroPunch();
      }
      if (this.punchT >= 1.2) {
        this.punching = false;
        this.scalePunch = 1;
      }
    } else {
      this.scalePunch += (1 - this.scalePunch) * dt * 12;
    }

    // Super
    if (
      this.input.super &&
      !this.superPressed &&
      this.superMeter >= SUPER_COST &&
      !this.supering &&
      !this.blocking
    ) {
      this.fireSuper();
    }
    this.superPressed = this.input.super;

    if (this.supering) {
      this.superT += dt;
      this.scalePunch = 1.25 + Math.sin(this.superT * 20) * 0.05;
      if (this.superT > 0.55 && this.superT < 0.7 && this.beams.length === 0) {
        this.spawnSuperBeam();
      }
      if (this.superT > 1.1) {
        this.supering = false;
        this.scalePunch = 1;
      }
    }
  }

  private tryHeroPunch(): void {
    if (!this.boss) return;
    const reach = 95;
    const dx = this.bx - this.hx;
    const dy = this.by - this.hy;
    if (Math.abs(dx) < reach + 40 && Math.abs(dy) < 100 && Math.sign(dx) === this.hFacing) {
      this.punchHit = true;
      const dmg = HERO_PUNCH_DAMAGE * this.balance.damageMul;
      this.damageBoss(dmg, false);
      spawnBurst(
        this.particles,
        this.bx - this.bFacing * 30,
        this.by - 50,
        14,
        '#ffee88',
        'spark',
        340,
      );
      addFloater(
        this.floaters,
        this.bx,
        this.by - 100,
        pick(FLOAT_LABELS.punch),
        '#ffe066',
        1.1,
      );
      addFloater(
        this.floaters,
        this.bx,
        this.by - 130,
        `-${Math.round(dmg)}`,
        '#fff',
        0.9,
      );
    }
  }

  private fireSuper(): void {
    this.supering = true;
    this.superT = 0;
    this.superMeter = 0;
    this.hvy = -280;
    this.onGround = false;
    this.hy -= 10;
    this.hitStop = SUPER_HIT_STOP_MS;
    this.skyFlash = 0.85;
    this.superTint = 1;
    this.camShake = 16;
    audio.superCharge();
    spawnBurst(this.particles, this.hx, this.hy - 40, 30, '#80ffff', 'ember', 400);
    this.notify();
  }

  private spawnSuperBeam(): void {
    const x1 = this.hx + this.hFacing * 40;
    const y1 = this.hy - 50;
    const x2 = this.hFacing > 0 ? WORLD_W + 40 : -40;
    const y2 = y1;
    this.beams.push({
      x1,
      y1,
      x2,
      y2,
      life: 0.55,
      maxLife: 0.55,
      width: 70,
      rainbow: true,
      color: '#fff',
    });
    audio.superBeam();
    this.camShake = 22;
    this.skyFlash = 1;
    spawnShockwave(this.shocks, this.hx, GROUND_Y, 180, '#80ffff');

    // Damage boss if in path
    if (this.boss) {
      const bossInBeam =
        (this.hFacing > 0 && this.bx > this.hx) || (this.hFacing < 0 && this.bx < this.hx);
      if (bossInBeam) {
        const dmg = HERO_SUPER_DAMAGE * this.balance.damageMul;
        this.damageBoss(dmg, true);
        spawnBurst(this.particles, this.bx, this.by - 60, 40, '#ff66ff', 'spark', 500);
        addFloater(this.floaters, this.bx, this.by - 140, pick(FLOAT_LABELS.super), '#ff66ff', 1.6);
      }
    }
  }

  private damageBoss(amount: number, isSuper: boolean): void {
    if (!this.boss) return;
    let dmg = amount;
    // Guaranteed win: ensure boss can be finished
    if (this.balance.guaranteedWin && this.bHp - dmg < 30 && this.hHp > 15) {
      dmg = Math.max(dmg, this.bHp);
    }
    this.bHp = Math.max(0, this.bHp - dmg);
    this.bHurt = 0.25;
    this.bx += this.hFacing * (isSuper ? 40 : 18);
    this.bx = clamp(this.bx, 100, WORLD_W - 100);
    this.hitStop = isSuper ? SUPER_HIT_STOP_MS : HIT_STOP_MS;
    this.camShake = isSuper ? 18 : 8;
    this.superMeter = Math.min(
      SUPER_COST,
      this.superMeter + (isSuper ? 0 : 12 * this.balance.superChargeMul),
    );
    audio.hit();

    if (this.bHp <= 0 && !this.finalBlow) {
      this.finalBlow = true;
      this.hitStop = FINAL_HIT_STOP_MS;
      this.camShake = 28;
      this.skyFlash = 1;
    }
    this.notify();
  }

  private updateBoss(dt: number): void {
    if (!this.boss) return;
    const cfg = this.boss;
    const dist = this.hx - this.bx;

    this.bFacing = dist > 0 ? 1 : -1;

    // Positioning
    if (this.windup <= 0 && this.activeAtk <= 0) {
      const pref = cfg.preferredDistance;
      const abs = Math.abs(dist);
      if (abs > pref + 40) this.bvx = Math.sign(dist) * cfg.speed;
      else if (abs < pref - 60) this.bvx = -Math.sign(dist) * cfg.speed * 0.7;
      else this.bvx *= 0.9;
    } else {
      this.bvx *= 0.85;
    }

    this.bx += this.bvx * dt;
    this.bx = clamp(this.bx, 120, WORLD_W - 120);

    // Attack AI
    if (this.windup > 0) {
      this.windup -= dt;
      this.telegraph = 1 - this.windup / (cfg.attacks[this.currentAtkIdx]?.windup ?? 1);
      if (this.windup <= 0) {
        this.beginBossActive();
      }
    } else if (this.activeAtk > 0) {
      this.activeAtk -= dt;
      this.runBossActive(dt);
      if (this.activeAtk <= 0) {
        this.pullActive = false;
        this.beamActive = false;
        this.telegraph = 0;
        const atk = cfg.attacks[this.currentAtkIdx];
        this.attackCd = atk?.cooldown ?? 1.5;
        this.currentAtkIdx = -1;
      }
    } else {
      this.attackCd -= dt;
      this.telegraph = 0;
      if (this.attackCd <= 0) {
        this.currentAtkIdx = Math.floor(Math.random() * cfg.attacks.length);
        const atk = cfg.attacks[this.currentAtkIdx]!;
        this.windup = atk.windup;
        this.telegraph = 0;
        if (cfg.roarCue === 'wither' && Math.random() < 0.4) audio.witherRoar();
        if (cfg.roarCue === 'tripod' && atk.kind === 'beam') audio.tripodSiren();
      }
    }

    // Orbiting block debris for wither (visual + mild hazard particles)
    if (cfg.id === 'wither' && Math.random() < dt * 2) {
      const ob = pick(this.orbitBlocks);
      spawnBurst(
        this.particles,
        this.bx + Math.cos(ob.a) * ob.r,
        this.by - 50 + Math.sin(ob.a) * 30,
        1,
        ob.c,
        'block',
        40,
      );
    }
  }

  private beginBossActive(): void {
    if (!this.boss || this.currentAtkIdx < 0) return;
    const atk = this.boss.attacks[this.currentAtkIdx]!;
    this.activeAtk = atk.active;
    this.telegraph = 1;

    if (atk.kind === 'projectile') {
      const speed = atk.projectileSpeed ?? 300;
      const kind = this.boss.id === 'wither' ? 'skull' : 'heat';
      this.projectiles.push({
        x: this.bx + this.bFacing * 40,
        y: this.by - (this.boss.id === 'tripod' ? 240 : 80),
        vx: this.bFacing * speed,
        vy: (this.hy - 40 - (this.by - 80)) * 0.15,
        life: 3,
        damage: atk.damage,
        radius: kind === 'skull' ? 22 : 16,
        color: kind === 'skull' ? '#e0a0ff' : '#ff5533',
        owner: 'boss',
        kind,
      });
      if (this.boss.id === 'wither') {
        // Extra skull
        this.projectiles.push({
          x: this.bx,
          y: this.by - 100,
          vx: this.bFacing * speed * 0.85,
          vy: 40,
          life: 3,
          damage: atk.damage * 0.8,
          radius: 18,
          color: '#c060ff',
          owner: 'boss',
          kind: 'skull',
        });
      }
    }

    if (atk.kind === 'pull') this.pullActive = true;
    if (atk.kind === 'beam') this.beamActive = true;

    if (atk.kind === 'melee' || atk.kind === 'stomp') {
      const range = atk.range ?? 130;
      if (Math.abs(this.hx - this.bx) < range && Math.abs(this.hy - this.by) < 120) {
        this.damageHero(atk.damage, this.bx);
      }
      if (atk.kind === 'stomp') {
        spawnShockwave(this.shocks, this.bx, GROUND_Y, 140, '#ffcc33');
        spawnBurst(this.particles, this.bx, GROUND_Y, 20, '#c0a060', 'dust', 200);
        this.camShake = 12;
        audio.hit();
      }
    }
  }

  private runBossActive(dt: number): void {
    if (!this.boss || this.currentAtkIdx < 0) return;
    const atk = this.boss.attacks[this.currentAtkIdx]!;

    if (atk.kind === 'pull' && this.pullActive) {
      const range = atk.range ?? 400;
      const dx = this.bx - this.hx;
      if (Math.abs(dx) < range) {
        this.hvx += Math.sign(dx) * 420 * dt;
        if (Math.abs(dx) < 110 && this.invuln <= 0) {
          this.damageHero(atk.damage * dt * 2.2, this.bx);
        }
      }
    }

    if (atk.kind === 'beam' && this.beamActive) {
      const y1 = this.by - 260;
      const x1 = this.bx;
      // Sweep toward hero
      const targetX = this.hx;
      const hit =
        Math.abs(targetX - x1) < (atk.beamWidth ?? 40) + 40 ||
        (this.hFacing && Math.abs(this.hy - GROUND_Y) < 100);
      // Simpler: beam hits if hero is roughly in horizontal corridor toward preferred side
      const inLane = Math.abs(this.hx - targetX) < 50 || Math.abs(this.hx - this.bx) < (atk.range ?? 500);
      const groundedOrLow = this.hy > GROUND_Y - 160;
      if (inLane && groundedOrLow && Math.sign(this.hx - this.bx) === this.bFacing) {
        if (this.invuln <= 0) this.damageHero(atk.damage * dt * 3.5, this.bx);
        if (Math.random() < dt * 20) {
          spawnBurst(this.particles, this.hx, GROUND_Y, 2, '#ff5522', 'ember', 120);
        }
      }
      void y1;
      void x1;
      void hit;
    }
  }

  private damageHero(raw: number, fromX: number): void {
    if (this.invuln > 0 || this.phase !== 'fight') return;

    let dmg = raw * this.balance.bossDamageMul;

    if (this.blocking) {
      dmg *= 0.15;
      audio.block();
      addFloater(this.floaters, this.hx, this.hy - 90, pick(FLOAT_LABELS.block), '#80ffff', 1);
      spawnBurst(this.particles, this.hx + this.hFacing * 30, this.hy - 40, 10, '#a0ffff', 'spark', 200);
      this.camShake = 5;
      // Reflect projectile-like feedback
      this.superMeter = Math.min(SUPER_COST, this.superMeter + 4 * this.balance.superChargeMul);
      return;
    }

    // Secret comeback: below 20% HP in hero-buff mode, crush boss damage
    if (this.balance.heroBuff && this.hHp / HERO_MAX_HP < 0.2) {
      dmg = Math.min(dmg, 1.2);
    }

    this.hHp = Math.max(0, this.hHp - dmg);
    this.hurtFlash = 0.35;
    this.invuln = 0.45;
    this.hvx += Math.sign(this.hx - fromX) * 200;
    this.hitStop = HIT_STOP_MS;
    this.camShake = 10;
    audio.hit();
    spawnBurst(this.particles, this.hx, this.hy - 40, 12, '#ff6688', 'spark', 260);
    addFloater(this.floaters, this.hx, this.hy - 110, `-${Math.round(dmg)}`, '#ff6688', 0.95);
    this.superMeter = Math.min(
      SUPER_COST,
      this.superMeter + 6 * this.balance.superChargeMul,
    );
    this.notify();
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || p.x < -40 || p.x > WORLD_W + 40) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.owner === 'boss') {
        const dx = p.x - this.hx;
        const dy = p.y - (this.hy - 40);
        if (dx * dx + dy * dy < (p.radius + 28) ** 2) {
          if (this.blocking) {
            audio.block();
            addFloater(this.floaters, this.hx, this.hy - 90, pick(FLOAT_LABELS.block), '#80ffff');
            // Bounce away
            p.vx *= -1.1;
            p.vy = -80;
            p.owner = 'hero';
            p.damage *= 0.5;
            spawnBurst(this.particles, p.x, p.y, 8, '#a0ffff', 'spark', 220);
            this.superMeter = Math.min(
              SUPER_COST,
              this.superMeter + 8 * this.balance.superChargeMul,
            );
          } else {
            this.damageHero(p.damage, p.x);
            spawnBurst(this.particles, p.x, p.y, 10, p.color, 'spark', 250);
            this.projectiles.splice(i, 1);
          }
          continue;
        }
      } else {
        // reflected — hit boss
        const dx = p.x - this.bx;
        const dy = p.y - (this.by - 50);
        if (dx * dx + dy * dy < (p.radius + 50) ** 2) {
          this.damageBoss(p.damage * this.balance.damageMul * 0.8, false);
          spawnBurst(this.particles, p.x, p.y, 12, p.color, 'spark', 280);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateBeams(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i]!;
      b.life -= dt;
      if (b.life <= 0) this.beams.splice(i, 1);
    }
  }

  private checkEnd(): void {
    if (this.phase !== 'fight') return;
    if (this.bHp <= 0) {
      this.phase = 'victory';
      this.resultText = 'SEIER!';
      this.resultT = 0;
      spawnConfetti(this.particles, WORLD_W);
      spawnBurst(this.particles, this.bx, this.by - 40, 50, '#ffe066', 'spark', 500);
      spawnShockwave(this.shocks, this.bx, GROUND_Y, 220, '#fff');
      audio.victory();
      this.camShake = 20;
      this.notify();
    } else if (this.hHp <= 0) {
      // Guaranteed first win safety net
      if (this.balance.guaranteedWin) {
        this.hHp = 1;
        this.bHp = Math.min(this.bHp, 40);
        return;
      }
      this.phase = 'defeat';
      this.resultText = 'PRØV IGJEN!';
      this.resultT = 0;
      audio.defeat();
      this.notify();
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake * 2 : 0;
    const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake * 2 : 0;

    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    ctx.save();
    ctx.translate(shakeX, shakeY);

    const accent = this.boss?.accent ?? '#ff8844';
    drawArena(ctx, this.time, 0, 0, this.skyFlash, this.superTint, accent);

    // Ground shadows & characters
    drawHeroShadow(ctx, this.hx, GROUND_Y - this.hy);

    if (this.boss) {
      const bossDraw: BossDrawState = {
        x: this.bx,
        y: this.by,
        facing: this.bFacing,
        config: this.boss,
        telegraph: this.telegraph,
        attackKind:
          this.currentAtkIdx >= 0
            ? (this.boss.attacks[this.currentAtkIdx]?.kind ?? null)
            : null,
        anim: this.bAnim,
        hurtFlash: this.bHurt,
        pullActive: this.pullActive,
        beamActive: this.beamActive,
        beamTargetX: this.hx,
        beamTargetY: this.hy - 40,
        moveSpeed: Math.abs(this.bvx),
      };
      drawBoss(ctx, bossDraw, this.time);
    }

    const heroDraw: HeroDrawState = {
      x: this.hx,
      y: this.hy,
      facing: this.hFacing,
      breath: this.breath,
      cloakPhase: this.cloakPhase,
      velX: this.hvx,
      velY: this.hvy,
      onGround: this.onGround,
      punching: this.punching,
      punchT: Math.min(1, this.punchT),
      blocking: this.blocking,
      blockPulse: this.blockPulse,
      supering: this.supering,
      flipAngle: this.onGround ? 0 : this.flipAngle,
      scalePunch: this.scalePunch,
      hurtFlash: this.hurtFlash,
      afterimages: this.afterimages,
    };
    drawHero(ctx, heroDraw, this.portrait, this.time);

    // Projectiles
    for (const p of this.projectiles) {
      this.drawProjectile(ctx, p);
    }

    // Super beams
    for (const b of this.beams) {
      this.drawBeam(ctx, b);
    }

    drawShockwaves(ctx, this.shocks);
    drawParticles(ctx, this.particles);
    drawFloaters(ctx, this.floaters);

    // Intro banner
    if (this.phase === 'intro') {
      const a = clamp(this.introT > 1.8 ? (2.2 - this.introT) / 0.4 : this.introT / 0.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(10,0,20,0.55)';
      ctx.fillRect(0, WORLD_H * 0.38, WORLD_W, 100);
      ctx.font = '900 64px Bangers, cursive';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#1a0520';
      ctx.fillStyle = '#ffe066';
      ctx.strokeText(this.introText, WORLD_W / 2, WORLD_H * 0.38 + 68);
      ctx.fillText(this.introText, WORLD_W / 2, WORLD_H * 0.38 + 68);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'skull') {
      ctx.fillStyle = '#1a0a22';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(-6, -4, 5, 0, Math.PI * 2);
      ctx.arc(6, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6, -4, 2, 0, Math.PI * 2);
      ctx.arc(6, -4, 2, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 10);
      g.addColorStop(0, 'rgba(224,160,255,0.5)');
      g.addColorStop(1, 'rgba(180,0,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 8);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.4, p.color);
      g.addColorStop(1, 'rgba(255,40,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBeam(ctx: CanvasRenderingContext2D, b: BeamFx): void {
    const t = b.life / b.maxLife;
    ctx.save();
    ctx.lineCap = 'round';
    if (b.rainbow) {
      const colors = ['#ff0040', '#ff8800', '#ffee00', '#00ff88', '#00ccff', '#cc44ff'];
      colors.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.globalAlpha = t * 0.85;
        ctx.lineWidth = b.width * t * (1 - i * 0.1);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1 + (i - 2.5) * 4);
        ctx.lineTo(b.x2, b.y2 + (i - 2.5) * 4);
        ctx.stroke();
      });
      ctx.strokeStyle = '#fff';
      ctx.globalAlpha = t;
      ctx.lineWidth = b.width * 0.25 * t;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = t;
      ctx.lineWidth = b.width * t;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

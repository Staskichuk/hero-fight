export type GamePhase =
  | 'select'
  | 'intro'
  | 'fight'
  | 'victory'
  | 'defeat';

export type BossId = 'wither' | 'tripod';

export type AttackKind =
  | 'melee'
  | 'projectile'
  | 'beam'
  | 'pull'
  | 'stomp';

export interface BossAttackPattern {
  kind: AttackKind;
  windup: number;
  active: number;
  cooldown: number;
  damage: number;
  telegraphColor: string;
  projectileSpeed?: number;
  beamWidth?: number;
  range?: number;
}

export interface BossConfig {
  id: BossId;
  name: string;
  nameRu: string;
  subtitle: string;
  maxHp: number;
  color: string;
  accent: string;
  glow: string;
  speed: number;
  preferredDistance: number;
  attacks: BossAttackPattern[];
  roarCue: 'wither' | 'tripod';
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  punch: boolean;
  block: boolean;
  super: boolean;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: 'spark' | 'smoke' | 'block' | 'confetti' | 'shock' | 'dust' | 'ember';
  rot: number;
  rotSpeed: number;
  gravity: number;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  vy: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  radius: number;
  color: string;
  owner: 'hero' | 'boss';
  kind: 'skull' | 'heat' | 'energy' | 'block';
  blocked?: boolean;
}

export interface BeamFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  width: number;
  rainbow: boolean;
  color: string;
}

export interface AfterImage {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  scale: number;
  rotation: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FightBalance {
  guaranteedWin: boolean;
  heroBuff: boolean;
  damageMul: number;
  superChargeMul: number;
  bossDamageMul: number;
}

export interface HudSnapshot {
  heroHp: number;
  heroMaxHp: number;
  bossHp: number;
  bossMaxHp: number;
  superMeter: number;
  bossName: string;
  phase: GamePhase;
  muted: boolean;
  introText: string;
  resultText: string;
}

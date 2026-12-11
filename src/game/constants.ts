export const WORLD_W = 1280;
export const WORLD_H = 720;
export const GROUND_Y = 580;

export const HERO_MAX_HP = 100;
export const HERO_SPEED = 280;
export const HERO_JUMP = -620;
export const HERO_GRAVITY = 1800;
export const HERO_PUNCH_DAMAGE = 14;
export const HERO_SUPER_DAMAGE = 55;
export const SUPER_COST = 100;

export const HIT_STOP_MS = 50;
export const SUPER_HIT_STOP_MS = 140;
export const FINAL_HIT_STOP_MS = 320;

export const HERO_ASSET_CANDIDATES = [
  '/assets/hero.jpg',
  '/assets/hero.jpeg',
  '/assets/hero.png',
  '/assets/hero.webp',
] as const;

export const FLOAT_LABELS = {
  punch: ['BANG!', 'BOOM!', 'SLAG!'],
  super: ['SUPER!', 'MEGA SLAG!', 'WOW!'],
  block: ['BLOKK!', 'STOPP!', 'SKJOLD!'],
  crit: ['Kritisk!', 'STERK!'],
} as const;

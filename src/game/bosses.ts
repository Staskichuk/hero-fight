import type { BossConfig } from './types';

/**
 * Add new bosses here — the select screen and fight AI pick them up automatically.
 */
export const BOSSES: BossConfig[] = [
  {
    id: 'wither',
    name: 'Wither Storm',
    nameRu: 'Wither-Storm',
    subtitle: 'Trehodet monster med lilla kraft',
    maxHp: 920,
    color: '#2a1038',
    accent: '#b44dff',
    glow: '#e0a0ff',
    speed: 95,
    preferredDistance: 280,
    roarCue: 'wither',
    attacks: [
      {
        kind: 'pull',
        windup: 0.85,
        active: 1.1,
        cooldown: 2.4,
        damage: 8,
        telegraphColor: '#c060ff',
        range: 420,
      },
      {
        kind: 'projectile',
        windup: 0.55,
        active: 0.2,
        cooldown: 1.6,
        damage: 16,
        telegraphColor: '#ff66ff',
        projectileSpeed: 320,
      },
      {
        kind: 'melee',
        windup: 0.4,
        active: 0.28,
        cooldown: 1.3,
        damage: 22,
        telegraphColor: '#ff40aa',
        range: 130,
      },
    ],
  },
  {
    id: 'tripod',
    name: 'Tripod',
    nameRu: 'Tripod',
    subtitle: 'Stor metallmaskin fra Klodenes kamp',
    maxHp: 1000,
    color: '#1a1f24',
    accent: '#ff3b2f',
    glow: '#ffaa55',
    speed: 70,
    preferredDistance: 340,
    roarCue: 'tripod',
    attacks: [
      {
        kind: 'beam',
        windup: 1.05,
        active: 0.9,
        cooldown: 2.8,
        damage: 14,
        telegraphColor: '#ff5522',
        beamWidth: 42,
        range: 560,
      },
      {
        kind: 'stomp',
        windup: 0.6,
        active: 0.35,
        cooldown: 2.0,
        damage: 26,
        telegraphColor: '#ffcc33',
        range: 160,
      },
      {
        kind: 'projectile',
        windup: 0.45,
        active: 0.15,
        cooldown: 1.8,
        damage: 18,
        telegraphColor: '#ff7744',
        projectileSpeed: 380,
      },
    ],
  },
];

export function getBoss(id: string): BossConfig {
  const found = BOSSES.find((b) => b.id === id);
  if (!found) throw new Error(`Unknown boss: ${id}`);
  return found;
}

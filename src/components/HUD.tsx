import type { HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
  portraitUrl: string | null;
  onToggleMute: () => void;
}

export function HUD({ hud, portraitUrl, onToggleMute }: Props) {
  const heroPct = Math.max(0, (hud.heroHp / hud.heroMaxHp) * 100);
  const bossPct = Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100);
  const superPct = Math.max(0, Math.min(100, hud.superMeter));
  const ready = superPct >= 100;

  return (
    <div className="hud">
      <div className="hud-row">
        <div className="hp-block">
          <div className="hp-label">
            <div className="hp-face">
              {portraitUrl ? <img src={portraitUrl} alt="" /> : null}
            </div>
            <span className="hp-name">СУПЕРГЕРОЙ</span>
          </div>
          <div className="hp-bar">
            <div className="hp-fill" style={{ width: `${heroPct}%` }} />
          </div>
          <div className="super-wrap">
            <div className="super-label">СУПЕРУДАР {ready ? 'ГОТОВ!' : `${Math.floor(superPct)}%`}</div>
            <div className="super-bar">
              <div
                className={`super-fill${ready ? ' ready' : ''}`}
                style={{ width: `${superPct}%` }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="sound-btn"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Включить звук' : 'Выключить звук'}
        >
          {hud.muted ? '🔇' : '🔊'}
        </button>

        <div className="hp-block boss">
          <div className="hp-label">
            <div className="hp-face boss-face" aria-hidden>
              {hud.bossName.includes('Визер') ? '☠' : '👁'}
            </div>
            <span className="hp-name">{hud.bossName}</span>
          </div>
          <div className="hp-bar">
            <div className="hp-fill boss-hp" style={{ width: `${bossPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

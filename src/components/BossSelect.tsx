import { BOSSES } from '../game/bosses';
import type { BossId } from '../game/types';

interface Props {
  portraitUrl: string | null;
  onSelect: (id: BossId) => void;
}

export function BossSelect({ portraitUrl, onSelect }: Props) {
  return (
    <div className="select-screen">
      <h1 className="select-title">СУПЕРГЕРОЙСКИЙ БОЙ!</h1>
      <p className="select-sub">Выбери противника и вступай в бой</p>

      <div className="select-row">
        <div className="hero-card">
          <div className="hero-medallion">
            {portraitUrl ? <img src={portraitUrl} alt="Герой" /> : null}
          </div>
          <h2>СУПЕРГЕРОЙ</h2>
          <p>Готов к бою!</p>
        </div>

        <div className="vs-badge">VS</div>

        <div className="boss-cards">
          {BOSSES.map((boss) => (
            <button
              key={boss.id}
              type="button"
              className={`boss-card ${boss.id}`}
              onClick={() => onSelect(boss.id)}
            >
              <div className="boss-art">
                {boss.id === 'wither' ? (
                  <div className="boss-art-wither">
                    <span className="eye e1" />
                    <span className="eye e2" />
                    <span className="eye e3" />
                  </div>
                ) : (
                  <div className="boss-art-tripod">
                    <div className="hood" />
                    <div className="leg l1" />
                    <div className="leg l2" />
                    <div className="leg l3" />
                  </div>
                )}
              </div>
              <h3>{boss.nameRu}</h3>
              <p className="sub">{boss.subtitle}</p>
              <span className="tap">НАЖМИ!</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

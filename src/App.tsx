import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import { BossSelect } from './components/BossSelect';
import { HUD } from './components/HUD';
import { ResultScreen } from './components/ResultScreen';
import { TouchControls } from './components/TouchControls';
import { audio } from './game/audio';
import { HERO_ASSET_CANDIDATES, WORLD_H, WORLD_W } from './game/constants';
import { FightEngine } from './game/engine';
import type { BossId, HudSnapshot, InputState } from './game/types';

const emptyHud: HudSnapshot = {
  heroHp: 100,
  heroMaxHp: 100,
  bossHp: 1000,
  bossMaxHp: 1000,
  superMeter: 0,
  bossName: '',
  phase: 'select',
  muted: false,
  introText: '',
  resultText: '',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<FightEngine | null>(null);
  if (!engineRef.current) engineRef.current = new FightEngine();
  const engine = engineRef.current;

  const [hud, setHud] = useState<HudSnapshot>(emptyHud);
  const [portraitUrl, setPortraitUrl] = useState<string | null>(null);

  const refreshHud = useCallback(() => {
    setHud(engine.getHud());
    const img = engine.getPortrait();
    if (img?.src) setPortraitUrl(img.src);
  }, [engine]);

  // Resolve hero asset path for UI cards immediately
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const src of HERO_ASSET_CANDIDATES) {
        const ok = await new Promise<boolean>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
          img.src = src;
        });
        if (ok && !cancelled) {
          setPortraitUrl(src);
          return;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const unsub = engine.onChange(refreshHud);
    refreshHud();
    return unsub;
  }, [engine, refreshHud]);

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let hudAcc = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (engine.phase !== 'select') {
        engine.update(dt);
        engine.render(ctx);
        hudAcc += dt;
        if (hudAcc >= 0.08) {
          hudAcc = 0;
          setHud(engine.getHud());
        }
      } else {
        ctx.clearRect(0, 0, WORLD_W, WORLD_H);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const patch = keyToInput(e.code, true);
      if (!patch) return;
      e.preventDefault();
      Object.assign(engine.input, patch);
      void audio.unlock();
    };
    const up = (e: KeyboardEvent) => {
      const patch = keyToInput(e.code, false);
      if (!patch) return;
      e.preventDefault();
      Object.assign(engine.input, patch);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [engine]);

  // Prevent scroll / pinch zoom gestures on the page
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', prevent);
    document.addEventListener('gesturechange', prevent);
    return () => {
      document.removeEventListener('gesturestart', prevent);
      document.removeEventListener('gesturechange', prevent);
    };
  }, []);

  const unlock = useCallback(() => {
    void audio.unlock();
  }, []);

  const onSelectBoss = useCallback(
    (id: BossId) => {
      unlock();
      audio.uiClick();
      engine.selectBoss(id);
      refreshHud();
    },
    [engine, refreshHud, unlock],
  );

  const onInputChange = useCallback(
    (patch: Partial<InputState>) => {
      unlock();
      Object.assign(engine.input, patch);
    },
    [engine, unlock],
  );

  const onToggleMute = useCallback(() => {
    unlock();
    engine.setMuted(!engine.muted);
    refreshHud();
  }, [engine, refreshHud, unlock]);

  const inFightUi = hud.phase === 'intro' || hud.phase === 'fight';
  const showResult = hud.phase === 'victory' || hud.phase === 'defeat';

  return (
    <div className="app" onPointerDown={unlock}>
      <div className="game-stage">
        <canvas
          ref={canvasRef}
          className="game-canvas"
          width={WORLD_W}
          height={WORLD_H}
        />
      </div>

      {hud.phase === 'select' && (
        <BossSelect portraitUrl={portraitUrl} onSelect={onSelectBoss} />
      )}

      {(inFightUi || showResult) && (
        <HUD
          hud={hud}
          portraitUrl={portraitUrl}
          onToggleMute={onToggleMute}
          showExit={inFightUi}
          onExit={() => {
            unlock();
            audio.uiClick();
            engine.backToSelect();
            refreshHud();
          }}
        />
      )}

      {inFightUi && (
        <TouchControls
          superReady={hud.superMeter >= 100}
          onChange={onInputChange}
        />
      )}

      {showResult && (
        <ResultScreen
          victory={hud.phase === 'victory'}
          text={hud.resultText}
          onAgain={() => {
            unlock();
            audio.uiClick();
            engine.rematch();
            refreshHud();
          }}
          onOther={() => {
            unlock();
            audio.uiClick();
            engine.backToSelect();
            refreshHud();
          }}
        />
      )}

      {hud.phase === 'select' && (
        <button
          type="button"
          className="sound-btn"
          style={{ position: 'absolute', top: 12, right: 12, zIndex: 30 }}
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Skru på lyd' : 'Skru av lyd'}
        >
          {hud.muted ? '🔇' : '🔊'}
        </button>
      )}
    </div>
  );
}

function keyToInput(code: string, down: boolean): Partial<InputState> | null {
  switch (code) {
    case 'ArrowLeft':
      return { left: down };
    case 'ArrowRight':
      return { right: down };
    case 'ArrowUp':
    case 'Space':
      return { jump: down };
    case 'KeyA':
      return { punch: down };
    case 'KeyS':
      return { block: down };
    case 'KeyD':
      return { super: down };
    default:
      return null;
  }
}

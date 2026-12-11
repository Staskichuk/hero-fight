import { useCallback, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import type { InputState } from '../game/types';

interface Props {
  superReady: boolean;
  onChange: (patch: Partial<InputState>) => void;
}

type Key = keyof InputState;

export function TouchControls({ superReady, onChange }: Props) {
  const held = useRef<Set<Key>>(new Set());
  const [, bump] = useState(0);

  const setKey = useCallback(
    (key: Key, value: boolean) => {
      if (value) held.current.add(key);
      else held.current.delete(key);
      onChange({ [key]: value });
      bump((n) => n + 1);
    },
    [onChange],
  );

  const bind = (key: Key) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setKey(key, true);
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKey(key, false);
    },
    onPointerCancel: () => setKey(key, false),
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  });

  const is = (k: Key) => held.current.has(k);

  return (
    <div className="controls">
      <div className="ctrl-cluster">
        <div className="move-col">
          <div className="move-row">
            <button
              type="button"
              className={`ctrl-btn move${is('left') ? ' held' : ''}`}
              {...bind('left')}
            >
              <span>◀</span>
              VENSTRE
            </button>
            <button
              type="button"
              className={`ctrl-btn move${is('right') ? ' held' : ''}`}
              {...bind('right')}
            >
              <span>▶</span>
              HØYRE
            </button>
          </div>
          <button
            type="button"
            className={`ctrl-btn jump${is('jump') ? ' held' : ''}`}
            {...bind('jump')}
          >
            <span>▲</span>
            HOPP
          </button>
        </div>
      </div>

      <div className="ctrl-cluster">
        <button
          type="button"
          className={`ctrl-btn punch${is('punch') ? ' held' : ''}`}
          {...bind('punch')}
        >
          <span>✊</span>
          SLÅ
        </button>
        <button
          type="button"
          className={`ctrl-btn block${is('block') ? ' held' : ''}`}
          {...bind('block')}
        >
          <span>🛡</span>
          SKJOLD
        </button>
        <button
          type="button"
          className={`ctrl-btn super${superReady ? ' ready' : ''}${is('super') ? ' held' : ''}`}
          {...bind('super')}
        >
          <span>💥</span>
          SUPER
        </button>
      </div>
    </div>
  );
}

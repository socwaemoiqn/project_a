import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { version } from '../../package.json';
import type { PresetId } from '../data/characterConfig';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

interface SandboxHUDProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
}

const PRESETS: readonly PresetId[] = ['swordCultivator', 'spellCultivator', 'phamNhan', 'bachBao'];
const LANGS: readonly Lang[] = ['vi', 'en'];

/** Giữ focus bàn phím trong game sau khi bấm chuột. Focus bằng phím Tab vẫn hoạt động. */
export const keepGameFocus = (event: MouseEvent): void => event.preventDefault();

export function SandboxHUD({ bus, strings, lang, onLangChange }: SandboxHUDProps) {
  const [status, setStatus] = useState<EngineEvents['state:change']>({
    state: 'IDLE',
    subState: 'NONE',
    previous: 'IDLE',
  });
  const [health, setHealth] = useState({ hp: 1, maxHp: 1 });
  const [combo, setCombo] = useState(0);
  const [preset, setPreset] = useState<PresetId>('swordCultivator');
  const [isMuted, setIsMuted] = useState(false);
  const [horde, setHorde] = useState({ isEnabled: true, wave: 0 });
  const progressBar = useRef<HTMLDivElement>(null);
  const progressText = useRef<HTMLSpanElement>(null);
  const guardBar = useRef<HTMLDivElement>(null);
  const guardText = useRef<HTMLSpanElement>(null);
  const enemyText = useRef<HTMLSpanElement>(null);
  const killText = useRef<HTMLSpanElement>(null);
  const telemetryText = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const replay = { replay: true };
    const subscriptions = [
      bus.on('state:change', setStatus, replay),
      bus.on('hp:change', setHealth, replay),
      bus.on('combo:change', ({ count }) => setCombo(count), replay),
      bus.on('preset:change', (event) => setPreset(event.preset), replay),
      bus.on('mute:change', ({ muted }) => setIsMuted(muted), replay),
      bus.on('horde:change', setHorde, replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ progress, fps, drawCalls, activeLoops, enemies, kills, guard, isGuardBroken }) => {
        if (guardBar.current) {
          guardBar.current.style.transform = `scaleX(${guard.toFixed(3)})`;
          guardBar.current.dataset.broken = String(isGuardBroken);
        }
        if (guardText.current) {
          guardText.current.textContent = isGuardBroken ? strings.guardBroken : `${Math.round(guard * 100)}%`;
        }
        if (enemyText.current) enemyText.current.textContent = String(enemies);
        if (killText.current) killText.current.textContent = String(kills);
        if (progressBar.current) progressBar.current.style.transform = `scaleX(${progress.toFixed(3)})`;
        if (progressText.current) progressText.current.textContent = `${Math.round(progress * 100)}%`;
        if (telemetryText.current) {
          telemetryText.current.textContent = `${Math.round(fps)} FPS · ${drawCalls} draw calls · ${activeLoops} loop`;
        }
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  const shownState = status.subState === 'BLOCK_IMPACT' ? 'BLOCK_IMPACT' : status.state;

  return (
    <div className="left-column">
      <section className="panel hud">
        <div className="row">
          <span className="state-badge" data-state={shownState}>{strings.states[shownState]}</span>
          {combo > 1 && <span className="combo">{strings.combo} x{combo}</span>}
        </div>
        <div className="meter-label">
          <span>{strings.progress}</span>
          <span ref={progressText}>0%</span>
        </div>
        <div className="meter"><div ref={progressBar} className="meter-fill" data-state={shownState} /></div>
        <div className="meter-label">
          <span>{strings.hp}</span>
          <span>{Number(health.hp.toFixed(1))} / {health.maxHp}</span>
        </div>
        <div className="meter">
          <div className="meter-fill hp" style={{ transform: `scaleX(${health.hp / health.maxHp})` }} />
        </div>
        <div className="meter-label">
          <span>{strings.guard}</span>
          <span ref={guardText}>100%</span>
        </div>
        <div className="meter"><div ref={guardBar} className="meter-fill guard" /></div>
        <dl className="horde">
          <div><dt>{strings.wave}</dt><dd>{horde.wave || '-'}</dd></div>
          <div><dt>{strings.enemies}</dt><dd><span ref={enemyText}>0</span></dd></div>
          <div><dt>{strings.kills}</dt><dd><span ref={killText}>0</span></dd></div>
        </dl>
        <div className="row presets" role="group" aria-label={strings.character}>
          {PRESETS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={preset === id}
              onMouseDown={keepGameFocus}
              onClick={() => bus.emit('cmd:preset', { preset: id })}
            >
              {strings.presets[id]}
            </button>
          ))}
        </div>
        <div className="row">
          <button
            type="button"
            onMouseDown={keepGameFocus}
            onClick={() => bus.emit('cmd:mute', { muted: !isMuted })}
          >
            {isMuted ? strings.unmute : strings.mute}
          </button>
          <div className="lang" role="group" aria-label={strings.language}>
            {LANGS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={lang === id}
                onMouseDown={keepGameFocus}
                onClick={() => onLangChange(id)}
              >
                {id.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <p ref={telemetryText} className="telemetry" />
        <p className="version">v{version}</p>
      </section>

      <section className="panel controls">
        <h2>{strings.controls}</h2>
        <dl>
          {strings.controlList.map(([keys, action]) => (
            <div key={keys}>
              <dt>{keys}</dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

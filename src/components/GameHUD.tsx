import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { version } from '../../package.json';
import type { Lang, Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { TitleSpeakerIcon } from './TitleAssets';
import { useSettings } from './useSettings';

interface GameHUDProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
}

const LANGS: readonly Lang[] = ['vi', 'en'];

/** Giữ focus bàn phím trong game sau khi bấm chuột. Focus bằng phím Tab vẫn hoạt động. */
export const keepGameFocus = (event: MouseEvent): void => event.preventDefault();

/** Máu, linh lực và số liệu của ván ở góc trên bên trái. Đồng hồ và thanh XP nằm ở `ProgressHUD`. */
export function GameHUD({ bus, strings, lang }: GameHUDProps) {
  const [health, setHealth] = useState({ hp: 1, maxHp: 1 });
  const [combo, setCombo] = useState(0);
  const [wave, setWave] = useState(0);
  const guardBar = useRef<HTMLDivElement>(null);
  const guardText = useRef<HTMLSpanElement>(null);
  const enemyText = useRef<HTMLSpanElement>(null);
  const killText = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const replay = { replay: true };
    const subscriptions = [
      bus.on('hp:change', setHealth, replay),
      bus.on('combo:change', ({ count }) => setCombo(count), replay),
      bus.on('horde:change', (event) => setWave(event.wave), replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ enemies, kills, guard, isGuardBroken }) => {
        if (guardBar.current) {
          guardBar.current.style.transform = `scaleX(${guard.toFixed(3)})`;
          guardBar.current.dataset.broken = String(isGuardBroken);
        }
        if (guardText.current) {
          guardText.current.textContent = isGuardBroken ? strings.guardBroken : `${Math.round(guard * 100)}%`;
        }
        if (enemyText.current) enemyText.current.textContent = String(enemies);
        if (killText.current) killText.current.textContent = String(kills);
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  return (
    <div className="left-column">
      <section className="panel hud">
        <div className="meter-label">
          <span>{strings.hp}</span>
          <span>{Number(health.hp.toFixed(1))} / {health.maxHp}</span>
        </div>
        <div className="meter meter-hp">
          <div className="meter-fill hp" style={{ transform: `scaleX(${health.hp / health.maxHp})` }} />
        </div>
        <div className="meter-label">
          <span>{strings.guard}</span>
          <span ref={guardText}>100%</span>
        </div>
        <div className="meter"><div ref={guardBar} className="meter-fill guard" /></div>
        <dl className="horde">
          <div><dt>{strings.wave}</dt><dd>{wave || '-'}</dd></div>
          <div><dt>{strings.enemies}</dt><dd><span ref={enemyText}>0</span></dd></div>
          <div><dt>{strings.kills}</dt><dd><span ref={killText}>0</span></dd></div>
        </dl>
        <OptionsRow bus={bus} strings={strings} lang={lang} />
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
      {/* Đứng ngoài panel, vì chỉ hiện trong lúc chém liên tiếp và không được đẩy panel. */}
      {combo > 1 && <p className="combo">{strings.combo} x{combo}</p>}
    </div>
  );
}

/** Tắt tiếng và đổi ngôn ngữ, dùng chung cho HUD và màn hình bắt đầu. */
export function OptionsRow({ bus, strings, lang }: GameHUDProps) {
  const { isMuted } = useSettings(bus);
  return (
    <div className="row">
      <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:settings', { isMuted: !isMuted })}>
        <TitleSpeakerIcon muted={isMuted} />
        {isMuted ? strings.unmute : strings.mute}
      </button>
      <LangButtons bus={bus} strings={strings} lang={lang} />
    </div>
  );
}

export function LangButtons({ bus, strings, lang }: GameHUDProps) {
  return (
    <div className="lang" role="group" aria-label={strings.language}>
      {LANGS.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={lang === id}
          onMouseDown={keepGameFocus}
          onClick={() => bus.emit('cmd:settings', { lang: id })}
        >
          {id.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

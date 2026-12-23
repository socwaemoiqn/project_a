import { useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { DEFAULT_PRESET, SELECTABLE_PRESETS, type PresetId } from '../data/characterConfig';
import type { Lang, Strings } from '../data/locale';
import { STAGES, type StageId } from '../data/stages';
import type { EngineEvents, EventBus, RunSummary } from '../engine/core/EventBus';
import { OptionsRow } from './GameHUD';
import { formatTime } from './formatTime';

interface MenuScreensProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  flow: EngineEvents['flow:change'];
}

const STAGE_IDS = Object.keys(STAGES) as StageId[];
/** Bỏ qua mọi lần bấm trong khoảng này sau khi bảng tổng kết hiện ra, vì người chơi thường đang bấm chuột liên tục. */
const INPUT_DELAY = 400;

/** Các màn hình ngoài ván: bắt đầu, thắng và thua. Màn hình tạm dừng nằm ở `PauseOverlay`. */
export function MenuScreens(props: MenuScreensProps) {
  const { bus, strings, flow } = props;
  if (flow.phase === 'MENU') return <StartScreen {...props} />;
  if (!flow.summary) return null;
  return <SummaryScreen bus={bus} strings={strings} isVictory={flow.phase === 'VICTORY'} summary={flow.summary} />;
}

/** Nhân vật đang chọn đứng trong sân phía sau menu, nên đổi lựa chọn là thấy ngay. */
function StartScreen({ bus, strings, lang, onLangChange, flow }: MenuScreensProps) {
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  const [stage, setStage] = useState<StageId>(flow.stage);

  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);

  return (
    <main className="start-screen">
      <form
        className="start-menu"
        onSubmit={(event) => {
          event.preventDefault();
          bus.emit('cmd:start', { stage });
        }}
      >
        <h1>{strings.title}</h1>
        <p className="start-tagline">{strings.tagline}</p>
        {SELECTABLE_PRESETS.length > 1 && (
          <>
            <h2 id="start-character">{strings.character}</h2>
            <div className="choice-grid" role="group" aria-labelledby="start-character">
              {SELECTABLE_PRESETS.map((id) => (
                <button key={id} type="button" aria-pressed={preset === id} onClick={() => bus.emit('cmd:preset', { preset: id })}>
                  {strings.presets[id]}
                </button>
              ))}
            </div>
          </>
        )}
        <h2 id="start-stage">{strings.stage}</h2>
        <div className="choice-grid" role="group" aria-labelledby="start-stage">
          {STAGE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={stage === id} onClick={() => setStage(id)}>
              {strings.stages[id]} <small>{formatTime(STAGES[id].durationMinutes * 60)}</small>
            </button>
          ))}
        </div>
        <button type="submit" className="primary" autoFocus>{strings.start}</button>
        <OptionsRow bus={bus} strings={strings} lang={lang} onLangChange={onLangChange} />
        <p className="version">v{version}</p>
      </form>
    </main>
  );
}

interface SummaryScreenProps {
  bus: EventBus;
  strings: Strings;
  isVictory: boolean;
  summary: RunSummary;
}

function SummaryScreen({ bus, strings, isVictory, summary }: SummaryScreenProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = performance.now();
    // Focus vào khung chứ không vào nút, để phím Space đang bấm dở không bỏ qua bảng.
    dialog.current?.focus();
  }, []);

  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  return (
    <div className="summary-backdrop" data-victory={isVictory}>
      <div ref={dialog} className="summary" role="dialog" aria-modal="true" aria-labelledby="summary-title" tabIndex={-1}>
        <h1 id="summary-title">{isVictory ? strings.victory : strings.gameOver}</h1>
        <p>{isVictory ? strings.victoryText : strings.gameOverText}</p>
        <dl>
          <div><dt>{strings.time}</dt><dd>{formatTime(summary.seconds)}</dd></div>
          <div><dt>{strings.kills}</dt><dd>{summary.kills}</dd></div>
          <div><dt>{strings.level}</dt><dd>{summary.level}</dd></div>
        </dl>
        <div className="summary-actions">
          <button type="button" className="primary" onClick={afterDelay(() => bus.emit('cmd:restart', {}))}>{strings.playAgain}</button>
          <button type="button" onClick={afterDelay(() => bus.emit('cmd:menu', {}))}>{strings.toMenu}</button>
        </div>
      </div>
    </div>
  );
}

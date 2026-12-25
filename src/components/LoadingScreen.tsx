/**
 * @file Màn hình loading lúc mở game và lúc vào map: thanh tiến độ thật, mẹo chơi hoặc câu dẫn của map, và nút tải lại khi có file hỏng.
 * Nghe `load:change` do `LoadingFlow` phát, gửi `cmd:load-retry` và `cmd:load-skip`.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Strings } from '../data/locale';
import { STAGES } from '../data/stages';
import { TIP_IDS } from '../data/tips';
import type { EventBus, LoadState } from '../engine/core/EventBus';
import { TitleSpiritMotes } from './TitleAssets';

interface LoadingScreenProps {
  bus: EventBus;
  strings: Strings;
}

type Screen = Omit<LoadState, 'progress'>;

export function LoadingScreen({ bus, strings }: LoadingScreenProps) {
  // Engine chưa chạy frame nào thì coi như đang tải, để menu không lóe lên trước.
  const [screen, setScreen] = useState<Screen | null>({ stage: null, isFailed: false });
  const progress = useRef(0);
  const bar = useRef<HTMLDivElement>(null);
  /** Ghi thẳng vào DOM, không render lại theo tiến độ. */
  const paint = (): void => {
    const element = bar.current;
    if (!element) return;
    element.style.transform = `scaleX(${progress.current.toFixed(3)})`;
    element.parentElement?.setAttribute('aria-valuenow', String(Math.round(progress.current * 100)));
  };

  useEffect(() => bus.on('load:change', (state) => {
    progress.current = state?.progress ?? 0;
    setScreen((last) => {
      if (!state) return null;
      return last && last.stage === state.stage && last.isFailed === state.isFailed ? last : { stage: state.stage, isFailed: state.isFailed };
    });
    paint();
  }, { replay: true }), [bus]);
  useLayoutEffect(paint, [screen]);

  if (!screen) return null;
  const { stage, isFailed } = screen;
  // Khu Luyện tập không phải một chương, và tên vùng trùng tên map.
  const region = stage && STAGES[stage].region !== 'practice' ? strings.regions[STAGES[stage].region] : null;
  return (
    <LoadingDialog label={strings.loading} isMap={stage !== null}>
      <TitleSpiritMotes />
      <div className="loading-body">
        {region && <small>{region.name}</small>}
        <h1>{stage ? strings.stages[stage] : strings.title}</h1>
        {stage ? <p>{strings.stageTexts[stage]}</p> : <LoadingTip strings={strings} />}
        <div className="loading-bar" role="progressbar" aria-label={strings.loading} aria-valuemin={0} aria-valuemax={100}><div ref={bar} /></div>
        {isFailed ? (
          <div role="alert">
            <p>{stage ? strings.loadFailedStage : strings.loadFailedShared}</p>
            <div className="loading-actions">
              <button type="button" className="primary" autoFocus onClick={() => bus.emit('cmd:load-retry', {})}>{strings.retry}</button>
              <button type="button" onClick={() => bus.emit('cmd:load-skip', {})}>{strings.playAnyway}</button>
            </div>
          </div>
        ) : <p className="loading-status">{strings.loading}</p>}
      </div>
    </LoadingDialog>
  );
}

/** `<dialog>` che kín màn hình, để phím và chuột không chạm tới menu phía sau trong lúc tải. Không tự đóng được. */
function LoadingDialog({ label, isMap, children }: { label: string; isMap: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="loading-screen"
      data-map={isMap || undefined}
      aria-label={label}
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => event.preventDefault()}
      // Trình duyệt tự đóng khi bấm Esc nhiều lần, nên mở lại.
      onClose={() => {
        if (!dialog.current?.open) dialog.current?.showModal();
      }}
    >
      {children}
    </dialog>
  );
}

/** Một mẹo bất kỳ trong các mẹo không cần điền tên chiêu. */
function LoadingTip({ strings }: { strings: Strings }) {
  const [pick] = useState(Math.random);
  const tips = TIP_IDS.map((id) => strings.tips[id]).filter((text) => !text.includes('{'));
  return <p><b>{strings.tip}</b> {tips[Math.floor(pick * tips.length)]}</p>;
}

/**
 * @file Màn hình loading lúc mở game và lúc vào map hoặc vào thôn: thanh tiến độ thật, mẹo chơi hoặc câu dẫn của map, và nút tải lại khi có file hỏng. Vào trận Tâm ma thì dùng tên và câu dẫn riêng của trận.
 * Nghe `load:change` do `LoadingFlow` phát, gửi `cmd:load-retry` và `cmd:load-skip`.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Strings } from '../data/locale';
import { STAGES } from '../data/stages';
import { VILLAGE } from '../data/story';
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
  const isVillage = stage === 'village';
  const isMarket = stage === 'market';
  const isDuel = stage === 'tam_ma';
  const regionId = stage && STAGES[isVillage || isMarket || isDuel ? VILLAGE.stage : stage].region;
  const region = isMarket ? strings.regions.chapter_2 : regionId && regionId !== 'practice' ? strings.regions[regionId] : null;
  const place = isVillage ? strings.village : isMarket ? strings.market : isDuel ? { name: strings.duel.title, text: strings.duel.text } : stage && { name: strings.stages[stage], text: strings.stageTexts[stage] };
  return (
    <LoadingDialog label={strings.loading} isMap={stage !== null}>
      <TitleSpiritMotes />
      <div className="loading-body">
        {region && <small>{region.name}</small>}
        <h1>{place ? place.name : strings.title}</h1>
        {place ? <p>{place.text}</p> : <LoadingTip strings={strings} />}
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

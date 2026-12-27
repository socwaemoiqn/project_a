/**
 * @file Giao diện khi ở thôn: dòng nhắc việc cần làm, nút của người hoặc trận đang đứng gần (phím F), nút bảng nhân vật (phím C), và khung thoại.
 * Nghe `village:change`, `dialogue:change`, gửi `cmd:talk`, `cmd:village-panel`, `cmd:start`, `cmd:duel` (nút Thử Tâm ma cạnh viên châu). Mở `CharacterDialog` và `StageDialog`. Luật nằm ở `StoryFlow` trong src/engine/sandbox/.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { CharacterDialog, type CharacterTab } from './CharacterDialog';
import { DialogueBox } from './DialogueBox';
import { keepGameFocus } from './GameHUD';
import { StageDialog } from './StageDialog';
import { suggestStage } from './stageInfo';

interface VillageHUDProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
}

type Near = NonNullable<NonNullable<EngineEvents['village:change']>['near']>;
const NEAR_LABELS = { father: 'talk', situ_nan: 'usePearl', portal: 'usePortal' } as const satisfies Record<Near, keyof Strings>;

export function VillageHUD({ bus, strings, lang }: VillageHUDProps) {
  const [village, setVillage] = useState<EngineEvents['village:change']>(null);
  const [dialogue, setDialogue] = useState<EngineEvents['dialogue:change']>(null);
  const [kit, setKit] = useState<EngineEvents['loadout:change'] | null>(null);
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [dialog, setDialog] = useState<CharacterTab | 'stages' | null>(null);
  useEffect(() => bus.on('village:change', setVillage, { replay: true }), [bus]);
  useEffect(() => bus.on('dialogue:change', setDialogue, { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);
  useEffect(() => bus.on('save:change', setSave, { replay: true }), [bus]);
  useEffect(() => bus.on('pause:change', (event) => setIsPaused(event.isPaused), { replay: true }), [bus]);

  const near = village?.near ?? null;
  /** Tư Đồ Nam có chuyện mới thì phím F nghe ông nói trước, nghe xong mới mở lại trang Tu luyện. */
  const isPearlTelling = near === 'situ_nan' && village?.goal === 'pearl';
  const openNear = useCallback((): void => {
    if (near === 'father' || isPearlTelling) bus.emit('cmd:talk', {});
    else if (near) setDialog(near === 'portal' ? 'stages' : 'cultivation');
  }, [bus, near, isPearlTelling]);
  const isBusy = isPaused || dialogue !== null;

  const hasPanel = dialog !== null;
  useEffect(() => {
    if (!hasPanel) return;
    bus.emit('cmd:village-panel', { isOpen: true });
    return () => bus.emit('cmd:village-panel', { isOpen: false });
  }, [bus, hasPanel]);

  useEffect(() => {
    if (isBusy) return;
    const onKeyDown = ({ code, repeat, ctrlKey, metaKey, altKey }: KeyboardEvent): void => {
      if (repeat || ctrlKey || metaKey || altKey) return;
      if (code === 'KeyF') openNear();
      else if (code === 'KeyC') setDialog('stats');
      else if (code === 'KeyG' && near === 'situ_nan') bus.emit('cmd:duel', {});
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus, near, isBusy, openNear]);

  if (dialogue) return <DialogueBox key={dialogue.id} bus={bus} strings={strings} lang={lang} id={dialogue.id} />;
  if (!village) return null;
  const slot = save?.slots[save.slot] ?? null;
  const close = (): void => setDialog(null);
  return (
    <>
      <p className="village-goal" role="status">{strings.villageGoals[village.goal]}</p>
      {near && (
        <button type="button" className="village-talk" onMouseDown={keepGameFocus} onClick={openNear}>
          <kbd>F</kbd>{strings[isPearlTelling ? 'talk' : NEAR_LABELS[near]]}
        </button>
      )}
      {near === 'situ_nan' && (
        <button type="button" className="village-talk village-duel" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:duel', {})}>
          <kbd>G</kbd>{strings.duel.enter}
        </button>
      )}
      <button type="button" className="village-character" onMouseDown={keepGameFocus} onClick={() => setDialog('stats')}>
        <kbd>C</kbd>{strings.characterInfo}
      </button>
      {dialog === 'stages' && kit && (
        <StageDialog
          bus={bus} strings={strings} stage={suggestStage(kit.stages, slot)} kit={kit} save={slot}
          onStart={(stage) => { close(); bus.emit('cmd:start', { stage }); }} onClose={close}
        />
      )}
      {(dialog === 'stats' || dialog === 'cultivation') && <CharacterDialog bus={bus} strings={strings} initialTab={dialog} onClose={close} />}
    </>
  );
}

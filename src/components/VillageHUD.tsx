/**
 * @file Giao diện khi ở thôn: dòng nhắc việc cần làm, nút nói chuyện (phím F) khi đứng gần người, và khung thoại.
 * Nghe `village:change`, `dialogue:change`, gửi `cmd:talk`. Luật nằm ở `StoryFlow` trong src/engine/sandbox/.
 */
import { useEffect, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { DialogueBox } from './DialogueBox';
import { keepGameFocus } from './GameHUD';

interface VillageHUDProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
}

export function VillageHUD({ bus, strings, lang }: VillageHUDProps) {
  const [village, setVillage] = useState<EngineEvents['village:change']>(null);
  const [dialogue, setDialogue] = useState<EngineEvents['dialogue:change']>(null);
  useEffect(() => bus.on('village:change', setVillage, { replay: true }), [bus]);
  useEffect(() => bus.on('dialogue:change', setDialogue, { replay: true }), [bus]);

  useEffect(() => {
    const onKeyDown = ({ code, repeat }: KeyboardEvent): void => {
      if (code === 'KeyF' && !repeat) bus.emit('cmd:talk', {});
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus]);

  if (dialogue) return <DialogueBox key={dialogue.id} bus={bus} strings={strings} lang={lang} id={dialogue.id} />;
  if (!village) return null;
  return (
    <>
      <p className="village-goal" role="status">{strings.villageGoals[village.goal]}</p>
      {village.canTalk && (
        <button type="button" className="village-talk" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:talk', {})}>
          <kbd>F</kbd>{strings.talk}
        </button>
      )}
    </>
  );
}

/**
 * @file Khung thoại ngoài thôn: đoạn trước khi vào ải (mở từ menu hoặc bảng tổng kết) và đoạn sau khi thắng (hiện cùng bảng tổng kết).
 * Nghe `dialogue:change` và dùng lại `DialogueBox`. Ở thôn thì `VillageHUD` lo, còn trong trận không có thoại, nên `App` không mount file này ở hai nơi đó.
 */
import { useEffect, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { DialogueBox } from './DialogueBox';

export function StoryDialogue({ bus, strings, lang }: { bus: EventBus; strings: Strings; lang: Lang }) {
  const [dialogue, setDialogue] = useState<EngineEvents['dialogue:change']>(null);
  useEffect(() => bus.on('dialogue:change', setDialogue, { replay: true }), [bus]);
  return dialogue && <DialogueBox key={dialogue.id} bus={bus} strings={strings} lang={lang} id={dialogue.id} isWhiteHair={dialogue.isWhiteHair} />;
}

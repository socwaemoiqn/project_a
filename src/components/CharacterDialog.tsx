/**
 * @file Bảng Nhân vật kín màn hình ở thôn (phím C), hai trang trên cùng một bức tranh: Chỉ số (`CharacterSheet`) và Tu luyện (`RealmRoute` với `CultivationPanel`).
 * Viên châu của Tư Đồ Nam mở thẳng trang Tu luyện. `VillageHUD` mở và đóng. Trang mới thì thêm vào `CharacterTab`. Cách bày theo mục "Màn hình lớn" của skill ui-style.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CHARACTER_PRESETS, DEFAULT_PRESET, type PresetId } from '../data/characterConfig';
import { CHARACTER_SCREEN } from '../data/characterScreen';
import type { Strings } from '../data/locale';
import { STAT_GROUPS, type StatId } from '../data/stats';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { CharacterSheet } from './CharacterSheet';
import { CultivationPanel } from './CultivationPanel';
import { Dialog } from './Dialog';
import { shiftWithPointer } from './parallax';
import { RealmRoute } from './RealmRoute';
import { Tabs } from './Tabs';
import { TitleSpiritMotes } from './TitleAssets';

export type CharacterTab = 'stats' | 'cultivation';

interface CharacterDialogProps {
  bus: EventBus;
  strings: Strings;
  initialTab: CharacterTab;
  onClose: () => void;
}

const PANEL_ID = 'character-panel';
/** Thứ tự đi bằng phím mũi tên. */
const STATS: readonly StatId[] = STAT_GROUPS.flatMap(({ stats }) => stats);
const ARROWS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

export function CharacterDialog({ bus, strings, initialTab, onClose }: CharacterDialogProps) {
  const body = useRef<HTMLDivElement>(null);
  const layers = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(initialTab);
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const [cultivation, setCultivation] = useState<EngineEvents['cultivation:change'] | null>(null);
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  const [stat, setStat] = useState<StatId>('damage');
  /** Tầng người chơi tự chọn xem. Null là theo tầng của bậc kế. */
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);
  useEffect(() => bus.on('cultivation:change', setCultivation, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => body.current?.focus(), []); // Hộp thoại vừa mở tự focus vào nút đầu tiên.

  const character = CHARACTER_PRESETS[preset];
  const next = cultivation?.next ?? null;
  const shown = picked ?? next?.layer ?? cultivation?.layer ?? 1;

  const raise = (): void => {
    setPicked(null);
    bus.emit('cmd:cultivate', {});
  };
  const openCultivation = (): void => {
    body.current?.focus(); // Nút vừa bấm sắp biến mất.
    setTab('cultivation');
  };

  const steer = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter' && event.target === event.currentTarget && !event.repeat) {
      event.preventDefault();
      if (tab === 'cultivation' && next && cultivation && shown === next.layer && cultivation.stones >= next.cost) raise();
      return;
    }
    const move = ARROWS[event.key];
    if (!move) return;
    event.preventDefault();
    const focus = (selector: string): void => event.currentTarget.querySelector<HTMLElement>(selector)?.focus();
    if (tab === 'cultivation') {
      const count = CHARACTER_SCREEN.route.length;
      const layer = ((shown - 1 + move + count) % count) + 1;
      setPicked(layer);
      focus(`[data-layer="${layer}"]`);
    } else {
      // Danh sách chỉ số xếp từ trên xuống, nên mũi tên lên là lùi lại.
      const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
      const id = STATS[(STATS.indexOf(stat) + step + STATS.length) % STATS.length];
      setStat(id);
      focus(`[data-stat="${id}"]`);
    }
  };

  const tabs = (
    <Tabs
      tabs={[{ id: 'stats', label: strings.stats }, { id: 'cultivation', label: strings.cultivation }]}
      active={tab} label={strings.characterInfo} panelId={PANEL_ID} onChange={setTab}
    />
  );
  const realm = cultivation
    ? `${strings.realm} · ${strings.realmStep.replace('{layer}', String(cultivation.layer)).replace('{phase}', strings.cultivationPhases[cultivation.phase])}`
    : strings.realm;
  return (
    <Dialog title={strings.characterInfo} closeLabel={strings.close} onClose={onClose} isFull headerTabs={tabs} hint="C / Esc" closeKey="KeyC">
      <div ref={body} id={PANEL_ID} className="stage-body character-panel" role="tabpanel" data-tab={tab} tabIndex={-1} onKeyDown={steer}>
        <div className="world-map" onPointerMove={(event) => shiftWithPointer(layers.current, event)}>
          <div ref={layers} className="world-layers">
            <div className="realm-world">
              <img src={CHARACTER_SCREEN.art} alt="" draggable={false} />
              {tab === 'cultivation' && cultivation && <RealmRoute strings={strings} state={cultivation} shown={shown} sheet={character.spriteSheet} onShow={setPicked} />}
            </div>
          </div>
          <div className="character-shade" aria-hidden="true" />
          <div className="world-mist" aria-hidden="true"><i /><i /></div>
          <TitleSpiritMotes />
        </div>
        {tab === 'cultivation' && cultivation && <CultivationPanel strings={strings} state={cultivation} shown={shown} onRaise={raise} />}
        {tab === 'stats' && progress && <CharacterSheet strings={strings} character={character} progress={progress} realm={realm} shown={stat} onShow={setStat} onCultivate={openCultivation} />}
      </div>
    </Dialog>
  );
}

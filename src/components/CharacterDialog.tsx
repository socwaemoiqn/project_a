/**
 * @file Bảng Nhân vật kín màn hình ở thôn (phím C), năm trang trên cùng một bức tranh: Chỉ số (`CharacterSheet`), Trang bị (`GearSheet`), Skin (`SkinWardrobe`), Thử thách (`ChallengeBoard`) và Tu luyện (`RealmRoute` với `CultivationPanel`).
 * Nâng bậc thì `useBreakthrough` báo cho cả trang, và `BreakthroughBanner` hiện biển ngang khi đột phá. Viên châu của Tư Đồ Nam mở thẳng trang Tu luyện. `VillageHUD` mở và đóng. Trang mới thì thêm vào `CharacterTab`. Cách bày theo mục "Màn hình lớn" của skill ui-style.
 */
import { CHALLENGE_IDS, type ChallengeId } from '../data/challenges';
import { FILM_FLAGS, PEARL_FILM } from '../data/films';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { hasWhiteHair, lookOf, WHITE_HAIR } from '../data/whiteHair';
import { DEFAULT_PRESET, type PresetId } from '../data/characterConfig';
import { CHARACTER_SCREEN } from '../data/characterScreen';
import { GEAR_SLOTS, type GearSlot } from '../data/gear';
import type { Strings } from '../data/locale';
import { isSkinOpen, SKIN_IDS } from '../data/skins';
import { STAT_GROUPS, type StatId } from '../data/stats';
import { isBodyNodeReady, isThanBody, isVuongBody } from '../engine/systems/BodyTree';
import { setTiers } from '../engine/systems/Gear';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { BodyTreePanel } from './BodyTreePanel';
import { BODY_NODE_IDS } from '../data/bodyTree';
import { BreakthroughBanner } from './BreakthroughBanner';
import { ChallengeBoard, stepChallenge, type ChallengeFilter } from './ChallengeBoard';
import { CharacterSheet } from './CharacterSheet';
import { CultivationPanel } from './CultivationPanel';
import { Dialog } from './Dialog';
import type { CraftTarget } from './CraftDialog';
import { GearSheet } from './GearSheet';
import { foundationRank, gradeProps } from './gradeProps';
import { shiftWithPointer } from './parallax';
import { RealmRoute } from './RealmRoute';
import { SkinWardrobe } from './SkinWardrobe';
import { Tabs } from './Tabs';
import { TitleSpiritMotes } from './TitleAssets';
import { useBreakthrough } from './useBreakthrough';

import { FoundationDais } from './FoundationDais';
import { FoundationPanel } from './FoundationPanel';
import { foundationLabel } from './FoundationStats';
import { FOUNDATION_GRADES, foundationPhase, type FoundationGrade } from '../data/foundation';

export type CharacterTab = 'stats' | 'gear' | 'skins' | 'challenges' | 'cultivation';

interface CharacterDialogProps {
  bus: EventBus;
  strings: Strings;
  initialTab: CharacterTab;
  onClose: () => void;
  /** Sang màn Chế tạo từ trang Trang bị. */
  onCraft: (target: CraftTarget) => void;
  /** Sang bảng Chọn Ải hoặc kho chiêu từ trang Thử thách. */
  onStages: () => void;
  onSkills: () => void;
}

const PANEL_ID = 'character-panel';
/** Thứ tự đi bằng phím mũi tên. */
const STATS: readonly StatId[] = STAT_GROUPS.flatMap(({ stats }) => stats);
const ARROWS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

export function CharacterDialog({ bus, strings, initialTab, onClose, onCraft, onStages, onSkills }: CharacterDialogProps) {
  const body = useRef<HTMLDivElement>(null);
  const layers = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(initialTab);
  /** Lối tu đang xem trong trang Tu luyện. */
  const [path, setPath] = useState<'realm' | 'body' | 'arts' | 'heart'>('realm');
  /** Cảnh giới đang xem ở lối Cảnh giới. Null là theo ô lưu: đã đột phá thì xem Trúc Cơ. */
  const [viewedRealm, setViewedRealm] = useState<'qi' | 'foundation' | null>(null);
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const { cultivation, raise, clearRaise } = useBreakthrough(bus);
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  const [stat, setStat] = useState<StatId>('damage');
  /** Tầng người chơi tự chọn xem. Null là theo tầng của bậc kế. */
  const [picked, setPicked] = useState<number | null>(null);
  const [slot, setSlot] = useState<GearSlot>('sword');
  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);
  const [foundation, setFoundation] = useState<FoundationGrade | null>(null);
  const [granted, setGranted] = useState<readonly PresetId[]>([]);
  const [hasPearl, setHasPearl] = useState(false);
  const [save, setSave] = useState<SaveData | null>(null);
  const [challenge, setChallenge] = useState<ChallengeId>(CHALLENGE_IDS[0]);
  const [challengeFilter, setChallengeFilter] = useState<ChallengeFilter>({ group: 'all', status: 'all' });
  /** Skin đang xem ở trang Skin. Null là skin đang mặc. */
  const [viewed, setViewed] = useState<PresetId | null>(null);
  useEffect(() => bus.on('save:change', ({ slot, slots }) => {
    setSave(slots[slot] ?? null);
    setFoundation(slots[slot]?.foundation ?? null);
    setGranted(slots[slot]?.skins ?? []);
    setHasPearl(slots[slot]?.story.includes(FILM_FLAGS[PEARL_FILM]) ?? false);
  }, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => body.current?.focus(), []); // Hộp thoại vừa mở tự focus vào nút đầu tiên.

  const isWhite = save ? hasWhiteHair(save) : false;
  const character = lookOf(preset, isWhite);
  const skin = viewed ?? preset;
  const next = cultivation?.next ?? null;
  const shown = picked ?? next?.layer ?? cultivation?.layer ?? 1;
  const realmView = viewedRealm ?? (save?.foundation ? 'foundation' : 'qi');
  const isRealmPath = tab === 'cultivation' && path === 'realm';
  const viewRealm = (id: 'qi' | 'foundation'): void => {
    clearRaise();
    setViewedRealm(id);
  };

  const cultivate = (): void => {
    setPicked(null);
    bus.emit('cmd:cultivate', {});
  };
  /** Xem tầng khác hoặc đổi trang thì bỏ hiệu ứng đang chạy, để lúc quay lại nó không phát lần nữa. */
  const pick = (layer: number): void => {
    clearRaise();
    setPicked(layer);
  };
  const openTab = (target: CharacterTab): void => {
    clearRaise();
    setTab(target);
  };
  const jumpTo = (target: CharacterTab): void => {
    body.current?.focus(); // Nút vừa bấm sắp biến mất.
    openTab(target);
  };
  const jumpRealm = (target: 'qi' | 'foundation'): void => {
    body.current?.focus(); // Nút vừa bấm sắp biến mất.
    viewRealm(target);
  };
  const wear = (target: PresetId): void => {
    body.current?.focus(); // Nút vừa bấm chuyển sang khoá.
    bus.emit('cmd:preset', { preset: target });
  };

  const steer = (event: KeyboardEvent<HTMLDivElement>): void => {
    // Hàng tab con tự lo phím mũi tên của nó.
    if ((event.target as HTMLElement).getAttribute('role') === 'tab') return;
    if (tab === 'cultivation' && (path !== 'realm' || realmView !== 'qi')) return;
    if (event.key === 'Enter' && event.target === event.currentTarget && !event.repeat) {
      event.preventDefault();
      if (tab === 'cultivation' && next && cultivation && shown === next.layer && cultivation.stones >= next.cost) cultivate();
      if (tab === 'skins' && skin !== preset && isSkinOpen(skin, granted)) wear(skin);
      return;
    }
    const move = ARROWS[event.key];
    if (!move) return;
    event.preventDefault();
    const focus = (selector: string): void => event.currentTarget.querySelector<HTMLElement>(selector)?.focus();
    if (tab === 'cultivation') {
      const count = CHARACTER_SCREEN.route.length;
      const layer = ((shown - 1 + move + count) % count) + 1;
      pick(layer);
      focus(`[data-layer="${layer}"]`);
    } else if (tab === 'gear') {
      const id = GEAR_SLOTS[(GEAR_SLOTS.indexOf(slot) + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1) + GEAR_SLOTS.length) % GEAR_SLOTS.length];
      setSlot(id);
      focus(`[data-slot="${id}"]`);
    } else if (tab === 'challenges') {
      // Lưới hai cột: mũi tên ngang sang ô bên, mũi tên dọc nhảy một hàng.
      const id = stepChallenge(save, challengeFilter, challenge, event.key);
      setChallenge(id);
      focus(`[data-challenge="${id}"]`);
    } else if (tab === 'skins') {
      const id = SKIN_IDS[(SKIN_IDS.indexOf(skin) + move + SKIN_IDS.length) % SKIN_IDS.length];
      setViewed(id);
      focus(`[data-skin="${id}"]`);
    } else if (tab === 'stats') {
      // Danh sách chỉ số xếp từ trên xuống, nên mũi tên lên là lùi lại.
      const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
      const id = STATS[(STATS.indexOf(stat) + step + STATS.length) % STATS.length];
      setStat(id);
      focus(`[data-stat="${id}"]`);
    }
  };

  const tabs = (
    <Tabs
      tabs={[{ id: 'stats', label: strings.stats }, { id: 'gear', label: strings.gear.tab }, { id: 'skins', label: strings.skin.tab }, { id: 'challenges', label: strings.challenges.tab }, { id: 'cultivation', label: strings.cultivation }]}
      active={tab} label={strings.characterInfo} panelId={PANEL_ID} onChange={openTab}
    />
  );
  const bodyTitle = save && isVuongBody(save.bodyNodes) ? ` · ${strings.body.tiers[isThanBody(save.bodyNodes) ? 'than' : 'vuong'].name}` : '';
  const realm = foundation ? <span className="grade-text" {...gradeProps(foundationRank(foundation))}>{foundationLabel(foundation, strings)} · {strings.cultivationPhases[foundationPhase(save?.foundationStep ?? 0)]}</span> : cultivation
    ? `${strings.realm} · ${strings.realmStep.replace('{layer}', String(cultivation.layer)).replace('{phase}', strings.cultivationPhases[cultivation.phase])}`
    : strings.realm;
  return (
    <Dialog title={strings.characterInfo} closeLabel={strings.close} onClose={onClose} isFull headerTabs={tabs} hint="C / Esc" closeKey="KeyC">
      <div ref={body} id={PANEL_ID} className="stage-body character-panel" role="tabpanel" data-tab={tab} data-path={tab === 'cultivation' ? path : undefined} tabIndex={-1} onKeyDown={steer}>
        <div className="world-map" onPointerMove={(event) => shiftWithPointer(layers.current, event)}>
          <div ref={layers} className="world-layers">
            {isRealmPath && save && realmView === 'foundation'
              ? <FoundationDais strings={strings} grade={save.foundation ?? FOUNDATION_GRADES[0]} step={save.foundationStep} isLocked={!save.foundation} />
              : (
                <div className="realm-world">
                  <img src={CHARACTER_SCREEN.art} alt="" draggable={false} />
                  {isRealmPath && cultivation && <RealmRoute strings={strings} state={cultivation} shown={shown} raise={raise} sheet={character.spriteSheet} onShow={pick} />}
                </div>
              )}
          </div>
          <div className="character-shade" aria-hidden="true" />
          <div className="world-mist" aria-hidden="true"><i /><i /></div>
          <TitleSpiritMotes />
        </div>
        {tab === 'cultivation' && (
          <div className="cultivation-paths">
            <Tabs
              tabs={[
                { id: 'realm', label: strings.body.realmTab }, { id: 'body', label: strings.body.tab, hasDot: save !== null && BODY_NODE_IDS.some((id) => isBodyNodeReady(save, id)) },
                { id: 'arts', label: `🔒 ${strings.body.lockedPaths.arts.name}` }, { id: 'heart', label: `🔒 ${strings.body.lockedPaths.heart.name}` },
              ]}
              active={path} label={strings.cultivation} panelId={PANEL_ID} onChange={(id) => { clearRaise(); setPath(id); }}
            />
            {path === 'realm' && (
              <div className="realm-switch">
                <Tabs
                  tabs={[{ id: 'qi', label: strings.realm }, { id: 'foundation', label: `${save?.foundation ? '' : '🔒 '}${strings.foundation.realm}` }]}
                  active={realmView} label={strings.body.realmTab} panelId={PANEL_ID} onChange={viewRealm}
                />
              </div>
            )}
          </div>
        )}
        {tab === 'cultivation' && (path === 'arts' || path === 'heart') && (
          <div className="path-locked">
            <b>🔒 {strings.body.lockedPaths[path].name}</b>
            <p>{strings.body.lockedPaths[path].note}</p>
          </div>
        )}
        {isRealmPath && save && realmView === 'foundation' && <FoundationPanel strings={strings} save={save} onTrain={() => bus.emit('cmd:foundation-train', {})} />}
        {isRealmPath && cultivation && realmView === 'qi' && <CultivationPanel strings={strings} state={cultivation} shown={shown} raise={raise} onRaise={cultivate} hasPearl={hasPearl} onNextRealm={() => jumpRealm('foundation')} />}
        {isRealmPath && cultivation && realmView === 'qi' && <BreakthroughBanner strings={strings} raise={raise} steps={cultivation.steps} />}
        {tab === 'stats' && progress && <CharacterSheet strings={strings} character={character} progress={progress} realm={<>{realm}{bodyTitle}</>} shown={stat} onShow={setStat} onCultivate={() => jumpTo('cultivation')} onChangeSkin={() => jumpTo('skins')} hair={save && preset === WHITE_HAIR.preset && save.milestones.includes(WHITE_HAIR.unlock) ? { isWhite, onToggle: () => bus.emit('cmd:hair', { isBlack: isWhite }) } : undefined} sets={save ? setTiers(save.gear) : undefined} />}
        {tab === 'gear' && <GearSheet bus={bus} strings={strings} character={character} save={save} values={progress?.stats.values ?? null} shown={slot} onShow={setSlot} onCraft={onCraft} />}
        {tab === 'cultivation' && path === 'body' && <BodyTreePanel bus={bus} strings={strings} save={save} />}
        {tab === 'challenges' && <ChallengeBoard strings={strings} save={save} shown={challenge} onShow={setChallenge} filter={challengeFilter} onFilter={setChallengeFilter}
          onViewSkin={(id) => { setViewed(id); jumpTo('skins'); }} onViewArt={onSkills} onStages={onStages} />}
        {tab === 'skins' && <SkinWardrobe isWhiteHair={isWhite} strings={strings} worn={preset} shown={skin} granted={granted} onShow={setViewed} onWear={wear} />}
      </div>
    </Dialog>
  );
}

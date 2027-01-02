/**
 * @file Giao diện khi ở thôn: dòng nhắc việc cần làm, nút của người hoặc trận đang đứng gần (phím F), nút bảng nhân vật (phím C), nút túi đồ (phím B), nút trang Kỹ năng (phím G, `SkillsScreen`), nút bảng xếp hạng (phím X, `LeaderboardDialog`), khung thoại, và lúc đang độ kiếp thì chỉ còn nút bỏ qua.
 * Nghe `village:change`, `dialogue:change`, gửi `cmd:talk`, `cmd:village-panel`, `cmd:start`. Nghe `skills:short` (ra cổng khi bộ thiếu kỹ năng) thì mở `LoadoutDialog`. Mở `CharacterDialog`, `StageDialog`, `InventoryDialog`, `ShopDialog`, `SeclusionDialog` (đài bế quan), `MemoryDialog` (sổ ký ức) và `BreakthroughDone`. Ở Phường thị, lại gần người nào thì hiện câu chào của người đó. Luật nằm ở `StoryFlow` trong src/engine/sandbox/.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { BOUNTY_IDS, bountyGoal } from '../data/bounties';
import type { FilmId } from '../data/films';
import { MARKET_GREETINGS, MARKET_MILESTONE, MARKET_NPC_IDS, MARKET_NPCS, MARKET_REWARD_LINE } from '../data/story';
import type { SaveData } from '../engine/core/SaveStore';
import { MemoryDialog } from './MemoryDialog';
import { BountyDialog } from './BountyDialog';
import { CharacterDialog, type CharacterTab } from './CharacterDialog';
import { DialogueBox } from './DialogueBox';
import { keepGameFocus } from './GameHUD';
import { LeaderboardDialog, useHasLeaderboard } from './LeaderboardDialog';
import { LEADERBOARD } from '../data/leaderboard';
import { InventoryDialog } from './InventoryDialog';
import { CraftDialog, type CraftTarget } from './CraftDialog';
import { LoadoutDialog } from './LoadoutDialog';
import { SkillsScreen } from './SkillsScreen';
import { ShopDialog } from './ShopDialog';
import { StageDialog } from './StageDialog';
import { suggestStage } from './stageInfo';
import { BreakthroughDone } from './BreakthroughDone';
import { SeclusionDialog } from './SeclusionDialog';

interface VillageHUDProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  /** Xem lại một phim từ sổ ký ức. */
  onFilm: (id: FilmId) => void;
}

type Near = NonNullable<NonNullable<EngineEvents['village:change']>['near']>;
const NEAR_LABELS = { father: 'talk', situ_nan: 'usePearl', portal: 'usePortal', seclusion: 'useSeclusion', shop: 'useShop', board: 'useBoard', memory: 'useMemory' } as const satisfies Record<Near, keyof Strings>;

/** Câu chào của người ở Phường thị đang đứng gần, theo tiến độ của ô lưu. */
function greetingOf(near: Near, save: SaveData | null, lang: Lang): { name: string; line: string } | null {
  const id = MARKET_NPC_IDS.find((each) => MARKET_NPCS[each].opens === near);
  if (!id) return null;
  const hasReward = id === 'giao_viec' && save !== null && BOUNTY_IDS.some((each) => save.bounties[each] >= bountyGoal(each, save.bountyClaims[each]));
  const reached: readonly string[] = save?.milestones ?? [];
  const greeting = hasReward ? MARKET_REWARD_LINE : MARKET_GREETINGS[id].filter(({ after }) => !after || reached.includes(after)).at(-1)!;
  return { name: MARKET_NPCS[id].name[lang], line: greeting[lang] };
}

export function VillageHUD({ bus, strings, lang, onFilm }: VillageHUDProps) {
  const [village, setVillage] = useState<EngineEvents['village:change']>(null);
  const [dialogue, setDialogue] = useState<EngineEvents['dialogue:change']>(null);
  const [kit, setKit] = useState<EngineEvents['loadout:change'] | null>(null);
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [dialog, setDialog] = useState<CharacterTab | 'stages' | 'seclusion' | 'bag' | 'shop' | 'board' | 'memory' | 'arts' | 'skills' | 'craft' | 'ranking' | null>(null);
  const hasLeaderboard = useHasLeaderboard(bus);
  /** Chỗ mở sẵn của màn Chế tạo khi vào từ Túi đồ. */
  const [craftTarget, setCraftTarget] = useState<CraftTarget>();
  const openCraft = useCallback((target?: CraftTarget): void => {
    setCraftTarget(target);
    setDialog('craft');
  }, []);
  // Ra cổng khi bộ thiếu kỹ năng: engine không cho đi, mở luôn bảng chọn.
  useEffect(() => bus.on('skills:short', () => setDialog('skills')), [bus]);
  /** Phẩm vừa đột phá, còn đang khoe trên bảng chúc mừng. */
  const [reached, setReached] = useState<EngineEvents['breakthrough:done'] | null>(null);
  useEffect(() => bus.on('breakthrough:done', setReached), [bus]);
  const [rite, setRite] = useState<EngineEvents['tribulation:change']>(null);
  useEffect(() => bus.on('village:change', setVillage, { replay: true }), [bus]);
  useEffect(() => bus.on('dialogue:change', setDialogue, { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);
  useEffect(() => bus.on('save:change', setSave, { replay: true }), [bus]);
  useEffect(() => bus.on('tribulation:change', (event) => {
    setRite(event);
    if (event) setDialog(null);
  }, { replay: true }), [bus]);
  useEffect(() => bus.on('pause:change', (event) => setIsPaused(event.isPaused), { replay: true }), [bus]);

  const near = village?.near ?? null;
  /** Tư Đồ Nam có chuyện mới thì phím F nghe ông nói trước, nghe xong mới mở lại trang Tu luyện. */
  const isPearlTelling = near === 'situ_nan' && village?.goal === 'pearl';
  const openNear = useCallback((): void => {
    if (near === 'father' || isPearlTelling) bus.emit('cmd:talk', {});
    else if (near) setDialog(near === 'portal' ? 'stages' : near === 'situ_nan' ? 'cultivation' : near);
  }, [bus, near, isPearlTelling]);
  const isBusy = isPaused || dialogue !== null || rite !== null;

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
      // Đang ở Chế tạo thì C về thẳng trang Trang bị.
      else if (code === 'KeyC') setDialog((open) => (open === 'craft' ? 'gear' : 'stats'));
      else if (code === 'KeyB') setDialog('bag');
      else if (code === 'KeyH') openCraft();
      else if (code === 'KeyG') setDialog('arts');
      else if (code === LEADERBOARD.villageKey && hasLeaderboard) setDialog('ranking');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus, near, isBusy, openNear, openCraft, hasLeaderboard]);

  if (dialogue) return <DialogueBox key={dialogue.id} bus={bus} strings={strings} lang={lang} id={dialogue.id} isWhiteHair={dialogue.isWhiteHair} />;
  if (!village) return null;
  if (rite) {
    return (
      <>
        <p className="village-goal" role="status">{rite.isBreakthrough ? strings.foundation.running : strings.rite.running}</p>
        {rite.canSkip && (
          <button type="button" className="village-talk" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:tribulation-skip', {})}>
            {strings.rite.skip}
          </button>
        )}
      </>
    );
  }
  const slot = save?.slots[save.slot] ?? null;
  const close = (): void => setDialog(null);
  const greeting = near && village.hub === 'market' && !dialog ? greetingOf(near, slot, lang) : null;
  return (
    <>
      <p className="village-goal" role="status">{strings.villageGoals[village.goal]}</p>
      {greeting && <p key={greeting.name} className="village-greeting" role="status"><b>{greeting.name}</b>{greeting.line}</p>}
      {near && (
        <button type="button" className="village-talk" onMouseDown={keepGameFocus} onClick={openNear}>
          <kbd>F</kbd>{strings[isPearlTelling ? 'talk' : NEAR_LABELS[near]]}
        </button>
      )}
      <button type="button" className="village-character" onMouseDown={keepGameFocus} onClick={() => setDialog('stats')}>
        <kbd>C</kbd>{strings.characterInfo}
      </button>
      <button type="button" className="village-bag" onMouseDown={keepGameFocus} onClick={() => setDialog('bag')}>
        <kbd>B</kbd>{strings.herbs.bag}
      </button>
      {dialog === 'skills' && kit && <LoadoutDialog bus={bus} strings={strings} kit={kit} isPractice={false} initialFocus="bag" onClose={close} />}
      <button type="button" className="village-craft" onMouseDown={keepGameFocus} onClick={() => openCraft()}>
        <kbd>H</kbd>{strings.craft.title}
      </button>
      <button type="button" className="village-arts" onMouseDown={keepGameFocus} onClick={() => setDialog('arts')}>
        <kbd>G</kbd>{strings.skillsPage.title}
      </button>
      {hasLeaderboard && (
        <button type="button" className="village-rank" onMouseDown={keepGameFocus} onClick={() => setDialog('ranking')}>
          <kbd>X</kbd>{strings.leaderboard.title}
        </button>
      )}
      {dialog === 'ranking' && <LeaderboardDialog bus={bus} strings={strings} onClose={close} />}
      {dialog === 'bag' && <InventoryDialog bus={bus} strings={strings} save={slot} onClose={close} onCraft={openCraft} onStages={() => setDialog('stages')} />}
      {dialog === 'craft' && <CraftDialog bus={bus} strings={strings} save={slot} initial={craftTarget} onClose={close} onGear={() => setDialog('gear')} />}
      {dialog === 'shop' && <ShopDialog bus={bus} strings={strings} save={slot} onClose={close} />}
      {dialog === 'board' && <BountyDialog bus={bus} strings={strings} save={slot} onClose={close} />}
      {dialog === 'arts' && kit && <SkillsScreen bus={bus} strings={strings} kit={kit} save={slot} onClose={close} />}
      {dialog === 'memory' && <MemoryDialog strings={strings} lang={lang} save={slot} onFilm={onFilm} onClose={close} />}
      {dialog === 'seclusion' && (
        <SeclusionDialog bus={bus} strings={strings} save={slot} kit={kit} onClose={close} />
      )}
      {reached && <BreakthroughDone strings={strings} {...reached} onClose={() => setReached(null)} />}
      {dialog === 'stages' && kit && (
        <StageDialog
          bus={bus} strings={strings} stage={suggestStage(kit.stages, slot)} kit={kit} save={slot}
          onStart={(stage, tier) => { close(); bus.emit('cmd:start', { stage, tier }); }} onClose={close}
          travel={village.hub === 'market' ? { label: strings.toVillage, onGo: () => { close(); bus.emit('cmd:village', {}); } }
            : slot?.milestones.includes(MARKET_MILESTONE) ? {
              label: slot.foundation ? strings.toMarket : strings.marketNeedsFoundation, isLocked: !slot.foundation,
              onGo: () => { close(); bus.emit('cmd:village', { hub: 'market' }); },
            }
              : undefined}
        />
      )}
      {(dialog === 'stats' || dialog === 'gear' || dialog === 'cultivation') && <CharacterDialog bus={bus} strings={strings} initialTab={dialog} onClose={close} onCraft={openCraft} onStages={() => setDialog('stages')} onSkills={() => setDialog('skills')} />}
    </>
  );
}

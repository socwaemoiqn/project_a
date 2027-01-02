/**
 * @file Bảng Chọn Ải kín màn hình, có hai tầng: toàn cảnh các chương, và đường đi qua các ải của một chương kèm khung thông tin bên phải.
 * Xem ải nào cũng không làm đổi ải đã nhớ trong ô lưu, chỉ nút Vào Ải mới gửi `cmd:start`; bộ chưa đủ kỹ năng thì nút đó mở bảng Bộ kỹ năng. Tranh và các chương ở `WorldMap`, đường đi ở
 * `StageRoute`, thông tin ải do `stageInfo` suy ra. Nút Bộ kỹ năng cho thấy bộ đang mang của ải đang xem; nó phát sáng kèm lời nhắc khi người chơi chưa mở bảng lần nào, hoặc vừa có kỹ năng hay ô mới. Khung thông tin có cả kỷ lục của ải, và ba nút chọn bậc độ khó (`TierPicker`): sao tính riêng từng bậc, kỷ lục chỉ tính ở bậc Thường. Ải trong chương có nút Chơi 2 người (`CoopDialog`). Mở từ `MenuScreens`, và từ truyền tống trận qua `VillageHUD`; ở đó toàn cảnh có thêm nút sang nơi nghỉ kia (thôn hoặc Phường thị). Cách bày theo mục "Màn hình lớn" của skill ui-style.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DEFAULT_PRESET, type PresetId } from '../data/characterConfig';
import { isCoopStage } from '../data/coop';
import { combatPower, powerRating } from '../data/power';
import type { Strings } from '../data/locale';
import { REGION_IDS, stagesIn, type RegionId } from '../data/regions';
import { MAX_STARS, STAGES, type StageId } from '../data/stages';
import { SKILL_IDS } from '../data/skills';
import { suppressionOf } from '../data/economy';
import type { DamageElement } from '../data/elements';
import { championsOf, isTierOpen, minutesOf, STAGE_TIERS, type StageTier } from '../data/tiers';
import { STAGE_UNLOCKS, type CollectibleId } from '../data/unlocks';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { RecordKind, RunRecord, SaveData } from '../engine/core/SaveStore';
import { setTiers } from '../engine/systems/Gear';
import type { EnemyPortraits } from '../engine/entities/enemyPortraits';
import { CoopDialog } from './CoopDialog';
import { Dialog } from './Dialog';
import { ElementSign, FoeElements, Badge } from './ElementBadge';
import { formatNumber } from './formatNumber';
import { formatTime } from './formatTime';
import { fillShortage, LoadoutDialog, shortageOf, SLOT_LABELS } from './LoadoutDialog';
import { describeMilestone } from './milestoneText';
import { CollectibleIcon, nameOfSkill } from './SkillInspector';
import { advisedPower, hasWon, listFoes, listRewards, MAX_DIFFICULTY, suggestStage, type StageState } from './stageInfo';
import { StageGear } from './StageGear';
import { StageRoute } from './StageRoute';
import { StageStars, starRules, starsOf } from './StageStars';
import { TierPicker } from './TierPicker';
import { MANUALS } from '../data/manuals';
import { BossIcon, ChampionIcon, ChestIcon, MapIcon, RecordTrophyIcon } from './TitleAssets';
import { WorldMap } from './WorldMap';

interface StageDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ải được xem đầu tiên khi bảng mở. */
  stage: StageId;
  /** Các ải và kỹ năng đã mở, và bộ kỹ năng đang mang. */
  kit: EngineEvents['loadout:change'];
  save: SaveData | null;
  onStart: (stage: StageId, tier: StageTier) => void;
  onClose: () => void;
  /** Nút sang nơi nghỉ kia, chỉ truyền tống trận mới có. */
  travel?: { label: string; isLocked?: boolean; onGo: () => void };
}

export function StageDialog({ bus, strings, stage, kit, save, onStart, onClose, travel }: StageDialogProps) {
  const { stages: open } = kit;
  const body = useRef<HTMLDivElement>(null);
  /** Khác null là bảng Bộ kỹ năng đang mở, giữ những kỹ năng mới lúc vừa mở để gắn nhãn. */
  const [choosing, setChoosing] = useState<readonly CollectibleId[] | null>(null);
  const seen = save?.loadoutSeen ?? null;
  const fresh = seen ? kit.unlocked.filter((id) => !seen.skills.includes(id)) : [];
  const nudge = !seen ? strings.loadoutNudge.first
    : kit.slots > seen.slots ? strings.loadoutNudge.slot
      : fresh.length > 0 ? strings.loadoutNudge.skill : null;
  /** Mở bảng là thấy toàn cảnh, bấm một chương hoặc Enter mới vào chương. */
  const [isWorld, setIsWorld] = useState(true);
  const [region, setRegion] = useState<RegionId>(STAGES[stage].region);
  /** Ải đang xem, null khi chương chưa có ải nào. */
  const [shown, setShown] = useState<StageId | null>(stage);

  useEffect(() => {
    body.current?.focus(); // Hộp thoại vừa mở tự focus vào nút đầu tiên.
  }, []);
  const [isCoopOpen, setCoopOpen] = useState(false);

  /** Bậc người chơi vừa bấm. Ải đang xem chưa mở bậc đó thì dùng bậc Thường. */
  const [picked, setPicked] = useState<StageTier>('normal');
  const isTierOf = (id: StageId) => (tier: StageTier): boolean => isTierOpen(tier, id, hasWon(id, save), save?.tierStars);
  const tierOf = (id: StageId): StageTier => (!STAGES[id].isPractice && isTierOf(id)(picked) ? picked : 'normal');

  const shortageIn = (id: StageId) => shortageOf(kit, STAGES[id].isPractice === true);
  /** Bộ chưa đủ kỹ năng thì mở bảng chọn thay cho vào ải. */
  const enter = (id: StageId): void => (shortageIn(id) ? setChoosing(fresh) : onStart(id, tierOf(id)));

  const stages = stagesIn(region);
  const suggestIn = (ids: readonly StageId[]): StageId | null => {
    const playable = ids.filter((id) => open.includes(id));
    return playable.length > 0 ? suggestStage(playable, save) : ids[0] ?? null;
  };
  const stateOf = (id: StageId): StageState => {
    if (!open.includes(id)) return 'locked';
    return STAGES[id].isPractice ? 'practice' : hasWon(id, save) ? 'won' : 'new';
  };
  const openRegion = (id: RegionId): void => {
    // Nút vừa bấm sắp bị ẩn, nên giữ focus lại trong bảng để phím mũi tên và Esc còn tác dụng.
    if (isWorld) body.current?.focus();
    setIsWorld(false);
    if (id !== region) setShown(suggestIn(stagesIn(id)));
    setRegion(id);
  };
  const goBack = (): void => {
    body.current?.focus();
    setIsWorld(true);
  };

  const steer = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter' && event.target === event.currentTarget && !event.repeat) {
      event.preventDefault();
      if (isWorld) openRegion(region);
      else if (shown && open.includes(shown)) enter(shown);
      return;
    }
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const focus = (selector: string): void => event.currentTarget.querySelector<HTMLElement>(selector)?.focus();
    // Đang ở cụm chọn bậc thì mũi tên đổi bậc, không đổi ải.
    if (shown && (event.target as HTMLElement).closest('.tier-picker')) {
      const choices = STAGE_TIERS.filter(isTierOf(shown));
      const next = choices[(choices.indexOf(tierOf(shown)) + step + choices.length) % choices.length];
      setPicked(next);
      focus(`.tier-picker [data-tier="${next}"]`);
      return;
    }
    if (isWorld) {
      const at = REGION_IDS.indexOf((document.activeElement as HTMLElement | null)?.dataset.region as RegionId);
      const from = at < 0 ? REGION_IDS.indexOf(region) - step : at;
      focus(`.world-region[data-region="${REGION_IDS[(from + step + REGION_IDS.length) % REGION_IDS.length]}"]`);
    } else if (shown) {
      const next = stages[(stages.indexOf(shown) + step + stages.length) % stages.length];
      setShown(next);
      focus(`[data-stage="${next}"]`);
    }
  };

  return (
    <Dialog title={isWorld ? strings.world : strings.regions[region].name} closeLabel={strings.close} onClose={onClose} isFull back={isWorld ? undefined : { label: strings.world, onBack: goBack }}>
      <div ref={body} className="stage-body" data-world={isWorld || undefined} tabIndex={-1} onKeyDown={steer}>
        <WorldMap strings={strings} save={save} region={region} isWorld={isWorld} onSelect={openRegion} />
        {isWorld && travel && <button type="button" className="world-travel" aria-disabled={travel.isLocked} onClick={travel.isLocked ? undefined : travel.onGo}>{travel.label}</button>}
        {isWorld ? <p className="world-hint">{strings.pickChapter}</p> : (
          <>
            {stages.length > 0 && <StageRoute key={region} strings={strings} save={save} stages={stages} shown={shown} suggested={suggestIn(stages)} stateOf={stateOf} onShow={setShown} />}
            <aside className="stage-panel" aria-label={shown ? strings.stages[shown] : strings.regions[region].name}>
              {shown ? (
                <>
                  <StageInfo key={shown} bus={bus} stage={shown} tier={tierOf(shown)} strings={strings} kit={kit} save={save} />
                  {!STAGES[shown].isPractice && open.includes(shown) && <TierPicker stage={shown} strings={strings} tier={tierOf(shown)} isOpen={isTierOf(shown)} onPick={setPicked} />}
                  {/* Nút chơi chung đứng cùng hàng với bộ kỹ năng, để khung thông tin không bị ép thêm một dòng. */}
                  <div className="stage-row">
                    <LoadoutButton kit={kit} isPractice={STAGES[shown].isPractice === true} strings={strings} nudge={STAGES[shown].isPractice ? null : nudge} onOpen={() => setChoosing(fresh)} />
                    {isCoopStage(shown) && <button type="button" className="stage-coop" onClick={() => setCoopOpen(true)}>{strings.coop.button}</button>}
                  </div>
                  <StartButton strings={strings} stage={shown} save={save} isOpen={open.includes(shown)} shortage={shortageIn(shown)} onStart={enter} />
                </>
              ) : (
                <div key={region} className="stage-info">
                  <h2>{strings.regions[region].name}</h2>
                  <p className="stage-lore">{strings.regions[region].text}</p>
                  <p className="stage-soon">{strings.comingSoon}</p>
                </div>
              )}
            </aside>
          </>
        )}
      </div>
      {isCoopOpen && shown && <CoopDialog bus={bus} strings={strings} stage={shown} isOpen={open.includes(shown)} onClose={() => setCoopOpen(false)} />}
      {choosing && shown && (
        <LoadoutDialog bus={bus} strings={strings} kit={kit} isPractice={STAGES[shown].isPractice === true} initialFocus="bag" fresh={choosing} onClose={() => setChoosing(null)} />
      )}
    </Dialog>
  );
}

const RECORD_KINDS: readonly RecordKind[] = ['fastestWin', 'longestRun', 'mostKills'];

/** Diệt nhiều nhất là số con, hai kỷ lục kia là số giây. */
function formatRecord(kind: RecordKind, record: RunRecord): string {
  const value = record[kind];
  if (value === null) return '-';
  return kind === 'mostKills' ? String(value) : formatTime(value);
}

/** Kỷ lục của skin đang dùng ở ải đang xem. */
function StageRecords({ record, strings }: { record: RunRecord | undefined; strings: Strings }) {
  if (!record) return <p className="no-records"><RecordTrophyIcon hasRecord={false} />{strings.noRecords}</p>;
  return (
    <div className="record-box">
      <RecordTrophyIcon hasRecord />
      <dl className="record-list" aria-label={strings.records}>
        {RECORD_KINDS.map((kind) => (
          <div key={kind}>
            <dt>{strings.recordKinds[kind]}</dt>
            <dd>
              {formatRecord(kind, record)}
              {(record.boonPoints?.[kind] ?? 0) > 0 && <small> · {strings.boonRecord.replace('{points}', String(record.boonPoints?.[kind]))}</small>}
            </dd>
          </div>
        ))}
        <div><dt>{strings.wins}</dt><dd>{record.wins}</dd></div>
      </dl>
    </div>
  );
}

/** Sao đã đạt của ải và điều kiện của ngôi sao kế tiếp, gọn trong một hai dòng. */
function StageRating({ stage, tier, count, strings }: { stage: StageId; tier: StageTier; count: number; strings: Strings }) {
  return (
    <div className="stage-rating">
      <h3>{tier === 'normal' ? strings.stars.title : strings.tiers.rating.replace('{tier}', strings.tiers.names[tier])}<StageStars count={count} strings={strings} /></h3>
      {count < MAX_STARS && <p>{'★'.repeat(count + 1)} {starRules(stage, strings)[count]}</p>}
    </div>
  );
}

/** Kháng, điểm yếu, né tránh của quái trong ải, và phần còn lại nếu ải đang bị áp chế. Ải không có gì thì không hiện. */
function StageTraits({ stage, tier, save, strings }: { stage: StageId; tier: StageTier; save: SaveData | null; strings: Strings }) {
  const { resist, weak, dodge } = STAGES[stage];
  const share = suppressionOf(stage, tier, save?.foundation ?? null, save?.milestones ?? []);
  const text = strings.stageTraits;
  if (!resist && !weak && !dodge && share === 1) return null;
  return (
    <div className="stage-traits">
      {resist && (
        <p>{text.resist}: {(Object.entries(resist) as [DamageElement, number][]).map(([element, value]) => (
          <span key={element}><Badge element={element} strings={strings} /> {Math.round(value * 100)}%</span>
        ))}</p>
      )}
      {weak && <p>{text.weak}: {weak.map((element) => <Badge key={element} element={element} strings={strings} />)}</p>}
      {dodge && <p>{text.dodge}: {Math.round(dodge * 100)}%</p>}
      {share < 1 && <p className="stage-note">{text.suppressed.replace('{value}', String(Math.round(share * 100)))}</p>}
    </div>
  );
}

/** Mở bảng chọn bộ kỹ năng. Trên nút là hai chiêu ở E và R, rồi số kỹ năng thường đang mang. Có `nudge` thì nút phát sáng kèm lời nhắc. */
function LoadoutButton({ kit, isPractice, strings, nudge, onOpen }: { kit: StageDialogProps['kit']; isPractice: boolean; strings: Strings; nudge: string | null; onOpen: () => void }) {
  const { loadout, skills } = isPractice ? kit.practice : kit;
  const count = `${skills.length}/${isPractice ? SKILL_IDS.length : kit.slots}`;
  const specials = loadout.map((id, slot) => `${SLOT_LABELS[slot]} ${strings[id]}`).join(', ');
  return (
    <>
      {nudge && <p className="stage-nudge" aria-hidden="true">{nudge}</p>}
      <button type="button" className="stage-skills" data-nudge={nudge ? true : undefined} aria-label={`${strings.loadout}: ${specials}. ${strings.skillSlots}: ${count}${nudge ? `. ${nudge}` : ''}`} onClick={onOpen}>
      {strings.loadout}
      <span>{loadout.map((id) => <i key={id} data-action={id} title={strings[id]}><CollectibleIcon id={id} /></i>)}</span>
      {count}
      </button>
    </>
  );
}

function StartButton({ stage, strings, save, isOpen, shortage, onStart }: { stage: StageId; strings: Strings; save: SaveData | null; isOpen: boolean; shortage: ReturnType<typeof shortageOf>; onStart: (stage: StageId) => void }) {
  const milestone = STAGE_UNLOCKS[stage];
  const isReady = isOpen && !shortage;
  // Đã đạt mốc mà vẫn khoá là ải Chương 2 đang chờ đột phá Trúc Cơ.
  const isWaitingFoundation = STAGES[stage].region === 'chapter_2' && milestone !== null && save?.milestones.includes(milestone) === true;
  const label = !isOpen && milestone ? (isWaitingFoundation ? strings.stageNeedsFoundation : describeMilestone(milestone, strings)) : shortage ? fillShortage(strings.pickSkills, shortage) : strings.enterStage;
  return (
    <button type="button" className="stage-enter" aria-disabled={!isOpen} onClick={isOpen ? () => onStart(stage) : undefined}>
      {label}{isReady && <span className="stage-sheen" aria-hidden="true" />}
    </button>
  );
}

/** Hình lớn của boss, câu dẫn, thời lượng, độ khó, kỷ lục, danh sách quái và phần thưởng. Trỏ vào con nào thì hình lớn đổi sang con đó. */
function StageInfo({ bus, stage, tier, strings, kit: { stages: open, unlocked }, save }: { bus: EventBus; stage: StageId; tier: StageTier; strings: Strings; kit: StageDialogProps['kit']; save: SaveData | null }) {
  const [portraits, setPortraits] = useState<EnemyPortraits | null>(null);
  const [looked, setLooked] = useState<string | null>(null);
  useEffect(() => bus.on('portraits:change', setPortraits, { replay: true }), [bus]);
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);

  const [values, setValues] = useState<EngineEvents['progress:change']['stats']['values'] | null>(null);
  useEffect(() => bus.on('progress:change', ({ stats }) => setValues(stats.values), { replay: true }), [bus]);
  const power = values && combatPower(values, save ? setTiers(save.gear) : undefined);
  const advised = advisedPower(stage, tier);

  const { isPractice, difficulty } = STAGES[stage];
  const champions = championsOf(STAGES[stage], tier);
  const fragment = MANUALS.stages[stage];
  const foes = listFoes(stage, strings);
  const boss = foes[foes.length - 1];
  const hero = foes.find(({ key }) => key === looked) ?? boss;
  const imageOf = ({ key, portrait }: (typeof foes)[number]): string | undefined => portraits?.[key as keyof EnemyPortraits] ?? portraits?.[portrait];
  return (
    <div className="stage-info">
      <figure className="stage-hero" data-kind={hero.kind}>
        {portraits && <img key={hero.key} src={imageOf(hero)} alt="" />}
        <figcaption>
          <b>{hero.name}</b>{hero.kind !== 'minion' && <small>{strings.foeKinds[hero.kind]}</small>}
          <p>{hero.text}</p>
          <FoeElements elements={hero.elements} strings={strings} />
        </figcaption>
      </figure>
      <ul className="foe-list" onPointerLeave={() => setLooked(null)}>
        {foes.map((foe) => (
          <li key={foe.key} data-kind={foe.kind}>
            <button type="button" aria-label={`${foe.name}, ${strings.foeKinds[foe.kind]}. ${foe.text}`} data-looked={foe === hero || undefined} onPointerEnter={() => setLooked(foe.key)} onFocus={() => setLooked(foe.key)} onBlur={() => setLooked(null)}>
              {portraits && <img src={imageOf(foe)} alt="" />}
              <span className="foe-signs">{foe.elements.map((element) => <ElementSign key={element} element={element} strings={strings} />)}</span>
              {foe.kind !== 'minion' && <span className="foe-tier" aria-hidden="true">{foe.kind === 'boss' ? <BossIcon /> : <ChampionIcon />}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div>
        <h2>{strings.stages[stage]}</h2>
        <p className="stage-lore">{strings.stageLines[stage]}</p>
      </div>
      <dl className="stage-facts">
        <div><dt>{strings.duration}</dt><dd>{formatTime(minutesOf(STAGES[stage], tier) * 60)}</dd></div>
        <div><dt>{strings.difficulty}</dt><dd aria-label={`${difficulty}/${MAX_DIFFICULTY}`}>{'◆'.repeat(difficulty)}{'◇'.repeat(MAX_DIFFICULTY - difficulty)}</dd></div>
        {advised !== undefined && (
          <div className="stage-power" data-rating={power === null ? undefined : powerRating(power, advised)}>
            <dt>{strings.gear.advised}</dt>
            <dd>
              {power !== null && <b>{strings.gear.ratings[powerRating(power, advised)]}</b>}
              <small>~{formatNumber(advised, strings)}{power !== null && ` · ${strings.gear.yours.replace('{power}', formatNumber(power, strings))}`}</small>
            </dd>
          </div>
        )}
      </dl>
      <StageTraits stage={stage} tier={tier} save={save} strings={strings} />
      {!isPractice && <StageRating stage={stage} tier={tier} count={starsOf(stage, save, tier)} strings={strings} />}
      {isPractice ? <p className="stage-note">{strings.practiceNote}</p> : tier === 'normal' ? <StageRecords record={save?.records[stage]?.[preset]} strings={strings} />
        : <p className="stage-note">{strings.tiers.recordsNote}</p>}
      {!isPractice && <StageGear strings={strings} stage={stage} tier={tier} />}
      <div className="stage-rewards">
        {!isPractice && <h3>{strings.rewards}</h3>}
        <ul className="reward-chips">
          {fragment && (
            <li tabIndex={0} data-element={fragment}><ElementSign element={fragment} strings={strings} />{strings.manuals.stage.replace('{element}', strings.elements[fragment])}
              <span className="hint" role="note">{strings.manuals.stageHow.replace('{champion}', String(MANUALS.champion)).replace('{victory}', String(MANUALS.victory[tier]))}</span>
            </li>
          )}
          {champions.length > 0 && <li tabIndex={0}><ChestIcon />{strings.rewardChests.replace('{count}', String(champions.length))}<span className="hint" role="note">{strings.rewardChestsHow}</span></li>}
          {listRewards(stage).flatMap(({ milestone, skills, stages }) => {
            const how = <span className="hint" role="note">{describeMilestone(milestone, strings)}</span>;
            return [
              ...stages.map((id) => (
                <li key={id} tabIndex={0} data-done={open.includes(id) || undefined}><MapIcon />{strings.rewardStage.replace('{name}', strings.stages[id])}{open.includes(id) && ' ✓'}{how}</li>
              )),
              ...skills.map((id) => (
                <li key={id} tabIndex={0} data-done={unlocked.includes(id) || undefined}><CollectibleIcon id={id} />{nameOfSkill(id, strings)}{unlocked.includes(id) && ' ✓'}{how}</li>
              )),
            ];
          })}
        </ul>
      </div>
    </div>
  );
}

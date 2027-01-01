/**
 * @file Trang Thử thách của bảng Nhân vật: thanh tiến độ, hàng lọc theo nhóm và trạng thái, rồi các nhóm thẻ ba cột (thưởng đặc biệt đứng đầu).
 * Khung bên phải có hình xem trước, tiến độ, điều kiện, phần thưởng, ghi chú luật và nút đi tới chỗ làm hoặc xem thưởng.
 * Nằm trong `CharacterDialog`. Danh sách ở src/data/challenges.ts; đạt hay chưa đọc từ mốc `challenge:<mã>` của ô lưu. Dáng ở `.challenge-*` trong global.css.
 */
import { Fragment } from 'react';
import { CHALLENGE_FIRST_STAGE, CHALLENGE_GROUPS, CHALLENGE_IDS, CHALLENGES, type ChallengeGroup, type ChallengeId } from '../data/challenges';
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { CHAPTER_ONE_STAGES, isClearedPerilous } from '../engine/systems/Challenges';
import { bodySpent } from '../engine/systems/BodyTree';
import { describeCultivation } from '../engine/systems/Cultivation';
import { equippedItems } from '../engine/systems/Gear';
import { PILL_IDS } from '../data/alchemy';
import { BODY_TIERS } from '../data/bodyTree';
import type { SaveData } from '../engine/core/SaveStore';
import { describeReward } from './challengeText';
import { PreviewBox } from './PreviewBox';
import { IdleSprite } from './IdleSprite';
import { CollectibleIcon } from './SkillInspector';
import { LockIcon, StoneIcon } from './TitleAssets';

interface ChallengeBoardProps {
  strings: Strings;
  /** Null là ô lưu còn trống. */
  save: SaveData | null;
  shown: ChallengeId;
  onShow: (id: ChallengeId) => void;
  filter: ChallengeFilter;
  onFilter: (filter: ChallengeFilter) => void;
  onViewSkin: (skin: PresetId) => void;
  onViewArt: () => void;
  onStages: () => void;
}

const isDone = (save: SaveData | null, id: ChallengeId): boolean => save?.milestones.includes(`challenge:${id}`) ?? false;

/** Thưởng skin hoặc chiêu, hiếm hơn Linh Thạch. */
const isSpecialReward = (id: ChallengeId): boolean => CHALLENGES[id].reward.stones === undefined;

const SPECIAL = CHALLENGE_IDS.filter(isSpecialReward);
/** Các khối trên bảng: thưởng đặc biệt đứng đầu, rồi từng nhóm Linh Thạch. */
const BLOCKS = [
  { key: 'special' as const, ids: SPECIAL },
  ...CHALLENGE_GROUPS.map((group) => ({ key: group, ids: CHALLENGE_IDS.filter((id) => CHALLENGES[id].group === group) })),
];
const COLUMNS = 3;
const STATUSES = ['all', 'open', 'done'] as const;

export interface ChallengeFilter {
  group: 'all' | 'special' | ChallengeGroup;
  status: (typeof STATUSES)[number];
}

/** Các khối còn thẻ sau khi lọc. */
const visibleBlocks = (save: SaveData | null, { group, status }: ChallengeFilter) => BLOCKS
  .filter(({ key }) => group === 'all' || key === group)
  .map(({ key, ids }) => ({ key, all: ids, ids: ids.filter((id) => status === 'all' || isDone(save, id) === (status === 'done')) }))
  .filter(({ ids }) => ids.length > 0);

/** Thẻ kế tiếp khi bấm phím mũi tên trong các thẻ đang hiện: trái phải đi lần lượt, lên xuống đi theo cột. */
export function stepChallenge(save: SaveData | null, filter: ChallengeFilter, id: ChallengeId, key: string): ChallengeId {
  const rows = visibleBlocks(save, filter).flatMap(({ ids }) => Array.from({ length: Math.ceil(ids.length / COLUMNS) }, (_, i) => ids.slice(i * COLUMNS, (i + 1) * COLUMNS)));
  const order = rows.flat();
  if (order.length === 0) return id;
  if (!order.includes(id)) return order[0];
  if (key === 'ArrowLeft' || key === 'ArrowRight') return order[(order.indexOf(id) + (key === 'ArrowRight' ? 1 : -1) + order.length) % order.length];
  const row = rows.findIndex((ids) => ids.includes(id));
  const next = rows[(row + (key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length];
  return next[Math.min(rows[row].indexOf(id), next.length - 1)];
}

/** Số đã làm trên số cần, cho loại điều kiện đếm được. */
function tallyOf(save: SaveData | null, id: ChallengeId): [done: number, total: number] | null {
  const { goal } = CHALLENGES[id];
  switch (goal.kind) {
    case 'stars': return [CHAPTER_ONE_STAGES.filter((stage) => (save?.stars[stage] ?? 0) >= goal.stars).length, CHAPTER_ONE_STAGES.length];
    case 'allTier': return [CHAPTER_ONE_STAGES.filter((stage) => save && isClearedPerilous(save, stage)).length, CHAPTER_ONE_STAGES.length];
    case 'tally': return [save?.tally[goal.stat] ?? 0, goal.min];
    case 'recipes': return [save?.recipes.length ?? 0, PILL_IDS.length];
    case 'enhance': {
      const items = !save ? [] : goal.pieces === 1 ? save.gear.items : equippedItems(save.gear);
      return goal.pieces === 1 ? [Math.max(0, ...items.map(({ level }) => level)), goal.level] : [items.filter(({ level }) => level >= goal.level).length, goal.pieces];
    }
    case 'vuongBody': return [bodySpent(save?.bodyNodes ?? []), BODY_TIERS.vuong.at];
    case 'gearSet': {
      const worn = save ? equippedItems(save.gear) : [];
      return [Math.max(0, ...worn.map(({ set }) => (set ? worn.filter((item) => item.set === set).length : 0))), goal.pieces];
    }
    default: return null;
  }
}

function Bar({ strings, tally }: { strings: Strings; tally: [number, number] }) {
  const [done, total] = tally;
  return (
    <span className="challenge-bar">
      <span><i style={{ transform: `scaleX(${Math.min(1, done / total)})` }} /></span>
      <small>{Math.min(done, total).toLocaleString(strings.numberLocale)}/{total.toLocaleString(strings.numberLocale)}</small>
    </span>
  );
}

export function ChallengeBoard({ strings, save, shown, onShow, filter, onFilter, onViewSkin, onViewArt, onStages }: ChallengeBoardProps) {
  const text = strings.challenges;
  const total = CHALLENGE_IDS.length;
  const count = CHALLENGE_IDS.filter((id) => isDone(save, id)).length;
  const done = isDone(save, shown);
  const blocks = visibleBlocks(save, filter);
  const nameOf = (key: 'special' | ChallengeGroup): string => (key === 'special' ? text.specialGroup : text.groups[key]);
  const { reward, group } = CHALLENGES[shown];
  const tally = done ? null : tallyOf(save, shown);

  return (
    <>
      <div className="challenge-rack">
        <p className="challenge-count">
          {text.count.replace('{done}', String(count)).replace('{total}', String(total))}
          <span aria-hidden="true"><i style={{ transform: `scaleX(${count / total})` }} /></span>
        </p>
        <div className="challenge-filters">
          <div role="group" aria-label={text.filterGroup}>
            {(['all', 'special', ...CHALLENGE_GROUPS] as const).map((id) => (
              <button key={id} type="button" aria-pressed={filter.group === id} onClick={() => onFilter({ ...filter, group: id })}>{id === 'all' ? text.all : nameOf(id)}</button>
            ))}
          </div>
          <div role="group" aria-label={text.filterStatus}>
            {STATUSES.map((id) => (
              <button key={id} type="button" aria-pressed={filter.status === id} onClick={() => onFilter({ ...filter, status: id })}>{id === 'all' ? text.all : id === 'done' ? text.done : text.notDone}</button>
            ))}
          </div>
        </div>
        {blocks.length === 0 && <p className="challenge-empty">{text.noneShown}</p>}
        {blocks.map(({ key, ids, all }) => (
          <Fragment key={key}>
            <h3 className="challenge-heading">{nameOf(key)} <small>{all.filter((id) => isDone(save, id)).length}/{all.length}</small></h3>
            <div className={key === 'special' ? 'challenge-special' : 'challenge-grid'} role="group" aria-label={nameOf(key)}>
              {ids.map((id) => {
                const progress = isDone(save, id) ? null : tallyOf(save, id);
                return (
                  <button key={id} type="button" className="challenge-card" data-challenge={id} data-done={isDone(save, id) || undefined}
                    data-special={isSpecialReward(id) || undefined} aria-pressed={id === shown} onClick={() => onShow(id)}>
                    <i>{isDone(save, id) ? <span aria-hidden="true">✓</span> : <LockIcon label={strings.locked} />}</i>
                    <b>{text.names[id]}</b>
                    <small>{!isSpecialReward(id) && <StoneIcon />}{isSpecialReward(id) && <span aria-hidden="true">✦ </span>}{describeReward(id, strings)}</small>
                    <RewardArt id={id} />
                    <em>{isDone(save, id) ? `✓ ${text.done}` : text.notDone}</em>
                    {progress && <Bar strings={strings} tally={progress} />}
                  </button>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>
      <aside className="stage-panel challenge-panel" aria-label={text.names[shown]}>
        <div key={shown} className="stage-info goods-panel-body">
          <PreviewBox badge={done ? `✓ ${text.done}` : text.notDone}>
            {isSpecialReward(shown) ? <RewardArt id={shown} /> : <ChallengeSeal isDone={done} />}
          </PreviewBox>
          <h2>{text.names[shown]}</h2>
          {tally && <Bar strings={strings} tally={tally} />}
          <section className="challenge-box">
            <h3>{text.condition}</h3>
            <p>{text.goals[shown]}</p>
          </section>
          {!done && <Progress strings={strings} save={save} id={shown} />}
          <section className="challenge-box">
            <h3>{text.reward}</h3>
            <p className="challenge-reward" data-special={isSpecialReward(shown) || undefined}>
              {!isSpecialReward(shown) && <StoneIcon />}
              <b>{describeReward(shown, strings)}</b>
            </p>
          </section>
          <p className="challenge-rules">{text.rules}</p>
          {done && reward.skin && <button type="button" className="screen-jump" onClick={() => onViewSkin(reward.skin)}>{text.viewSkin}</button>}
          {done && reward.art && <button type="button" className="screen-jump" onClick={onViewArt}>{text.viewArt}</button>}
          {!done && (group === 'combat' || group === 'milestone' || group === undefined) && CHALLENGES[shown].goal.kind !== 'foundation' && (
            <button type="button" className="screen-jump" onClick={onStages}>{text.toStages}</button>
          )}
        </div>
      </aside>
    </>
  );
}

/** Ấn thử thách trong khung xem trước của loại thưởng Linh Thạch. */
function ChallengeSeal({ isDone: done }: { isDone: boolean }) {
  return (
    <svg className="challenge-seal" data-done={done || undefined} viewBox="-50 -50 100 100" aria-hidden="true">
      <path d="M0 -46L32 -32L46 0L32 32L0 46L-32 32L-46 0L-32 -32Z" />
      <circle r="30" />
      <path d="M0 -20L6 -6L20 0L6 6L0 20L-6 6L-20 0L-6 -6Z" />
    </svg>
  );
}

/** Hình của phần thưởng đặc biệt: skin đứng thở, hoặc icon chiêu. */
function RewardArt({ id }: { id: ChallengeId }) {
  const { skin, art } = CHALLENGES[id].reward;
  const sheet = skin && CHARACTER_PRESETS[skin].spriteSheet;
  if (sheet) return <span className="challenge-art" aria-hidden="true"><IdleSprite sheet={sheet} /></span>;
  if (art) return <span className="challenge-art" data-action={art} aria-hidden="true"><CollectibleIcon id={art} /></span>;
  return null;
}

/** Còn thiếu gì, tuỳ loại điều kiện. */
function Progress({ strings, save, id }: { strings: Strings; save: SaveData | null; id: ChallengeId }) {
  const text = strings.challenges;
  const { goal } = CHALLENGES[id];
  const count = (done: number, total: number): string =>
    text.tally.replace('{done}', done.toLocaleString(strings.numberLocale)).replace('{total}', total.toLocaleString(strings.numberLocale));
  let body;
  switch (goal.kind) {
    case 'run':
      if (goal.stage) return null;
      body = <p>{text.fromStage.replace('{stage}', strings.stages[CHALLENGE_FIRST_STAGE])}</p>;
      break;
    case 'stars': {
      const stages = CHAPTER_ONE_STAGES;
      const missing = stages.filter((stage) => (save?.stars[stage] ?? 0) < goal.stars);
      body = (
        <>
          <p>{text.starStages.replace('{done}', String(stages.length - missing.length)).replace('{total}', String(stages.length))}</p>
          <p className="challenge-missing">{text.missing}: {missing.map((stage) => strings.stages[stage]).join(', ')}</p>
        </>
      );
      break;
    }
    case 'tamMa':
      body = <p>{save?.tamMa ? text.tamMaBest.replace('{grade}', strings.duel.grades[save.tamMa]) : text.tamMaNone}</p>;
      break;
    case 'foundation':
      if (goal.grade) return null;
      body = <p>{text.foundationNone}</p>;
      break;
    case 'tally':
      body = <p>{count(save?.tally[goal.stat] ?? 0, goal.min)}</p>;
      break;
    case 'allTier': {
      const missing = CHAPTER_ONE_STAGES.filter((stage) => !save || !isClearedPerilous(save, stage));
      body = <p className="challenge-missing">{text.missing}: {missing.map((stage) => strings.stages[stage]).join(', ')}</p>;
      break;
    }
    case 'recipes':
      body = <p>{count(save?.recipes.length ?? 0, PILL_IDS.length)}</p>;
      break;
    case 'enhance': {
      const items = !save ? [] : goal.pieces === 1 ? save.gear.items : equippedItems(save.gear);
      body = goal.pieces === 1
        ? <p>{count(Math.max(0, ...items.map(({ level }) => level)), goal.level)}</p>
        : <p>{count(items.filter(({ level }) => level >= goal.level).length, goal.pieces)}</p>;
      break;
    }
    case 'vuongBody':
      body = <p>{count(Math.min(bodySpent(save?.bodyNodes ?? []), BODY_TIERS.vuong.at), BODY_TIERS.vuong.at)}</p>;
      break;
    case 'gearSet': {
      const worn = save ? equippedItems(save.gear) : [];
      body = <p>{count(Math.max(0, ...worn.map(({ set }) => (set ? worn.filter((item) => item.set === set).length : 0))), goal.pieces)}</p>;
      break;
    }
    case 'cultivation': {
      const { layer, phase } = describeCultivation(save?.cultivation ?? 0);
      body = <p>{strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase])}</p>;
      break;
    }
    case 'tier': {
      // Thắng bậc Thường mở Khó, thắng Khó mở Hiểm. Không chỉ định ải thì không có gì để báo thêm.
      if (!goal.stage) return null;
      const before = goal.tier === 'hard' ? 'normal' : 'hard';
      const isReady = before === 'normal' ? (save?.milestones.includes(`stage:${goal.stage}`) ?? false) : (save?.tierStars.hard[goal.stage] ?? 0) > 0;
      body = (
        <p>{(isReady ? text.tierReady : text.tierLocked).replace('{stage}', strings.stages[goal.stage]).replace('{tier}', strings.tiers.names[before])}</p>
      );
      break;
    }
    default:
      return null;
  }
  return (
    <section>
      <h3>{text.progress}</h3>
      {body}
    </section>
  );
}

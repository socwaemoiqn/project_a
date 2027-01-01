/**
 * @file Trang Thử thách của bảng Nhân vật: bên trái là hàng thưởng đặc biệt rồi tới lưới thưởng Linh Thạch, khung bên phải ghi điều kiện, tiến độ và phần thưởng của thử thách đang xem.
 * Thử thách thưởng skin hay chiêu có viền vàng và hình phần thưởng; chưa đạt thì viền xám bạc kèm ổ khoá, đạt rồi thì dịu lại với nhãn ✓.
 * Nằm trong `CharacterDialog`. Danh sách ở src/data/challenges.ts; đạt hay chưa đọc từ mốc `challenge:<mã>` của ô lưu. Dáng ở `.challenge-*` trong global.css.
 */
import { Fragment } from 'react';
import { CHALLENGE_FIRST_STAGE, CHALLENGE_GROUPS, CHALLENGE_IDS, CHALLENGES, type ChallengeGroup, type ChallengeId } from '../data/challenges';
import { CHARACTER_PRESETS } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { CHAPTER_ONE_STAGES, isClearedPerilous } from '../engine/systems/Challenges';
import { bodySpent } from '../engine/systems/BodyTree';
import { describeCultivation } from '../engine/systems/Cultivation';
import { equippedItems } from '../engine/systems/Gear';
import { PILL_IDS } from '../data/alchemy';
import { BODY_TIERS } from '../data/bodyTree';
import type { SaveData } from '../engine/core/SaveStore';
import { describeReward } from './challengeText';
import { IdleSprite } from './IdleSprite';
import { CollectibleIcon } from './SkillInspector';
import { LockIcon, StoneIcon } from './TitleAssets';

interface ChallengeBoardProps {
  strings: Strings;
  /** Null là ô lưu còn trống. */
  save: SaveData | null;
  shown: ChallengeId;
  onShow: (id: ChallengeId) => void;
}

const isDone = (save: SaveData | null, id: ChallengeId): boolean => save?.milestones.includes(`challenge:${id}`) ?? false;

/** Thưởng skin hoặc chiêu, hiếm hơn Linh Thạch. */
const isSpecialReward = (id: ChallengeId): boolean => CHALLENGES[id].reward.stones === undefined;

const SPECIAL = CHALLENGE_IDS.filter(isSpecialReward);
/** Các khối trên bảng: thưởng đặc biệt đứng đầu, rồi từng nhóm Linh Thạch. */
const BLOCKS = [
  { key: 'special', ids: SPECIAL },
  ...CHALLENGE_GROUPS.map((group) => ({ key: group, ids: CHALLENGE_IDS.filter((id) => CHALLENGES[id].group === group) })),
];
/** Hai cột một hàng, để phím lên xuống đi đúng như mắt thấy. */
const ROWS = BLOCKS.flatMap(({ ids }) => Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(i * 2, i * 2 + 2)));
const ORDER = ROWS.flat();

/** Thẻ kế tiếp khi bấm phím mũi tên: trái phải đi lần lượt, lên xuống đi theo cột. */
export function stepChallenge(id: ChallengeId, key: string): ChallengeId {
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    return ORDER[(ORDER.indexOf(id) + (key === 'ArrowRight' ? 1 : -1) + ORDER.length) % ORDER.length];
  }
  const row = ROWS.findIndex((ids) => ids.includes(id));
  const next = ROWS[(row + (key === 'ArrowDown' ? 1 : -1) + ROWS.length) % ROWS.length];
  return next[Math.min(ROWS[row].indexOf(id), next.length - 1)];
}

export function ChallengeBoard({ strings, save, shown, onShow }: ChallengeBoardProps) {
  const text = strings.challenges;
  const total = CHALLENGE_IDS.length;
  const count = CHALLENGE_IDS.filter((id) => isDone(save, id)).length;
  const done = isDone(save, shown);

  return (
    <>
      <div className="challenge-rack">
        <p className="challenge-count">
          {text.count.replace('{done}', String(count)).replace('{total}', String(total))}
          <span aria-hidden="true"><i style={{ transform: `scaleX(${count / total})` }} /></span>
        </p>
        {BLOCKS.map(({ key, ids }) => {
          const name = key === 'special' ? text.specialGroup : text.groups[key as ChallengeGroup];
          return (
          <Fragment key={key}>
            <h3 className="challenge-heading">{name}</h3>
            <div className={key === 'special' ? 'challenge-special' : 'challenge-grid'} role="group" aria-label={name}>
              {ids.map((id) => (
                <button key={id} type="button" className="challenge-card" data-challenge={id} data-done={isDone(save, id) || undefined}
              data-special={isSpecialReward(id) || undefined} aria-pressed={id === shown} onClick={() => onShow(id)}>
              <i>{isDone(save, id) ? <span aria-hidden="true">✓</span> : <LockIcon label={strings.locked} />}</i>
              <b>{text.names[id]}</b>
              <small>{!isSpecialReward(id) && <StoneIcon />}{isSpecialReward(id) && <span aria-hidden="true">✦ </span>}{describeReward(id, strings)}</small>
              <RewardArt id={id} />
              <em>{isDone(save, id) ? `✓ ${text.done}` : text.notDone}</em>
                </button>
              ))}
            </div>
          </Fragment>
          );
        })}
      </div>
      <aside className="stage-panel challenge-panel" aria-label={text.names[shown]}>
        <div key={shown} className="stage-info">
          <div>
            <h2>{text.names[shown]}</h2>
            <p className="challenge-state" data-done={done || undefined}>{done ? `✓ ${text.done}` : text.notDone}</p>
          </div>
          <section>
            <h3>{text.condition}</h3>
            <p>{text.goals[shown]}</p>
          </section>
          {!done && <Progress strings={strings} save={save} id={shown} />}
          <section>
            <h3>{text.reward}</h3>
            <p className="challenge-reward" data-special={isSpecialReward(shown) || undefined}>
              {isSpecialReward(shown) ? <RewardArt id={shown} /> : <StoneIcon />}
              <b>{describeReward(shown, strings)}</b>
            </p>
          </section>
          <p className="stage-note">{text.rules}</p>
        </div>
      </aside>
    </>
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

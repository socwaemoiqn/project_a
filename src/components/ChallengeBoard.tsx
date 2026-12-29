/**
 * @file Trang Thử thách của bảng Nhân vật: bên trái là hàng thưởng đặc biệt rồi tới lưới thưởng Linh Thạch, khung bên phải ghi điều kiện, tiến độ và phần thưởng của thử thách đang xem.
 * Thử thách thưởng skin hay chiêu có viền vàng và hình phần thưởng; chưa đạt thì viền xám bạc kèm ổ khoá, đạt rồi thì dịu lại với nhãn ✓.
 * Nằm trong `CharacterDialog`. Danh sách ở src/data/challenges.ts; đạt hay chưa đọc từ mốc `challenge:<mã>` của ô lưu. Dáng ở `.challenge-*` trong global.css.
 */
import { Fragment } from 'react';
import { CHALLENGE_FIRST_STAGE, CHALLENGE_IDS, CHALLENGES, type ChallengeId } from '../data/challenges';
import { CHARACTER_PRESETS } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { CHALLENGE_STAGES } from '../engine/systems/Challenges';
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
const ORDINARY = CHALLENGE_IDS.filter((id) => !isSpecialReward(id));

/** Thẻ kế tiếp khi bấm phím mũi tên: trái phải đi lần lượt, lên xuống đi theo cột của hàng đặc biệt và lưới. */
export function stepChallenge(id: ChallengeId, key: string): ChallengeId {
  const order = [...SPECIAL, ...ORDINARY];
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    return order[(order.indexOf(id) + (key === 'ArrowRight' ? 1 : -1) + order.length) % order.length];
  }
  const isDown = key === 'ArrowDown';
  const top = SPECIAL.indexOf(id);
  if (top >= 0) {
    const column = Math.min(top, 1);
    return isDown ? ORDINARY[column] : ORDINARY[ORDINARY.length - 2 + column] ?? ORDINARY[ORDINARY.length - 1];
  }
  const next = ORDINARY.indexOf(id) + (isDown ? 2 : -2);
  return ORDINARY[next] ?? SPECIAL[ORDINARY.indexOf(id) % 2];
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
        {[SPECIAL, ORDINARY].map((ids) => (
          <Fragment key={ids[0]}>
            <h3 className="challenge-heading">{ids === SPECIAL ? text.specialGroup : text.stonesGroup}</h3>
            <div className={ids === SPECIAL ? 'challenge-special' : 'challenge-grid'} role="group" aria-label={ids === SPECIAL ? text.specialGroup : text.stonesGroup}>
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
        ))}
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
  let body;
  switch (goal.kind) {
    case 'run':
      body = <p>{text.fromStage.replace('{stage}', strings.stages[CHALLENGE_FIRST_STAGE])}</p>;
      break;
    case 'stars': {
      const stages = CHALLENGE_STAGES;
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
      body = <p>{text.foundationNone}</p>;
      break;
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
  }
  return (
    <section>
      <h3>{text.progress}</h3>
      {body}
    </section>
  );
}

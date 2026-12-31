/**
 * @file Chọn ô trong ảnh vẽ của quái theo việc nó đang làm: đi, lấy đà, lao, dậm đất, vận chiêu, choáng, gầm, bỏ chạy.
 * `EnemyRenderer` gọi mỗi frame. Ô của từng dáng khai báo ở enemySprites.ts. Chỉ đọc `Enemy`.
 */
import type { EnemySprite } from '../../data/enemySprites';
import type { Enemy } from './Enemy';

/** Phần thời gian lấy đà của cú dậm mà con quái còn thu mình, sau đó nó vươn lên. Sớm hơn lúc bật khỏi đất một chút. */
const REAR_FROM = 0.4;

/** Nhát cự kiếm: hiện dáng bổ từ trước khi chạm đất chừng này giây, trong chừng này giây. */
const CLEAVE_SHOW = { before: 0.15, time: 0.5 } as const;
/** Bay xuống tới phần này thì nhảy khỏi kiếm. */
const LEAP_FROM = 0.7;

export function poseFrame(enemy: Enemy, { poses, enraged, possessed }: EnemySprite): number {
  const isPossessed = enemy.currentPhase?.miasma !== undefined;
  const set = isPossessed && possessed ? possessed : enemy.phaseIndex > 0 && enraged ? enraged : poses;
  if (!enemy.isAlive && enemy.definition.flees) return set.ride ?? set.flee ?? set.stun;
  if (!enemy.isAlive) return set.fallen ?? set.stun;
  if (enemy.isStunned) return set.stun;
  if (enemy.isRoaring) return set.tear !== undefined && enemy.roarLeft > (enemy.currentPhase?.roar ?? 0) / 2 ? set.tear : set.roar;
  if (enemy.isDropping) return (enemy.dropProgress < LEAP_FROM ? set.ride : set.leap) ?? set.cast;
  if (enemy.isCharging) return set.dash;
  if (enemy.isFrenzied && enemy.specialPhase === 'NONE') return set.cast;
  if (enemy.specialPhase !== 'NONE') {
    const { special, specialTime } = enemy;
    const move = special && set.moves?.[special.kind];
    if (move) return enemy.specialPhase === 'WINDUP' ? move.windup : move.active;
    if (special?.kind === 'pounce') return set.windup;
    if (special?.kind === 'boneWhip') return enemy.specialPhase === 'WINDUP' ? set.windup : set.sweep ?? set.cast;
    if (special?.kind === 'soulDrain' || special?.kind === 'soulBanner') return set.devour ?? set.cast;
    if (special?.kind === 'soulMaw') return set.inhale ?? set.cast;
    if (special?.kind === 'soulRing') return set.spit ?? set.cast;
    if (special?.kind === 'burrow') return (enemy.specialPhase === 'WINDUP' || enemy.isBuried ? set.dig : set.emerge) ?? set.cast;
    if (special?.kind === 'greatSword') {
      const since = specialTime - special.fuse + CLEAVE_SHOW.before;
      const isCleaving = enemy.specialPhase === 'ACTIVE' && since >= 0 && since % special.interval < CLEAVE_SHOW.time;
      return (isCleaving ? set.cleave : set.raise) ?? set.cast;
    }
    if (special?.kind !== 'slam' || set.rear === undefined) return set.cast;
    return specialTime < special.windup * REAR_FROM ? set.windup : set.rear;
  }
  const after = enemy.finishedMove ? set.moves?.[enemy.finishedMove]?.after : undefined;
  if (after !== undefined) return after;
  if (enemy.isLanding && set.land !== undefined) return set.land;
  const step = Math.floor(enemy.frameTime);
  if (enemy.isStill) return set.stand ? set.stand[step % set.stand.length] : set.walk[0];
  return set.walk[step % set.walk.length];
}

/**
 * @file Chọn ô trong ảnh vẽ của quái theo việc nó đang làm: đi, lấy đà, lao, dậm đất, vận chiêu, choáng, gầm, bỏ chạy.
 * `EnemyRenderer` gọi mỗi frame. Ô của từng dáng khai báo ở enemySprites.ts. Chỉ đọc `Enemy`.
 */
import type { EnemySprite } from '../../data/enemySprites';
import type { Enemy } from './Enemy';

/** Phần thời gian lấy đà của cú dậm mà con quái còn thu mình, sau đó nó vươn lên. Sớm hơn lúc bật khỏi đất một chút. */
const REAR_FROM = 0.4;

export function poseFrame(enemy: Enemy, { poses, enraged }: EnemySprite): number {
  const set = enemy.phaseIndex > 0 && enraged ? enraged : poses;
  if (!enemy.isAlive && enemy.definition.flees && set.flee !== undefined) return set.flee;
  if (!enemy.isAlive || enemy.isStunned) return set.stun;
  if (enemy.isRoaring) return set.roar;
  if (enemy.isDropping) return set.cast;
  if (enemy.isCharging) return set.dash;
  if (enemy.isFrenzied && enemy.specialPhase === 'NONE') return set.cast;
  if (enemy.specialPhase !== 'NONE') {
    const { special, specialTime } = enemy;
    if (special?.kind === 'pounce') return set.windup;
    if (special?.kind !== 'slam' || set.rear === undefined) return set.cast;
    return specialTime < special.windup * REAR_FROM ? set.windup : set.rear;
  }
  if (enemy.isLanding && set.land !== undefined) return set.land;
  const step = Math.floor(enemy.frameTime);
  if (enemy.isStill) return set.stand ? set.stand[step % set.stand.length] : set.walk[0];
  return set.walk[step % set.walk.length];
}

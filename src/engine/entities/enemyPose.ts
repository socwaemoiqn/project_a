/**
 * @file Chọn ô trong ảnh vẽ của quái theo việc nó đang làm: đi, lấy đà, lao, vận chiêu, choáng, gầm.
 * `EnemyRenderer` gọi mỗi frame. Ô của từng dáng khai báo ở enemySprites.ts. Chỉ đọc `Enemy`.
 */
import type { EnemySprite } from '../../data/enemySprites';
import type { Enemy } from './Enemy';

export function poseFrame(enemy: Enemy, { poses, enraged }: EnemySprite): number {
  const set = enemy.phaseIndex > 0 && enraged ? enraged : poses;
  if (!enemy.isAlive || enemy.isStunned) return set.stun;
  if (enemy.isRoaring) return set.roar;
  if (enemy.isDropping) return set.cast;
  if (enemy.isCharging) return set.dash;
  if (enemy.isFrenzied && enemy.specialPhase === 'NONE') return set.cast;
  if (enemy.specialPhase !== 'NONE') return enemy.special?.kind === 'pounce' ? set.windup : set.cast;
  return set.walk[enemy.isStill ? 0 : Math.floor(enemy.frameTime) % set.walk.length];
}

/**
 * @file Viết phần thưởng của một thử thách thành lời. Dùng ở trang Thử thách, bảng tổng kết, bảng chúc mừng Trúc Cơ và Cẩm Nang.
 * Dữ liệu ở src/data/challenges.ts, chữ ở `challenges` trong locale.ts.
 */
import { CHALLENGES, type ChallengeId } from '../data/challenges';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import { nameOfSkill } from './SkillInspector';

export function describeReward(id: ChallengeId, strings: Strings): string {
  const { stones, skin, art } = CHALLENGES[id].reward;
  const text = strings.challenges;
  if (skin) return text.skin.replace('{name}', strings.presets[skin]);
  if (art) return text.art.replace('{name}', nameOfSkill(art, strings));
  return text.stones.replace('{count}', formatNumber(stones, strings));
}

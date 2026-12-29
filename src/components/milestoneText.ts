/**
 * @file Viết một mốc thành lời, ví dụ "Hạ Huyết Lang Vương". `LoadoutDialog` dùng để nói cách mở kỹ năng còn khoá.
 * Mốc khai báo ở unlocks.ts, câu chữ ở `milestones` trong locale.ts. Loại mốc mới thì thêm nơi lấy tên vào `NAMES`.
 */
import type { Strings } from '../data/locale';
import { STAGES, type StageId } from '../data/stages';
import type { MilestoneId, MilestoneKind } from '../data/unlocks';

const NAMES: Readonly<Record<MilestoneKind, (strings: Strings) => Readonly<Record<string, string>>>> = {
  stage: (strings) => strings.stages,
  champion: (strings) => strings.champions,
  challenge: (strings) => strings.challenges.names,
};

export function describeMilestone(milestone: MilestoneId, strings: Strings): string {
  const [kind, id] = milestone.split(':') as [MilestoneKind, string];
  // Ải chỉ để thử không cho mốc nào, nên thứ còn gắn với nó thì chưa có đường mở.
  if (kind === 'stage' && STAGES[id as StageId].isPractice) return strings.practiceOnly;
  return strings.milestones[kind].replace('{name}', NAMES[kind](strings)[id]);
}

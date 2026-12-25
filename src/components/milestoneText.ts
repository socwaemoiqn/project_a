/**
 * @file Viết một mốc thành lời, ví dụ "Hạ Huyết Lang Vương". `LoadoutDialog` dùng để nói cách mở kỹ năng còn khoá.
 * Mốc khai báo ở unlocks.ts, câu chữ ở `milestones` trong locale.ts. Loại mốc mới thì thêm nơi lấy tên vào `NAMES`.
 */
import type { Strings } from '../data/locale';
import type { MilestoneId, MilestoneKind } from '../data/unlocks';

const NAMES: Readonly<Record<MilestoneKind, (strings: Strings) => Readonly<Record<string, string>>>> = {
  stage: (strings) => strings.stages,
  champion: (strings) => strings.champions,
};

export function describeMilestone(milestone: MilestoneId, strings: Strings): string {
  const [kind, id] = milestone.split(':') as [MilestoneKind, string];
  return strings.milestones[kind].replace('{name}', NAMES[kind](strings)[id]);
}

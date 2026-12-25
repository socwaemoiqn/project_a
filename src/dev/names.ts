/**
 * @file Đổi mã như `phamNhan` hay `yeu_lang` thành tên tiếng Việt để bảng thông số dễ đọc.
 * Lấy tên từ locale.ts và skills.ts, quái thường thì khai báo ngay tại đây. Dùng bởi `HomeView`.
 */
import type { BossId, EnemyId } from '../data/enemies';
import { LOCALES } from '../data/locale';
import { SKILLS } from '../data/skills';

const { presets, bosses, upgrades } = LOCALES.vi;

/** Quái thường chưa có tên trong `locale.ts` vì game không hiện tên chúng. */
const ENEMY_NAMES: Record<Exclude<EnemyId, BossId>, string> = {
  am_hon: 'Âm Hồn',
  yeu_lang: 'Yêu Lang',
  thach_ma: 'Thạch Ma',
  doc_chu: 'Độc Chu',
};

const NAMES = new Map<string, string>([
  ...Object.entries(presets),
  ...Object.entries(ENEMY_NAMES),
  ...Object.entries(bosses).map(([id, { name }]) => [id, name] as const),
  ...Object.entries(upgrades).filter(([id]) => id in SKILLS).map(([id, { name }]) => [id, name] as const),
]);

/** Tên tiếng Việt của một id, hoặc chính id đó nếu không có tên. */
export const displayName = (id: string): string => NAMES.get(id) ?? id;

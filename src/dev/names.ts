/**
 * @file Đổi mã như `phamNhan` hay `yeu_lang` thành tên tiếng Việt để bảng thông số dễ đọc.
 * Lấy tên từ locale.ts và skills.ts. Dùng bởi `HomeView`.
 */
import { LOCALES } from '../data/locale';
import { SKILLS } from '../data/skills';

const { presets, bosses, minions, upgrades } = LOCALES.vi;

const NAMES = new Map<string, string>([
  ...Object.entries(presets),
  ...Object.entries({ ...minions, ...bosses }).map(([id, { name }]) => [id, name] as const),
  ...Object.entries(upgrades).filter(([id]) => id in SKILLS).map(([id, { name }]) => [id, name] as const),
]);

/** Tên tiếng Việt của một id, hoặc chính id đó nếu không có tên. */
export const displayName = (id: string): string => NAMES.get(id) ?? id;

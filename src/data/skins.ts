/**
 * @file Dữ liệu skin của Vương Lâm: skin nào đang khoá, nội tại chỉ số và phần cộng sát thương theo hệ.
 * Hình và chỉ số gốc nằm ở `CHARACTER_PRESETS` (characterConfig.ts), vòng chân ở footRings.ts. `RunFlow` đưa nội tại vào `StatSheet`,
 * `CombatSystem` đọc phần cộng theo hệ, `SkinWardrobe` hiện ở bảng Nhân vật. Skin khoá mở bằng thử thách (challenges.ts); skin đã mở nằm ở trường `skins` của ô lưu.
 */
import type { PresetId } from './characterConfig';
import type { DamageElement } from './elements';
import type { StatModifier } from './stats';

export interface SkinSpec {
  /** Khoá tới khi ô lưu có mã skin này: thử thách có thưởng skin ghi vào đó, Trainer cũng mở được. */
  isLocked: boolean;
  /** Chỉ cộng, không trừ. */
  passives: readonly StatModifier[];
  /** Phần sát thương cộng thêm cho đòn thuộc hệ này, ví dụ 0.08 là +8%. */
  elementDamage: Readonly<Partial<Record<DamageElement, number>>>;
}

export const SKINS: Readonly<Record<PresetId, SkinSpec>> = {
  // Skin gốc, không cộng gì (người dùng chốt ngày 2026-12-28).
  phamNhan: { isLocked: false, passives: [], elementDamage: {} },
  hacBao: {
    isLocked: true,
    passives: [{ stat: 'damage', add: 0.03 }, { stat: 'critChance', add: 0.03 }],
    elementDamage: { fire: 0.08, lightning: 0.08 },
  },
  bachBao: {
    isLocked: true,
    passives: [{ stat: 'cooldown', add: -0.04 }, { stat: 'maxHp', add: 0.04 }, { stat: 'spirit', add: 0.08 }],
    elementDamage: { water: 0.12 },
  },
};

/** Thứ tự hiện trong bảng Nhân vật. */
export const SKIN_IDS: readonly PresetId[] = ['phamNhan', 'hacBao', 'bachBao'];

/** @param granted các skin khoá mà ô lưu đã được mở */
export const isSkinOpen = (skin: PresetId, granted: readonly PresetId[]): boolean => !SKINS[skin].isLocked || granted.includes(skin);

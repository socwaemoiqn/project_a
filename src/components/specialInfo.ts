/**
 * @file Hồi chiêu, sát thương và lời mô tả của từng chiêu tự chọn, lấy số thẳng từ các file dữ liệu nên luôn khớp với game.
 * Dùng chung cho `LoadoutDialog`, `SkillInfo` và `StatsDialog`. Câu chữ nằm ở `specialTexts` và `slamText` trong locale.ts.
 */
import { BAGUA_STRIKE } from '../data/baguaStrike';
import { DRAGON_PALM } from '../data/dragonPalm';
import { FREEZE_SPELL } from '../data/freezeSpell';
import type { PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { RAIN_SPELL } from '../data/rainSpell';
import { SKIN_Q } from '../data/skinSkills';
import { SPECIAL_LEVEL_DAMAGE, type SlottedSpecialId, type SpecialSkillId } from '../data/skills';
import { SPELLS } from '../data/spells';
import { SWORD_STRIKE } from '../data/swordStrike';
import { UNYIELDING_FIST } from '../data/unyieldingFist';

/** `damage` bỏ trống với chiêu không gây một lượng sát thương cố định. */
export const SPECIAL_NUMBERS: Readonly<Record<SlottedSpecialId, { cooldown: number; damage?: number }>> = {
  sword: { cooldown: SWORD_STRIKE.cooldown, damage: SWORD_STRIKE.damage },
  // Ghi đòn nổ ở cuối đường bay, là phần mạnh nhất.
  dragon: { cooldown: DRAGON_PALM.cooldown, damage: DRAGON_PALM.blast.damage },
  bagua: { cooldown: BAGUA_STRIKE.cooldown, damage: BAGUA_STRIKE.blast.damage },
  freeze: { cooldown: FREEZE_SPELL.cooldown },
  rain: { cooldown: RAIN_SPELL.cooldown },
  // Ghi tổng các nhịp, là sát thương lên một con đứng trọn trong vùng.
  fireSnake: { cooldown: SPELLS.fireSnake.cooldown, damage: SPELLS.fireSnake.damage * SPELLS.fireSnake.pulses },
  iceSpikes: { cooldown: SPELLS.iceSpikes.cooldown, damage: SPELLS.iceSpikes.damage * SPELLS.iceSpikes.pulses },
  vines: { cooldown: SPELLS.vines.cooldown, damage: SPELLS.vines.damage * SPELLS.vines.pulses },
  mountainSeal: { cooldown: SPELLS.mountainSeal.cooldown, damage: SPELLS.mountainSeal.damage },
  soulSeal: { cooldown: SPELLS.soulSeal.cooldown, damage: SPELLS.soulSeal.damage * SPELLS.soulSeal.pulses + SPELLS.soulSeal.blast.damage },
};

const percent = (ratio: number): string => `${Math.round(ratio * 100)}%`;

/** Số điền vào các chỗ `{...}` trong lời mô tả. */
const VALUES: Readonly<Record<SpecialSkillId, Readonly<Record<string, string>>>> = {
  slam: { bonus: percent(UNYIELDING_FIST.maxBonus), hp: percent(UNYIELDING_FIST.fullAt) },
  sword: {},
  dragon: {},
  bagua: {},
  freeze: {
    seconds: String(FREEZE_SPELL.effects.minion.seconds), damage: percent(FREEZE_SPELL.effects.minion.damageRatio),
    bossSeconds: String(FREEZE_SPELL.effects.boss.seconds), bossDamage: percent(FREEZE_SPELL.effects.boss.damageRatio),
  },
  rain: {
    seconds: String(RAIN_SPELL.duration), speed: percent(RAIN_SPELL.moveSpeed - 1),
    slow: percent(1 - RAIN_SPELL.enemyPace.minion), damage: percent(RAIN_SPELL.damageTaken - 1),
  },
  fireSnake: { pulses: String(SPELLS.fireSnake.pulses), guard: percent(SPELLS.fireSnake.guard) },
  iceSpikes: { pulses: String(SPELLS.iceSpikes.pulses) },
  vines: { pulses: String(SPELLS.vines.pulses), seconds: String(SPELLS.vines.root) },
  mountainSeal: {},
  soulSeal: { pulses: String(SPELLS.soulSeal.pulses), damage: String(SPELLS.soulSeal.damage), blast: String(SPELLS.soulSeal.blast.damage), soul: percent(SPELLS.soulSeal.harvest.bonus), max: percent(SPELLS.soulSeal.harvest.bonus * SPELLS.soulSeal.harvest.max) },
};

/** Câu nói chiêu E, R mạnh theo cấp; chiêu Q và chiêu không có sát thương cố định thì null. */
export const levelNote = (id: SpecialSkillId, strings: Strings): string | null =>
  id !== 'slam' && SPECIAL_NUMBERS[id].damage !== undefined ? strings.specialLevelNote.replace('{bonus}', percent(SPECIAL_LEVEL_DAMAGE)) : null;

/** Lời mô tả chiêu Q của từng kiểu. */
const Q_TEXT = { fist: 'slamText', banner: 'honPhienText', frostSword: 'huyenBangKiemText' } as const;

/** @param preset skin đang mặc; chỉ chiêu Q đổi theo skin, bỏ trống là chiêu Q của Phàm Nhân */
export const describeSpecial = (id: SpecialSkillId, strings: Strings, preset: PresetId = 'phamNhan'): string =>
  (id === 'slam' ? strings[Q_TEXT[SKIN_Q[preset]]] : strings.specialTexts[id]).replace(/\{(\w+)\}/g, (hole, key: string) => VALUES[id][key] ?? hole);

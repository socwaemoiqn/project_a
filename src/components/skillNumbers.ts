/**
 * @file Mọi thông số của một chiêu hoặc một kỹ năng thường ở cấp đang có, kèm số sau khi được buff, cho thẻ ở trang Trận này của bảng Tab (`SkillCards`).
 * Số gốc lấy thẳng từ các file dữ liệu. Buff gồm chỉ số sát thương và hồi chiêu, khuếch đại cuối, hệ số theo hệ (bộ trang bị, dị tượng), nội tại skin và cấp của chiêu E, R; không gồm chí mạng và khắc chế vì tuỳ từng đòn.
 */
import { BAGUA_STRIKE } from '../data/baguaStrike';
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import { DRAGON_PALM } from '../data/dragonPalm';
import { ELEMENT_OF, type DamageElement } from '../data/elements';
import { FIVE_FORMATION, fiveInterval } from '../data/fiveElements';
import { FREEZE_SPELL } from '../data/freezeSpell';
import type { Strings } from '../data/locale';
import { RAIN_SPELL } from '../data/rainSpell';
import { SKILLS, SLOTTED_SPECIAL_IDS, SPECIAL_LEVEL_DAMAGE, type SkillId, type SpecialSkillId } from '../data/skills';
import { SKINS } from '../data/skins';
import { SPELLS } from '../data/spells';
import { SWORD_STRIKE } from '../data/swordStrike';
import type { EngineEvents } from '../engine/core/EventBus';
import { round } from './SkillInfo';

/** Những thứ đang buff người chơi trong ván. */
export interface Buffs {
  values: EngineEvents['progress:change']['stats']['values'];
  elements: EngineEvents['damage:scale'];
  preset: PresetId;
  /** Cấp nhân vật trong trận. */
  level: number;
}

export type NumberId = keyof Strings['skillColumns'];

export interface SkillNumber {
  label: string;
  base: string;
  /** Chỉ có khi khác số gốc. */
  now?: string;
}

/** Cách một thông số được buff và ghi ra. */
type Unit = 'damage' | 'cooldown' | 'seconds' | 'percent' | 'angle' | 'plain';
type Entry = readonly [NumberId, number | undefined, Unit?];

/** Hệ số nhân vào sát thương của một nguồn, không kể chí mạng và khắc chế. */
function damageScale(source: SpecialSkillId | SkillId | 'nguHanh', { values, elements, preset, level }: Buffs): number {
  const element: DamageElement | undefined = ELEMENT_OF[source];
  const byElement = element ? (elements[element] ?? 1) * (1 + (SKINS[preset].elementDamage[element] ?? 0)) : 1;
  const byLevel = (SLOTTED_SPECIAL_IDS as readonly string[]).includes(source) ? 1 + SPECIAL_LEVEL_DAMAGE * (level - 1) : 1;
  return values.damage * (1 + values.finalAmp) * byElement * byLevel;
}

function toNumbers(entries: readonly Entry[], source: SpecialSkillId | SkillId | 'nguHanh', buffs: Buffs, strings: Strings): SkillNumber[] {
  return entries.flatMap(([id, value, unit = 'plain']) => {
    if (value === undefined || value === 0) return [];
    const factor = unit === 'damage' ? damageScale(source, buffs) : unit === 'cooldown' ? buffs.values.cooldown : 1;
    const show = (number: number): string => {
      if (unit === 'percent') return `${round(number * 100, 1)}%`;
      if (unit === 'angle') return `${Math.round((number * 180) / Math.PI)}°`;
      if (unit === 'cooldown' || unit === 'seconds') return `${round(number, 2)}s`;
      return String(round(number, unit === 'damage' ? 1 : 2));
    };
    const base = show(value);
    const now = show(value * factor);
    return [{ label: strings.skillColumns[id], base, now: now === base ? undefined : now }];
  });
}

/** Các trường của một cấp kỹ năng thường, theo thứ tự hiện. */
const LEVEL_FIELDS: readonly (readonly [NumberId, Unit])[] = [
  ['damage', 'damage'], ['cooldown', 'cooldown'], ['count', 'plain'], ['radius', 'plain'], ['pierce', 'plain'], ['chain', 'plain'], ['echoes', 'plain'],
  ['rings', 'plain'], ['width', 'plain'], ['burn', 'damage'], ['collapse', 'damage'], ['link', 'plain'], ['bind', 'seconds'], ['burst', 'plain'], ['spread', 'angle'], ['sweep', 'angle'],
];
/** Các trường chung của cả kỹ năng, không đổi theo cấp. */
const SHARED_FIELDS: readonly (readonly [NumberId, Unit])[] = [
  ['range', 'plain'], ['speed', 'plain'], ['knockback', 'plain'], ['hitInterval', 'seconds'], ['chainRange', 'plain'], ['burnTime', 'seconds'], ['burnInterval', 'seconds'],
  ['limit', 'plain'], ['life', 'seconds'], ['armTime', 'seconds'],
];

/** @param level cấp đang có trong ván; 0 (chưa học) thì ghi số của cấp 1, trên cấp cuối thì ghi dạng tối thượng. */
export function skillNumbers(id: SkillId, level: number, buffs: Buffs, strings: Strings): SkillNumber[] {
  const skill = SKILLS[id];
  const stats = (level > skill.levels.length ? skill.ultimate.stats : skill.levels[Math.max(0, level - 1)]) as object as Partial<Record<NumberId, number>>;
  const shared = skill as object as Partial<Record<NumberId, number>>;
  // Góc toả chỉ có nghĩa khi ra từ hai thứ trở lên.
  const fields = LEVEL_FIELDS.filter(([field]) => field !== 'spread' || (stats.count ?? 0) > 1);
  return toNumbers(
    [...fields.map(([field, unit]): Entry => [field, stats[field], unit]), ...SHARED_FIELDS.map(([field, unit]): Entry => [field, shared[field], unit])],
    id, buffs, strings,
  );
}

const { fireSnake, iceSpikes, vines, mountainSeal, soulSeal } = SPELLS;
const { minion, boss } = FREEZE_SPELL.effects;
const { orbit, pierce, blast } = DRAGON_PALM;

function specialEntries(id: SpecialSkillId, preset: PresetId): readonly Entry[] {
  switch (id) {
    case 'slam': {
      const { damage, radius, cooldown } = CHARACTER_PRESETS[preset].weapon.slam;
      return [['damage', damage, 'damage'], ['cooldown', cooldown, 'cooldown'], ['radius', radius]];
    }
    case 'sword':
      return [['damage', SWORD_STRIKE.damage, 'damage'], ['cooldown', SWORD_STRIKE.cooldown, 'cooldown'], ['range', SWORD_STRIKE.distance], ['radius', SWORD_STRIKE.radius], ['speed', SWORD_STRIKE.speed], ['knockback', SWORD_STRIKE.knockback]];
    case 'dragon':
      return [
        ['orbitDamage', orbit.damage, 'damage'], ['pierceDamage', pierce.damage, 'damage'], ['blastDamage', blast.damage, 'damage'], ['cooldown', DRAGON_PALM.cooldown, 'cooldown'],
        ['orbitRadius', orbit.radius], ['pierceRadius', pierce.radius], ['blastRadius', blast.radius], ['range', DRAGON_PALM.distance], ['knockback', blast.knockback],
      ];
    case 'bagua':
      return [['damage', BAGUA_STRIKE.blast.damage, 'damage'], ['cooldown', BAGUA_STRIKE.cooldown, 'cooldown'], ['radius', BAGUA_STRIKE.blast.radius], ['knockback', BAGUA_STRIKE.blast.knockback], ['invulnerable', BAGUA_STRIKE.invulnerable, 'seconds']];
    case 'freeze':
      return [
        ['cooldown', FREEZE_SPELL.cooldown, 'cooldown'], ['holdMinion', minion.seconds, 'seconds'], ['bonusMinion', minion.damageRatio, 'percent'],
        ['holdBoss', boss.seconds, 'seconds'], ['bonusBoss', boss.damageRatio, 'percent'],
      ];
    case 'rain':
      return [
        ['cooldown', RAIN_SPELL.cooldown, 'cooldown'], ['duration', RAIN_SPELL.duration, 'seconds'], ['moveBonus', RAIN_SPELL.moveSpeed - 1, 'percent'],
        ['slow', 1 - RAIN_SPELL.enemyPace.minion, 'percent'], ['damageTaken', RAIN_SPELL.damageTaken - 1, 'percent'],
      ];
    case 'fireSnake':
      return [['damage', fireSnake.damage, 'damage'], ['pulses', fireSnake.pulses], ['cooldown', fireSnake.cooldown, 'cooldown'], ['range', fireSnake.reach], ['angle', fireSnake.halfAngle * 2, 'angle'], ['knockback', fireSnake.knockback], ['guard', fireSnake.guard, 'percent']];
    case 'iceSpikes':
      return [['damage', iceSpikes.damage, 'damage'], ['pulses', iceSpikes.pulses], ['cooldown', iceSpikes.cooldown, 'cooldown'], ['radius', iceSpikes.radius]];
    case 'vines':
      return [['damage', vines.damage, 'damage'], ['pulses', vines.pulses], ['cooldown', vines.cooldown, 'cooldown'], ['range', vines.range], ['radius', vines.radius], ['root', vines.root, 'seconds']];
    case 'mountainSeal':
      return [['damage', mountainSeal.damage, 'damage'], ['cooldown', mountainSeal.cooldown, 'cooldown'], ['range', mountainSeal.range], ['radius', mountainSeal.radius], ['delay', mountainSeal.delay, 'seconds'], ['knockback', mountainSeal.knockback]];
    case 'soulSeal':
      return [
        ['damage', soulSeal.damage, 'damage'], ['pulses', soulSeal.pulses], ['blastDamage', soulSeal.blast.damage, 'damage'], ['cooldown', soulSeal.cooldown, 'cooldown'],
        ['range', soulSeal.range], ['radius', soulSeal.radius], ['blastRadius', soulSeal.blast.radius], ['harvest', soulSeal.harvest.bonus, 'percent'], ['harvestMax', soulSeal.harvest.max],
      ];
  }
}

export const specialNumbers = (id: SpecialSkillId, buffs: Buffs, strings: Strings): SkillNumber[] =>
  toNumbers(specialEntries(id, buffs.preset), id, buffs, strings);

/** @param rank cấp của trận (`fiveRank`), @param total tổng cấp kỹ năng thường đang có */
export const fiveNumbers = (rank: number, total: number, buffs: Buffs, strings: Strings): SkillNumber[] =>
  toNumbers([
    ['damage', FIVE_FORMATION.damage + FIVE_FORMATION.perLevel * total, 'damage'], ['interval', fiveInterval(rank), 'seconds'],
    ['radius', FIVE_FORMATION.radius], ['knockback', FIVE_FORMATION.knockback],
  ], 'nguHanh', buffs, strings);

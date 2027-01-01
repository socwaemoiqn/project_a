/**
 * @file Kích hoạt ngũ hành: khi các kỹ năng thường đang học có đủ Kim, Mộc, Thủy, Hỏa, Thổ thì có Ngũ Hành Đại Trận tự tung và Bất Khuất Quyền thành Ngũ Hành Quyền.
 * Có luật xét đủ hệ và số liệu. `FiveElementsSystem` chạy trận, `PlayerActions` đổi cú đấm Q, HUD và bảng chọn dùng để báo còn thiếu hệ nào.
 */
import { ELEMENT_OF, type DamageElement } from './elements';
import type { SpriteEffectId } from './spriteEffects';
import { SKILL_IDS, type SkillId } from './skills';

/** Theo vòng tương sinh. Cũng là thứ tự các cánh trận nổ, và thứ tự cú đấm để lại hiệu ứng. */
export const FIVE_ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'] as const satisfies readonly DamageElement[];
export type PhaseElement = (typeof FIVE_ELEMENTS)[number];

export const FIVE_ELEMENT_COLORS: Readonly<Record<PhaseElement, number>> = {
  wood: 0x8fe35a, fire: 0xff9350, earth: 0xe0ab6b, metal: 0xdfe6f0, water: 0x82ccff,
};

/** Ảnh vẽ sẵn cho cú nổ từng hệ. Ảnh chưa tải được thì cánh đó dùng vòng sóng và tia lửa. */
export const FIVE_BLASTS: Readonly<Record<PhaseElement, { blast: SpriteEffectId; scar: SpriteEffectId }>> = {
  wood: { blast: 'woodBlast', scar: 'woodScar' },
  fire: { blast: 'fireBlast', scar: 'fireScar' },
  earth: { blast: 'earthBlast', scar: 'earthScar' },
  metal: { blast: 'metalBlast', scar: 'metalScar' },
  water: { blast: 'waterBlast', scar: 'waterScar' },
};

/** Tên tiếng trong `AudioSFX`. */
export const FIVE_SOUNDS: { readonly wood: 'lotus'; readonly fire: 'fireball'; readonly earth: 'quake'; readonly metal: 'swordQi'; readonly water: 'freezeBurst' } = {
  wood: 'lotus', fire: 'fireball', earth: 'quake', metal: 'swordQi', water: 'freezeBurst',
};

/** Trận đồ trên sàn: năm vòng ở năm cánh và đường nối theo vòng tương sinh. Độ đậm lúc chờ, lúc cánh nổ, và giây mờ dần. */
export const FIVE_SEAL = { dim: 0.28, lit: 0.95, fade: 0.9, ring: 0.14, line: 0.12 } as const;

export const FIVE_FORMATION = {
  /** Trận đầu tiên sau lúc kích hoạt chừng này giây. */
  firstDelay: 1.2,
  /** Giữa hai lần bày trận, giây, theo cấp của trận (`fiveRank`) từ 1 tới tối thượng. */
  intervals: [6, 5, 4, 3, 2, 2],
  /** Hai cánh liền nhau nổ cách nhau chừng này giây. */
  petalGap: 0.18,
  /** Từ chỗ nhân vật đứng tới tâm mỗi cánh, và bán kính mỗi cánh, đơn vị world. */
  distance: 3.64,
  radius: 3.25,
  /** Sát thương mỗi cánh: `damage` cộng `perLevel` cho mỗi cấp kỹ năng thường đang có. */
  damage: 15.12,
  perLevel: 2.16,
  knockback: 3,
} as const;

/** Ngũ Hành Quyền: bán kính bằng Bất Khuất Quyền nhân số này. */
export const FIVE_FIST_REACH = 1.5;

/** Những hệ ngũ hành mà các kỹ năng này chưa có. */
export function missingElements(skills: readonly SkillId[]): PhaseElement[] {
  return FIVE_ELEMENTS.filter((element) => !skills.some((id) => ELEMENT_OF[id] === element));
}

/** Cấp của trận: hệ thấp nhất trong năm hệ, mỗi hệ tính kỹ năng cao cấp nhất. 0 là chưa đủ năm hệ. Gọi theo frame nên không tạo mảng. */
export function fiveRank(levels: Readonly<Record<SkillId, number>>): number {
  let rank = Infinity;
  for (const element of FIVE_ELEMENTS) {
    let best = 0;
    for (const id of SKILL_IDS) {
      if (ELEMENT_OF[id] === element && levels[id] > best) best = levels[id];
    }
    if (best < rank) rank = best;
  }
  return rank;
}

/** Giây giữa hai lần bày trận ở cấp này. */
export const fiveInterval = (rank: number): number => {
  const { intervals } = FIVE_FORMATION;
  return intervals[Math.min(intervals.length, Math.max(1, rank)) - 1];
};

/** Kỹ năng đang học, từ bảng cấp. */
export const learnedSkills = (levels: Readonly<Record<SkillId, number>>): SkillId[] => SKILL_IDS.filter((id) => levels[id] > 0);

export function hasFiveElements(levels: Readonly<Record<SkillId, number>>): boolean {
  return FIVE_ELEMENTS.every((element) => SKILL_IDS.some((id) => levels[id] > 0 && ELEMENT_OF[id] === element));
}

/**
 * @file Hệ sát thương: có những hệ nào, kỹ năng nào thuộc hệ nào, hệ nào khắc hệ nào, và hệ nào miễn nhiễm chính nó. Nguồn không mang hệ nào là hệ Vô.
 * `CombatSystem` đọc khi gây sát thương. Quái thuộc hệ nào thì ghi `elements` trong enemies.json. Hiệu ứng mỗi hệ để lại ở afflictions.ts.
 */
import type { EnemyRank } from './difficulty';
import type { DamageSource, SpecialSkillId } from './skills';

/** Năm hệ khắc nhau, rồi ba hệ đặc biệt nằm ngoài vòng. */
export const DAMAGE_ELEMENTS = ['metal', 'wood', 'water', 'fire', 'earth', 'lightning', 'light', 'dark'] as const;
export type DamageElement = (typeof DAMAGE_ELEMENTS)[number];

/** Thứ mang hệ được: mọi nguồn sát thương, và cả chiêu không gây sát thương như Hoán Vũ. */
export type ElementSource = DamageSource | SpecialSkillId;

/** Không có trong này là hệ Vô: không khắc, không bị khắc, và luôn gây sát thương được. */
export const ELEMENT_OF: Readonly<Partial<Record<ElementSource, DamageElement>>> = {
  ngu_kiem: 'metal', kiem_tran: 'metal', sword: 'metal', bagua: 'metal',
  thanh_lien: 'wood', luyen_hon: 'wood', vines: 'wood',
  tich_diet_chi: 'water', freeze: 'water', rain: 'water', iceSpikes: 'water',
  hoa_cau: 'fire', phong_luan: 'fire', fireSnake: 'fire',
  dia_liet: 'earth', pha_diet_cam: 'earth', mountainSeal: 'earth',
  thien_loi: 'lightning', dragon: 'lightning',
  soulSeal: 'dark',
  // Thẻ Cơ Duyên. Thẻ không ghi ở đây là hệ Vô.
  loi_bo: 'lightning', loi_dan: 'lightning', kiem_khi: 'metal', tan_hon: 'dark', van_kiem: 'metal',
};

/** Hệ này khắc hệ nào. */
export const COUNTERS: Readonly<Partial<Record<DamageElement, DamageElement>>> = {
  metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal',
};

/** Đòn khắc mục tiêu, bị mục tiêu khắc, hoặc không liên quan. */
export type Counter = 'strong' | 'weak' | 'none';

/** Nhân với sát thương của đòn. */
export const COUNTER_DAMAGE: Readonly<Record<Counter, number>> = { strong: 1.25, weak: 0.85, none: 1 };

/** Con có nhiều hệ thì chỉ cần một hệ bị khắc là đủ. */
export function counterOf(element: DamageElement, foe: readonly DamageElement[]): Counter {
  const beaten = COUNTERS[element];
  if (beaten && foe.includes(beaten)) return 'strong';
  return foe.some((other) => COUNTERS[other] === element) ? 'weak' : 'none';
}

/** Các hệ khắc được con này. */
export const weaknessesOf = (foe: readonly DamageElement[]): DamageElement[] =>
  DAMAGE_ELEMENTS.filter((element) => counterOf(element, foe) === 'strong');

/** Con thuộc các hệ này không nhận sát thương cùng hệ. */
const SELF_IMMUNE: readonly DamageElement[] = ['lightning', 'light', 'dark'];

/** Chỉ boss và tinh anh mới miễn nhiễm: quái thường ra rất đông, miễn nhiễm thì cả một kỹ năng thành vô dụng. */
export const isImmuneTo = (element: DamageElement, { rank, elements }: { rank: EnemyRank; elements: readonly DamageElement[] }): boolean =>
  (rank === 'boss' || rank === 'champion') && SELF_IMMUNE.includes(element) && elements.includes(element);

/** Người chơi có chiêu nào thuộc hệ này chưa. Chưa có thì không cần báo miễn nhiễm. */
export const isUsedByPlayer = (element: DamageElement): boolean => Object.values(ELEMENT_OF).includes(element);

/**
 * @file Hệ sát thương: có những hệ nào, và nguồn sát thương nào thuộc hệ nào. Hiện chỉ có lôi hệ, để boss miễn nhiễm được với nó.
 * `CombatSystem` đọc khi gây sát thương, quái khai báo `immunities` trong enemies.json. Thêm hệ mới thì thêm ở đây.
 */
import type { DamageSource } from './skills';

export const DAMAGE_ELEMENTS = ['lightning'] as const;
export type DamageElement = (typeof DAMAGE_ELEMENTS)[number];

/** Nguồn không có trong này thì chưa mang hệ nào. */
export const ELEMENT_OF: Readonly<Partial<Record<DamageSource, DamageElement>>> = { thien_loi: 'lightning' };

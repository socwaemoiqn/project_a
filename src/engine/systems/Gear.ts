/**
 * @file Luật trang bị: bốc một món lúc quái rơi, gộp chỉ số đồ đang mặc, và các giao dịch nhận đồ, mặc, tháo, khoá, bán một hoặc nhiều món, đổi món khi túi đầy.
 * Chỉ có hàm thuần. `RunFlow` gọi, mọi thay đổi đồ và Linh Thạch đi qua `SaveStore.transact`. Số liệu ở src/data/gear.ts.
 */
import {
  canWear, GEAR_AUTO_GRADES, GEAR_BAG_SIZE, GEAR_DROP, GEAR_FUSE, GEAR_REALM, gearCap, linePointsOf, slotStats, SET_REALM, GEAR_SETS, GEAR_GRADES, GEAR_IDS, GEAR_PRICE, GEAR_SLOTS, SET_BONUS, lineValue, setOf, slotOf,
  type GearBag, type GearGrade, type GearId, type GearItem, type GearLine, type GearSetId, type GearSlot, type SetTiers,
} from '../../data/gear';
import { activationsOf, enhanceScale } from '../../data/enhance';
import type { ActiveModifier, StatId } from '../../data/stats';
import type { StageTier } from '../../data/tiers';
import type { Deal } from '../core/deal';

export type GearDrop = Omit<GearItem, 'uid'>;

const EARTH = GEAR_GRADES.indexOf('earth');

function rollGrade(tier: StageTier, roll: number): number {
  const odds = GEAR_DROP.odds[tier];
  let left = roll * 100;
  for (let i = 0; i < odds.length; i++) {
    left -= odds[i];
    if (left < 0) return i;
  }
  return 0;
}

/** Số món rơi: `chances[i]` là khả năng ra `i + 1` món. */
export function rollDropCount(chances: readonly number[], roll: number): number {
  let left = roll;
  for (let i = 0; i < chances.length; i++) {
    left -= chances[i];
    if (left < 0) return i + 1;
  }
  return chances.length;
}

export function createGear(id: GearId, grade: GearGrade, random: () => number, realm: number = SET_REALM[setOf(id)]): GearDrop {
  const [main, ...rest] = slotStats(slotOf(id), realm);
  let total = 0;
  const roll = (stat: StatId, of: GearGrade): GearLine => {
    const [min, max] = linePointsOf(of, realm);
    const share = random();
    total += share;
    return [stat, Math.min(max, min + Math.floor(share * (max - min + 1))), of];
  };
  const lines = [roll(main, grade)];
  for (const of of GEAR_GRADES.slice(0, GEAR_GRADES.indexOf(grade) + 1)) {
    const [stat] = rest.splice(Math.min(rest.length - 1, Math.floor(random() * rest.length)), 1);
    lines.push(roll(stat, of));
  }
  const price = Math.round(GEAR_PRICE[grade] * GEAR_REALM[realm].price * (0.85 + 0.15 * (total / lines.length)));
  return { id, set: setOf(id), grade, realm, level: 0, spent: 0, spentHigh: 0, price, lines, locked: false };
}

/**
 * Bốc một món. Món chưa có trong túi được ưu tiên.
 * @param owned mã các món đang có, kể cả những món vừa rơi trong ván
 * @param pity số boss Khó, Hiểm liên tiếp chưa ra Địa; `isBoss` mới được hưởng và mới tính
 * @returns món rơi và số `pity` mới
 */
export function rollGear(tier: StageTier, owned: ReadonlySet<GearId>, pity: number, isBoss: boolean, random: () => number, realm = 1): { drop: GearDrop; pity: number } {
  const counts = isBoss && tier !== 'normal';
  let grade = rollGrade(tier, random());
  if (counts && pity >= GEAR_DROP.pityAfter) grade = Math.max(grade, EARTH);
  const ofRealm = GEAR_IDS.filter((id) => SET_REALM[setOf(id)] === realm);
  const missing = ofRealm.filter((id) => !owned.has(id));
  const pool = missing.length > 0 ? missing : ofRealm;
  const id = pool[Math.floor(random() * pool.length)];
  return { drop: createGear(id, GEAR_GRADES[grade], random, realm), pity: !counts ? pity : grade >= EARTH ? 0 : pity + 1 };
}

export const equippedItems = (bag: GearBag): GearItem[] =>
  GEAR_SLOTS.flatMap((slot) => bag.items.filter((item) => item.uid === bag.equipped[slot]));

export function setTiers(bag: GearBag): SetTiers {
  const worn = equippedItems(bag);
  const tier = (set: GearSetId): 0 | 2 | 4 => {
    const count = worn.filter((item) => item.set === set).length;
    return count >= SET_BONUS.pieces[1] ? 4 : count >= SET_BONUS.pieces[0] ? 2 : 0;
  };
  return Object.fromEntries(GEAR_SETS.map((set) => [set, tier(set)])) as SetTiers;
}

/** Chỉ số do mốc 2 món của các bộ đang đạt cộng thêm. */
export function setStats(tiers: SetTiers): Map<StatId, number> {
  const stats = new Map<StatId, number>();
  for (const set of GEAR_SETS) {
    if (tiers[set] < 2) continue;
    for (const [stat, add] of Object.entries(SET_BONUS[set].stats) as [StatId, number][]) stats.set(stat, (stats.get(stat) ?? 0) + add);
  }
  return stats;
}

/** Chỉ số của đồ đang mặc (chưa cắt trần), theo điểm và theo phần cộng thêm. */
export function gearTotals(bag: GearBag): Map<StatId, { points: number; value: number }> {
  const totals = new Map<StatId, { points: number; value: number }>();
  for (const item of equippedItems(bag)) {
    for (const line of item.lines) {
      const total = totals.get(line[0]) ?? { points: 0, value: 0 };
      totals.set(line[0], { points: total.points + line[1], value: total.value + lineValue(line) * enhanceScale(item.level) });
    }
  }
  return totals;
}

/** Phần cộng ngoài trần của món: mốc bộ và dòng kích hoạt của các món đang mặc. */
export function bonusStats(bag: GearBag): Map<StatId, number> {
  const stats = setStats(setTiers(bag));
  for (const item of equippedItems(bag)) {
    for (const { stat, value, isOn } of activationsOf(slotOf(item.id), item.realm, item.level)) {
      if (isOn) stats.set(stat, (stats.get(stat) ?? 0) + value);
    }
  }
  return stats;
}

/** Chỉ số của đồ đang mặc (tối đa `GEAR_CAPS`) và phần cộng ngoài trần (`bonusStats`), thành nguồn `gear` của `StatSheet`. Mỗi chỉ số gộp một dòng, để bảng nguồn chỉ ghi "Trang bị" một lần. */
export function gearModifiers(bag: GearBag): ActiveModifier[] {
  const totals = new Map<StatId, number>();
  for (const [stat, { value }] of gearTotals(bag)) totals.set(stat, Math.min(gearCap(stat, equippedItems(bag)), value));
  for (const [stat, add] of bonusStats(bag)) totals.set(stat, (totals.get(stat) ?? 0) + add);
  return [...totals].map(([stat, value]) => ({ stat, add: stat === 'cooldown' ? -value : value, from: 'gear' as const }));
}

const isEquipped = (bag: GearBag, uid: number): boolean => Object.values(bag.equipped).includes(uid);

/** Cất các món vừa rơi vào túi; món không vừa thì để ở `overflow`. */
export function lootDeal(drops: readonly GearDrop[], pity: number): Deal {
  return {
    apply: (draft) => {
      const bag = draft.gear;
      let { nextUid } = bag;
      const items = [...bag.items];
      const overflow = [...bag.overflow];
      for (const drop of drops) (items.length < GEAR_BAG_SIZE ? items : overflow).push({ ...drop, uid: nextUid++ });
      draft.gear = { ...bag, items, overflow, nextUid, pity };
    },
  };
}

/** Món bậc Trúc Cơ chỉ mặc được khi đã đột phá. */
export function equipDeal(uid: number): Deal {
  return {
    check: (save) => save.gear.items.some((item) => item.uid === uid && canWear(item.realm, save.foundation !== null)),
    apply: (draft) => {
      const item = draft.gear.items.find((each) => each.uid === uid)!;
      draft.gear = { ...draft.gear, equipped: { ...draft.gear.equipped, [slotOf(item.id)]: uid } };
    },
  };
}

export function unequipDeal(slot: GearSlot): Deal {
  return {
    apply: (draft) => {
      const equipped = { ...draft.gear.equipped };
      delete equipped[slot];
      draft.gear = { ...draft.gear, equipped };
    },
  };
}

export function lockDeal(uid: number): Deal {
  return {
    apply: (draft) => {
      draft.gear = { ...draft.gear, items: draft.gear.items.map((item) => (item.uid === uid ? { ...item, locked: !item.locked } : item)) };
    },
  };
}

/** Món bán được: không đang mặc, không khoá, chưa cường hoá (phải tách Huyền Tinh trước). */
export const isSellable = (bag: GearBag, item: GearItem): boolean => !isEquipped(bag, item.uid) && !item.locked && item.level === 0;

/** Bán một lượt nhiều món trong túi. Chỉ cần một món không bán được là không bán món nào. */
export function sellManyDeal(bag: GearBag, uids: readonly number[]): Deal {
  const ids = new Set(uids);
  const sold = bag.items.filter((item) => ids.has(item.uid));
  return {
    gain: { stones: sold.reduce((total, item) => total + item.price, 0) },
    check: ({ gear }) => ids.size > 0 && sold.length === ids.size
      && sold.every((item) => gear.items.some((each) => each.uid === item.uid && each.price === item.price && isSellable(gear, each))),
    apply: (draft) => {
      draft.gear = { ...draft.gear, items: draft.gear.items.filter((item) => !ids.has(item.uid)) };
    },
  };
}

export const sellDeal = (bag: GearBag, uid: number): Deal => sellManyDeal(bag, [uid]);

/** Túi đầy: bán món `sell` trong túi để lấy món `take` đang chờ. */
export function swapDeal(bag: GearBag, take: number, sell: number): Deal {
  const deal = sellDeal(bag, sell);
  return {
    gain: deal.gain,
    check: (save) => deal.check!(save) && save.gear.overflow.some((item) => item.uid === take),
    apply: (draft) => {
      deal.apply!(draft);
      const item = draft.gear.overflow.find((each) => each.uid === take)!;
      draft.gear = { ...draft.gear, items: [...draft.gear.items, item], overflow: draft.gear.overflow.filter((each) => each !== item) };
    },
  };
}

/**
 * Nguyên liệu để ghép kèm món `uid`: cùng ô cùng phẩm, không đang mặc, không khoá. Ưu tiên cùng bộ rồi món rẻ.
 * @returns đủ `GEAR_FUSE.count` mã, `uid` đứng đầu; thiếu thì trả những mã đang có. Rỗng nếu chính món đó không ghép được.
 */
export function fuseMaterials(bag: GearBag, uid: number): number[] {
  const base = bag.items.find((item) => item.uid === uid);
  if (!base || base.level > 0 || base.locked || isEquipped(bag, uid) || GEAR_FUSE.cost[base.grade] === undefined) return [];
  const others = bag.items
    .filter((item) => item.uid !== uid && item.level === 0 && !item.locked && !isEquipped(bag, item.uid) && item.grade === base.grade && item.realm === base.realm && slotOf(item.id) === slotOf(base.id))
    .sort((a, b) => Number(b.set === base.set) - Number(a.set === base.set) || a.price - b.price);
  return [uid, ...others.slice(0, GEAR_FUSE.count - 1).map((item) => item.uid)];
}

/** Ghép ba món thành một món phẩm cao hơn, dòng bốc lại. Cùng bộ thì giữ bộ, khác bộ thì bốc theo một trong ba. */
export function gearFuseDeal(bag: GearBag, uids: readonly number[], random: () => number): Deal {
  const used = bag.items.filter((item) => uids.includes(item.uid));
  const [first] = used;
  const cost = first && GEAR_FUSE.cost[first.grade];
  const isValid = used.length === GEAR_FUSE.count && cost !== undefined
    && used.every((item) => item.level === 0 && !item.locked && !isEquipped(bag, item.uid) && item.grade === first.grade && item.realm === first.realm && slotOf(item.id) === slotOf(first.id));
  if (!isValid) return { check: () => false };
  const set = used[Math.floor(random() * used.length)].set;
  const made = createGear(`${set}_${slotOf(first.id)}`, GEAR_GRADES[GEAR_GRADES.indexOf(first.grade) + 1], random, first.realm);
  return {
    cost: { stones: cost },
    check: ({ gear }) => uids.every((uid) => !isEquipped(gear, uid) && gear.items.some((item) => item.uid === uid && !item.locked)),
    apply: (draft) => {
      const { nextUid, items } = draft.gear;
      draft.gear = { ...draft.gear, items: [...items.filter((item) => !uids.includes(item.uid)), { ...made, uid: nextUid }], nextUid: nextUid + 1 };
    },
  };
}

/** Đưa một món đang chờ vào túi khi đã có chỗ. */
export function claimDeal(uid: number): Deal {
  return {
    check: ({ gear }) => gear.items.length < GEAR_BAG_SIZE && gear.overflow.some((item) => item.uid === uid),
    apply: (draft) => {
      const item = draft.gear.overflow.find((each) => each.uid === uid)!;
      draft.gear = { ...draft.gear, items: [...draft.gear.items, item], overflow: draft.gear.overflow.filter((each) => each !== item) };
    },
  };
}

/** Bộ ba kế tiếp để tự ghép khi túi đầy: phẩm thấp trước, món rẻ trước, và đủ `stones` để trả. Null là không ghép được. */
export function autoFuseUids(bag: GearBag, stones: number): number[] | null {
  for (const grade of GEAR_AUTO_GRADES) {
    if ((GEAR_FUSE.cost[grade] ?? Infinity) > stones) continue;
    const cheapest = bag.items.filter((item) => item.grade === grade).sort((a, b) => a.price - b.price);
    for (const item of cheapest) {
      const uids = fuseMaterials(bag, item.uid);
      if (uids.length === GEAR_FUSE.count) return uids;
    }
  }
  return null;
}

/** Bán những món Phàm, Linh còn đang chờ; món Địa, Thiên ở lại chờ chỗ. */
export function flushDeal(bag: GearBag): Deal {
  const sold = new Set(bag.overflow.filter((item) => item.level === 0 && GEAR_AUTO_GRADES.includes(item.grade)).map((item) => item.uid));
  return {
    gain: { stones: bag.overflow.reduce((total, item) => total + (sold.has(item.uid) ? item.price : 0), 0) },
    check: ({ gear }) => [...sold].every((uid) => gear.overflow.some((item) => item.uid === uid)),
    apply: (draft) => {
      draft.gear = { ...draft.gear, overflow: draft.gear.overflow.filter((item) => !sold.has(item.uid)) };
    },
  };
}

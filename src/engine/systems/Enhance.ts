/**
 * @file Luật Huyền Tinh và cường hoá: tỉ lệ, đập, ghép viên, chuyển cấp sang món khác, tách lấy lại Huyền Tinh, và bốc Huyền Tinh rơi.
 * Chỉ có hàm thuần, trả về `Deal` để mọi thay đổi đi qua `SaveStore.transact`. `RunFlow` gọi, màn Chế tạo dùng các hàm tính để hiện trước.
 * Số liệu ở src/data/enhance.ts.
 */
import {
  CRYSTAL_DROP, CRYSTAL_FUSE, CRYSTAL_LEVELS, CRYSTAL_REALMS, CRYSTAL_SHOP, ENHANCE, ENHANCE_MAX, crystalPoints, needOf, noCrystals, rateOf, totalNeed, type CrystalBag,
} from '../../data/enhance';
import { slotOf, type GearBag, type GearItem } from '../../data/gear';
import type { StageTier } from '../../data/tiers';
import type { Deal } from '../core/deal';

export const pointsIn = (bet: CrystalBag): number =>
  bet.reduce((total, row) => total + row.reduce((sum, count, index) => sum + count * crystalPoints(index + 1), 0), 0);

/** Đổi điểm ra Huyền Tinh, viên lớn trước. */
export function toCrystals(points: number): number[] {
  const row = Array.from({ length: CRYSTAL_LEVELS }, () => 0);
  let left = Math.floor(points);
  for (let level = CRYSTAL_LEVELS; level >= 1; level--) {
    row[level - 1] = Math.floor(left / crystalPoints(level));
    left -= row[level - 1] * crystalPoints(level);
  }
  return row;
}

export interface EnhanceQuote {
  level: number;
  need: number;
  points: number;
  /** Tỉ lệ thành công, 0 tới 1. */
  rate: number;
  /** Phần Linh Thạch và Huyền Tinh được hoàn nếu thất bại. */
  refund: number;
  fee: number;
  /** Đủ mức tối thiểu để đập. */
  isEnough: boolean;
}

/** Tỉ lệ và phí để đập món lên cấp kế với số Huyền Tinh đã bỏ vào; null khi món đã tối đa. */
export function quoteEnhance(item: GearItem, bet: CrystalBag): EnhanceQuote | null {
  if (item.level >= ENHANCE_MAX) return null;
  const level = item.level + 1;
  const need = needOf(level, item.realm);
  const points = pointsIn(bet);
  const { rate, refund } = rateOf(points / need);
  return { level, need, points, rate, refund, fee: ENHANCE.fee * level, isEnough: rate >= ENHANCE.minRate - 1e-9 };
}

/**
 * Bỏ thêm viên vào lò cho tới khi đủ `target` điểm mà dư ít nhất: lấy viên lớn trước, còn thiếu thì thêm viên nhỏ nhất đủ bù,
 * rồi bỏ bớt viên vừa thêm mà không còn cần. Viên bậc thấp (nếu dùng được) đi trước. Không đủ thì bỏ hết những gì có.
 */
export function fillBet(owned: CrystalBag, bet: CrystalBag, itemRealm: number, target: number): number[][] {
  const next = bet.map((row) => [...row]);
  const realms = CRYSTAL_REALMS.filter((realm) => realm >= itemRealm);
  const levels = Array.from({ length: CRYSTAL_LEVELS }, (_, index) => index + 1);
  let rest = target - pointsIn(next);
  for (const level of [...levels].reverse()) {
    for (const realm of realms) {
      const take = Math.max(0, Math.min(owned[realm - 1][level - 1] - next[realm - 1][level - 1], Math.floor(rest / crystalPoints(level))));
      next[realm - 1][level - 1] += take;
      rest -= take * crystalPoints(level);
    }
  }
  if (rest > 0) {
    const cover = levels.flatMap((level) => realms.map((realm) => ({ realm, level })))
      .find(({ realm, level }) => crystalPoints(level) >= rest && owned[realm - 1][level - 1] > next[realm - 1][level - 1]);
    if (cover) {
      next[cover.realm - 1][cover.level - 1]++;
      rest -= crystalPoints(cover.level);
    }
  }
  for (const level of [...levels].reverse()) {
    for (const realm of realms) {
      while (next[realm - 1][level - 1] > bet[realm - 1][level - 1] && rest + crystalPoints(level) <= 0) {
        next[realm - 1][level - 1]--;
        rest += crystalPoints(level);
      }
    }
  }
  return next;
}

const replaceItem = (bag: GearBag, uid: number, change: (item: GearItem) => GearItem): GearBag =>
  ({ ...bag, items: bag.items.map((item) => (item.uid === uid ? change(item) : item)) });

/** Huyền Tinh đặt vào lò phải có trong túi và đúng bậc: viên thấp bậc hơn món thì không dùng được. */
const canPay = (owned: CrystalBag, bet: CrystalBag, itemRealm: number): boolean => CRYSTAL_REALMS.every((realm) =>
  (bet[realm - 1] ?? []).every((count, index) => count >= 0 && count <= owned[realm - 1][index] && (count === 0 || realm >= itemRealm)));

const addCrystals = (bag: CrystalBag, realm: number, row: readonly number[], sign = 1): CrystalBag =>
  bag.map((each, at) => (at === realm - 1 ? each.map((count, index) => count + sign * row[index]) : each));

/**
 * Đập một lần. `roll` trong [0, 1). Thành công thì tiêu hết viên đã bỏ (điểm vượt mức cần bị mất, không tính khi tách); thất bại giữ nguyên cấp, hoàn Huyền Tinh
 * (đổi lại viên lớn nhất có thể) và Linh Thạch theo bậc tỉ lệ (`rateOf`).
 */
export function enhanceDeal(bag: GearBag, uid: number, bet: CrystalBag, roll: number): { deal: Deal; isSuccess: boolean; refund: number } {
  const item = bag.items.find((each) => each.uid === uid);
  const quote = item && quoteEnhance(item, bet);
  if (!item || !quote || !quote.isEnough) return { deal: { check: () => false }, isSuccess: false, refund: 0 };
  const isSuccess = roll < quote.rate;
  return {
    isSuccess,
    refund: quote.refund,
    deal: {
      cost: { stones: isSuccess ? quote.fee : quote.fee - Math.floor(quote.fee * quote.refund) },
      // Phải đủ cả phí, kể cả khi thất bại chỉ mất một phần.
      check: (save) => save.stones >= quote.fee && canPay(save.crystals, bet, item.realm)
        && save.gear.items.some((each) => each.uid === uid && each.level === item.level),
      apply: (draft) => {
        for (const realm of CRYSTAL_REALMS) {
          const row = bet[realm - 1];
          draft.crystals = addCrystals(draft.crystals, realm, row, -1);
          if (!isSuccess) draft.crystals = addCrystals(draft.crystals, realm, toCrystals(pointsIn([row]) * quote.refund));
        }
        if (isSuccess) {
          // Ghi riêng phần điểm đến từ viên Trúc Cơ, để tách trả đúng bậc đã bỏ vào. Bỏ dư thì tính viên bậc cao trước.
          const used = Math.min(quote.points, quote.need);
          const high = Math.min(used, pointsIn([bet[1]]));
          draft.gear = replaceItem(draft.gear, uid, (each) => ({ ...each, level: quote.level, spent: each.spent + used, spentHigh: each.spentHigh + high }));
        }
      },
    },
  };
}

/** Ghép `times` lần: mỗi lần `CRYSTAL_FUSE` viên cấp `level` thành một viên cấp kế, cùng bậc. */
export function crystalFuseDeal(realm: number, level: number, times = 1): Deal {
  return {
    check: (save) => level >= 1 && level < CRYSTAL_LEVELS && Number.isInteger(times) && times > 0 && (save.crystals[realm - 1]?.[level - 1] ?? 0) >= CRYSTAL_FUSE * times,
    apply: (draft) => {
      const row = noCrystals()[0];
      row[level - 1] = -CRYSTAL_FUSE * times;
      row[level] = times;
      draft.crystals = addCrystals(draft.crystals, realm, row);
    },
  };
}

/** Tách `times` viên cấp `level`, mỗi viên thành `CRYSTAL_FUSE` viên cấp dưới: ngược của ghép, không mất điểm. */
export function crystalSplitDeal(realm: number, level: number, times = 1): Deal {
  return {
    check: (save) => level > 1 && level <= CRYSTAL_LEVELS && Number.isInteger(times) && times > 0 && (save.crystals[realm - 1]?.[level - 1] ?? 0) >= times,
    apply: (draft) => {
      const row = noCrystals()[0];
      row[level - 1] = -times;
      row[level - 2] = CRYSTAL_FUSE * times;
      draft.crystals = addCrystals(draft.crystals, realm, row);
    },
  };
}

/** Cấp mà món nhận được khi chuyển: cùng bậc giữ nguyên, lên một bậc thì còn một nửa. 0 là không chuyển được. */
export function transferLevel(from: GearItem, to: GearItem): number {
  if (from.uid === to.uid || from.level === 0 || to.level > 0 || slotOf(from.id) !== slotOf(to.id) || to.realm < from.realm) return 0;
  return Math.floor(from.level / 2 ** (to.realm - from.realm));
}

export const transferFee = (level: number): number => ENHANCE.transferFee * level;

export function transferDeal(bag: GearBag, fromUid: number, toUid: number): Deal {
  const from = bag.items.find((each) => each.uid === fromUid);
  const to = bag.items.find((each) => each.uid === toUid);
  const level = from && to ? transferLevel(from, to) : 0;
  if (!from || !to || level === 0) return { check: () => false };
  // Sang bậc cao hơn thì phần "đã tiêu" chỉ còn bằng giá của cấp mới, để tách ra không được viên bậc cao nhiều hơn thế.
  const spent = to.realm === from.realm ? from.spent : Math.min(from.spent, totalNeed(level, to.realm));
  const spentHigh = to.realm === from.realm ? from.spentHigh : spent;
  return {
    cost: { stones: transferFee(level) },
    check: ({ gear }) => [from, to].every((item) => gear.items.some((each) => each.uid === item.uid && each.level === item.level)),
    apply: (draft) => {
      const cleared = replaceItem(draft.gear, fromUid, (item) => ({ ...item, level: 0, spent: 0, spentHigh: 0 }));
      draft.gear = replaceItem(cleared, toUid, (item) => ({ ...item, level, spent, spentHigh }));
    },
  };
}

export const extractFee = (level: number): number => ENHANCE.extractFee * level;
/** Huyền Tinh nhận lại khi tách, theo `[bậc - 1][cấp - 1]`: đúng bậc viên đã bỏ vào. Đồ Trúc Cơ chỉ nhận viên Trúc Cơ. */
export function extractYield(item: GearItem): number[][] {
  const high = item.realm >= 2 ? item.spent : item.spentHigh;
  const back = noCrystals();
  back[1] = toCrystals(high * ENHANCE.extractRefund);
  if (item.realm < 2) back[0] = toCrystals((item.spent - high) * ENHANCE.extractRefund);
  return back;
}

export function extractDeal(bag: GearBag, uid: number): Deal {
  const item = bag.items.find((each) => each.uid === uid);
  if (!item || item.level === 0) return { check: () => false };
  return {
    cost: { stones: extractFee(item.level) },
    check: ({ gear }) => gear.items.some((each) => each.uid === uid && each.level === item.level),
    apply: (draft) => {
      const back = extractYield(item);
      for (const realm of CRYSTAL_REALMS) draft.crystals = addCrystals(draft.crystals, realm, back[realm - 1]);
      draft.gear = replaceItem(draft.gear, uid, (each) => ({ ...each, level: 0, spent: 0, spentHigh: 0 }));
    },
  };
}

export const crystalPrice = (): number => CRYSTAL_SHOP.pricePerPoint * crystalPoints(CRYSTAL_SHOP.level);

/** Mua `count` viên ở Thương Các. */
export function crystalBuyDeal(count: number): Deal {
  const row = noCrystals()[0];
  row[CRYSTAL_SHOP.level - 1] = count;
  return {
    cost: { stones: crystalPrice() * count },
    check: (save) => count > 0 && save.foundation !== null,
    apply: (draft) => {
      draft.crystals = addCrystals(draft.crystals, CRYSTAL_SHOP.realm, row);
    },
  };
}

/** Cất Huyền Tinh nhặt được (theo cấp, bậc của đồ rơi ở ải). */
export function crystalLootDeal(row: readonly number[], realm: number): Deal {
  return {
    apply: (draft) => {
      draft.crystals = addCrystals(draft.crystals, realm, row);
    },
  };
}

const between = ([min, max]: readonly [number, number] | readonly number[], random: () => number): number => min + Math.floor(random() * (max - min + 1));

/**
 * Bốc Huyền Tinh của một con quái vừa chết, cộng vào `row` (số viên theo cấp).
 * @param kind `boss` gồm cả tinh anh cuối của ải
 * @param share phần khả năng còn lại (dùng Thiên Nghịch Châu thì giảm)
 * @returns cấp cao nhất vừa rơi, 0 là không rơi
 */
export function rollCrystals(row: number[], kind: 'minion' | 'champion' | 'boss', difficulty: number, tier: StageTier, share: number, random: () => number): number {
  const { count, level } = CRYSTAL_DROP[kind];
  if (kind === 'minion' && random() >= CRYSTAL_DROP.minion.chance * share) return 0;
  const { hardStage, tierCount } = CRYSTAL_DROP;
  const raise = kind !== 'minion' && difficulty >= hardStage.difficulty ? hardStage.bonus : 0;
  const total = between(count, random) + (kind === 'boss' ? tierCount[tier] : 0);
  let best = 0;
  for (let i = 0; i < total; i++) {
    if (kind !== 'minion' && share < 1 && random() >= share) continue;
    const got = between(level, random) + raise;
    row[got - 1]++;
    best = Math.max(best, got);
  }
  return best;
}

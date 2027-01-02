/**
 * @file Nguồn ngẫu nhiên của lối chơi (quái ra, né, chí mạng), tách khỏi `Math.random` của hình và tiếng.
 * Chơi một mình thì chính là `Math.random`. Chơi chung thì `CoopMatch` cắm nguồn có hạt giống trong từng nhịp,
 * để hai máy bốc ra cùng một dãy số dù mỗi máy vẽ một kiểu.
 */
export interface SeededRandom {
  next(): number;
  readonly state: number;
}

let seeded: SeededRandom | null = null;

export const gameRandom = (): number => (seeded ? seeded.next() : Math.random());

/** Cắm nguồn có hạt giống, hoặc `null` để trả về `Math.random`. */
export function useRandom(source: SeededRandom | null): void {
  seeded = source;
}

/** mulberry32: nhỏ, nhanh và đủ đều cho lối chơi. */
export function createRandom(seed: number): SeededRandom {
  let state = seed | 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    get state() {
      return state;
    },
  };
}

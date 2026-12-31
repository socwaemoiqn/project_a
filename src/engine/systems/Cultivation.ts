/**
 * @file Luật tu luyện: từ số bậc đã lên suy ra tầng, kì, phần sát thương và máu được cộng, giá của bậc kế, mốc đổi cách chơi đã mở, và giao dịch để lên bậc.
 * Chỉ có hàm thuần. `RunFlow` gọi rồi đưa kết quả vào `StatSheet` và báo ra UI; số liệu ở src/data/cultivation.ts.
 */
import { CULTIVATION, CULTIVATION_PHASES, type CultivationPerkId, type CultivationPhase } from '../../data/cultivation';
import type { ActiveModifier } from '../../data/stats';
import type { Deal } from '../core/deal';

const PHASES = CULTIVATION_PHASES.length;
/** Số bậc nhiều nhất lên được, đếm từ 0 ở tầng 1 Sơ kì. */
export const LAST_STEP = CULTIVATION.layers * PHASES - 1;

export interface CultivationState {
  /** Số lần đã nâng. */
  step: number;
  /** Tầng đang ở, đếm từ 1. */
  layer: number;
  phase: CultivationPhase;
  /** Phần sát thương và máu tối đa đang được cộng, ví dụ 0.2 là 20%. */
  bonus: number;
  /** Điểm linh lực tối đa đang được cộng. */
  spirit: number;
  /** Lần nâng kế tiếp. Null khi đã tới tầng cuối Hậu kì. */
  next: { layer: number; phase: CultivationPhase; gain: number; cost: number } | null;
}

const layerOf = (step: number): number => Math.floor(step / PHASES) + 1;
const phaseOf = (step: number): CultivationPhase => CULTIVATION_PHASES[step % PHASES];

/** Loại của lần nâng lên bậc này: sang kì kế, sang tầng mới, hay sang tầng mốc. */
function raiseAt(step: number): keyof typeof CULTIVATION.gain {
  if (step % PHASES !== 0) return 'phase';
  return layerOf(step) % CULTIVATION.milestoneEvery === 0 ? 'milestone' : 'layer';
}

/** Phần được cộng khi vừa lên tới bậc này. */
const gainAt = (step: number): number => CULTIVATION.gain[raiseAt(step)];

/** Giá để đi từ bậc này lên bậc kế. */
function costFrom(step: number): number {
  const { base, linear, layerScale, round } = CULTIVATION.cost;
  const cost = (base + linear * step) * ((step + 1) % PHASES === 0 ? layerScale : 1);
  return Math.round(cost / round) * round;
}

export function describeCultivation(step: number): CultivationState {
  let bonus = 0;
  let spirit = 0;
  for (let i = 1; i <= step; i++) {
    bonus += gainAt(i);
    spirit += CULTIVATION.spirit[raiseAt(i)];
  }
  const target = step + 1;
  return {
    step, layer: layerOf(step), phase: phaseOf(step), bonus, spirit,
    next: step < LAST_STEP ? { layer: layerOf(target), phase: phaseOf(target), gain: gainAt(target), cost: costFrom(step) } : null,
  };
}

/** Một bậc của cảnh giới: nằm ở đâu, lên tới đó thì được cộng bao nhiêu, tốn bao nhiêu, và tổng đã cộng. */
export interface CultivationStep {
  step: number;
  layer: number;
  phase: CultivationPhase;
  gain: number;
  cost: number;
  bonus: number;
}

/** Mọi bậc từ đầu tới cuối cảnh giới, để UI bày ra cả đường đi. Bậc đầu có sẵn nên không cộng và không tốn gì. */
export const CULTIVATION_STEPS: readonly CultivationStep[] = Array.from({ length: LAST_STEP + 1 }, (_, step) => ({
  step, layer: layerOf(step), phase: phaseOf(step),
  gain: step === 0 ? 0 : gainAt(step), cost: step === 0 ? 0 : costFrom(step - 1), bonus: describeCultivation(step).bonus,
}));

/** Bậc mà tại đó mốc này mở: Sơ kì của tầng tương ứng. */
export const perkStep = (id: CultivationPerkId): number => (CULTIVATION.perks.find((perk) => perk.id === id)!.layer - 1) * PHASES;

/** Giá trị của mốc nếu đã mở ở bậc `step`, chưa mở thì 0. */
export const perkValue = (id: CultivationPerkId, step: number): number =>
  (step >= perkStep(id) ? CULTIVATION.perks.find((perk) => perk.id === id)!.value : 0);

/** Các dòng cho nguồn `cultivation` của `StatSheet`: sát thương và máu tăng đều nhau, mốc cuối thêm tầm hút Linh Khí. */
export function cultivationModifiers({ bonus, step }: CultivationState): ActiveModifier[] {
  const magnet = perkValue('magnet', step);
  return [
    ...(bonus > 0 ? [{ stat: 'damage', add: bonus, from: 'cultivation' }, { stat: 'maxHp', add: bonus, from: 'cultivation' }] as const : []),
    ...(magnet > 0 ? [{ stat: 'magnet', add: magnet, from: 'cultivation' }] as const : []),
  ];
}

/** Trả tiền để lên một bậc. Null khi đã tới bậc cuối. */
export function cultivationDeal({ step, next }: CultivationState): Deal | null {
  if (!next) return null;
  return {
    cost: { stones: next.cost },
    check: (save) => save.cultivation === step,
    apply: (draft) => { draft.cultivation = step + 1; },
  };
}

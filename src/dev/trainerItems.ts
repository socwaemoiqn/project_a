/**
 * @file Các món của Trainer: mỗi món một tên, giá trị đang có, các nút bấm và ô chọn nếu cần.
 * Muốn thêm món mới (linh dược, mở ải, mở kỹ năng…) thì chỉ thêm một mục vào `TRAINER_ITEMS`. `TrainerPanel` tự vẽ, `Trainer` trong engine ghi vào bản lưu tạm.
 */
import { CHALLENGE_IDS } from '../data/challenges';
import { CULTIVATION, CULTIVATION_PHASES } from '../data/cultivation';
import { TAM_MA_GRADES } from '../data/tamMa';
import { FOUNDATION_PILL_PRICE, HERB_GRADES } from '../data/herbs';
import { LOCALES } from '../data/locale';
import { emptyGearBag, GEAR_GRADES, GEAR_IDS, type GearGrade } from '../data/gear';
import { bodyPoints } from '../engine/systems/BodyTree';
import { createGear, lootDeal } from '../engine/systems/Gear';
import { STAGE_IDS, STAGES } from '../data/stages';
import { isSkinOpen, SKIN_IDS, SKINS } from '../data/skins';
import type { Deal } from '../engine/core/deal';
import type { SaveData } from '../engine/core/SaveStore';

export interface TrainerItem {
  id: string;
  label: string;
  /** Giá trị đang có, hiện cạnh tên. Null là ô lưu còn trống. */
  describe: (save: SaveData | null) => string;
  buttons: readonly { label: string; deal: Deal }[];
  /** Chọn thẳng một giá trị trong danh sách, tính theo thứ tự. */
  pick?: { label: string; options: readonly string[]; indexOf: (save: SaveData | null) => number; dealFor: (index: number) => Deal };
}

const strings = LOCALES.vi;
const PHASES = CULTIVATION_PHASES.length;
const LAST_STEP = CULTIVATION.layers * PHASES - 1;
const STEPS = Array.from({ length: LAST_STEP + 1 }, (_, step) =>
  strings.realmStep.replace('{layer}', String(Math.floor(step / PHASES) + 1)).replace('{phase}', strings.cultivationPhases[CULTIVATION_PHASES[step % PHASES]]));

const gainStones = (stones: number): TrainerItem['buttons'][number] => ({ label: `+${stones.toLocaleString('vi-VN')}`, deal: { gain: { stones } } });
const setStep = (stepFrom: (step: number) => number): Deal => ({ apply: (draft) => { draft.cultivation = stepFrom(draft.cultivation); } });
/** Hậu kì của tầng đang ở. Tầng cuối không còn tầng nào để sang, nên lùi về Hậu kì của tầng trước. */
const beforeNextLayer = (step: number): number => Math.min(step - (step % PHASES) + PHASES - 1, LAST_STEP - PHASES);

const herbItems: readonly TrainerItem[] = HERB_GRADES.map((grade) => ({
  id: `herb-${grade}`, label: strings.herbs.names[grade],
  describe: (save) => String(save?.herbs[grade] ?? 0),
  buttons: [
    ...[1, 3].map((count) => ({ label: `+${count}`, deal: { gain: { herbs: { [grade]: count } } } })),
    { label: 'Về 0', deal: { apply: (draft: SaveData) => { draft.herbs[grade] = 0; } } },
  ],
}));

/** Coi như đã thắng mọi ải thật ở bậc Thường, và nếu `isHard` thì cả bậc Khó, để mở bậc trên nó. */
const winTiers = (isHard: boolean): Deal => ({
  apply: (draft) => {
    const stages = STAGE_IDS.filter((id) => !STAGES[id].isPractice);
    draft.milestones = [...new Set([...draft.milestones, ...stages.map((id) => `stage:${id}` as const)])];
    if (isHard) draft.tierStars.hard = Object.fromEntries(stages.map((id) => [id, 1]));
  },
});

/** Thêm mỗi món một cái ở phẩm này, vào túi. */
const giveGear = (grade: GearGrade): Deal => ({
  apply: (draft) => lootDeal(GEAR_IDS.map((id) => createGear(id, grade, Math.random)), draft.gear.pity).apply!(draft),
});

export const TRAINER_ITEMS: readonly TrainerItem[] = [
  {
    id: 'body', label: strings.body.tab,
    describe: (save) => (save ? `${bodyPoints(save)} điểm, ${save.bodyNodes.length} huyệt` : '0'),
    buttons: [
      { label: 'Đủ mọi điểm', deal: { apply: (draft) => {
        draft.bodyStages = ['loi_hau_son', 'stage_1', 'co_dam'];
        draft.foundation ??= TAM_MA_GRADES[0];
        draft.milestones = [...new Set([...draft.milestones, ...CHALLENGE_IDS.map((id) => `challenge:${id}` as const)])];
      } } },
      { label: 'Gỡ huyệt', deal: { apply: (draft) => { draft.bodyNodes = []; } } },
    ],
  },
  {
    id: 'gear', label: strings.gear.origin,
    describe: (save) => `${save?.gear.items.length ?? 0} món`,
    buttons: [
      ...GEAR_GRADES.map((grade) => ({ label: `+12 ${strings.gear.grades[grade]}`, deal: giveGear(grade) })),
      { label: 'Xoá hết', deal: { apply: (draft) => { draft.gear = emptyGearBag(); } } },
    ],
  },
  {
    id: 'tiers', label: strings.tiers.label,
    describe: (save) => {
      const count = (stars: Partial<Record<string, number>> | undefined): number => Object.keys(stars ?? {}).length;
      return `thắng Khó ${count(save?.tierStars.hard)} ải, Hiểm ${count(save?.tierStars.perilous)} ải`;
    },
    buttons: [
      { label: 'Mở Khó mọi ải', deal: winTiers(false) },
      { label: 'Mở Hiểm mọi ải', deal: winTiers(true) },
      { label: 'Xoá sao Khó, Hiểm', deal: { apply: (draft) => { draft.tierStars = { hard: {}, perilous: {} }; } } },
    ],
  },
  {
    id: 'stones', label: strings.stones,
    describe: (save) => (save?.stones ?? 0).toLocaleString('vi-VN'),
    buttons: [gainStones(FOUNDATION_PILL_PRICE), gainStones(100_000), { label: 'Về 0', deal: { apply: (draft) => { draft.stones = 0; } } }],
  },
  {
    id: 'cultivation', label: strings.cultivation,
    describe: (save) => STEPS[save?.cultivation ?? 0],
    buttons: [
      { label: 'Sát đột phá', deal: setStep(beforeNextLayer) },
      { label: 'Sát viên mãn', deal: setStep(() => LAST_STEP - 1) },
      { label: 'Về đầu', deal: setStep(() => 0) },
    ],
    pick: { label: 'Chọn bậc', options: STEPS, indexOf: (save) => save?.cultivation ?? 0, dealFor: (index) => setStep(() => index) },
  },
  {
    id: 'perks', label: 'Bảng báo mốc tu luyện',
    describe: (save) => `đã xem ${save?.perksSeen.length ?? 0}/${CULTIVATION.perks.length}`,
    buttons: [{ label: 'Coi như chưa xem', deal: { apply: (draft) => { draft.perksSeen = []; } } }],
  },
  ...herbItems,
  {
    id: 'pills', label: strings.herbs.pill,
    describe: (save) => String(save?.foundationPills ?? 0),
    buttons: [{ label: '+1', deal: { gain: { pills: 1 } } }, { label: 'Về 0', deal: { apply: (draft) => { draft.foundationPills = 0; } } }],
  },
  {
    id: 'tamMa', label: 'Thành tích Tâm ma',
    describe: (save) => (save?.tamMa ? strings.duel.grades[save.tamMa] : 'Chưa có'),
    buttons: [
      ...TAM_MA_GRADES.map((grade) => ({ label: strings.duel.grades[grade], deal: { apply: (draft: SaveData) => { draft.tamMa = grade; } } })),
      { label: 'Xoá', deal: { apply: (draft: SaveData) => { draft.tamMa = null; } } },
    ],
  },
  {
    id: 'challenges', label: strings.challenges.tab,
    describe: (save) => `${save?.milestones.filter((id) => id.startsWith('challenge:')).length ?? 0}/${CHALLENGE_IDS.length}`,
    buttons: [
      { label: 'Đạt hết (không thưởng)', deal: { apply: (draft) => { draft.milestones = [...new Set([...draft.milestones, ...CHALLENGE_IDS.map((id) => `challenge:${id}` as const)])]; } } },
      // Thử thách suy được từ ô lưu sẽ được trao lại ngay.
      { label: 'Coi như chưa xem', deal: { apply: (draft) => { draft.unseenChallenges = CHALLENGE_IDS.filter((id) => draft.milestones.includes(`challenge:${id}`)); } } },
      { label: 'Xoá', deal: { apply: (draft) => { draft.milestones = draft.milestones.filter((id) => !id.startsWith('challenge:')); } } },
    ],
  },
  {
    id: 'skins', label: strings.skin.tab,
    describe: (save) => SKIN_IDS.filter((id) => isSkinOpen(id, save?.skins ?? [])).map((id) => strings.presets[id]).join(', '),
    buttons: [
      ...SKIN_IDS.filter((id) => SKINS[id].isLocked).map((id) => ({
        label: `Mở ${strings.presets[id]}`, deal: { apply: (draft: SaveData) => { draft.skins = [...new Set([...draft.skins, id])]; } },
      })),
      { label: 'Khoá lại', deal: { apply: (draft) => { draft.skins = []; } } },
    ],
  },
  {
    id: 'foundation', label: strings.foundation.realm,
    describe: (save) => (save?.foundation ? strings.duel.grades[save.foundation] : 'Chưa đột phá'),
    buttons: [{ label: 'Xoá', deal: { apply: (draft) => { draft.foundation = null; } } }],
  },
  {
    id: 'foundationStep', label: strings.foundation.stepsTitle,
    describe: (save) => String(save?.foundationStep ?? 0),
    buttons: [{ label: '+3', deal: { apply: (draft) => { draft.foundationStep = Math.min(9, draft.foundationStep + 3); } } }, { label: 'Về 0', deal: { apply: (draft) => { draft.foundationStep = 0; } } }],
  },
];

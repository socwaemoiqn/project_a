/**
 * @file Các món của Trainer: mỗi món một tên, giá trị đang có, các nút bấm và ô chọn nếu cần.
 * Muốn thêm món mới (linh dược, mở ải, mở kỹ năng…) thì chỉ thêm một mục vào `TRAINER_ITEMS`. `TrainerPanel` tự vẽ, `Trainer` trong engine ghi vào bản lưu tạm.
 */
import { MANUAL_ELEMENTS, MANUAL_SPELL_IDS, noFragments } from '../data/manuals';
import { MATERIAL_IDS, noCarried, noElixirs, noMaterials, PILL_IDS } from '../data/alchemy';
import { BOUNTY_IDS, bountyGoal } from '../data/bounties';
import { FOUNDATION_TRAINING, foundationPhase } from '../data/foundation';
import { CHALLENGE_IDS } from '../data/challenges';
import { CULTIVATION, CULTIVATION_PHASES } from '../data/cultivation';
import { TAM_MA_GRADES } from '../data/tamMa';
import { noCrystals } from '../data/enhance';
import { FOUNDATION_PILL_PRICE, HERB_GRADES } from '../data/herbs';
import { LOCALES } from '../data/locale';
import { emptyGearBag, GEAR_GRADES, GEAR_IDS, SET_REALM, setOf, type GearGrade } from '../data/gear';
import { BODY_REWARDS } from '../data/bodyTree';
import { bodyPoints } from '../engine/systems/BodyTree';
import { createGear, lootDeal } from '../engine/systems/Gear';
import { STAGE_IDS, STAGES } from '../data/stages';
import { isSkinOpen, SKIN_IDS, SKINS } from '../data/skins';
import type { Deal } from '../engine/core/deal';
import type { SaveData } from '../engine/core/SaveStore';

export const TRAINER_GROUPS = [['realm', 'Tu vi'], ['wealth', 'Tài sản'], ['progress', 'Tiến trình']] as const;
export type TrainerGroup = (typeof TRAINER_GROUPS)[number][0];

export interface TrainerItem {
  id: string;
  /** Trang của bảng chứa món này. */
  group: TrainerGroup;
  label: string;
  /** Giá trị đang có, hiện cạnh tên. Null là ô lưu còn trống. */
  describe: (save: SaveData | null) => string;
  /** `isActive` đánh dấu nút đúng với giá trị đang có. */
  buttons: readonly { label: string; deal: Deal; isActive?: (save: SaveData | null) => boolean }[];
  /** Chọn thẳng một giá trị trong danh sách, tính theo thứ tự. */
  pick?: { label: string; options: readonly string[]; indexOf: (save: SaveData | null) => number; dealFor: (index: number) => Deal };
}

const strings = LOCALES.vi;
const PHASES = CULTIVATION_PHASES.length;
const LAST_STEP = CULTIVATION.layers * PHASES - 1;
const STEPS = Array.from({ length: LAST_STEP + 1 }, (_, step) =>
  strings.realmStep.replace('{layer}', String(Math.floor(step / PHASES) + 1)).replace('{phase}', strings.cultivationPhases[CULTIVATION_PHASES[step % PHASES]]));

/** Nhãn của từng bậc Trúc Cơ: 0 là vừa đột phá, rồi mỗi kì ba bậc. */
const FOUNDATION_LABELS = Array.from({ length: FOUNDATION_TRAINING.steps + 1 }, (_, step) => (step === 0 ? 'Vừa đột phá'
  : `${strings.cultivationPhases[foundationPhase(step)]} ${((step - 1) % FOUNDATION_TRAINING.perPhase) + 1}`));

const gainStones = (stones: number): TrainerItem['buttons'][number] => ({ label: `+${stones.toLocaleString('vi-VN')}`, deal: { gain: { stones } } });
const setStep = (stepFrom: (step: number) => number): Deal => ({ apply: (draft) => { draft.cultivation = stepFrom(draft.cultivation); } });
/** Hậu kì của tầng đang ở. Tầng cuối không còn tầng nào để sang, nên lùi về Hậu kì của tầng trước. */
const beforeNextLayer = (step: number): number => Math.min(step - (step % PHASES) + PHASES - 1, LAST_STEP - PHASES);

const herbItems: readonly TrainerItem[] = HERB_GRADES.map((grade) => ({
  id: `herb-${grade}`, group: 'wealth', label: strings.herbs.names[grade],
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

/** Thêm Huyền Tinh: mỗi cấp `count` viên ở bậc này. */
const giveCrystals = (realm: number, count: number): Deal => ({
  apply: (draft) => { draft.crystals = draft.crystals.map((row, at) => (at === realm - 1 ? row.map((have) => have + count) : row)); },
});

/** Thêm mỗi món một cái ở phẩm này, vào túi. */
const giveGear = (grade: GearGrade, realm = 1): Deal => ({
  apply: (draft) => lootDeal(GEAR_IDS.filter((id) => SET_REALM[setOf(id)] === realm).map((id) => createGear(id, grade, Math.random)), draft.gear.pity).apply!(draft),
});

export const TRAINER_ITEMS: readonly TrainerItem[] = [
  {
    id: 'foundation', group: 'realm', label: strings.foundation.realm,
    describe: (save) => (save?.foundation ? strings.duel.grades[save.foundation] : 'Chưa đột phá'),
    buttons: [
      ...TAM_MA_GRADES.map((grade) => ({
        label: strings.duel.grades[grade], isActive: (save: SaveData | null) => save?.foundation === grade,
        deal: { apply: (draft: SaveData) => { draft.foundation = grade; } },
      })),
      { label: 'Xoá', deal: { apply: (draft) => { draft.foundation = null; draft.foundationStep = 0; } } },
    ],
  },
  {
    id: 'foundationStep', group: 'realm', label: strings.foundation.stepsTitle,
    describe: (save) => (save?.foundation ? FOUNDATION_LABELS[save.foundationStep] : 'Chưa đột phá'),
    // Chọn cấp khi chưa đột phá thì đột phá luôn ở phẩm thấp nhất.
    buttons: FOUNDATION_LABELS.map((label, step) => ({
      label, isActive: (save: SaveData | null) => Boolean(save?.foundation) && save?.foundationStep === step,
      deal: { apply: (draft: SaveData) => { draft.foundation ??= TAM_MA_GRADES[0]; draft.foundationStep = step; } },
    })),
  },
  {
    id: 'body', group: 'progress', label: strings.body.tab,
    describe: (save) => (save ? `${bodyPoints(save)} điểm, ${save.bodyNodes.length} huyệt` : '0'),
    buttons: [
      { label: 'Đủ mọi điểm', deal: { apply: (draft) => {
        draft.bodyStages = Object.keys(BODY_REWARDS.stages) as (keyof typeof BODY_REWARDS.stages)[];
        draft.foundation ??= TAM_MA_GRADES[0];
        draft.milestones = [...new Set([...draft.milestones, ...CHALLENGE_IDS.map((id) => `challenge:${id}` as const)])];
      } } },
      { label: 'Gỡ huyệt', deal: { apply: (draft) => { draft.bodyNodes = []; } } },
    ],
  },
  {
    id: 'gear', group: 'wealth', label: strings.gear.origin,
    describe: (save) => `${save?.gear.items.length ?? 0} món`,
    buttons: [
      ...GEAR_GRADES.map((grade) => ({ label: `+12 ${strings.gear.grades[grade]}`, deal: giveGear(grade) })),
      ...GEAR_GRADES.map((grade) => ({ label: `+12 Trúc Cơ ${strings.gear.grades[grade]}`, deal: giveGear(grade, 2) })),
      { label: 'Xoá hết', deal: { apply: (draft) => { draft.gear = emptyGearBag(); } } },
    ],
  },
  {
    id: 'alchemy', group: 'wealth', label: strings.craft.tabs.alchemy,
    describe: (save) => `${save?.recipes.length ?? 0} phương, ${Object.values(save?.materials ?? {}).reduce((total, count) => total + count, 0)} gốc`,
    buttons: [
      { label: '+10 mỗi linh dược', deal: { apply: (draft) => { for (const id of MATERIAL_IDS) draft.materials[id] += 10; } } },
      { label: '+3 Yêu Hạch', deal: { apply: (draft) => { draft.yaoCores += 3; } } },
      { label: 'Học mọi đan phương', deal: { apply: (draft) => { draft.recipes = [...PILL_IDS]; } } },
      { label: '+5 mỗi đan', deal: { apply: (draft) => { for (const id of PILL_IDS) draft.elixirs[id] += 5; } } },
      { label: 'Về 0', deal: { apply: (draft) => { draft.materials = noMaterials(); draft.elixirs = noElixirs(); draft.recipes = []; draft.carried = noCarried(); draft.yaoCores = 0; } } },
    ],
  },
  {
    id: 'crystals', group: 'wealth', label: strings.craft.crystals,
    describe: (save) => `${save?.crystals.flat().reduce((total, count) => total + count, 0) ?? 0} viên`,
    buttons: [
      { label: '+10 mỗi cấp', deal: giveCrystals(2, 10) },
      { label: '+10 Ngưng Khí', deal: giveCrystals(1, 10) },
      { label: '+100 mỗi cấp', deal: giveCrystals(2, 100) },
      { label: 'Về 0', deal: { apply: (draft) => { draft.crystals = noCrystals(); } } },
    ],
  },
  {
    id: 'tiers', group: 'progress', label: strings.tiers.label,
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
    id: 'stones', group: 'wealth', label: strings.stones,
    describe: (save) => (save?.stones ?? 0).toLocaleString('vi-VN'),
    buttons: [gainStones(FOUNDATION_PILL_PRICE), gainStones(100_000), { label: 'Về 0', deal: { apply: (draft) => { draft.stones = 0; } } }],
  },
  {
    id: 'cultivation', group: 'realm', label: strings.cultivation,
    describe: (save) => STEPS[save?.cultivation ?? 0],
    buttons: [
      { label: 'Sát đột phá', deal: setStep(beforeNextLayer) },
      { label: 'Sát viên mãn', deal: setStep(() => LAST_STEP - 1) },
      { label: 'Về đầu', deal: setStep(() => 0) },
    ],
    pick: { label: 'Chọn bậc', options: STEPS, indexOf: (save) => save?.cultivation ?? 0, dealFor: (index) => setStep(() => index) },
  },
  {
    id: 'perks', group: 'realm', label: 'Bảng báo mốc tu luyện',
    describe: (save) => `đã xem ${save?.perksSeen.length ?? 0}/${CULTIVATION.perks.length}`,
    buttons: [{ label: 'Coi như chưa xem', deal: { apply: (draft) => { draft.perksSeen = []; } } }],
  },
  ...herbItems,
  {
    id: 'pills', group: 'wealth', label: strings.herbs.pill,
    describe: (save) => String(save?.foundationPills ?? 0),
    buttons: [{ label: '+1', deal: { gain: { pills: 1 } } }, { label: 'Về 0', deal: { apply: (draft) => { draft.foundationPills = 0; } } }],
  },
  {
    id: 'tamMa', group: 'realm', label: 'Thành tích Tâm ma',
    describe: (save) => (save?.tamMa ? strings.duel.grades[save.tamMa] : 'Chưa có'),
    buttons: [
      ...TAM_MA_GRADES.map((grade) => ({ label: strings.duel.grades[grade], deal: { apply: (draft: SaveData) => { draft.tamMa = grade; } } })),
      { label: 'Xoá', deal: { apply: (draft: SaveData) => { draft.tamMa = null; } } },
    ],
  },
  {
    id: 'challenges', group: 'progress', label: strings.challenges.tab,
    describe: (save) => `${save?.milestones.filter((id) => id.startsWith('challenge:')).length ?? 0}/${CHALLENGE_IDS.length}`,
    buttons: [
      { label: 'Đạt hết (không thưởng)', deal: { apply: (draft) => { draft.milestones = [...new Set([...draft.milestones, ...CHALLENGE_IDS.map((id) => `challenge:${id}` as const)])]; } } },
      // Thử thách suy được từ ô lưu sẽ được trao lại ngay.
      { label: 'Coi như chưa xem', deal: { apply: (draft) => { draft.unseenChallenges = CHALLENGE_IDS.filter((id) => draft.milestones.includes(`challenge:${id}`)); } } },
      { label: 'Xoá', deal: { apply: (draft) => { draft.milestones = draft.milestones.filter((id) => !id.startsWith('challenge:')); } } },
    ],
  },
  {
    id: 'skins', group: 'progress', label: strings.skin.tab,
    describe: (save) => SKIN_IDS.filter((id) => isSkinOpen(id, save?.skins ?? [])).map((id) => strings.presets[id]).join(', '),
    buttons: [
      ...SKIN_IDS.filter((id) => SKINS[id].isLocked).map((id) => ({
        label: `Mở ${strings.presets[id]}`, deal: { apply: (draft: SaveData) => { draft.skins = [...new Set([...draft.skins, id])]; } },
      })),
      { label: 'Khoá lại', deal: { apply: (draft) => { draft.skins = []; } } },
    ],
  },
  {
    id: 'manuals', group: 'progress', label: strings.manuals.title,
    describe: (save) => `${MANUAL_ELEMENTS.map((element) => `${strings.elements[element]} ${save?.manuals[element] ?? 0}`).join(' · ')} · đã tiến hóa ${MANUAL_SPELL_IDS.filter((id) => (save?.evolved[id] ?? 0) > 0).length}/5 chiêu`,
    buttons: [
      { label: '+40 mỗi hệ', deal: { apply: (draft) => { for (const element of MANUAL_ELEMENTS) draft.manuals[element] += 40; } } },
      { label: 'Về bản gốc', deal: { apply: (draft) => { draft.manuals = noFragments(); for (const id of MANUAL_SPELL_IDS) draft.evolved[id] = 0; } } },
    ],
  },
  {
    id: 'bounties', group: 'progress', label: strings.bounties.title,
    describe: (save) => BOUNTY_IDS.map((id) => `${save?.bounties[id] ?? 0}/${bountyGoal(id, save?.bountyClaims[id] ?? 0)}`).join(' · '),
    buttons: [
      { label: 'Đủ số cả ba', deal: { apply: (draft) => { for (const id of BOUNTY_IDS) draft.bounties[id] = bountyGoal(id, draft.bountyClaims[id]); } } },
      { label: 'Treo lại từ đầu', deal: { apply: (draft) => { draft.bounties = { hunt: 0, champions: 0, victory: 0 }; draft.bountyClaims = { hunt: 0, champions: 0, victory: 0 }; } } },
    ],
  },
];

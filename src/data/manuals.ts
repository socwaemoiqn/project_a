/**
 * @file Số liệu Mảnh công pháp (Chương 2): ải nào rơi mảnh hệ nào, mỗi trận được bao nhiêu, và chiêu nào tiến hóa được với giá bao nhiêu.
 * Luật ở src/engine/systems/Manuals.ts, `RunFlow` trao mảnh, tab Tiến hóa (`ManualParts`) hiện bảng. Hình và đòn của bản tiến hóa ở `SPELL_EVOLUTIONS` trong spells.ts. Số chưa đo cân bằng.
 */
import type { DamageElement } from './elements';
import type { SpecialSkillId } from './skills';
import type { StageId } from './stages';
import type { StageTier } from './tiers';

export const MANUAL_ELEMENTS = ['metal', 'wood', 'water', 'fire', 'earth'] as const satisfies readonly DamageElement[];
export type ManualElement = (typeof MANUAL_ELEMENTS)[number];
export type ManualFragments = Record<ManualElement, number>;

export const noFragments = (): ManualFragments => ({ metal: 0, wood: 0, water: 0, fire: 0, earth: 0 });

/** Năm chiêu ngũ hành tiến hóa được, mỗi hệ một chiêu. Chiêu chưa có trong `MANUALS.ready` thì bảng ghi "Sắp có". */
export const MANUAL_SPELLS = {
  metal: 'sword', wood: 'vines', water: 'iceSpikes', fire: 'fireSnake', earth: 'mountainSeal',
} as const satisfies Readonly<Record<ManualElement, SpecialSkillId>>;
export type ManualSpellId = (typeof MANUAL_SPELLS)[ManualElement];
export const MANUAL_SPELL_IDS: readonly ManualSpellId[] = MANUAL_ELEMENTS.map((element) => MANUAL_SPELLS[element]);

/** Tên hiện lúc tung chiêu đã tiến hóa, là khoá chữ trong locale.ts. */
export const EVOLVED_TITLES = {
  sword: 'kiemTam', vines: 'cuuDang', iceSpikes: 'bangLien', fireSnake: 'tamXa', mountainSeal: 'tamSon',
} as const satisfies Readonly<Record<ManualSpellId, string>>;
export type EvolvedTitle = (typeof EVOLVED_TITLES)[ManualSpellId];
export const isManualSpell = (id: string): id is ManualSpellId => (MANUAL_SPELL_IDS as readonly string[]).includes(id);

export const MANUALS = {
  /** Ải nào rơi mảnh hệ nào. Ải không có trong này thì không rơi. */
  stages: {
    ha_son: 'fire', no_cu: 'water', dam_suong: 'wood', dang_le: 'metal',
    truy_sat: 'earth', quyet_minh: 'fire', thon_chay: 'water', huyet_cuu: 'wood',
  } as Readonly<Partial<Record<StageId, ManualElement>>>,
  /** Mỗi tinh anh giữa trận, nhặt được cả khi thua. */
  champion: 1,
  /** Thêm khi thắng ải (hạ boss, tinh anh cuối, hoặc trụ đủ giờ). */
  victory: { normal: 6, hard: 9, perilous: 12 } as Readonly<Record<StageTier, number>>,
  /** Lĩnh lệnh săn tinh anh ở bảng treo thưởng: thêm chừng này mảnh của hệ người chơi chọn. */
  bounty: 10,
  /** Chiêu đã làm xong bản tiến hóa. */
  ready: ['sword', 'vines', 'iceSpikes', 'fireSnake', 'mountainSeal'] as readonly ManualSpellId[],
  /** Giá của từng bậc tiến hóa. Bậc 1 cần Trúc Cơ; các bậc Kết Đan, Nguyên Anh, Hóa Thần làm sau. */
  costs: [40] as readonly number[],
} as const;

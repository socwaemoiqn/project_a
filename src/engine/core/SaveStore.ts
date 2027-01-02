/**
 * @file Nơi duy nhất đọc ghi `localStorage`: cài đặt, các ô lưu và kỷ lục, kèm số phiên bản và các bước nâng cấp dữ liệu cũ.
 * Mỗi ô nhớ cả số sao cao nhất của từng ải (`stars`), các mốc tu luyện đã báo (`perksSeen`) và những gì người chơi đã thấy ở bảng Bộ kỹ năng (`loadoutSeen`). Sao của bậc Khó và Hiểm lưu riêng ở `tierStars`.
 * Lúc Trainer bật (`openDraft`) thì các ô lưu nằm trong bộ nhớ, còn cài đặt vẫn ghi thật. Linh Thạch, linh dược và đan chỉ đổi qua `transact`. `SandboxEngine` và `RunFlow` gọi; UI chỉ nhận dữ liệu qua `save:change` và `settings:change`.
 * Ô lưu được mã hoá và ký (`saveCipher`), kèm một bản sao y hệt ở khoá `.good`: bản chính bị sửa hoặc hỏng thì lấy lại bản sao. Bản JSON của game cũ được chuyển sang dạng mới ở lần đọc đầu. Cài đặt vẫn để JSON thường.
 * Đồng bộ online (`CloudSync`) đọc ghi ô lưu qua đây: `normalizeSlot`, `onSlotChange`, ghi chú `readNote` và bản giữ lại `.sync-backup`.
 * Đổi mã hoặc cấu trúc thì thêm bước vào cuối `SLOT_MIGRATIONS` hoặc `SETTINGS_MIGRATIONS`.
 */
import { affordBodyNodes, fitBodyNodes } from '../systems/BodyTree';
import { CHALLENGE_IDS, type ChallengeId, type TallyId } from '../../data/challenges';
import { emptyGearBag, GEAR_FILTERS, GEAR_SORTS, GEAR_GRADES, GEAR_IDS, GEAR_POINT, GEAR_SLOTS, linePointsOf, slotStats, setOf, slotOf, type GearBag, type GearItem, type GearLine, canWear, type GearSlot } from '../../data/gear';
import { MATERIAL_IDS, noCarried, PILL_IDS, type Carried, type Elixirs, type Materials, type PillId } from '../../data/alchemy';
import { noCrystals, type CrystalBag, ENHANCE_MAX } from '../../data/enhance';
import { HERB_GRADES, noHerbs, type Herbs } from '../../data/herbs';
import { DEFAULT_PRESET, PRESET_IDS, type PresetId } from '../../data/characterConfig';
import { LOCALES, type Lang } from '../../data/locale';
import { GRAPHICS_IDS, type GraphicsId } from '../../data/graphics';
import { BOSS_WARNING_IDS, DEFAULT_SETTINGS, SAVE_SLOTS, SETTING_RANGES, type Settings, type SettingSlider } from '../../data/settings';
import { DEFAULT_LOADOUT, SKILL_IDS, SLOTTED_SPECIAL_IDS, type SkillId, type SpecialLoadout } from '../../data/skills';
import { DEFAULT_STAGE, MAX_STARS, STAGE_IDS, type StageId } from '../../data/stages';
import type { StageTier, TierStars } from '../../data/tiers';
import { BOUNTY_IDS, bountyGoal, type BountyProgress } from '../../data/bounties';
import { STORY_FLAGS, VILLAGE_TIMES, type StoryFlag } from '../../data/story';
import { MILESTONE_IDS, type CollectibleId, type MilestoneId } from '../../data/unlocks';
import { BODY_NODE_IDS, type BodyNodeId } from '../../data/bodyTree';
import { FOUNDATION_TRAINING } from '../../data/foundation';
import { CULTIVATION, CULTIVATION_PERK_IDS, CULTIVATION_PHASES, type CultivationPerkId } from '../../data/cultivation';
import { bestTamMaGrade, TAM_MA_GRADES, type TamMaGrade } from '../../data/tamMa';
import { openText, sealText } from './saveCipher';
import { settle, type Deal, type DealResult } from './deal';
import { MANUAL_ELEMENTS, MANUAL_SPELL_IDS, MANUALS, type ManualFragments, type ManualSpellId } from '../../data/manuals';

/** Nơi cất chuỗi theo khoá. Bản đóng gói Capacitor hoặc WebView2 chỉ cần thay lớp này. */
export interface KeyValueStorage {
  /** False khi có thứ chỉ giữ được trong bộ nhớ, và sẽ mất khi tải lại trang. */
  readonly isPersistent: boolean;
  get(key: string): string | null;
  set(key: string, text: string): void;
  remove(key: string): void;
}

/** Kỷ lục ở một màn với một nhân vật. */
export interface RunRecord {
  wins: number;
  /** Số giây của lần thắng nhanh nhất. Null là chưa thắng lần nào. */
  fastestWin: number | null;
  longestRun: number;
  mostKills: number;
  /** Điểm thẻ Cơ Duyên của ván lập từng kỷ lục. Kỷ lục cũ và ván không lấy thẻ thì không có. */
  boonPoints?: Partial<Record<RecordKind, number>>;
}

export type RecordKind = 'fastestWin' | 'longestRun' | 'mostKills';

export interface SaveData {
  /** Nhân vật, màn và hai chiêu của ván gần nhất. */
  preset: PresetId;
  stage: StageId;
  loadout: SpecialLoadout;
  /** Bộ kỹ năng thường người chơi đã chọn. Null là chưa tự chọn lần nào, xem `fitSkills`. */
  skills: readonly SkillId[] | null;
  /** Các mốc đã đạt. Kỹ năng nào đã mở thì suy ra từ đây, không lưu riêng. */
  milestones: readonly MilestoneId[];
  /** Ải giữ mở từ bản lưu cũ, trước khi thứ tự mở đổi. */
  openedStages: readonly StageId[];
  /** Kỹ năng giữ mở từ bản lưu cũ, trước khi mốc mở đổi. */
  grantedSkills: readonly CollectibleId[];
  /** Những gì đã trải qua trong cốt truyện. Ô lưu cũ chưa có thì coi như chưa bắt đầu. */
  story: readonly StoryFlag[];
  /** Linh Thạch đang có. Chỉ đổi qua `SaveStore.transact`. */
  stones: number;
  /** Linh dược đang có theo cấp, và số Trúc Cơ Đan. Chỉ đổi qua `SaveStore.transact`. */
  herbs: Herbs;
  foundationPills: number;
  /** Yêu Hạch đang có. Chỉ đổi qua `SaveStore.transact`. */
  yaoCores: number;
  /** Huyền Tinh theo bậc và cấp. Chỉ đổi qua `SaveStore.transact`. */
  crystals: CrystalBag;
  /** Luyện đan: linh dược đang có, đan phương đã học, đan đã luyện và các loại mang vào trận. Chỉ đổi qua `SaveStore.transact`. */
  materials: Materials;
  recipes: readonly PillId[];
  elixirs: Elixirs;
  carried: Carried;
  /** Mảnh công pháp theo hệ, và bậc tiến hóa của năm chiêu ngũ hành (0 là bản gốc). Chỉ đổi qua `SaveStore.transact`. */
  manuals: ManualFragments;
  evolved: Record<ManualSpellId, number>;
  /** Trang bị. Đồ và Linh Thạch chỉ đổi qua `SaveStore.transact`. */
  gear: GearBag;
  /** Số bậc tu luyện đã lên trong cảnh giới Ngưng Khí, 0 là tầng 1 Sơ kì. */
  cultivation: number;
  /** Huyệt Thể Tu đã khai mở. Số điểm còn lại tính từ đây và các phần thưởng đã nhận, không lưu riêng. */
  bodyNodes: BodyNodeId[];
  /** Bộ đếm cho thử thách cộng dồn, từ bản 0.172.0. */
  tally: Record<TallyId, number>;
  /** Tiến độ bảng treo thưởng từ lần lĩnh gần nhất, từ bản 0.179.0. */
  bounties: BountyProgress;
  /** Số lần đã lĩnh thưởng của từng việc săn, từ bản 0.180.0. */
  bountyClaims: BountyProgress;
  /** Ải đã thắng bậc Hiểm mà không dùng Thiên Nghịch Châu. */
  cleanPerilous: readonly StageId[];
  /** Huyệt Thể Tu vừa bị gỡ do đổi giá, chưa báo cho người chơi. */
  bodyRefunded: boolean;
  /** Ải đã nhận điểm Thể Tu của lần thắng đầu. */
  bodyStages: StageId[];
  /** Mốc tu luyện mà người chơi đã bấm đóng bảng báo. Ô lưu cũ chưa có thì được báo một lần. */
  perksSeen: readonly CultivationPerkId[];
  /** Kỹ năng đã mở và số ô tại lần gần nhất mở bảng Bộ kỹ năng. Null là chưa mở bảng lần nào. */
  loadoutSeen: { skills: readonly CollectibleId[]; slots: number } | null;
  /** Số sao cao nhất (1..3) đã đạt ở mỗi ải. */
  stars: Partial<Record<StageId, number>>;
  /** Sao cao nhất ở bậc Khó và Hiểm. Có sao nghĩa là đã thắng bậc đó. Ô lưu cũ chưa có thì để trống. */
  tierStars: TierStars;
  /** Phẩm cao nhất đã đạt khi thắng Tâm ma lúc độ kiếp. Null là chưa thắng lần nào. */
  tamMa: TamMaGrade | null;
  /** Phẩm Trúc Cơ đã đột phá, null là chưa. */
  foundation: TamMaGrade | null;
  /** Số bậc Trúc Cơ đã tu sau khi đột phá, xem `FOUNDATION_TRAINING`. */
  foundationStep: number;
  /** Skin đang khoá mà ô này đã được mở. */
  skins: readonly PresetId[];
  /** Đã mở Bạch phát nhưng người chơi chọn để tóc đen. */
  blackHair: boolean;
  /** Thử thách đã được trao mà người chơi chưa xem bảng "Đã nhận". */
  unseenChallenges: readonly ChallengeId[];
  /** Thời điểm chơi gần nhất, tính bằng mili giây như `Date.now()`. */
  playedAt: number;
  records: Partial<Record<StageId, Partial<Record<PresetId, RunRecord>>>>;
}

export interface RunResult {
  stage: StageId;
  preset: PresetId;
  isVictory: boolean;
  seconds: number;
  kills: number;
  boonPoints: number;
}

type Fields = Record<string, unknown>;
/** Đưa dữ liệu lên phiên bản kế tiếp. */
type Migration = (data: Fields) => Fields;

const PREFIX = 'tram-yeu.';
const SETTINGS_KEY = `${PREFIX}settings`;
const ACTIVE_KEY = `${PREFIX}active-slot`;
/** Thêm vào sau khoá để giữ bản gốc của dữ liệu không đọc được. */
const BACKUP_SUFFIX = '.backup';
/** Bản sao của ô lưu lần ghi gần nhất, dùng khi bản chính không còn đúng chữ ký. */
const GOOD_SUFFIX = '.good';
/** Bản bị thay khi đồng bộ online, giữ lại phòng chọn nhầm. */
const SYNC_SUFFIX = '.sync-backup';
/** Mã tài khoản mà các ô lưu đang thuộc về. Không có là ô của khách. */
const ACCOUNT_KEY = `${PREFIX}account`;

/**
 * Phần tử thứ i nâng dữ liệu từ phiên bản i + 1 lên i + 2, nên phiên bản hiện tại là số phần tử cộng 1. Đổi tên hoặc đổi
 * nghĩa một trường, hay đổi một mã trong `src/data/`, thì thêm vào cuối. Không sửa hoặc xoá phần tử đã phát hành.
 */
const SLOT_MIGRATIONS: readonly Migration[] = [
  // Trước 0.52.0 mọi kỹ năng đều có sẵn, nên ô lưu cũ được tính là đã đạt mọi mốc lúc đó và không mất kỹ năng nào.
  (data) => ({
    ...data, milestones: ['stage:trial', 'stage:stage_1', 'champion:lang_vuong', 'champion:thach_vuong', 'champion:hon_vuong'],
  }),
  // Từ 0.87.0 Tịch Diệt Chỉ mở bằng Độc Chu Vương thay vì thắng Luyện tập. Ai đã mở rồi thì được tính luôn mốc mới.
  (data) => {
    const { milestones } = data;
    if (!Array.isArray(milestones) || !milestones.includes('stage:trial') || milestones.includes('champion:chu_vuong')) return data;
    return { ...data, milestones: [...(milestones as unknown[]), 'champion:chu_vuong'] };
  },
  // Từ 0.144.0 có thêm ải ngắn chen trước Hậu sơn và Cổ Đàm. Ô lưu đã mở hai ải đó thì giữ nguyên là mở.
  (data) => {
    const { milestones } = data;
    if (!Array.isArray(milestones)) return data;
    const openedStages = [
      ...(milestones.includes('stage:rung_thon') ? ['stage_1'] : []),
      ...(milestones.includes('stage:stage_1') ? ['co_dam'] : []),
    ];
    return { ...data, openedStages };
  },
  // Từ 0.145.0 Khảo hạch và Ngoại môn chen giữa Đường núi và Lối vào hậu sơn. Ô đã thắng Đường núi thì Lối vào hậu sơn vẫn mở.
  (data) => {
    const { milestones, openedStages } = data;
    if (!Array.isArray(milestones) || !milestones.includes('stage:duong_nui')) return data;
    return { ...data, openedStages: [...(Array.isArray(openedStages) ? (openedStages as unknown[]) : []), 'loi_hau_son'] };
  },
  // Từ 0.147.3 thưởng mở khoá chia lại theo ải. Ô đã mở kỹ năng nào theo mốc cũ thì giữ nguyên, trừ Định Thân Thuật đã cất đi.
  (data) => {
    const { milestones } = data;
    if (!Array.isArray(milestones)) return data;
    const grantedSkills = [
      ...(milestones.includes('champion:lang_vuong') ? ['hoa_cau', 'vines'] : []),
      ...(milestones.includes('stage:stage_1') ? ['pha_diet_cam', 'rain'] : []),
    ];
    return { ...data, grantedSkills };
  },
  // Bản 0.156.0 trao thưởng thử thách cho ô lưu cũ mà không báo. Thử thách đã đạt được báo lại một lần ở thôn.
  (data) => {
    const { milestones } = data;
    if (!Array.isArray(milestones)) return data;
    const unseenChallenges = milestones.filter((id) => typeof id === 'string' && id.startsWith('challenge:')).map((id) => (id as string).slice('challenge:'.length));
    return { ...data, unseenChallenges };
  },
  // Từ 0.168.0 điểm chỉ số của trang bị nhân năm (Phàm 5–15 tới Thiên 35–50). Dòng đã có phẩm thì nhân theo.
  (data) => {
    const { gear } = data;
    if (!isFields(gear)) return data;
    const scale = (items: unknown): unknown => (Array.isArray(items) ? items.map((item: unknown) => (isFields(item) && Array.isArray(item.lines)
      ? { ...item, lines: item.lines.map((line: unknown) => (Array.isArray(line) && line.length === 3 ? [line[0], Number(line[1]) * 5, line[2]] : line)) }
      : item)) : items);
    return { ...data, gear: { ...gear, items: scale(gear.items), overflow: scale(gear.overflow) } };
  },
  // Từ 0.171.0 có cây Thể Tu. Ải cho điểm đã thắng trước đó được nhận bù.
  (data) => {
    const { milestones } = data;
    if (!Array.isArray(milestones)) return data;
    const bodyStages = (['loi_hau_son', 'stage_1', 'co_dam'] as const).filter((stage) => milestones.includes(`stage:${stage}`));
    return { ...data, bodyStages };
  },
  // Từ 0.183.0 đồ Trúc Cơ có hai bộ riêng: món bậc 2 của bộ cũ chuyển sang bộ cùng hệ.
  (data) => {
    const { gear } = data;
    if (!isFields(gear)) return data;
    const renamed: Record<string, string> = { fire: 'phoenix', water: 'ocean' };
    const move = (items: unknown): unknown => (Array.isArray(items) ? items.map((item: unknown) => {
      if (!isFields(item) || Number(item.realm) < 2 || typeof item.id !== 'string') return item;
      const [set, slot] = item.id.split('_');
      return renamed[set] ? { ...item, id: `${renamed[set]}_${slot}` } : item;
    }) : items);
    return { ...data, gear: { ...gear, items: move(gear.items), overflow: move(gear.overflow) } };
  },
  // Từ 0.214.0 đan mang theo là ba ô cố định theo phím; danh sách dồn cũ giữ nguyên thứ tự, ô thiếu là null.
  (data) => (Array.isArray(data.carried) ? { ...data, carried: [0, 1, 2].map((slot) => (data.carried as unknown[])[slot] ?? null) } : data),
  // Từ 0.222.0 các ải Chương 2 cũng cho điểm Thể Tu. Ải đã thắng trước đó được nhận bù.
  (data) => {
    const { milestones } = data;
    if (!Array.isArray(milestones)) return data;
    const won = (['ha_son', 'no_cu', 'dam_suong', 'dang_le', 'truy_sat', 'quyet_minh', 'thon_chay', 'huyet_cuu'] as const).filter((stage) => milestones.includes(`stage:${stage}`));
    const claimed: unknown[] = Array.isArray(data.bodyStages) ? data.bodyStages : [];
    return { ...data, bodyStages: [...new Set([...claimed, ...won])] };
  },
  // Từ 0.229.0 giá bán trang bị tăng 30%. Giá ghi sẵn trong từng món nên đồ đã có được tính lại một lần.
  (data) => {
    const { gear } = data;
    if (!isFields(gear)) return data;
    const raise = (items: unknown): unknown => (Array.isArray(items) ? items.map((item: unknown) => (isFields(item) && typeof item.price === 'number'
      ? { ...item, price: Math.round(item.price * 1.3) }
      : item)) : items);
    return { ...data, gear: { ...gear, items: raise(gear.items), overflow: raise(gear.overflow) } };
  },
];
const SETTINGS_MIGRATIONS: readonly Migration[] = [
  // Từ 0.125.0 thôn mặc định là đêm. Máy đang lưu "Theo truyện" được chuyển một lần, sau đó vẫn chọn lại được trong Cài đặt.
  (data) => (data.villageTime === 'story' ? { ...data, villageTime: 'night' } : data),
];

const slotKey = (slot: number): string => `${PREFIX}slot-${slot + 1}`;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);

const readNumber = (value: unknown, fallback: number, min = 0, max = Infinity): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

const readId = <T extends string>(value: unknown, ids: readonly T[], fallback: T): T =>
  ids.find((id) => id === value) ?? fallback;

/** Ba ô đan theo đúng vị trí; mã lạ hoặc trùng thì ô đó trống. */
const readCarried = (value: unknown): Carried => {
  const row: readonly unknown[] = Array.isArray(value) ? value : [];
  return noCarried().map((_, slot) => (row.indexOf(row[slot]) === slot ? PILL_IDS.find((id) => id === row[slot]) ?? null : null));
};

/** Giữ những mã còn tồn tại theo đúng thứ tự đã lưu, bỏ mã lạ và mã trùng. */
const readIds = <T extends string>(value: unknown, ids: readonly T[]): T[] =>
  (Array.isArray(value) ? [...new Set(value.flatMap((entry: unknown) => ids.find((id) => id === entry) ?? []))] : []);

/** Ô lưu cũ chưa có bộ chiêu, hoặc có mã lạ hay hai chiêu trùng nhau, thì về bộ mặc định. */
function readLoadout(value: unknown): SpecialLoadout {
  if (!Array.isArray(value)) return DEFAULT_LOADOUT;
  const [first, second] = [value[0], value[1]].map((entry: unknown) => SLOTTED_SPECIAL_IDS.find((id) => id === entry));
  return first && second && first !== second ? [first, second] : DEFAULT_LOADOUT;
}

/** Điện thoại và máy tính bảng mặc định dùng mức nhẹ. */
const defaultGraphics = (): GraphicsId => (window.matchMedia('(pointer: coarse)').matches ? 'balanced' : DEFAULT_SETTINGS.graphics);

/** Từng trường hỏng thì về mặc định, các trường khác vẫn giữ. Cũng dùng để giới hạn giá trị do UI gửi. */
function sanitizeSettings(data: Fields): Settings {
  const slider = (key: SettingSlider): number =>
    readNumber(data[key], DEFAULT_SETTINGS[key], SETTING_RANGES[key].min, SETTING_RANGES[key].max);
  return {
    lang: readId(data.lang, Object.keys(LOCALES) as Lang[], DEFAULT_SETTINGS.lang),
    isMuted: typeof data.isMuted === 'boolean' ? data.isMuted : DEFAULT_SETTINGS.isMuted,
    volume: slider('volume'),
    music: slider('music'),
    sfx: slider('sfx'),
    voice: slider('voice'),
    shake: slider('shake'),
    isTipsEnabled: typeof data.isTipsEnabled === 'boolean' ? data.isTipsEnabled : DEFAULT_SETTINGS.isTipsEnabled,
    isInfoEnabled: typeof data.isInfoEnabled === 'boolean' ? data.isInfoEnabled : DEFAULT_SETTINGS.isInfoEnabled,
    hudScale: slider('hudScale'),
    graphics: readId(data.graphics, GRAPHICS_IDS, defaultGraphics()),
    villageTime: readId(data.villageTime, VILLAGE_TIMES, DEFAULT_SETTINGS.villageTime),
    hasBodyAura: typeof data.hasBodyAura === 'boolean' ? data.hasBodyAura : DEFAULT_SETTINGS.hasBodyAura,
    bossWarning: readId(data.bossWarning, BOSS_WARNING_IDS, DEFAULT_SETTINGS.bossWarning),
    gearFilter: readId(data.gearFilter, GEAR_FILTERS, DEFAULT_SETTINGS.gearFilter),
    gearSort: readId(data.gearSort, GEAR_SORTS, DEFAULT_SETTINGS.gearSort),
  };
}

function readBoonPoints(data: unknown): RunRecord['boonPoints'] {
  if (!isFields(data)) return undefined;
  const points: NonNullable<RunRecord['boonPoints']> = {};
  for (const kind of ['fastestWin', 'longestRun', 'mostKills'] as const) {
    if (typeof data[kind] === 'number') points[kind] = Math.floor(readNumber(data[kind], 0));
  }
  return Object.keys(points).length > 0 ? points : undefined;
}

function readRecord(data: Fields): RunRecord {
  const boonPoints = readBoonPoints(data.boonPoints);
  return {
    ...(boonPoints && { boonPoints }),
    wins: Math.floor(readNumber(data.wins, 0)),
    fastestWin: typeof data.fastestWin === 'number' ? readNumber(data.fastestWin, 0) : null,
    longestRun: readNumber(data.longestRun, 0),
    mostKills: Math.floor(readNumber(data.mostKills, 0)),
  };
}

const readCount = (value: unknown): number => Math.floor(readNumber(value, 0, 0, Number.MAX_SAFE_INTEGER));

/** Ô lưu từ trước khi có linh dược, hoặc số hỏng, thì tính là chưa có gốc nào. */
function readHerbs(value: unknown): Herbs {
  const herbs = noHerbs();
  if (isFields(value)) for (const grade of HERB_GRADES) herbs[grade] = readCount(value[grade]);
  return herbs;
}

function readLoadoutSeen(value: unknown): SaveData['loadoutSeen'] {
  if (!isFields(value)) return null;
  return { skills: readIds<CollectibleId>(value.skills, [...SKILL_IDS, ...SLOTTED_SPECIAL_IDS]), slots: readCount(value.slots) };
}

function readStars(value: unknown): Partial<Record<StageId, number>> {
  const stars: Partial<Record<StageId, number>> = {};
  if (isFields(value)) {
    for (const stage of STAGE_IDS) {
      const count = Math.floor(readNumber(value[stage], 0, 0, MAX_STARS));
      if (count > 0) stars[stage] = count;
    }
  }
  return stars;
}

function readGearItem(value: unknown): GearItem[] {
  if (!isFields(value) || !Array.isArray(value.lines)) return [];
  const id = GEAR_IDS.find((each) => each === value.id);
  const grade = GEAR_GRADES.find((each) => each === value.grade);
  if (!id || !grade) return [];
  const realm = Math.min(2, Math.max(1, readCount(value.realm)));
  const lines = value.lines.flatMap((line): GearLine[] => {
    if (!Array.isArray(line)) return [];
    const stat = slotStats(slotOf(id), realm).find((each) => each === line[0]);
    if (!stat) return [];
    // Dòng kiểu cũ là [chỉ số, phần cộng thêm], không có phẩm: quy ra điểm theo phẩm của món. Số sửa tay không được vượt khoảng của phẩm.
    const of = GEAR_GRADES.find((each) => each === line[2]);
    const [min, max] = linePointsOf(of ?? grade, realm);
    const points = of ? line[1] : Math.round(Number(line[1]) / GEAR_POINT[stat]);
    return [[stat, Math.round(readNumber(points, min, min, max)), of ?? grade]];
  });
  return [{
    uid: readCount(value.uid), id, set: setOf(id), grade, realm, level: Math.min(ENHANCE_MAX, readCount(value.level)), spent: readCount(value.spent),
    // Ô lưu chưa ghi riêng thì coi như toàn viên Trúc Cơ, vì trước đó chỉ có loại ấy rơi.
    spentHigh: Math.min(readCount(value.spent), value.spentHigh === undefined ? readCount(value.spent) : readCount(value.spentHigh)),
    price: readCount(value.price), lines, locked: value.locked === true,
  }];
}

/** Ô lưu từ trước khi có Huyền Tinh thì chưa có viên nào. */
function readCrystals(value: unknown): CrystalBag {
  return noCrystals().map((row, realm) => {
    const saved: unknown = Array.isArray(value) ? value[realm] : null;
    return row.map((_, level) => (Array.isArray(saved) ? readCount(saved[level]) : 0));
  });
}

/** Bậc tiến hóa không vượt bậc cao nhất đang có. Ô lưu cũ chưa có thì mọi chiêu là bản gốc. */
function readEvolved(value: unknown): Record<ManualSpellId, number> {
  const counts = readCounts(value, MANUAL_SPELL_IDS);
  for (const id of MANUAL_SPELL_IDS) counts[id] = Math.min(MANUALS.costs.length, counts[id]);
  return counts;
}

/** Ô lưu từ trước khi có trang bị thì túi trống. */
function readGear(value: unknown): GearBag {
  if (!isFields(value)) return emptyGearBag();
  const items = Array.isArray(value.items) ? value.items.flatMap(readGearItem) : [];
  const overflow = Array.isArray(value.overflow) ? value.overflow.flatMap(readGearItem) : [];
  const equipped: GearBag['equipped'] = {};
  const worn = isFields(value.equipped) ? value.equipped : {};
  const slots: Partial<Record<string, number>> = equipped;
  for (const slot of GEAR_SLOTS) {
    const item = items.find((each) => each.uid === worn[slot] && slotOf(each.id) === slot);
    if (item) slots[slot] = item.uid;
  }
  const nextUid = Math.max(1, readCount(value.nextUid), ...[...items, ...overflow].map((item) => item.uid + 1));
  return { items, equipped, overflow, nextUid, pity: readCount(value.pity) };
}

/** Số lượng theo mã, ô lưu cũ chưa có thì là 0. */
function readCounts<T extends string>(value: unknown, ids: readonly T[]): Record<T, number> {
  const data = (isFields(value) ? value : {}) as Fields;
  return Object.fromEntries(ids.map((id) => [id, readCount(data[id])])) as Record<T, number>;
}

function readTally(value: unknown): Record<TallyId, number> {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Fields;
  return { kills: readCount(data.kills), wins: readCount(data.wins), fuses: readCount(data.fuses), brews: readCount(data.brews), transfers: readCount(data.transfers), extracts: readCount(data.extracts) };
}

function readSave(data: Fields): SaveData {
  const records: SaveData['records'] = {};
  const stages = isFields(data.records) ? data.records : {};
  for (const stage of STAGE_IDS) {
    const presets = stages[stage];
    if (!isFields(presets)) continue;
    const byPreset: Partial<Record<PresetId, RunRecord>> = (records[stage] = {});
    for (const preset of PRESET_IDS) {
      const record = presets[preset];
      if (isFields(record)) byPreset[preset] = readRecord(record);
    }
  }
  const higher = isFields(data.tierStars) ? data.tierStars : {};
  const save: SaveData = {
    preset: readId(data.preset, PRESET_IDS, DEFAULT_PRESET),
    stage: readId(data.stage, STAGE_IDS, DEFAULT_STAGE),
    loadout: readLoadout(data.loadout),
    skills: Array.isArray(data.skills) ? readIds(data.skills, SKILL_IDS) : null,
    milestones: readIds(data.milestones, MILESTONE_IDS),
    openedStages: readIds(data.openedStages, STAGE_IDS),
    grantedSkills: readIds<CollectibleId>(data.grantedSkills, [...SKILL_IDS, ...SLOTTED_SPECIAL_IDS]),
    story: readIds(data.story, STORY_FLAGS),
    // Ô lưu từ trước khi có tiền và tu luyện thì bắt đầu từ 0.
    stones: Math.floor(readNumber(data.stones, 0, 0, Number.MAX_SAFE_INTEGER)),
    herbs: readHerbs(data.herbs),
    foundationPills: readCount(data.foundationPills),
    yaoCores: readCount(data.yaoCores),
    crystals: readCrystals(data.crystals),
    materials: readCounts(data.materials, MATERIAL_IDS),
    recipes: readIds(data.recipes, PILL_IDS),
    elixirs: readCounts(data.elixirs, PILL_IDS),
    carried: readCarried(data.carried),
    manuals: readCounts(data.manuals, MANUAL_ELEMENTS),
    evolved: readEvolved(data.evolved),
    gear: readGear(data.gear),
    bodyNodes: fitBodyNodes(readIds(data.bodyNodes, BODY_NODE_IDS)),
    tally: readTally(data.tally),
    bounties: readBounties(data.bounties, readBountyClaims(data.bountyClaims)),
    bountyClaims: readBountyClaims(data.bountyClaims),
    cleanPerilous: readIds(data.cleanPerilous, STAGE_IDS),
    bodyRefunded: data.bodyRefunded === true,
    bodyStages: readIds(data.bodyStages, STAGE_IDS),
    cultivation: Math.floor(readNumber(data.cultivation, 0, 0, CULTIVATION.layers * CULTIVATION_PHASES.length - 1)),
    perksSeen: readIds(data.perksSeen, CULTIVATION_PERK_IDS),
    loadoutSeen: readLoadoutSeen(data.loadoutSeen),
    stars: readStars(data.stars),
    tierStars: { hard: readStars(higher.hard), perilous: readStars(higher.perilous) },
    tamMa: TAM_MA_GRADES.find((grade) => grade === data.tamMa) ?? null,
    foundation: TAM_MA_GRADES.find((grade) => grade === data.foundation) ?? null,
    foundationStep: Math.floor(readNumber(data.foundationStep, 0, 0, FOUNDATION_TRAINING.steps)),
    skins: readIds(data.skins, PRESET_IDS),
    blackHair: data.blackHair === true,
    // Mốc bị gỡ (Trainer) thì không còn gì để báo.
    unseenChallenges: readIds(data.unseenChallenges, CHALLENGE_IDS).filter((id) => readIds(data.milestones, MILESTONE_IDS).includes(`challenge:${id}`)),
    playedAt: readNumber(data.playedAt, 0),
    records,
  };
  // Ô lưu cũ còn Ngưng Khí mà đang mặc đồ Trúc Cơ thì tháo ra, đồ vẫn nằm trong túi.
  for (const slot of GEAR_SLOTS) {
    const item = save.gear.items.find((each) => each.uid === save.gear.equipped[slot]);
    if (item && !canWear(item.realm, save.foundation !== null)) delete (save.gear.equipped as Partial<Record<GearSlot, number>>)[slot];
  }
  // Giá huyệt hoặc điều kiện đã đổi mà bản lưu vượt quá thì gỡ hết để chọn lại, không để điểm âm.
  const bodyNodes = affordBodyNodes(save);
  return { ...save, bodyNodes, bodyRefunded: save.bodyRefunded || bodyNodes.length < save.bodyNodes.length };
}

function readBounties(value: unknown, claims: BountyProgress): BountyProgress {
  const fields = isFields(value) ? value : {};
  return Object.fromEntries(BOUNTY_IDS.map((id) => [id, Math.floor(readNumber(fields[id], 0, 0, bountyGoal(id, claims[id])))])) as BountyProgress;
}

function readBountyClaims(value: unknown): BountyProgress {
  const fields = isFields(value) ? value : {};
  return Object.fromEntries(BOUNTY_IDS.map((id) => [id, readCount(fields[id])])) as BountyProgress;
}

const emptySave = (): SaveData => readSave({});

/** `localStorage`. Bị chặn hoặc hết chỗ thì giữ tạm trong bộ nhớ, để game vẫn chạy tới khi đóng trang. */
class BrowserStorage implements KeyValueStorage {
  private isBlocked = false;
  /** Những khoá không ghi được xuống trình duyệt. Null là đã xoá. */
  private readonly held = new Map<string, string | null>();

  get isPersistent(): boolean {
    return !this.isBlocked && this.held.size === 0;
  }

  get(key: string): string | null {
    const held = this.held.get(key);
    if (held !== undefined) return held;
    try {
      return localStorage.getItem(key);
    } catch {
      this.isBlocked = true;
      return null;
    }
  }

  set(key: string, text: string): void {
    this.write(key, text, () => localStorage.setItem(key, text));
  }

  remove(key: string): void {
    this.write(key, null, () => localStorage.removeItem(key));
  }

  private write(key: string, value: string | null, action: () => void): void {
    try {
      action();
      this.held.delete(key);
    } catch {
      this.held.set(key, value);
    }
  }
}

/** Ô lưu của một tài khoản: cùng tên khoá, thêm đuôi mã tài khoản, nên không lẫn với ô khách hay tài khoản khác. */
class ScopedStorage implements KeyValueStorage {
  constructor(private readonly base: KeyValueStorage, private readonly owner: string) {}

  get isPersistent(): boolean {
    return this.base.isPersistent;
  }

  get(key: string): string | null {
    return this.base.get(`${key}@${this.owner}`);
  }

  set(key: string, text: string): void {
    this.base.set(`${key}@${this.owner}`, text);
  }

  remove(key: string): void {
    this.base.remove(`${key}@${this.owner}`);
  }
}

/**
 * Nơi duy nhất đọc và ghi dữ liệu của người chơi. Mỗi lần dùng đều đọc lại từ nơi lưu, nên hai tab cùng mở không ghi đè
 * kỷ lục và cài đặt của nhau. Riêng ô đang dùng thì mỗi tab giữ của mình, để ván đang chơi không ghi sang ô tab khác vừa chọn. Chỉ gọi khi có việc rời rạc như kết thúc ván hay đổi cài đặt, không gọi theo frame.
 */
export class SaveStore {
  private slot = 0;
  /** Ô lưu thật đang dùng: của khách (`storage`) hoặc của tài khoản đang đăng nhập. */
  private home: KeyValueStorage;
  /** Nơi đọc ghi các ô lưu. Khác `home` khi đang dùng bản lưu tạm. */
  private slots: KeyValueStorage;
  /** Ô đang dùng của bản lưu thật, giữ trong lúc dùng bản lưu tạm. */
  private realSlot: number | null = null;
  /** Gọi sau mỗi lần một ô của bản lưu thật được ghi hoặc xoá. */
  onSlotChange: ((slot: number, isDeleted: boolean) => void) | null = null;

  constructor(private readonly storage: KeyValueStorage = new BrowserStorage()) {
    this.home = this.homeOf(storage.get(ACCOUNT_KEY));
    this.slots = this.home;
    this.readActiveSlot();
  }

  /** Tài khoản sở hữu các ô đang dùng, null là khách. */
  get account(): string | null {
    return this.storage.get(ACCOUNT_KEY);
  }

  /**
   * Chuyển sang ô lưu của một tài khoản, hoặc về ô khách. Người gọi phải đọc lại ô đang dùng.
   * @returns false nếu đang dùng bản lưu tạm nên chưa chuyển được
   */
  useAccount(userId: string | null): boolean {
    if (this.isDraft) return false;
    if (userId === null) this.storage.remove(ACCOUNT_KEY);
    else this.storage.set(ACCOUNT_KEY, userId);
    this.home = this.homeOf(userId);
    this.slots = this.home;
    this.readActiveSlot();
    return true;
  }

  /** Bỏ bản tạm của một tài khoản trên máy này, chỉ gọi khi mọi ô đã lên mạng. Bản `.sync-backup` được giữ. */
  clearAccount(userId: string): void {
    const cache = new ScopedStorage(this.storage, userId);
    cache.remove(ACTIVE_KEY);
    for (let slot = 0; slot < SAVE_SLOTS; slot++) {
      for (const suffix of ['', BACKUP_SUFFIX, GOOD_SUFFIX]) cache.remove(slotKey(slot) + suffix);
    }
  }

  private homeOf(userId: string | null): KeyValueStorage {
    return userId === null ? this.storage : new ScopedStorage(this.storage, userId);
  }

  private readActiveSlot(): void {
    const slot = Number(this.slots.get(ACTIVE_KEY));
    this.slot = this.isSlot(slot) ? slot : 0;
  }

  get isPersistent(): boolean {
    return this.storage.isPersistent;
  }

  /** Đang dùng bản lưu tạm. */
  get isDraft(): boolean {
    return this.slots !== this.home;
  }

  /** Ghi chú nhỏ của phần đồng bộ online (phiên đăng nhập, mốc đồng bộ). Luôn ghi thật, kể cả khi đang dùng bản tạm. */
  readNote(name: string): string | null {
    return this.storage.get(PREFIX + name);
  }

  writeNote(name: string, text: string | null): void {
    if (text === null) this.storage.remove(PREFIX + name);
    else this.storage.set(PREFIX + name, text);
  }

  /** Đọc nội dung xuất ra của một ô, có thể từ bản game cũ. Null là hỏng hoặc do bản game mới hơn ghi. */
  previewSlot(text: string): SaveData | null {
    try {
      return this.decode(text, SLOT_MIGRATIONS, readSave);
    } catch (error) {
      console.warn('Could not read a cloud save', error);
      return null;
    }
  }

  /** Đưa nội dung xuất ra của một ô về đúng dạng `exportSlot` của bản game này, để so bằng nhau được. */
  normalizeSlot(text: string): string | null {
    const save = this.previewSlot(text);
    return save && JSON.stringify({ version: SLOT_MIGRATIONS.length + 1, data: save });
  }

  keepSyncBackup(slot: number, text: string): void {
    if (this.isSlot(slot)) this.slots.set(slotKey(slot) + SYNC_SUFFIX, sealText(text));
  }

  /** Từ đây mọi ô lưu, kể cả lựa chọn đang dùng ô nào, đọc ghi ở nơi khác. Cài đặt không đổi. */
  openDraft(create: (base: KeyValueStorage) => KeyValueStorage): void {
    this.realSlot ??= this.slot;
    this.slots = create(this.home);
  }

  /** Bỏ bản lưu tạm và trở lại đúng ô của bản lưu thật. */
  closeDraft(): void {
    this.slots = this.home;
    this.slot = this.realSlot ?? this.slot;
    this.realSlot = null;
  }

  loadSettings(): Settings {
    return this.read(this.storage, SETTINGS_KEY, SETTINGS_MIGRATIONS, sanitizeSettings) ?? sanitizeSettings({});
  }

  /** Ghi phần muốn đổi vào cài đặt đang lưu. Trả về cài đặt đầy đủ sau khi đổi. */
  changeSettings(changes: Partial<Settings>): Settings {
    const settings = sanitizeSettings({ ...this.loadSettings(), ...changes });
    this.write(this.storage, SETTINGS_KEY, SETTINGS_MIGRATIONS, settings);
    return settings;
  }

  /** Ô đang dùng, đếm từ 0. */
  get activeSlot(): number {
    return this.slot;
  }

  /** @returns false nếu không có ô đó */
  selectSlot(slot: number): boolean {
    if (!this.isSlot(slot)) return false;
    this.slot = slot;
    this.slots.set(ACTIVE_KEY, String(slot));
    return true;
  }

  /** Null là ô trống. */
  loadSlot(slot: number): SaveData | null {
    const key = slotKey(slot);
    const stored = this.slots.get(key);
    if (stored === null) return null;
    const save = this.openSlotText(key, stored);
    if (save) return save;
    // Chuỗi đang có sai chữ ký hoặc hỏng: cất lại để tra, rồi lấy bản tốt gần nhất.
    this.slots.set(key + BACKUP_SUFFIX, stored);
    const good = this.slots.get(key + GOOD_SUFFIX);
    const restored = good === null ? null : this.openSlotText(key, good);
    if (good !== null && restored) this.slots.set(key, good);
    console.warn(`Could not read ${key}, ${restored ? 'restored the last good copy' : 'no good copy to restore'}; original kept in ${key}${BACKUP_SUFFIX}`);
    return restored;
  }

  loadSlots(): (SaveData | null)[] {
    return Array.from({ length: SAVE_SLOTS }, (_, slot) => this.loadSlot(slot));
  }

  /** Nội dung đang lưu của một ô, để xuất ra file. Null là ô trống. */
  exportSlot(slot: number): string | null {
    const save = this.isSlot(slot) ? this.loadSlot(slot) : null;
    return save && JSON.stringify({ version: SLOT_MIGRATIONS.length + 1, data: save });
  }

  /** Nội dung một ô khách trong lúc đang dùng ô của tài khoản, dạng như `exportSlot`. Null là trống hoặc hỏng. Chỉ đọc, không sửa ô khách. */
  exportGuestSlot(slot: number): string | null {
    if (!this.isSlot(slot)) return null;
    const stored = this.storage.get(slotKey(slot));
    const save = stored === null ? null : this.openSlotText(slotKey(slot), stored);
    return save && JSON.stringify({ version: SLOT_MIGRATIONS.length + 1, data: save });
  }

  /** Các ô khách để chép lên tài khoản. Null khi đang là khách. */
  loadGuestSlots(): (SaveData | null)[] | null {
    if (this.account === null) return null;
    return Array.from({ length: SAVE_SLOTS }, (_, slot) => {
      const text = this.exportGuestSlot(slot);
      return text === null ? null : this.previewSlot(text);
    });
  }

  /**
   * Ghi nội dung đọc từ file vào một ô, qua đúng các bước nâng cấp và kiểm tra như bản lưu trong trình duyệt.
   * @returns false nếu nội dung hỏng hoặc do bản game mới hơn ghi; lúc đó ô giữ nguyên
   */
  importSlot(slot: number, text: string): boolean {
    if (!this.isSlot(slot)) return false;
    try {
      this.writeSlot(slot, this.decode(text, SLOT_MIGRATIONS, readSave));
      return true;
    } catch (error) {
      console.warn('Could not import a save file', error);
      return false;
    }
  }

  /** Xoá hẳn một ô, kể cả bản sao của dữ liệu hỏng. Cài đặt không bị ảnh hưởng. */
  deleteSlot(slot: number): void {
    if (!this.isSlot(slot)) return;
    this.slots.remove(slotKey(slot));
    this.slots.remove(slotKey(slot) + BACKUP_SUFFIX);
    this.slots.remove(slotKey(slot) + GOOD_SUFFIX);
    if (!this.isDraft) this.onSlotChange?.(slot, true);
  }

  /** Nhớ nhân vật, màn và bộ kỹ năng vừa chọn. Ô trống thì được tạo ở đây. */
  rememberChoice(slot: number, choice: Pick<SaveData, 'preset' | 'stage' | 'loadout' | 'skills'>): void {
    this.writeSlot(slot, { ...(this.loadSlot(slot) ?? emptySave()), ...choice, playedAt: Date.now() });
  }

  /** Người chơi vừa mở bảng Bộ kỹ năng. Ô trống thì được tạo ở đây. */
  markLoadoutSeen(slot: number, skills: readonly CollectibleId[], slots: number): void {
    this.writeSlot(slot, { ...(this.loadSlot(slot) ?? emptySave()), loadoutSeen: { skills, slots } });
  }

  /** Người chơi vừa đóng bảng báo các mốc tu luyện này. */
  markPerksSeen(slot: number, ids: readonly CultivationPerkId[]): void {
    const save = this.loadSlot(slot);
    if (save) this.writeSlot(slot, { ...save, perksSeen: [...new Set([...save.perksSeen, ...ids])] });
  }

  /** Người chơi vừa đóng bảng "Đã nhận" của thử thách. */
  markBodyRefundSeen(slot: number): void {
    const save = this.loadSlot(slot);
    if (save) this.writeSlot(slot, { ...save, bodyRefunded: false });
  }

  setBlackHair(slot: number, blackHair: boolean): void {
    const save = this.loadSlot(slot);
    if (save) this.writeSlot(slot, { ...save, blackHair });
  }

  markChallengesSeen(slot: number): void {
    const save = this.loadSlot(slot);
    if (save) this.writeSlot(slot, { ...save, unseenChallenges: [] });
  }

  /** Ghi số sao của một lần thắng, chỉ giữ số cao nhất. */
  recordStars(slot: number, stage: StageId, count: number, tier: StageTier = 'normal'): void {
    const save = this.loadSlot(slot);
    if (!save) return;
    const stars = tier === 'normal' ? save.stars : save.tierStars[tier];
    if (count <= (stars[stage] ?? 0)) return;
    const next = { ...stars, [stage]: count };
    this.writeSlot(slot, tier === 'normal' ? { ...save, stars: next } : { ...save, tierStars: { ...save.tierStars, [tier]: next } });
  }

  /** Ghi thêm các mốc vừa đạt. */
  addMilestones(slot: number, reached: readonly MilestoneId[]): void {
    const save = this.loadSlot(slot) ?? emptySave();
    this.writeSlot(slot, { ...save, milestones: [...new Set([...save.milestones, ...reached])] });
  }

  /** Ghi phẩm của một lần thắng Tâm ma, chỉ giữ phẩm cao nhất. Trả về phẩm đang lưu. */
  recordTamMa(slot: number, grade: TamMaGrade): TamMaGrade {
    const save = this.loadSlot(slot) ?? emptySave();
    const best = bestTamMaGrade(save.tamMa, grade);
    this.writeSlot(slot, { ...save, tamMa: best, playedAt: Date.now() });
    return best;
  }

  /** Ghi thêm một chuyện vừa trải qua. Ô trống thì được tạo ở đây. */
  addStory(slot: number, flag: StoryFlag): void {
    const save = this.loadSlot(slot) ?? emptySave();
    this.writeSlot(slot, { ...save, story: [...new Set([...save.story, flag])], playedAt: Date.now() });
  }

  /** Mọi việc thêm hoặc bớt Linh Thạch và đồ đi qua đây: đọc bản lưu mới nhất, kiểm tra, rồi ghi đúng một lần. Không thành thì không ghi gì. */
  transact(slot: number, deal: Deal): DealResult {
    const result = settle(this.loadSlot(slot) ?? emptySave(), deal);
    if (result.isDone) this.writeSlot(slot, result.save);
    return result;
  }

  /** Ghi kết quả một ván. Trả về những kỷ lục vừa bị phá. */
  recordRun(slot: number, { stage, preset, isVictory, seconds, kills, boonPoints }: RunResult): RecordKind[] {
    const save = this.loadSlot(slot) ?? { ...emptySave(), preset, stage };
    const old = save.records[stage]?.[preset] ?? { wins: 0, fastestWin: null, longestRun: 0, mostKills: 0 };
    const broken: RecordKind[] = [];
    const next: RunRecord = { ...old };
    /** Kỷ lục nào đổi số thì ghi theo số điểm của ván này; ván không lấy thẻ thì xoá số cũ. */
    const note = (kind: RecordKind): void => {
      if (boonPoints === 0 && next.boonPoints?.[kind] === undefined) return;
      const points = { ...next.boonPoints };
      if (boonPoints > 0) points[kind] = boonPoints;
      else delete points[kind];
      next.boonPoints = points;
    };
    if (isVictory) {
      next.wins++;
      if (old.fastestWin === null || seconds < old.fastestWin) {
        next.fastestWin = seconds;
        note('fastestWin');
        broken.push('fastestWin');
      }
    }
    if (seconds > old.longestRun) {
      next.longestRun = seconds;
      note('longestRun');
      // Thắng thì điều đáng khoe là nhanh, không phải lâu.
      if (!isVictory) broken.push('longestRun');
    }
    if (kills > old.mostKills) {
      next.mostKills = kills;
      note('mostKills');
      broken.push('mostKills');
    }
    save.records[stage] = { ...save.records[stage], [preset]: next };
    save.playedAt = Date.now();
    this.writeSlot(slot, save);
    return broken;
  }

  private isSlot(slot: number): boolean {
    return Number.isInteger(slot) && slot >= 0 && slot < SAVE_SLOTS;
  }

  private writeSlot(slot: number, save: SaveData): void {
    this.storeSlot(slotKey(slot), JSON.stringify({ version: SLOT_MIGRATIONS.length + 1, data: save }));
    if (!this.isDraft) this.onSlotChange?.(slot, false);
  }

  private storeSlot(key: string, text: string): void {
    const sealed = sealText(text);
    this.slots.set(key, sealed);
    this.slots.set(key + GOOD_SUFFIX, sealed);
  }

  /** Null là chuỗi bị sửa, hỏng, hoặc do bản game mới hơn ghi. */
  private openSlotText(key: string, stored: string): SaveData | null {
    let text = openText(stored);
    // Bản game cũ ghi JSON thường và không có bản sao. Đã có bản sao mà gặp JSON thường thì là ghi đè từ ngoài vào.
    const isLegacy = text === null && stored.startsWith('{') && this.slots.get(key + GOOD_SUFFIX) === null;
    if (isLegacy) text = stored;
    if (text === null) return null;
    try {
      const save = this.decode(text, SLOT_MIGRATIONS, readSave);
      if (isLegacy) this.storeSlot(key, text);
      return save;
    } catch (error) {
      console.warn(`Could not decode ${key}`, error);
      return null;
    }
  }

  private write(storage: KeyValueStorage, key: string, migrations: readonly Migration[], data: object): void {
    storage.set(key, JSON.stringify({ version: migrations.length + 1, data }));
  }

  /** Ném lỗi khi chuỗi không đúng dạng hoặc do bản game mới hơn ghi. */
  private decode<T>(text: string, migrations: readonly Migration[], parse: (data: Fields) => T): T {
    const saved: unknown = JSON.parse(text);
    if (!isFields(saved) || !isFields(saved.data)) throw new Error('Unexpected save format');
    const { version } = saved;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1 || version > migrations.length + 1) {
      throw new Error(`Unsupported save version: ${String(version)}`);
    }
    return parse(migrations.slice(version - 1).reduce((data, migrate) => migrate(data), saved.data));
  }

  /** Dữ liệu hỏng, hoặc do bản game mới hơn ghi, thì cất một bản sao rồi coi như chưa có gì. */
  private read<T>(storage: KeyValueStorage, key: string, migrations: readonly Migration[], parse: (data: Fields) => T): T | null {
    const text = storage.get(key);
    if (text === null) return null;
    try {
      return this.decode(text, migrations, parse);
    } catch (error) {
      console.warn(`Could not read ${key}, keeping a copy in ${key}${BACKUP_SUFFIX}`, error);
      storage.set(key + BACKUP_SUFFIX, text);
      return null;
    }
  }
}

/**
 * @file Kênh sự kiện có kiểu giữa engine và UI React. `EngineEvents` khai báo mọi thông điệp.
 * `cmd:*` đi từ UI sang engine, còn lại đi từ engine sang UI. Sự kiện nội bộ của engine thì dùng `RunEvents`.
 * Thiên Nghịch Châu đi qua `pearl:change` và `cmd:pearl`. Trainer thẻ gửi `cmd:trainer-boon` và `cmd:trainer-pact`.
 * Tay cầm báo qua `gamepad:press` và `gamepad:change`.
 */
import type { CoopError } from '../net/CoopLink';
import type { LeaderboardId } from '../../data/leaderboard';
import type { RankRow } from './cloudApi';
import type { EvolvedTitle } from '../../data/manuals';
import type { ManualElement, ManualFragments, ManualSpellId } from '../../data/manuals';
import type { MaterialId, Materials, PillId } from '../../data/alchemy';
import type { BountyId } from '../../data/bounties';
import type { BodyNodeId } from '../../data/bodyTree';
import type { CrystalBag } from '../../data/enhance';
import type { GearSlot } from '../../data/gear';
import type { GearDrop } from '../systems/Gear';
import type { AnomalyId } from '../../data/anomalies';
import type { PadDirection, PadUiButton } from '../../data/gamepad';
import type { ChallengeId } from '../../data/challenges';
import type { HerbGrade } from '../../data/herbs';
import type { TamMaGrade } from '../../data/tamMa';
import type { CameraSettings } from '../../data/cameraConfig';
import type { CastKind } from '../character/CharacterAnimator';
import type { Indicators } from '../systems/OffscreenTracker';
import type { CharacterState, CharacterSubState, PresetId, TriggerAction } from '../../data/characterConfig';
import type { AfflictionKind, ElementWord } from '../../data/afflictions';
import type { ChampionId } from '../../data/champions';
import type { WantedState } from '../../data/wanted';
import type { EncounterId } from '../../data/encounters';
import type { EncounterStatus } from '../systems/EncounterSystem';
import type { BoonId } from '../../data/boons';
import type { ChestCue } from '../../data/chests';
import type { DamageElement } from '../../data/elements';
import type { BossId } from '../../data/enemies';
import type { Settings } from '../../data/settings';
import type { StageId } from '../../data/stages';
import type { StageTier } from '../../data/tiers';
import type { QTitle } from '../../data/skinSkills';
import type { FilmId } from '../../data/films';
import type { Destination, DialogueId, HubId, NpcId, BattleLineId } from '../../data/story';
import type { ActiveModifier, StatId } from '../../data/stats';
import type { PactId, PassiveId, UpgradeChoice } from '../../data/upgrades';
import type { SpriteEffectId } from '../../data/spriteEffects';
import type { SkillId, SlotLevels, SpecialLoadout, SpecialSkillId } from '../../data/skills';
import type { CollectibleId } from '../../data/unlocks';
import type { EnemyPortraits } from '../entities/enemyPortraits';
import type { CultivationPerkId } from '../../data/cultivation';
import type { CultivationState, CultivationStep } from '../systems/Cultivation';
import type { DamageEntry } from '../systems/DamageLedger';
import type { TestEnemyId, TestRules, TestSetup } from '../sandbox/TestRoom';
import type { Deal } from './deal';
import type { CloudError } from './cloudApi';
import type { RecordKind, SaveData } from './SaveStore';

/** Các thẻ đang chờ chọn, cùng số lượt đổi thẻ và bỏ qua còn lại trong ván. */
export interface LevelUpOffer {
  level: number;
  turn: number;
  choices: readonly UpgradeChoice[];
  rerolls: number;
  /** False khi hết lượt, hoặc không còn thẻ nào khác để đổi. */
  canReroll: boolean;
  skips: number;
  /** Kỹ năng đặc biệt vừa tự mở ở lần lên cấp này. */
  unlocked: readonly SpecialSkillId[];
  /** Sau lần này còn chừng này lần chọn nữa, ra liền nhau. */
  remaining: number;
  /** Chỉ số lúc này, để bảng xem trước tính "sau khi chọn". */
  stats: StatReport;
}

/** Hệ số cuối cùng của từng chỉ số, và những dòng đã tạo ra nó. */
export interface StatReport {
  values: Readonly<Record<StatId, number>>;
  modifiers: readonly ActiveModifier[];
}

/** Rương vừa mở. Phần thưởng đã nhận xong trước khi bảng hiện ra, nên bỏ qua hiệu ứng không làm đổi gì. */
export interface ChestOpening {
  /** Tăng sau mỗi rương. */
  turn: number;
  /** Vị trí của bậc trong `CHEST_TIERS`. */
  tier: number;
  /** Các nâng cấp đã nhận, theo thứ tự. Rỗng là mọi thứ đã tối đa, và rương hồi máu thay vào đó. */
  rewards: readonly UpgradeChoice[];
  /** Chỉ số trước khi nhận phần thưởng. */
  stats: StatReport;
  /** Mọi thứ rương này bốc trong đó, mỗi mã một mục, gồm cả `rewards`. Dùng để xếp vòng quay. */
  candidates: readonly UpgradeChoice[];
}

/** `MENU` là màn hình bắt đầu, `VILLAGE` là đi lại trong thôn. `VICTORY` và `GAME_OVER` bắt đầu từ lúc bảng tổng kết hiện ra. */
export type FlowPhase = 'MENU' | 'VILLAGE' | 'PLAYING' | 'VICTORY' | 'GAME_OVER';

/** Bộ kỹ năng mang vào ván: hai chiêu cho phím E, R và các kỹ năng thường mà thẻ lên cấp có thể ra. */
export interface SkillKit {
  loadout: SpecialLoadout;
  skills: readonly SkillId[];
  /** Số ô kỹ năng thường: số mang vào màn và cũng là số học được trong ván. */
  slots: number;
}

/** Thiên Nghịch Châu của ván: không có, còn, đang hỏi người chơi, hoặc đã dùng. */
export type PearlState = 'none' | 'ready' | 'offered' | 'used';

export interface RunSummary {
  /** Mảnh công pháp nhặt được, theo hệ. */
  manuals: Readonly<ManualFragments>;
  /** Trang bị rơi trong ván, kể cả món không vừa túi. */
  gear: readonly GearDrop[];
  /** Huyền Tinh nhặt được, số viên theo cấp. */
  crystals: readonly number[];
  /** Bậc của số Huyền Tinh đó, theo đồ của ải. */
  crystalRealm: number;
  /** Linh dược luyện đan và đan phương nhận được trong ván. */
  materials: Materials;
  recipes: readonly PillId[];
  /** Yêu Hạch boss vừa cho. */
  yaoCores: number;
  /** Túi đầy nên đã tự ghép lúc chốt ván. */
  autoFuse: { fused: readonly GearDrop[]; cost: number };
  seconds: number;
  kills: number;
  level: number;
  /** Số Thẻ Nghịch Thiên đã lấy. */
  pacts: number;
  /** Sát thương thật lên quái theo nguồn, nhiều nhất đứng trước. */
  damage: readonly DamageEntry[];
  /** Kỷ lục vừa bị phá trong ván này. */
  newRecords: readonly RecordKind[];
  /** Kỹ năng vừa mở trong ván này. */
  unlocked: readonly CollectibleId[];
  /** Thử thách vừa đạt trong ván này. Linh Thạch thưởng đã nằm trong `stones.total`, không nằm trong `earned`. */
  challenges: readonly ChallengeId[];
  /** Màn vừa mở trong ván này. */
  openedStages: readonly StageId[];
  /** Số ô kỹ năng thường sau khi ván này mở thêm một ô. Null là không mở ô nào. */
  newSkillSlots: number | null;
  /** Linh Thạch nhận được trong ván, đã gồm phần thưởng khi thắng, và tổng đang có sau khi nhận. */
  stones: { earned: number; total: number };
  /** Linh Thạch thưởng lần đầu thắng ải này, 0 là không có. Đã nằm trong `total`, không nằm trong `earned`. */
  firstClear: number;
  /** Sao của lần thắng này và sao cao nhất đang lưu. Null là thua, hoặc ván không được tính. */
  stars: { earned: number; best: number } | null;
  /** Bậc độ khó của ván. */
  tier: StageTier;
  /** Bậc khó hơn mà lần thắng này vừa mở cho ải. Null là không mở gì. */
  openedTier: StageTier | null;
  /** Số bậc tu luyện lúc kết thúc ván, để chỉ mục tiêu kế tiếp. */
  cultivation: number;
  /** Gốc linh dược boss rơi trong ván này. Null là không thắng, hoặc ván không được tính thưởng. */
  herb: HerbGrade | null;
  /** Ván đã dùng công cụ Debug làm dễ đi, nên không được tính kỷ lục, không có Linh Thạch và không mở kỹ năng hay màn. */
  isAssisted: boolean;
  /** Phẩm cao nhất đang lưu sau lần thắng Tâm ma này. Null là ván không ghi thành tích đó. */
  tamMaBest: TamMaGrade | null;
  /** Ván đã dùng Thiên Nghịch Châu: không tính kỷ lục, Linh Thạch và tỉ lệ rơi đồ đã giảm. */
  usedPearl: boolean;
  /** Ván này vừa làm Thiên Nghịch Châu thức tỉnh lần đầu. */
  pearlAwakened: boolean;
}

/** Màn hình loading đang chờ gì. */
export interface LoadState {
  /** Map đang tải, hoặc null khi đang tải ảnh dùng chung lúc mở game. */
  stage: Destination | null;
  /** Phần việc đã xong thật, 0..1. */
  progress: number;
  /** Có file không tải được. Chờ `cmd:load-retry` hoặc `cmd:load-skip`. */
  isFailed: boolean;
}

/**
 * Mọi thông điệp đi qua ranh giới engine/UI.
 * `cmd:*` đi từ UI -> engine; còn lại đi từ engine -> UI.
 */
/** Một lần chọn thẻ Cơ Duyên. `turn` tăng sau mỗi lần bốc, `step` là lần chọn thứ mấy trên `total`. */
export interface BoonOffer {
  turn: number;
  step: number;
  total: number;
  choices: readonly BoonId[];
  taken: readonly BoonId[];
  rerolls: number;
  canReroll: boolean;
  /** Chỉ số lúc này, để bảng xem trước tính "sau khi chọn". */
  stats: StatReport;
}

/** Một ô mà máy và tài khoản đang khác nhau, chờ người chơi chọn. Null là bên đó để trống. */
export interface CloudConflict {
  slot: number;
  local: SaveData | null;
  cloud: SaveData | null;
}

export interface CloudChoice {
  slot: number;
  keep: 'local' | 'cloud';
}

export interface Leaderboard {
  board: LeaderboardId;
  /** `signed-out` là phải đăng nhập mới xem được. */
  status: 'loading' | 'ready' | 'signed-out' | 'offline' | 'error';
  rows: readonly RankRow[];
  me: RankRow | null;
}

export interface CloudAccount {
  /** False khi bản build không có khoá Supabase: giao diện không hiện phần tài khoản. */
  isAvailable: boolean;
  /** Null là chưa đăng nhập. */
  username: string | null;
  /** `outdated` là bản trên mạng do bản game mới hơn ghi, cần tải lại trang. */
  status: 'idle' | 'syncing' | 'synced' | 'offline' | 'outdated' | 'error';
  error: CloudError | null;
  syncedAt: number | null;
  conflicts: readonly CloudConflict[];
}

/** Tình trạng chơi chung 2 người. `ended` là bạn chơi đã rời trong lúc đang chơi. */
export interface CoopState {
  status: 'idle' | 'opening' | 'waiting' | 'connecting' | 'ready' | 'playing' | 'ended';
  role: 'host' | 'guest' | null;
  code: string;
  stage: StageId | null;
  error: CoopError | null;
  /** Trận chung đang đứng chờ nút bấm của máy kia. */
  isWaiting: boolean;
  /** Giây còn lại để chọn thẻ, 0 là không ai đang chọn. */
  chooseSeconds: number;
  /** Phần máu của bạn chơi, 0..1; `null` là không có bạn chơi trên sân. */
  partnerHp: number | null;
  /** Ai đang gục: mình hay bạn chơi. */
  down: 'none' | 'self' | 'partner';
}

export interface EngineEvents {
  'coop:change': CoopState;
  /** Tạo phòng cho một ải, vào phòng bằng mã, chủ phòng bắt đầu, và rời phòng. */
  'cmd:coop-host': { stage: StageId };
  'cmd:coop-join': { code: string };
  'cmd:coop-start': Record<string, never>;
  'cmd:coop-leave': Record<string, never>;
  'account:change': CloudAccount;
  /** Đăng nhập, hoặc đăng ký khi `isNew`. */
  'cmd:account-sign-in': { username: string; password: string; isNew: boolean };
  'cmd:account-sign-out': Record<string, never>;
  'cmd:cloud-sync': Record<string, never>;
  /** Bỏ báo lỗi đăng nhập đang hiện. */
  'cmd:account-dismiss': Record<string, never>;
  'cmd:cloud-resolve': { choices: readonly CloudChoice[] };
  /** Mở một bảng xếp hạng: gửi thành tích của mình rồi tải bảng về. */
  'cmd:leaderboard': { board: LeaderboardId };
  'leaderboard:change': Leaderboard;
  /**
   * Một nút tay cầm vừa được bấm. `pause`, `stats`, `cards` là việc UI phải làm; `null` là nút khác (engine đã lo),
   * chỉ để những chỗ "bấm phím bất kỳ" nghe được.
   */
  'gamepad:press': { action: 'pause' | 'stats' | 'cards' | 'extreme' | null };
  /** Nút hoặc hướng cho menu và các bảng, phát ở mọi lúc; `isRepeat` là lặp lại do đang giữ hướng. */
  'gamepad:ui': { button: PadUiButton | PadDirection; isRepeat: boolean };
  /** Tay cầm vừa cắm hoặc rút. `wasInUse`: cái bị rút đang là thứ người chơi dùng. */
  'gamepad:change': { isConnected: boolean; isStandard: boolean; wasInUse: boolean };
  /** Rời rạc: chỉ gửi khi trạng thái hoặc sub-state thay đổi. */
  'state:change': { state: CharacterState; subState: CharacterSubState; previous: CharacterState };
  'hp:change': { hp: number; maxHp: number };
  /** Người chơi vừa dính độc, hoặc vừa hết. */
  'player:poison': { isPoisoned: boolean };
  'combo:change': { count: number };
  /**
   * Tên chiêu cần hiện lên. `x`, `y` là vị trí ngay trên đầu nhân vật, tính theo phần của khung hình từ góc trên bên trái.
   * `bagua` phát lúc bắt đầu dịch chuyển, `baguaBlast` phát lúc nổ.
   */
  'skill:title': { title: CastKind | EvolvedTitle | 'baguaBlast' | 'nguHanh' | 'extreme' | QTitle; x: number; y: number; isFoe?: boolean };
  'preset:change': { preset: PresetId };
  /** Các chiêu đang ở bản tiến hóa, để HUD và menu đổi icon. */
  'evolved:change': { spells: readonly ManualSpellId[] };
  /**
   * Bộ đang dùng, hai ô chiêu mở ở cấp nào, mọi thứ đã mở trong kho, và các màn đã mở. `practice` là bộ riêng cho ải Luyện tập,
   * chọn được cả thứ chưa mở; đang ở trong ải đó thì `loadout` và `skills` cũng là bộ này.
   */
  'loadout:change': SkillKit & { slotLevels: SlotLevels; unlocked: readonly CollectibleId[]; stages: readonly StageId[]; practice: SkillKit };
  /** Linh Thạch và cảnh giới của ô đang dùng. `steps` là mọi bậc của cảnh giới kèm giá, không đổi giữa các lần phát. */
  /** `isRaise`: vừa trả Linh Thạch để lên bậc này, nên bảng Nhân vật phát hiệu ứng. */
  'cultivation:change': CultivationState & { stones: number; steps: readonly CultivationStep[]; isRaise: boolean };
  'settings:change': Readonly<Settings>;
  /** `slot` là ô đang dùng, đếm từ 0. Ô trống là null. `isPersistent` bằng false là trình duyệt không cho lưu. */
  'save:change': { slot: number; slots: readonly (SaveData | null)[]; isPersistent: boolean };
  'timescale:change': { value: number };
  /** File lưu đã mã hoá xong, UI tải xuống cho người chơi. */
  'slot:file': { slot: number; name: string; data: Uint8Array<ArrayBuffer> };
  /** Kết quả nhập file vào một ô. */
  'slot:imported': { slot: number; isDone: boolean };
  /** Vừa nhặt được một món trang bị. */
  'gear:drop': { item: GearDrop };
  /** Vừa dọn túi: món tự ghép ra và tiền ghép, số món chờ đã bán và tiền thu, số món Địa, Thiên còn chờ, số món trong túi nếu gần đầy (0 là chưa). */
  'gear:bag': { fused: readonly GearDrop[]; cost: number; sold: number; stones: number; waiting: number; nearFull: number };
  'dummy:change': { isActive: boolean; isAttackEnabled: boolean };
  /** `wave` đếm từ 1; bằng 0 là chưa có đợt nào. */
  'horde:change': { isEnabled: boolean; wave: number };
  /** Cấp 0 là chưa có kỹ năng đó, quá cấp cuối là đã lên tối thượng. `isMaxLevel` là đã đạt cấp tối đa của màn. */
  'progress:change': {
    level: number;
    isMaxLevel: boolean;
    skills: Readonly<Record<SkillId, number>>;
    /** Cấp 0 là chưa có tu vi đó. */
    passives: Readonly<Record<PassiveId, number>>;
    /** Các Thẻ Nghịch Thiên đã lấy. Số thẻ cũng là bậc Thiên Phạt. */
    pacts: readonly PactId[];
    stats: StatReport;
    /** Số lần chọn thẻ đang chờ, xem `CARD_BATCH`. */
    pendingCards: number;
    /** Thẻ Cơ Duyên đã lấy trong ván, và tổng điểm của chúng. */
    boons: readonly BoonId[];
    boonPoints: number;
  };
  /** Hệ số sát thương theo hệ đang có trong ván (dị tượng, mốc bộ trang bị), để bảng Tab ghi đúng số sau buff. */
  'damage:scale': Readonly<Partial<Record<DamageElement, number>>>;
  /** Khác null là game đang dừng để chọn thẻ Cơ Duyên, chờ `cmd:boon`. */
  'boon:change': BoonOffer | null;
  /** Khác null là game đang dừng ở trạng thái LEVEL_UP, chờ `cmd:upgrade` hoặc `cmd:skip`. `turn` tăng sau mỗi lần bốc thẻ. */
  'levelup:change': LevelUpOffer | null;
  /** Khác null là game đang dừng để mở rương, chờ `cmd:chest-close`. */
  'chest:change': ChestOpening | null;
  /** Tinh anh vừa ra. */
  'champion:appeared': { id: ChampionId };
  /** Thanh Truy nã, null là ván này không có hoặc đã lỡ. `percent` là độ đầy. */
  'wanted:change': { state: WantedState; percent: number; left: number } | null;
  /** Thưởng vừa nhận khi hạ thủ lĩnh truy sát. */
  'wanted:reward': { stones: number; crystals: number; level: number; materials: number; hasRecipe: boolean };
  /** Sự kiện giữa trận vừa bắt đầu, xong hoặc lỡ. `stones` là Linh Thạch thưởng. Null là bị dọn đi, không báo gì. */
  'encounter:change': { id: EncounterId; state: 'active' | 'done' | 'failed'; stones?: number; goal?: number } | null;
  /** Đã đổi sức mạnh ở Tế đàn trong ván này chưa. */
  'altar:change': { isTaken: boolean };
  /** Liên tục, theo nhịp telemetry, chỉ gửi khi có sự kiện đang chạy. */
  'encounter:tick': Readonly<EncounterStatus>;
  'pause:change': { isPaused: boolean };
  /** `summary` chỉ khác null ở `VICTORY` và `GAME_OVER`. `stage` là màn đang chơi, hoặc màn vừa chơi khi ở menu. `isStory` là đang chơi cốt truyện: ở thôn, hoặc trong ván đi từ thôn. */
  /** Câu trong trận của ải đang chơi, null là không có gì để nói. */
  'story:line': { id: BattleLineId } | null;
  'flow:change': { phase: FlowPhase; stage: StageId; tier: StageTier; summary: RunSummary | null; isStory: boolean; isDuel: boolean; isCoop: boolean };
  'pearl:change': { state: PearlState };
  /** Trả lời bảng Thiên Nghịch Châu lúc vừa ngã xuống. */
  'cmd:pearl': { isUsed: boolean };
  /** Trận Tâm ma: số lần người chơi đã trúng đòn. Null là không ở trong trận đó. */
  'duel:change': { hits: number } | null;
  /** Độ kiếp ở đài bế quan. Chỉ có tác dụng ở thôn và khi đã đủ cảnh giới. */
  'cmd:tribulation': Record<string, never>;
  /** Bỏ qua cảnh độ kiếp đang chiếu. */
  'cmd:tribulation-skip': Record<string, never>;
  /** Đột phá Trúc Cơ ở đài bế quan. Cảnh chiếu xong thì engine phát `breakthrough:done`. */
  'cmd:breakthrough': Record<string, never>;
  'breakthrough:done': { grade: TamMaGrade; challenges: readonly ChallengeId[] };
  /** Cảnh độ kiếp đang chiếu. Null là không. */
  'tribulation:change': { canSkip: boolean; isBreakthrough?: boolean } | null;
  /** Ở thôn nên làm gì tiếp: `talk` là cha có chuyện muốn nói, `pearl` là Tư Đồ Nam có chuyện muốn nói, `gate` là ra cổng thôn, `portal` là tới truyền tống trận vì cổng đã khoá. `near` là người hoặc trận đang đứng đủ gần để bấm F. */
  'village:change': { hub: HubId; goal: 'talk' | 'pearl' | 'gate' | 'portal' | 'market'; near: NpcId | 'portal' | 'seclusion' | 'shop' | 'board' | 'memory' | null } | null;
  /** Đoạn thoại đang mở, nhân vật đứng yên chờ `cmd:dialogue-end`. */
  'dialogue:change': { id: DialogueId; isWhiteHair: boolean } | null;
  /** Phải chiếu phim này rồi mới vào ải. Chờ `cmd:film-end`. */
  'film:change': { id: FilmId };
  /** Trận boss vừa ngã ngũ, để boss nói câu cuối. Chỉ phát khi boss đang ở trên sân. */
  'boss:farewell': { id: BossId; isDefeated: boolean };
  /** Boss sắp xuất hiện, còn `BOSS_FLOW.warning` giây nữa. */
  'boss:warning': { id: BossId };
  /**
   * Boss vừa vào sân, hoặc vừa sang giai đoạn mới. Null là không có boss, kể cả khi ván vừa được đặt lại. Máu hiện tại nằm trong
   * `telemetry`. `phase` là số giai đoạn nổi giận đã qua, 0 là giai đoạn đầu. `phaseMarks` là phần máu lúc đổi từng giai đoạn.
   * `isUltimate` là giai đoạn này mở đầu bằng tuyệt kỹ tối thượng. `elements` là hệ của boss.
   */
  'boss:change': { id: BossId; maxHp: number; phase: number; isUltimate: boolean; phaseMarks: readonly number[]; elements: readonly DamageElement[]; isUnbeatable: boolean } | null;
  /** Một đòn vừa chạm vào con quái miễn nhiễm với hệ của nó. Nhiều nhất hai lần mỗi giây. */
  /** Boss hô tên đòn giữa trận: câu `shout` trong `lines` của boss. */
  'boss:shout': { id: BossId };
  'boss:immune': { element: DamageElement };
  /** Một con vừa bị hệ Thủy đóng băng, hoặc hai hệ vừa gặp nhau trên nó. `x`, `y` là chỗ trên đầu nó, tính như `skill:title`. Mỗi loại nhiều nhất bốn lần mỗi giây, và bỏ qua con ngoài khung hình. */
  'enemy:word': { word: ElementWord; x: number; y: number };
  /** Boss bắt đầu dồn lực cho đòn không né được, chỉ đỡ được. */
  'boss:crush': Record<string, never>;
  /** Cảnh boss xuất hiện đang chạy và trận đứng yên. Null là đã xong, bị bỏ qua hoặc ván vừa được đặt lại. */
  'boss:intro': { id: BossId } | null;
  /** Khác null là phải che màn hình để chờ tải. Giới hạn khoảng 12 Hz khi chỉ đổi `progress`, nên ghi vào DOM qua ref. */
  'load:change': LoadState | null;
  /** Hình nhỏ của từng loại quái và của tinh anh có hình riêng. Gửi một lần khi ảnh đã tải xong. */
  'portraits:change': EnemyPortraits;
  /** Tình huống đang mở trong Phòng thử, null là không ở đó. Chỉ có khi chạy trên máy. */
  'test:change': TestSetup | null;
  /** Trainer đang bật: các ô lưu là bản tạm trong bộ nhớ. Chỉ có khi chạy trên máy. */
  'trainer:change': {
    isOn: boolean;
    /** Đang chờ xác nhận tắt, vì bản tạm có tiến trình mới. */
    isAsking: boolean;
    /** Engine vừa được tạo, không phải người dùng vừa tắt. */
    isFresh: boolean;
  };
  'immortal:change': { isImmortal: boolean };
  /** Số vòng rồng của Giáng Long Chưởng bay quanh nhân vật. */
  'dragon-turns:change': { turns: number };
  'camera:change': CameraSettings;
  'fog:change': { isEnabled: boolean };
  'sprite-effects:change': { isEnabled: boolean };
  /** Liên tục: giới hạn khoảng 12 Hz. Ghi vào DOM qua ref, không dùng React state. */
  /** Trạng thái thanh sát ý (Cực Cảnh) và số lượt còn lại. `locked` là ván này không có, `spent` là hết lượt. */
  'extreme:change': { state: 'locked' | 'charging' | 'ready' | 'active' | 'spent'; uses: number };
  /** Tia sét "Tử" đầu tiên của lần bật vừa phóng: UI hiện chữ, mỗi lần bật một lần. */
  'extreme:death': null;
  /** Người chơi bấm V để bật Cực Cảnh. */
  'cmd:extreme': Record<string, never>;
  telemetry: {
    /** Thanh sát ý, 0..1. Đang bật thì là phần thời gian còn lại. */
    extreme: number;
    progress: number;
    fps: number;
    drawCalls: number;
    activeLoops: number;
    enemies: number;
    kills: number;
    /** Linh Thạch kiếm được trong ván, chưa nhân phần thưởng khi thắng. */
    stones: number;
    /** Số giây đã qua của ván, tính cả trận boss. */
    stageTime: number;
    /** Bằng 0 khi không có boss. */
    bossHp: number;
    /** Giây còn phải trụ trước boss không hạ được, null nếu không phải trận đó. */
    bossTimeLeft: number | null;
    /** Hiệu ứng boss đang dính: số tầng (0 là loại không có tầng) và độ đậm 0..1, mờ dần khi sắp hết. Mọi giá trị là 0 khi không có boss. */
    bossAfflictions: Readonly<Record<AfflictionKind, { stacks: number; strength: number }>>;
    xp: number;
    xpNeeded: number;
    /** Hồi chiêu của từng kỹ năng đặc biệt: số giây còn lại, và phần còn lại 0..1. Engine dùng lại cùng hai object, nên đọc ngay chứ đừng giữ. */
    specialCooldowns: Readonly<Record<SpecialSkillId, number>>;
    specialCooldownRatios: Readonly<Record<SpecialSkillId, number>>;
    dashCooldown: number;
    dashCooldownRatio: number;
    /** Linh lực một cú lướt ngắn cần lúc này (thẻ Cơ Duyên đổi được). */
    dashCost: number;
    /** Linh lực tối đa, để HUD đổi phần trăm của `guard` ra điểm và ghi giá theo phần trăm. */
    guardMax: number;
    /** Hồi chiêu của Ngũ Hành Đại Trận: giây còn lại và phần còn lại, 0 khi chưa kích hoạt. */
    fiveCooldown: number;
    fiveCooldownRatio: number;
    /** Phần hồi chiêu còn lại của từng kỹ năng thường, 0..1. Engine dùng lại cùng một object, nên đọc ngay chứ đừng giữ. */
    skillCooldowns: Readonly<Record<SkillId, number>>;
    /** Linh lực của trận hộ thân, 0..1. */
    guard: number;
    isGuardBroken: boolean;
  };

  /** Liên tục, cùng nhịp với `telemetry`: hướng của quái ngoài khung hình. */
  indicators: Indicators;
  /** Dị tượng của trận, null là không có. `turn` đổi mỗi lần đặt lại, để bảng báo hiện lại khi chơi lại. */
  'anomaly:change': { id: AnomalyId | null; turn: number };
  /** Trainer ép dị tượng cho các ván sau: `none` là không có, null là bốc như thường. Chỉ có khi chạy trên máy. */
  'cmd:anomaly-force': { id: AnomalyId | 'none' | null };
  /** Trainer đổi dị tượng ngay giữa trận. Chỉ có khi chạy trên máy. */
  'cmd:anomaly-set': { id: AnomalyId | null };

  'cmd:trigger': { action: TriggerAction };
  /** Đổi nhân vật. Đang chơi thì ván bắt đầu lại từ đầu. */
  'cmd:preset': { preset: PresetId };
  /** Để tóc đen hay tóc bạc sau khi đã mở Bạch phát. Chỉ ở thôn. */
  'cmd:hair': { isBlack: boolean };
  /** Chọn hai chiêu mang theo. Chỉ có tác dụng ở màn hình bắt đầu và ở thôn, và được lưu khi vào ván. `isPractice` là đổi bộ của ải Luyện tập, không lưu. */
  'cmd:loadout': { loadout: SpecialLoadout; isPractice?: boolean };
  /** Chọn bộ kỹ năng thường, cùng điều kiện với `cmd:loadout`. Engine bỏ thứ còn khoá và luôn giữ lại ít nhất một kỹ năng. */
  'cmd:skills': { skills: readonly SkillId[]; isPractice?: boolean };
  /** Không vào được ải vì bộ mang theo chưa đủ kỹ năng thường. UI mở bảng chọn. */
  'skills:short': { stage: StageId };
  /** Chỉ cần gửi phần muốn đổi. Tự lưu. */
  'cmd:settings': Partial<Settings>;
  /** Chuyển sang ô lưu khác. Chỉ có tác dụng ở màn hình bắt đầu. */
  'cmd:slot': { slot: number };
  /** Xoá hẳn một ô lưu, không hoàn tác được. Chỉ có tác dụng ở màn hình bắt đầu. */
  'cmd:slot-delete': { slot: number };
  /** Xin file lưu của một ô, trả lời bằng `slot:file`. */
  'cmd:slot-export': { slot: number };
  /** Ghi đè một ô bằng nội dung file. Chỉ có tác dụng ở màn hình bắt đầu. */
  'cmd:slot-import': { slot: number; data: ArrayBuffer };
  'cmd:timescale': { value: number };
  /** Chỉ cần gửi phần muốn đổi. */
  'cmd:dummy': { isActive?: boolean; isAttackEnabled?: boolean };
  'cmd:horde': { isEnabled: boolean };
  /** Thả ngay một lượng lớn quái để thử tải. */
  'cmd:horde-burst': { count: number };
  /** Chọn thẻ thứ `index`, đếm từ 0. Không có tác dụng khi game không chờ chọn. */
  'cmd:upgrade': { index: number };
  /** Mở bảng thẻ ngay, không chờ đủ số thẻ. Không có thẻ nào đang chờ thì không có tác dụng. */
  'cmd:cards': Record<string, never>;
  /** Đổi cả ba thẻ, hoặc bỏ lần chọn này để hồi máu. Hết lượt thì không có tác dụng. */
  'cmd:reroll': Record<string, never>;
  'cmd:skip': Record<string, never>;
  /** Đóng bảng mở rương và chơi tiếp. */
  'cmd:chest-close': Record<string, never>;
  'cmd:boon': { index: number };
  /** Trainer thêm hoặc bỏ một thẻ Cơ Duyên giữa trận. Chỉ có tác dụng khi chạy trên máy. */
  'cmd:trainer-boon': { id: BoonId; isOn: boolean };
  /** Trainer thêm hoặc bỏ thẳng một Thẻ Nghịch Thiên giữa trận. */
  'cmd:trainer-pact': { id: PactId; isOn: boolean };
  'cmd:trainer-boon-all': { isOn: boolean };
  'cmd:boon-reroll': Record<string, never>;
  /** Bảng mở rương vừa sang một nhịp, để phát tiếng đúng lúc. */
  'cmd:chest-cue': ChestCue;
  /** Tạm dừng hoặc chạy tiếp. Đang chọn thẻ lên cấp hoặc mở rương thì lệnh dừng không có tác dụng. */
  'cmd:pause': { isPaused: boolean };
  /** Bắt đầu ván mới ở màn này, với nhân vật đang chọn. Lần đầu vào ải có phim thì engine phát `film:change` trước. */
  /** `tier` bỏ trống là bậc Thường. */
  'cmd:start': { stage: StageId; tier?: StageTier };
  /** Vào thôn. Gửi sau phim mở đầu, hoặc ngay khi phim đã xem rồi. */
  /** `hub` bỏ trống là thôn. */
  'cmd:village': { hub?: HubId };
  /** Lĩnh thưởng một việc ở bảng treo thưởng. */
  /** `element`: hệ Mảnh công pháp muốn nhận, chỉ lệnh săn tinh anh cần. */
  'cmd:bounty-claim': { id: BountyId; element?: ManualElement };
  /** Tiến hóa chiêu bằng Mảnh công pháp ở nơi nghỉ. */
  'cmd:manual-evolve': { spell: ManualSpellId };
  /** Tải trước sân của thôn trong lúc phim đang chạy. */
  'cmd:village-preload': Record<string, never>;
  /** Phim vừa sang cảnh này, đếm từ 0, để phát giọng đọc. Null là phim đã xong hoặc bị bỏ qua. */
  'cmd:film': { id: FilmId; scene: number } | null;
  /** Phim giới thiệu của ải đã xong hoặc bị bỏ qua, vào ải. */
  'cmd:film-end': Record<string, never>;
  /** Nói chuyện với người đang đứng gần. */
  'cmd:talk': Record<string, never>;
  /** Bảng nhân vật hoặc bảng Chọn Ải vừa mở hoặc đóng ở thôn. Đang mở thì nhân vật đứng yên. */
  'cmd:village-panel': { isOpen: boolean };
  /** Trả Linh Thạch để lên một bậc tu luyện. Chỉ có tác dụng ở thôn và khi đủ tiền. */
  'cmd:cultivate': Record<string, never>;
  'cmd:foundation-train': Record<string, never>;
  /** Người chơi vừa mở bảng Bộ kỹ năng, nên nút đó thôi phát sáng. */
  'cmd:loadout-seen': Record<string, never>;
  /** Người chơi đã bấm đóng bảng "Đã nhận" của thử thách. */
  'cmd:challenges-seen': Record<string, never>;
  /** Người chơi đã đọc báo huyệt Thể Tu bị gỡ do đổi giá. */
  'cmd:body-refund-seen': Record<string, never>;
  /** Người chơi đã bấm đóng bảng báo các mốc tu luyện này. */
  'cmd:perks-seen': { ids: readonly CultivationPerkId[] };
  /** Ghép linh dược ở cấp này lên cấp trên. Chỉ có tác dụng ở thôn. */
  'cmd:herb-fuse': { grade: HerbGrade };
  /** Mua một viên Trúc Cơ Đan ở Thương Các. Chỉ có tác dụng ở thôn. */
  'cmd:pill-buy': Record<string, never>;
  /** Mặc, tháo, khoá, bán một món trang bị. Chỉ có tác dụng ở thôn. */
  /** Khai mở một huyệt Thể Tu, chỉ ở thôn. */
  'cmd:body-open': { node: BodyNodeId };
  /** Tẩy điểm Thể Tu. */
  'cmd:body-reset': Record<string, never>;
  'cmd:gear-equip': { uid: number };
  'cmd:gear-unequip': { slot: GearSlot };
  'cmd:gear-lock': { uid: number };
  'cmd:gear-sell': { uid: number };
  'cmd:gear-sell-many': { uids: readonly number[] };
  /** Ghép ba món cùng ô cùng phẩm. */
  'cmd:gear-fuse': { uids: readonly number[] };
  /** Món vừa ghép ra. */
  'gear:fused': { item: GearDrop };
  /** Túi đầy ở bảng tổng kết: bán `sell` để lấy `take`. */
  'cmd:gear-swap': { take: number; sell: number };
  /** Đập cường hoá: `bet` là số Huyền Tinh bỏ vào lò theo bậc và cấp. Trả lời bằng `enhance:result`. */
  'cmd:gear-enhance': { uid: number; bet: CrystalBag };
  'enhance:result': { uid: number; isSuccess: boolean; refund: number };
  'cmd:gear-transfer': { from: number; to: number };
  'cmd:gear-extract': { uid: number };
  'cmd:crystal-fuse': { realm: number; level: number; times: number };
  /** Tách viên cấp `level` thành ba viên cấp dưới. */
  'cmd:crystal-split': { realm: number; level: number; times: number };
  /** Mua Huyền Tinh ở Thương Các. */
  'cmd:crystal-buy': { count: number };
  /** Luyện một viên đan. Trả lời bằng `alchemy:result`. */
  'cmd:alchemy-brew': { id: PillId };
  /** Bật hoặc tắt mang loại đan này vào trận. */
  'cmd:alchemy-carry': { id: PillId };
  'alchemy:result': { id: PillId; isSuccess: boolean };
  /** Hiệu ứng luyện đã chạy xong: phát tiếng báo thành hay bại. */
  'cmd:alchemy-reveal': { isSuccess: boolean };
  /** Mua đan phương, bán linh dược ở Thương Các. */
  'cmd:recipe-buy': { id: PillId };
  'cmd:material-sell': { id: MaterialId; count: number };
  'cmd:herb-sell': { grade: HerbGrade };
  /** Uống viên đan ở ô `slot` giữa trận (phím 1, 2, 3). */
  'cmd:elixir': { slot: number };
  /** Đúng ba ô theo phím 1, 2, 3, null là ô trống. `total` là số giây của buff, để vẽ vạch thời gian. */
  'elixir:change': { slots: readonly ({ id: PillId; isUsed: boolean; seconds: number; total: number } | null)[] };
  /** Bỏ đan vào một ô mang theo, `id` null là tháo. */
  'cmd:alchemy-slot': { slot: number; id: PillId | null };
  /** Đoạn thoại đã nghe hết hoặc bị bỏ qua. */
  'cmd:dialogue-end': Record<string, never>;
  /** Tải lại những file vừa hỏng. */
  'cmd:load-retry': Record<string, never>;
  /** Chơi luôn với hình thay thế. Chỉ có tác dụng khi việc tải đã hỏng. */
  'cmd:load-skip': Record<string, never>;
  /** Bỏ qua cảnh boss xuất hiện. */
  'cmd:intro-skip': Record<string, never>;
  /** Chơi lại màn hiện tại từ đầu. */
  'cmd:restart': Record<string, never>;
  /** Bỏ ván hiện tại và về màn hình bắt đầu. */
  'cmd:menu': Record<string, never>;
  /** Gọi boss ngay, không chờ hết giờ, dùng để thử. */
  'cmd:boss': Record<string, never>;
  /** Gọi ngay một tinh anh, dùng để thử. */
  'cmd:champion': Record<string, never>;
  /** Lấy ngay một Thẻ Nghịch Thiên, dùng để thử. */
  'cmd:pact': Record<string, never>;
  /** Cạn máu thì đầy lại chứ không thua, dùng để thử. */
  'cmd:immortal': { isImmortal: boolean };
  /** Cộng đủ XP để lên một cấp, dùng để thử. */
  'cmd:level-up': Record<string, never>;
  /** Mở một tình huống trong Phòng thử. Mọi lệnh `cmd:test-*` chỉ có tác dụng khi chạy trên máy, và không ghi gì vào ô lưu. */
  'cmd:test-open': { setup: TestSetup };
  /** Dựng lại tình huống với kỹ năng, luật và quái đang chọn. */
  'cmd:test-reset': Record<string, never>;
  /** Cấp 0 là bỏ kỹ năng, quá cấp cuối là tối thượng. Có tác dụng ngay. */
  'cmd:test-skill': { id: SkillId; level: number };
  /** Chỉ cần gửi phần muốn đổi. */
  'cmd:test-change': Partial<TestRules & Pick<TestSetup, 'loadout' | 'anomaly'>>;
  /** Thả thêm quái quanh người chơi. Boss thì dọn sân trước. */
  'cmd:test-release': { id: TestEnemyId; count: number };
  'cmd:test-clear': Record<string, never>;
  /** Bật thì chuyển sang bản lưu tạm, tắt thì về menu với bản lưu thật. Bản tạm có tiến trình mới thì phải có `isConfirmed` mới tắt. Chỉ có tác dụng ở menu và ở thôn, khi chạy trên máy. */
  'cmd:trainer-set': { isOn: boolean; isConfirmed?: boolean };
  /** Một thay đổi lên ô đang dùng của bản lưu tạm. */
  'cmd:trainer-apply': { deal: Deal };
  /** Đổi số vòng rồng bay quanh nhân vật từ lần tung chiêu sau, dùng để thử. */
  'cmd:dragon-turns': { turns: number };
  /** Chỉ cần gửi những thông số muốn đổi. */
  'cmd:camera': Partial<CameraSettings>;
  'cmd:fog': { isEnabled: boolean };
  /** Bật tắt hiệu ứng sprite sheet pixelfx. Tắt thì về hiệu ứng shader. */
  'cmd:sprite-effects': { isEnabled: boolean };
  /** Phát trọn một hiệu ứng trước mặt người chơi để xem thử, không gây sát thương. */
  'cmd:sprite-preview': { id: SpriteEffectId };
}

export type EventName = keyof EngineEvents;
type Handler<K extends EventName> = (payload: EngineEvents[K]) => void;

/**
 * Pub/sub nhỏ có kiểu. Payload cuối của mỗi sự kiện engine được ghi nhớ, nên component đăng ký
 * với `replay` sau khi engine đã chạy vẫn nhận được giá trị hiện tại.
 */
export class EventBus {
  private readonly handlers = new Map<EventName, Set<Handler<never>>>();
  private readonly last = new Map<EventName, unknown>();

  /** Đăng ký nhận sự kiện. Trả về hàm huỷ đăng ký, nên có thể return thẳng từ `useEffect`. */
  on<K extends EventName>(name: K, handler: Handler<K>, options?: { replay?: boolean }): () => void {
    let set = this.handlers.get(name);
    if (!set) this.handlers.set(name, (set = new Set()));
    set.add(handler as Handler<never>);
    if (options?.replay && this.last.has(name)) handler(this.last.get(name) as EngineEvents[K]);
    return () => {
      set.delete(handler as Handler<never>);
    };
  }

  emit<K extends EventName>(name: K, payload: EngineEvents[K]): void {
    if (!name.startsWith('cmd:')) this.last.set(name, payload);
    this.handlers.get(name)?.forEach((handler) => (handler as Handler<K>)(payload));
  }
}

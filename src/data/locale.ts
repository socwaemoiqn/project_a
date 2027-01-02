/**
 * @file Toàn bộ chữ hiển thị trên UI, bằng tiếng Việt (mặc định) và tiếng Anh.
 * Các component trong src/components/ đọc chữ từ đây. Thêm chữ mới thì khai báo trong `Strings` rồi viết đủ cả hai ngôn ngữ. Bảng phím ở `controlList`, bảng nút tay cầm ở `padList`.
 */
import type { ManualSpellId } from './manuals';
import type { MaterialId, PillId } from './alchemy';
import type { BodyNodeId, BodyPerkId, BodyStatId, BodyTierId } from './bodyTree';
import type { GearGrade, GearId, GearSetId, GearSlot } from './gear';
import type { HerbGrade } from './herbs';
import type { BoonId, BoonTier } from './boons';
import type { CameraSettingKey } from './cameraConfig';
import type { PresetId, TriggerAction } from './characterConfig';
import type { ChampionId } from './champions';
import type { StageTier } from './tiers';
import type { ChestTierId } from './chests';
import type { CultivationPerkId, CultivationPhase } from './cultivation';
import type { StatGroupId, StatId } from './stats';
import type { AfflictionKind, ElementWord, ReactionId } from './afflictions';
import type { DamageElement } from './elements';
import type { AnomalyId } from './anomalies';
import type { EncounterId } from './encounters';
import type { BossId, MinionId } from './enemies';
import type { RegionId } from './regions';
import type { GraphicsId } from './graphics';
import type { FilmId } from './films';
import type { VillageTime } from './story';
import type { BossWarningId, SettingSlider } from './settings';
import type { SpriteEffectId } from './spriteEffects';
import type { StageId } from './stages';
import type { TamMaGrade } from './tamMa';
import type { TipId } from './tips';
import type { PactId, PassiveId } from './upgrades';
import type { SkillId, SlottedSpecialId } from './skills';
import type { ChallengeGroup, ChallengeId } from './challenges';
import type { MilestoneKind } from './unlocks';
import { WIKI_EN, WIKI_VI, type WikiStrings } from './wikiText';
import type { ChangeTag } from '../schema/changelog';

export type Lang = 'vi' | 'en';

/** Các chỉ số theo cấp của kỹ năng thường, xem `skills.ts`. */
export type SkillStat = 'damage' | 'cooldown' | 'count' | 'pierce' | 'radius' | 'width' | 'burn' | 'rings' | 'echoes' | 'chain';

/** Lúc boss nói giữa trận: nổi giận, tung tuyệt kỹ, bị hạ, hạ được người chơi. */
export type BossLineId = 'enraged' | 'lastStand' | 'shout' | 'ultimate' | 'defeated' | 'victorious';

export interface Strings {
  /** Mã vùng để viết số, ví dụ dấu phân cách hàng nghìn. */
  numberLocale: 'vi-VN' | 'en-US';
  title: string;
  /** Tên game viết hoa, chia dòng cho `TitleMark` vẽ. */
  titleLines: readonly string[];
  /** Dòng giới thiệu dưới tên game ở màn hình bắt đầu. */
  tagline: string;
  start: string;
  /** Nút vào phần cốt truyện ở menu. */
  continueGame: string;
  /** Tên từng đoạn phim, và tên bảng chọn phim để xem lại. */
  films: Record<FilmId, string>;
  /** Câu riêng của boss ở một ải, thay câu cùng mã trong `bosses[…].lines`, cho boss được dùng lại ở chương sau. */
  stageBossLines: Partial<Record<StageId, Partial<Record<BossLineId, string>>>>;
  filmList: string;
  prologueNext: string;
  prologueSkip: string;
  /** Tên và câu dẫn của thôn ở màn hình loading. Lời thoại thì ở story.ts. */
  village: { name: string; text: string };
  /** Việc nên làm tiếp khi đang ở thôn. */
  villageGoals: Record<'talk' | 'pearl' | 'gate' | 'portal' | 'market', string>;
  /** Phường thị, nơi nghỉ của Chương 2. */
  market: { name: string; text: string };
  toMarket: string;
  /** Lý do khoá khi còn Ngưng Khí: nút sang Phường thị và nút vào ải Chương 2. */
  marketNeedsFoundation: string;
  stageNeedsFoundation: string;
  useBoard: string;
  /** Trang Kỹ năng ở thôn (phím G). */
  skillsPage: { title: string; tabs: Record<'kit' | 'evolve' | 'secret', string>; secretNote: string };
  /** Tab Tiến hóa của trang Kỹ năng. `info` là mô tả từng chiêu đã làm bản tiến hóa. */
  manuals: {
    title: string; note: string; fragments: string; fragmentsOf: string; tierBase: string; tiers: readonly string[];
    evolve: string; done: string; soon: string; needFoundation: string; missing: string; source: string; owned: string;
    info: Record<ManualSpellId, string>; evolved: Record<ManualSpellId, string>;
    stage: string; stageHow: string; pick: string;
  };
  /** Bảng treo thưởng. `tasks` chứa `{count}`. */
  bounties: {
    title: string; note: string; progress: string; reward: string; claim: string; unfinished: string;
    ready: string; running: string; claimNow: string; reposted: string; claimed: string; repost: string; order: string; tierOnly: string;
    names: Record<'hunt' | 'champions' | 'victory', string>;
    tasks: Record<'hunt' | 'champions' | 'victory', string>;
  };
  /** Nút hiện khi đứng gần truyền tống trận và viên châu của Tư Đồ Nam. */
  usePortal: string;
  usePearl: string;
  /** Trận Tâm ma. `noteRecorded` dùng khi trận đi từ cảnh độ kiếp, `best` là nhãn của phẩm cao nhất đã đạt. */
  foundation: {
    baseSpeed: string;
    /** Tên bậc tu Trúc Cơ và chữ của `FoundationPanel`. */
    eyebrow: string; step: string; stepsTitle: string; stepsBonus: string; stepsNone: string; core: string; locked: string; lockedButton: string; view: string; stepsNext: string; stepsDone: string;
    realm: string; seclusion: string; riteTab: string; breakTab: string;
    /** `{grade}` là tên phẩm. */
    name: string;
    titles: Record<TamMaGrade, string>; noTitle: string;
    stats: Record<'damage' | 'maxHp' | 'spirit' | 'critChance' | 'finalAmp' | 'dodge' | 'finalReduce' | 'moveSpeed' | 'cooldown' | 'recovery' | 'rerolls', string>;
    compare: string; conditions: string;
    condCultivation: string; condDemon: string; condDemonAny: string; condHerb: string; condPill: string; condPillDone: string;
    howCultivation: string; howDemon: string; howHerb: string; howPill: string;
    owned: string; reached: string; higher: string; notReady: string; breakNow: string;
    confirmTitle: string; confirmCost: string; confirmGain: string; confirm: string;
    doneTitle: string; situ: string; keep: string; running: string;
  };
  duel: {
    title: string; text: string; hits: string; holding: string; grade: string; best: string;
    grades: Record<TamMaGrade, string>;
    won: string; lost: string; wonText: string; lostText: string; note: string; noteRecorded: string; retry: string;
  };
  /** Đài bế quan: nút mở, bảng Độ kiếp và cảnh độ kiếp. `need` là điều kiện còn thiếu, `{left}` là số lần nâng còn lại. */
  useSeclusion: string;
  useShop: string;
  useMemory: string;
  /** Sổ ký ức: xem lại phim và lời thoại. */
  memory: { title: string; tabs: Record<'films' | 'talks', string>; empty: Record<'films' | 'talks', string>; replay: string; before: string; after: string };
  /** Linh dược, túi đồ và Thương Các. */
  herbs: {
    bag: string; shop: string; names: Record<HerbGrade, string>; rate: string; owned: string; fuse: string; highest: string;
    pill: string; pillText: string; pillHeld: string; pillDone: string; price: string; buy: string;
    tabs: Record<'all' | 'equipment' | 'herbs' | 'pills', string>; herbText: string;
    /** `{count}` là số gốc cần, `{name}` là tên cấp ghép ra. */
    fuseInfo: string; shopText: string; coming: string;
  };
  rite: {
    title: string; text: string; current: string; required: string; requiredValue: string; need: string; ready: string;
    notYet: string; start: string; running: string; skip: string; pickSpecials: string;
  };
  /** Luyện đan: linh dược, đan và đan phương. `{count}` là số, `{stages}` là tên ải, `{rate}` là phần trăm, `{name}` là tên đan. */
  alchemy: {
    origin: string; recipes: string; stock: string; teacher: string; source: string;
    materials: Record<MaterialId, string>; pills: Record<PillId, string>; effects: Record<PillId, string>;
    unknown: string; ready: string; lacking: string; locked: string; dropOnly: string; atShop: string;
    brew: string; fee: string; rate: string; success: string; fail: string; owned: string; stored: string;
    carry: string; carrying: string; carryFull: string; carriedMark: string;
    shelfGoods: string; shelfRecipes: string; shelfHerbs: string; shopNote: string; recipe: string; recipeText: string; learned: string; needFoundation: string;
    sellNote: string; sell: string; sellAll: string; sellPrice: string; held: string; herbConfirm: string; confirm: string; cancel: string; nothing: string;
    battle: string; loot: string; yaoCore: string; newRecipe: string; brewing: string; shortHerbs: string; shortStones: string; slot: string; slotTag: string; emptySlot: string; slotNote: string; takeOut: string; status: Record<PillId, string>; lost: string; none: string; filters: Record<'all' | 'ready' | 'known' | 'unknown', string>;
  };
  /** Túi đồ: trạng thái trống, nút dẫn đường và nguồn thu thập. `{chapter}`, `{count}`, `{level}`, `{percent}` là số. */
  bagView: {
    /** Câu tả từng món ở khung phải. */
    lore: Record<HerbGrade | 'foundation' | 'yaoCore' | MaterialId | PillId, string>;
    have: string; usedFor: string; effect: string; learned: string; unlearned: string; inSlot: string; notCarried: string; notBattle: string; breakUse: string; yaoText: string; yaoUse: string; kinds: string; sort: string; sorts: Record<'grade' | 'count' | 'name', string>;
    nothing: string; showEmpty: string; sources: string; materialText: string; toFuse: string; toAlchemy: string; toStages: string;
    empty: Record<'all' | 'herbs' | 'pills' | 'crystals', string>; hint: Record<'all' | 'herbs' | 'pills' | 'crystals', string>;
    from: { chapter: string; minion: string; champion: string; boss: string; extract: string; fuse: string; split: string; shop: string; herbBoss: string; brew: string; recipeDrop: string; recipeShop: string; recipeEarly: string; yaoBoss: string };
  };
  /** Màn Chế tạo và Huyền Tinh. `{fee}` là Linh Thạch, `{level}` là cấp. */
  craft: {
    title: string; tabs: Record<'enhance' | 'transfer' | 'extract' | 'fuse' | 'alchemy' | 'relic', string>; soon: string; crystals: string;
    levelShort: string; keepPoints: string; modeFuse: string; modeSplit: string; ctaFuse: string; ctaSplit: string;
    crystal: string; worth: string; owned: string; realms: Record<1 | 2, string>; realmRule: string;
    furnace: string; furnaceEmpty: string; takeBack: string; clear: string; hint: string; noCrystal: string;
    rate: string; points: string; refundOn: string; rule: string; needMore: string; enhance: string; success: string; fail: string; maxed: string;
    noneEnhanced: string; pickSource: string; moveAsk: string; moveYes: string; moveLose: string; moveLoseLines: string; moveDone: string; pickTarget: string; noTarget: string; transfer: string; transferNote: string;
    extract: string; extractGet: string; extractNote: string; extractAsk: string; extractIntro: string; noneToExtract: string; extractDone: string; extractWorn: string; extractHigh: string; yesWorn: string; yesHigh: string; yes: string; no: string;
    fuse: string; split: string; most: string; fuseNote: string; locked: string; shopText: string; buyTen: string; fee: string;
    worn: string; stored: string; wornMark: string; noneHere: string; overAsk: string; overYes: string; maxedStats: string; activations: string;
  };
  /** Trang bị: tên ô, phẩm, bộ, tên riêng của từng món và chữ của Túi đồ. */
  gear: {
    origin: string; slots: Record<GearSlot, string>; grades: Record<GearGrade, string>; sets: Record<GearSetId, string>; names: Record<GearId, string>;
    setLabel: string; equip: string; needFoundation: string; unequip: string; lock: string; unlock: string; sell: string; count: string; empty: string;
    found: string; bagFull: string; swap: string; sold: string; autoFused: string; waiting: string; nearFull: string;
    filter: string; all: string; sortLabel: string; sorts: Record<'grade' | 'power' | 'newest' | 'slot' | 'set', string>; noneOfGrade: string;
    tab: string; toForge: string; toBrew: string; toGear: string; bare: string; totals: string; noTotals: string; capped: string; mainLine: string; subLines: string; rolled: string; points: string; setProgress: string; realmTags: Record<1 | 2, string>; setBonus: Record<GearSetId, readonly [two: string, four: string]>; noneForSlot: string;
    fuse: string; fuseAsk: string; fuseYes: string; fuseNo: string;
    sellMany: string; sellStop: string; sellHint: string; sellPickAll: string; sellPickGrade: string; sellClear: string;
    sellNone: string; sellButton: string; sellAsk: string; sellRare: string; sellYes: string; sellBack: string; sellTotal: string;
    power: string; advised: string; ratings: Record<'easy' | 'fit' | 'hard', string>; yours: string; drops: string; dropsBoss: string; dropsFinale: string;
  };
  /** Bảng thông tin nhân vật, phím C ở thôn. */
  characterInfo: string;
  /** Tiền, và tổng tiền trong bảng tổng kết. */
  stones: string;
  stonesTotal: string;
  cultivation: string;
  /** Tên cảnh giới, cũng là nhãn nguồn chỉ số. `{layer}` là số tầng, `{phase}` là tên kì. */
  realm: string;
  realmStep: string;
  cultivationPhases: Record<CultivationPhase, string>;
  cultivationBonus: string;
  maxSpirit: string;
  cultivate: string;
  /** `{count}` là số Linh Thạch còn thiếu. */
  stonesMissing: string;
  cultivationDone: string;
  /** `{layer}` là số tầng. */
  realmLayer: string;
  layerMilestone: string;
  /** Ba mốc đổi cách chơi của tu luyện. `{layer}` là tầng mở mốc. */
  perks: {
    title: string;
    noticeTitle: string;
    noticeText: string;
    layer: string;
    confirm: string;
    names: Record<CultivationPerkId, string>;
    texts: Record<CultivationPerkId, string>;
  };
  /** Mục tiêu gần nhất trên bảng tổng kết. `{count}` là số Linh Thạch còn thiếu, `{name}` tên bậc, `{perk}` tên mốc. */
  goals: { title: string; step: string; stepReady: string; stepReadyTouch: string; perk: string; perkReady: string };
  firstClear: string;
  /** Đánh giá sao của ải; `rules` theo thứ tự 1, 2, 3 sao. */
  stars: { title: string; label: string; best: string; rules: readonly [string, string, string]; hpRules: readonly [string, string, string] };
  /** Hỏi lại trước khi bỏ trận để về thôn. */
  leaveRun: { title: string; text: string; confirm: string };
  /** Chơi chung 2 người. */
  coop: {
    button: string; title: string; note: string; hostTitle: string; hostHint: string; locked: string; create: string;
    joinTitle: string; code: string; join: string; copy: string; copied: string; waitingGuest: string; connecting: string;
    joined: string; waitingHost: string; start: string; playing: string; left: string; waiting: string; choosing: string;
    alone: string; downSelf: string; downPartner: string; partnerHp: string;
    errors: Record<'code' | 'full' | 'version' | 'connect' | 'relay' | 'offline' | 'lost' | 'desync', string>;
  };
  /** Lời nhắc cạnh nút Bộ kỹ năng: lần đầu, khi có kỹ năng mới, khi có thêm ô. */
  loadoutNudge: { first: string; skill: string; slot: string };
  /** Nhãn trên thẻ kỹ năng vừa mở mà người chơi chưa xem. */
  freshSkill: string;
  /** `{slot}` là số thứ tự ô vừa mở, ở bảng tổng kết. */
  newSkillSlot: string;
  /** `{how}` là cách mở ô kỹ năng còn khoá. */
  lockedSlot: string;
  /** Bảng chọn thẻ lúc vào trận nhờ mốc tu luyện. */
  startCardTitle: string;
  startCardHint: string;
  layerDone: string;
  layerLocked: string;
  /** Cảnh giới kế tiếp ở đỉnh núi của trang Tu luyện, chưa mở. Điều kiện đầu tiên là xong cảnh giới này. */
  nextRealm: string;
  nextRealmLine: string;
  nextRealmNeeds: string;
  nextRealmList: readonly string[];
  /** Trang Chỉ số của bảng Nhân vật. */
  heroName: string;
  statGroups: Record<StatGroupId, string>;
  statLines: Record<StatId, string>;
  statOriginal: string;
  statNow: string;
  statSources: string;
  statNoSource: string;
  statRaisedByRealm: string;
  statRaisedByPassive: string;
  /** Chỉ số chưa có thứ gì tăng được. */
  statNotRaisedYet: string;
  toCultivation: string;
  /** Lời của Tư Đồ Nam ở đầu trang Tu luyện. */
  pearlName: string;
  pearlLine: string;
  /** Đầu trang Tu luyện khi chưa nhặt được Thiên Nghịch Châu: Vương Lâm tự vận khí. */
  selfName: string;
  selfLine: string;
  /** Câu khen khi vừa nâng bậc, mỗi lần một câu, và câu riêng cho bậc cuối. Giữ ngắn như `pearlLine`, vì khung chừa chỗ theo câu dài nhất. */
  pearlPraise: readonly string[];
  pearlPraiseComplete: string;
  /** Biển ngang khi sang tầng mới, và khi tới bậc cuối của cảnh giới. */
  breakthroughTitle: string;
  breakthroughComplete: string;
  talk: string;
  dialogueNext: string;
  dialogueEnd: string;
  dialogueSkip: string;
  toVillage: string;
  /** Dưới thanh tiến độ của màn hình loading. */
  loading: string;
  loadFailedShared: string;
  loadFailedStage: string;
  retry: string;
  /** Chơi luôn với hình thay thế khi có file không tải được. */
  playAnyway: string;
  /** Tên bảng chọn ải, cũng là nhãn của nút mở nó ở menu. */
  chooseStage: string;
  /** Nhãn cho trình đọc màn hình của bản đồ lớn. */
  worldMap: string;
  /** Tên tầng toàn cảnh của bảng Chọn Ải, cũng là chữ trên nút lui về đó. */
  world: string;
  pickChapter: string;
  /** Đã thắng mấy ải của chương. */
  chapterProgress: string;
  regions: Record<RegionId, { name: string; text: string }>;
  comingSoon: string;
  /** Huy hiệu trên ải nên đánh tiếp ở bảng Chọn Ải. */
  nextUp: string;
  stageStates: Record<'locked' | 'new' | 'won' | 'practice', string>;
  /** Luật của ải Luyện tập, hiện ở bảng Chọn Ải, menu và bảng tổng kết. */
  practiceNote: string;
  /** Bậc độ khó của ải. */
  tiers: {
    label: string; names: Record<StageTier, string>; badge: string; rating: string; normalEffects: string; effects: string;
    decimal: string; locked: Record<StageTier, string>; recordsNote: string; opened: string; wiki: string;
  };
  /** Hai khối phần thưởng ở bảng tổng kết, và lời chú của ô Linh Thạch. */
  loot: string;
  achievements: string;
  stonesHow: string;
  /** Thiên Nghịch Châu. `{seconds}`, `{hp}`, `{percent}` là số trong `PEARL`. */
  pearl: {
    name: string; ready: string; spent: string; lead: string; gainTitle: string; gainRewind: string; gainHp: string; gainGuard: string;
    priceTitle: string; priceStones: string; priceDrops: string; priceRecords: string; keeps: string; use: string; decline: string;
    /** Ba dòng ở bảng tổng kết. */
    usedNote: string; noHerb: string; awakened: string;
  };
  /** Lời nhắc trong bảng chọn bộ kỹ năng cho ải Luyện tập. */
  practiceBag: string;
  /** Cách mở của thứ hiện chưa có đường mở trong ải thật. */
  practiceOnly: string;
  /** Câu dẫn truyện của từng ải, hiện ở màn hình loading. */
  /** Dòng ở bảng Chọn Ải của ải Chương 2: hệ bị kháng, hệ sợ, tỉ lệ né và phần còn lại khi bị áp chế. */
  stageTraits: { resist: string; weak: string; dodge: string; suppressed: string };
  stageTexts: Record<StageId, string>;
  /** Bản một câu của `stageTexts`, hiện ở bảng chọn ải. */
  stageLines: Record<StageId, string>;
  /** Câu Vương Lâm nói lúc vừa vào ải, hiện trong trận. Ải nào không có thì thôi. */
  stageOpenings: Partial<Record<StageId, string>>;
  enterStage: string;
  duration: string;
  difficulty: string;
  rewards: string;
  /** `{count}` là số tinh anh của ải. */
  rewardChests: string;
  /** Cách nhận rương, hiện khi trỏ vào. */
  rewardChestsHow: string;
  /** `{name}` là tên ải mở được. */
  rewardStage: string;
  /** Hạng của quái. `minion` chỉ dành cho trình đọc màn hình. */
  foeKinds: Record<'minion' | 'champion' | 'boss', string>;
  /** Mô tả ngắn: đánh thế nào, sợ gì. */
  minions: Record<MinionId, { name: string; text: string }>;
  championTexts: Record<ChampionId, string>;
  /** Lời nhắc trong cảnh boss xuất hiện. */
  skipIntro: string;
  stages: Record<StageId, string>;
  playAgain: string;
  /** Nút ở bảng thắng, vào thẳng ải kế trong chương. */
  nextStage: string;
  toMenu: string;
  victory: string;
  victoryText: string;
  /** Thay `victoryText` khi boss không chết mà bỏ chạy. */
  fledText: string;
  gameOver: string;
  gameOverText: string;
  /** Nhãn của đồng hồ màn, trong ván và ở bảng tổng kết. */
  time: string;
  /** `enraged` hiện lúc boss gầm lên và sang mỗi giai đoạn sau, `ultimate` hiện thay vào khi giai đoạn đó mở đầu bằng tuyệt kỹ. */
  /** `ultimate` là tên tuyệt kỹ, chỉ cần khi boss có `frenzy`. `title` là danh hiệu và `quote` là câu thoại trong cảnh xuất hiện. `lines` là lời boss nói giữa trận, trận không dừng lại; câu `defeated` hiện thêm ở bảng thắng. */
  bosses: Record<BossId, { name: string; title: string; text: string; quote?: string; warning: string; enraged: string; ultimate?: string; lines?: Partial<Record<BossLineId, string>> }>;
  /** Nhãn dưới thanh máu của boss miễn nhiễm một hệ sát thương. */
  immunities: Record<DamageElement, string>;
  /** Dòng trên thanh máu của boss không hạ được, `{time}` là giờ còn phải trụ. */
  bossSurvive: string;
  /** Tên hệ trên huy hiệu của kỹ năng. */
  elements: Record<DamageElement, string>;
  /** Đứng trước các hệ khắc được một con quái. */
  weakTo: string;
  /** Hệ của kỹ năng khắc gì và bị gì khắc. Các chỗ trong ngoặc nhọn được điền từ elements.ts. */
  countersLine: string;
  /** Hiện trên cầu máu khi người chơi dính độc. */
  poisoned: string;
  /** Hiệu ứng mỗi hệ để lại, một dòng ngắn. Các chỗ trong ngoặc nhọn được điền số từ afflictions.ts. */
  afflictions: Record<AfflictionKind, string>;
  /** Quái kháng hiệu ứng tới đâu, điền số từ `AFFLICTION_RESIST`. */
  afflictionResist: string;
  /** Tên ngắn của từng hiệu ứng, cho trình đọc màn hình ở khung thông tin boss. */
  afflictionNames: Record<AfflictionKind, string>;
  /** Bật lên trên đầu quái vừa bị đóng băng, hoặc vừa có hai hệ gặp nhau. */
  elementWords: Record<ElementWord, string>;
  /** Sự kiện giữa trận: tên, luật lúc đang chạy, câu báo khi xong và khi lỡ. */
  encounters: Record<EncounterId, { name: string; rule: string; done: string; failed: string }>;
  /** Dị tượng của trận: tên, luật hiện lúc vào trận và trên HUD. `anomalyWiki` là đoạn trong Cẩm Nang. */
  anomalies: Record<AnomalyId, { name: string; rule: string }>;
  anomalyWiki: string;
  /** Hai hệ gặp nhau thì sao, điền số từ `REACTIONS`. */
  reactions: Record<ReactionId, string>;
  champions: Record<ChampionId, string>;
  /** Đứng sau tên tinh anh. */
  championAppears: string;
  /** Bảng xem trước chỉ số khi trỏ vào một thẻ trong trận. */
  forecast: Record<'title' | 'chestTitle' | 'stat' | 'now' | 'next' | 'before' | 'after' | 'none' | 'capped' | 'active' | 'dashCost' | 'damageTaken', string>;
  chestOpening: string;
  chestTiers: Record<ChestTierId, string>;
  /** Hiện khi mọi thứ đã tối đa, nên rương hồi máu. */
  chestMaxed: string;
  /** Nhãn cho trình đọc màn hình của hàng tỉ lệ. */
  chestOdds: string;
  /** Đứng sau số nâng cấp của một bậc. */
  chestUpgrades: string;
  chestTake: string;
  chestSkip: string;
  debug: string;
  summonBoss: string;
  summonChampion: string;
  takePact: string;
  immortal: string;
  states: Record<TriggerAction, string>;
  presets: Record<PresetId, string>;

  hp: string;
  /** Thanh linh lực của trận hộ thân, và chữ hiện khi trận vỡ. */
  guard: string;
  /** Nhãn của nút lướt. */
  dash: string;
  /** Tên chiêu Q, dùng cả trong bảng sát thương. */
  slam: string;
  /** Ngũ Hành Đại Trận: tên trận, tên cú đấm lúc đủ hệ, và các dòng báo còn thiếu gì. */
  nguHanh: string;
  nguHanhQuyen: string;
  /** Chiêu Q của skin Hắc Bào và Bạch Bào, cùng bản đủ ngũ hành. Mã ở skinSkills.ts. */
  honPhien: string;
  nguHanhPhien: string;
  huyenBangKiem: string;
  nguHanhKiem: string;
  fiveMissing: string;
  fiveReady: string;
  fiveComplete: string;
  /** Mô tả trận cho nút "!" và ô trên HUD. `{radius}`, `{damage}`, `{perLevel}`, `{steps}`, `{last}` là số trong `FIVE_FORMATION`. */
  fiveInfo: string;
  sword: string;
  dragon: string;
  /** Tên ngắn của Bát Hoang Lục Hợp, và hai vế hiện lên lúc dịch chuyển và lúc nổ. */
  bagua: string;
  baguaVerses: readonly [blink: string, blast: string];
  freeze: string;
  rain: string;
  fireSnake: string;
  tamXa: string;
  kiemTam: string;
  bangLien: string;
  cuuDang: string;
  tamSon: string;
  iceSpikes: string;
  vines: string;
  mountainSeal: string;
  soulSeal: string;
  /** Mô tả trong bảng chọn chiêu. Số trong `{...}` do `specialInfo.ts` điền từ dữ liệu. */
  specialTexts: Readonly<Record<SlottedSpecialId, string>>;
  /** Câu thêm dưới mô tả chiêu E, R có sát thương. */
  specialLevelNote: string;
  /** `{bonus}` và `{hp}` lấy từ unyieldingFist.ts. */
  slamText: string;
  /** `{bonus}` và `{hp}` như `slamText`. */
  honPhienText: string;
  huyenBangKiemText: string;
  /** Cẩm nang: skin khác đổi chiêu Q. */
  qSkinsNote: string;
  dashText: string;
  /** `{cost}`, `{stretch}`, `{hold}`, `{hit}` là phần trăm của linh lực tối đa đang có. */
  dashCosts: string;
  guardCosts: string;
  /** Tiêu đề bảng chọn bộ kỹ năng, và lời nhắc ở tab kỹ năng đặc biệt với `{key}` là phím của ô đang chọn. */
  loadout: string;
  loadoutHint: string;
  /** Nhãn của kỹ năng cuối cùng còn trong bộ, không bỏ ra được. */
  lastSkill: string;
  /** `{count}` kỹ năng đang mang, `{need}` số cần để vào ải. */
  needSkills: string;
  pickSkills: string;
  bagHint: string;
  bagFull: string;
  autoFill: string;
  resetBag: string;
  equip: string;
  unequip: string;
  /** `{key}` là phím của ô chiêu. */
  equipTo: string;
  equippedAt: string;
  locked: string;
  /** Theo sau là tên các kỹ năng trong bộ cần cùng một tu vi để lên tối thượng. */
  sharedPassive: string;
  /** Cách mở một kỹ năng còn khoá, `{name}` là tên màn hoặc tinh anh. */
  milestones: Record<MilestoneKind, string>;
  guardBroken: string;
  combo: string;
  progress: string;
  character: string;
  /** Trang Skin của bảng Nhân vật. `element` là "Sát thương hệ {element}". */
  skin: {
    blackHair: string;
    whiteHair: string;
    tab: string;
    origin: string;
    change: string;
    lore: Record<PresetId, string>;
    passive: string;
    noPassive: string;
    element: string;
    skillQ: string;
    skillFive: string;
    q: Record<PresetId, string>;
    five: Record<PresetId, string>;
    use: string;
    inUse: string;
    locked: string;
  };
  /** Trang Thử thách của bảng Nhân vật, và dòng báo vừa đạt ở bảng tổng kết. */
  challenges: {
    tab: string;
    specialGroup: string;
    groups: Record<ChallengeGroup, string>;
    all: string; filterGroup: string; filterStatus: string; noneShown: string; viewSkin: string; viewArt: string; toStages: string;
    /** "{done}" trên "{total}" của loại cộng dồn. */
    tally: string;
    /** Bảng báo ở thôn những thưởng được trao lúc mở ô lưu. */
    claimedTitle: string;
    claimedText: string;
    claimedConfirm: string;
    names: Record<ChallengeId, string>;
    goals: Record<ChallengeId, string>;
    /** "{done}" trên "{total}". */
    count: string;
    done: string;
    notDone: string;
    condition: string;
    reward: string;
    progress: string;
    /** Theo sau là số Linh Thạch, skin hoặc chiêu. */
    stones: string;
    skin: string;
    art: string;
    rules: string;
    /** "{done}" trên "{total}" ải đã đủ sao. */
    starStages: string;
    missing: string;
    tamMaBest: string;
    tamMaNone: string;
    foundationNone: string;
    /** Bậc cần thắng đã mở ở ải này chưa. "{stage}" là tên ải, "{tier}" là bậc cần thắng trước. */
    tierReady: string;
    tierLocked: string;
    /** Ba thử thách trong trận chỉ tính từ ải "{stage}". */
    fromStage: string;
    earned: string;
  };
  mute: string;
  unmute: string;
  inspector: string;
  timeScale: string;
  /** Thanh kéo số vòng xoay của Giáng Long Chưởng trong bảng Debug. */
  dragonTurns: string;
  trigger: string;
  reset: string;
  controls: string;
  controlList: readonly (readonly [keys: string, action: string])[];
  /** Tên Cực Cảnh, nhãn thanh sát ý và lời chú của nó. */
  extreme: string;
  extremeMeter: string;
  extremeHint: string;
  wanted: { label: string; warned: string; hunting: string; fled: string; caught: string; recipe: string };
  padControls: string;
  padList: readonly (readonly [buttons: string, action: string])[];
  /** Thanh gợi ý nút khi đi menu bằng tay cầm: bảng thường, bảng có tab, bảng chọn thẻ hay tổng kết, thoại và phim, ở thôn. */
  padHints: { readonly choose: string; readonly talk: string; readonly panel: string; readonly tabs: string; readonly village: string };
  padNotice: { readonly connected: string; readonly disconnected: string; readonly nonStandard: string };
  language: string;
  opponents: string;
  horde: string;
  /** Theo sau là số quái. */
  hordeBurst: string;
  spriteEffects: string;
  spriteToggle: string;
  spritePreview: Readonly<Record<SpriteEffectId, string>>;
  dummy: string;
  dummyAttacks: string;
  wave: string;
  enemies: string;
  kills: string;
  level: string;
  skillSlots: string;
  /** Nhãn cho trình đọc màn hình của cụm HUD ở mép dưới. */
  battleBar: string;
  /** Nhãn cho trình đọc màn hình của thanh tiến trình ở mép trên. */
  stageProgress: string;
  levelUp: string;
  levelUpHint: string;
  /** Theo sau là tên các kỹ năng đặc biệt vừa mở. */
  specialUnlocked: string;
  /** Theo sau là số cấp. */
  unlocksAt: string;
  /** Nhãn trên thẻ giới thiệu chiêu vừa mở, và chữ đứng trước tên phím. */
  justUnlocked: string;
  key: string;
  /** Ô thẻ chờ trên HUD. `{level}` là cấp bắt đầu gom, `{size}` là số thẻ để bảng tự mở. */
  cards: string;
  cardsText: string;
  /** Theo sau là số lần chọn thẻ còn lại. */
  cardsRemaining: string;
  /** Đứng trước mẹo chơi. */
  tip: string;
  tips: Readonly<Record<TipId, string>>;
  /** Nhãn của công tắc trong Cài đặt. */
  tipsToggle: string;
  /** Cây Thể Tu (trang của bảng Nhân vật). */
  body: {
    tab: string;
    realmTab: string;
    crit: string;
    notUnlocked: string;
    needFoundation: string;
    needVuong: string;
    refundTitle: string;
    refundText: string;
    noPoints: string;
    complete: string;
    total: string;
    totalHint: string;
    totalTitle: string;
    totalEmpty: string;
    skill: string;
    lockedPaths: Record<'arts' | 'heart', { name: string; note: string }>;
    title: string;
    left: string;
    spent: string;
    reset: string;
    resetConfirm: string;
    open: string;
    opened: string;
    needPrevious: string;
    needPoints: string;
    cost: string;
    pointUnit: string;
    locked: string;
    grandAt: string;
    sources: string;
    auraToggle: string;
    tiers: Record<BodyTierId, { name: string; realm: string; grand: string; grandDesc: string }>;
    nodes: Record<BodyNodeId, string>;
    effects: Record<BodyStatId | BodyPerkId, string>;
  };
  infoToggle: string;
  newUpgrade: string;
  /** Nhãn của Thẻ Nghịch Thiên, cũng dùng trong bảng tổng kết. */
  pact: string;
  tribulation: string;
  /** Dòng của thẻ sống lại: nhãn, và giá trị với {hp} là phần trăm máu. */
  pactRevive: string;
  pactReviveValue: string;
  pactNoHeal: string;
  pactNoHealValue: string;
  /** Hiện khi rê chuột vào bậc Thiên Phạt. */
  tribulationHint: string;
  /** `{interval}` là số giây giữa hai loạt sét, `{count}` là số tia mỗi loạt. */
  tribulationPace: string;
  /** Đứng trước nhịp của bậc kế tiếp. */
  tribulationNext: string;
  /** Tên hệ thẻ Cơ Duyên, câu dẫn trên bảng chọn, tên phẩm, câu mức bù ({count}, {hp}) và từng thẻ. */
  boon: string;
  boonHint: string;
  boonIntro: string;
  boonCost: string;
  boonTiers: Record<BoonTier, string>;
  boonPressure: string;
  boonPressureHint: string;
  boonChampion: string;
  boonPair: string;
  boonRecord: string;
  boons: Record<BoonId, { name: string; text: string }>;
  /** Tên bảng chỉ số, cũng là nhãn nút trong bảng tạm dừng. */
  stats: string;
  statsTabs: Record<'run' | 'stats', string>;
  statsSets: string;
  statsNoSet: string;
  statsNumbersNote: string;
  /** Kỹ năng đã mang vào ván nhưng chưa bốc được thẻ. */
  statsCarried: string;
  /** Tên cột của bảng từng cấp kỹ năng, khoá trùng tên trường trong skills.json. */
  skillColumns: Record<'damage' | 'cooldown' | 'count' | 'radius' | 'pierce' | 'chain' | 'echoes' | 'rings' | 'burn' | 'width' | 'collapse' | 'link' | 'bind' | 'burst' | 'spread' | 'sweep' | 'range' | 'speed' | 'knockback' | 'hitInterval' | 'chainRange' | 'burnTime' | 'burnInterval' | 'limit' | 'life' | 'armTime' | 'orbitDamage' | 'pierceDamage' | 'blastDamage' | 'orbitRadius' | 'pierceRadius' | 'blastRadius' | 'invulnerable' | 'holdMinion' | 'bonusMinion' | 'holdBoss' | 'bonusBoss' | 'duration' | 'moveBonus' | 'slow' | 'damageTaken' | 'pulses' | 'angle' | 'guard' | 'root' | 'delay' | 'harvest' | 'harvestMax' | 'interval', string>;
  fiveActive: string;
  fiveInactive: string;
  /** Giải thích cách gộp các dòng cộng thêm. */
  statsNote: string;
  statsSkills: string;
  statsSpecials: string;
  statsPassives: string;
  statsNone: string;
  /** Nhãn của thẻ tối thượng. */
  ultimate: string;
  /** Đứng trước tên tu vi hoặc kỹ năng cần có để lên tối thượng. */
  ultimateWith: string;
  /** Theo sau là số lượt còn lại. */
  reroll: string;
  skip: string;
  maxLevel: string;
  addLevel: string;
  pause: string;
  paused: string;
  resume: string;
  upgrades: Record<SkillId | PassiveId | PactId, { name: string; text: string }>;
  /** Dạng tối thượng của từng kỹ năng. */
  ultimates: Record<SkillId, { name: string; text: string }>;
  skillStats: Record<SkillStat, string>;
  passiveStats: Record<StatId, string>;
  /** Hàng kỹ năng và tu vi đang có trong bảng lên cấp. */
  owned: string;
  /** Đứng sau tên món đi kèm khi người chơi đã có nó. */
  partnerOwned: string;
  camera: string;
  cameraSettings: Record<CameraSettingKey, string>;
  cameraReset: string;
  fog: string;
  joystick: string;
  webglError: string;
  settings: string;
  settingGroups: Record<'sound' | 'experience', string>;
  settingTabs: Record<'general' | 'keys', string>;
  settingSliders: Record<SettingSlider, string>;
  graphics: string;
  graphicsLevels: Record<GraphicsId, string>;
  villageTime: string;
  villageTimes: Record<VillageTime, string>;
  bossWarning: string;
  bossWarnings: Record<BossWarningId, string>;
  /** Giải thích mức đang chọn, hiện ngay dưới các nút. */
  bossWarningNotes: Record<BossWarningId, string>;
  close: string;
  /** Tên hộp thoại nhật ký thay đổi, cũng là nhãn nút cạnh số version ở menu. */
  changelog: string;
  /** Ghi chú ở đầu hộp thoại, để trống thì không hiện. */
  changelogNote: string;
  changelogError: string;
  /** Nhãn của phiên bản đang chạy. */
  changelogCurrent: string;
  changelogMore: string;
  changeTags: Record<ChangeTag, string>;
  slots: string;
  /** Theo sau là số thứ tự của ô. */
  slot: string;
  slotEmpty: string;
  slotActive: string;
  slotUse: string;
  slotDelete: string;
  slotConfirm: string;
  slotConfirmAccount: string;
  slotsGuest: string;
  /** `{name}` là tên đăng nhập. */
  slotsAccount: string;
  slotExport: string;
  slotImport: string;
  slotOverwrite: string;
  slotFileNote: string;
  slotExported: string;
  slotImported: string;
  slotImportFailed: string;
  cancel: string;
  /** Theo sau là ngày. */
  lastPlayed: string;
  notPersistent: string;
  /** Tài khoản và đồng bộ ô lưu online. */
  account: {
    title: string; signIn: string; register: string; signOut: string; username: string; password: string; repeat: string;
    nameRule: string; passwordRule: string; mismatch: string; forgot: string; guest: string; signedIn: string;
    syncNow: string; syncing: string; synced: string; never: string; offline: string; outdated: string; reload: string;
    errors: Record<'taken' | 'credentials' | 'weak' | 'rate' | 'session' | 'unknown', string>;
    conflictTitle: string; conflictText: string; onDevice: string; onCloud: string; empty: string; keep: string; later: string;
    resolve: string; played: string; realm: string; stars: string; challenges: string;
    /** Hai chữ dùng khi `IS_ACCOUNT_REQUIRED`: nút chính ở menu và dòng nhắc trong hộp thoại. */
    playLocked: string; required: string;
  };
  leaderboard: {
    title: string; you: string; mine: string; rank: string; name: string; realm: string; power: string; refresh: string; empty: string; unranked: string;
    boards: Record<'realm' | 'power', string>;
    status: Record<'loading' | 'signed-out' | 'offline' | 'error', string>;
  };
  records: string;
  noRecords: string;
  recordKinds: Record<'fastestWin' | 'longestRun' | 'mostKills', string>;
  wins: string;
  /** Theo sau là tên các kỷ lục. */
  newRecord: string;
  /** Theo sau là tên các kỹ năng. */
  newSkills: string;
  /** Theo sau là tên các màn. */
  newStages: string;
  /** Hiện khi ván đã dùng công cụ Debug. */
  assisted: string;
  damageTitle: string;
  damageShare: string;
  damagePerSecond: string;
  damageTotal: string;
  /** Tên của đòn chém trong bảng sát thương. */
  slash: string;
  /** Đạn bay ngược về nhờ đỡ hoàn hảo, trong bảng sát thương. */
  reflect: string;
  /** Nguồn sát thương từ vật trên sân: thùng dầu, nước dẫn điện, cây đổ. */
  environment: string;
  gearBurst: string;
  phan_than: string;
  chan_song: string;
  /** Trang Cẩm Nang, chữ ở wikiText.ts. */
  wiki: WikiStrings;
}

const vi: Strings = {
  numberLocale: 'vi-VN',
  title: 'Nghịch Trần Giới',
  titleLines: ['NGHỊCH', 'TRẦN GIỚI'],
  tagline: 'Trụ vững trước bầy yêu ma, rồi diệt Yêu Vương.',
  start: 'Bắt đầu',
  continueGame: 'Tiếp tục',
  films: { prologue: 'Phim mở đầu', thien_chau: 'Viên châu trong hang sói', co_dam: 'Linh Mạch Cổ Đàm', ngoai_mon: 'Ngoại môn dậy sóng', chuong2_mo: 'Rời Hằng Nhạc', no_cu: 'Nợ cũ', dang_le: 'Đằng Lệ', quyet_minh: 'Quyết Minh Cốc', huyet_cuu: 'Huyết cừu', chuong2_ket: 'Vực ngoại chiến trường' },
  stageBossLines: { no_cu: { lastStand: 'Đằng gia cho ta thêm một lá phù. Đêm nay ngươi không qua được đâu!', defeated: 'Ta không lấy được... thì Đằng gia sẽ lấy.' } },
  filmList: 'Hồi ký',
  prologueNext: 'Bấm để sang cảnh tiếp theo',
  prologueSkip: 'Bỏ qua phim',
  village: { name: 'Thôn dưới núi', text: 'Khói bếp vừa lên. Cha đã ngồi trước sân, tay đẽo dở con rối gỗ.' },
  villageGoals: { talk: 'Tới gặp cha', pearl: 'Tư Đồ Nam có chuyện muốn nói. Tới bên viên châu', gate: 'Ra cổng thôn ở phía bắc để vào rừng', portal: 'Cổng thôn đã khoá. Tới truyền tống trận giữa thôn để đi tiếp', market: 'Nhận việc ở bảng treo thưởng, hoặc dùng truyền tống trận để vào ải' },
  market: { name: 'Phường thị', text: 'Chợ tu sĩ trên bến đá. Thuyền cập bờ, đèn lồng chưa tắt, người ta trả giá bằng Linh Thạch.' },
  toMarket: 'Đến Phường thị',
  marketNeedsFoundation: '🔒 Phường thị: cần đột phá Trúc Cơ',
  stageNeedsFoundation: 'Cần đột phá Trúc Cơ',
  useBoard: 'Bảng treo thưởng',
  skillsPage: { title: 'Kỹ năng', tabs: { kit: 'Bộ kỹ năng', evolve: 'Tiến hóa', secret: 'Yếu quyết' }, secretNote: 'Yếu quyết sắp có.' },
  manuals: {
    title: 'Công pháp', note: 'Gom Mảnh công pháp ở các ải Chương 2 rồi tiến hóa chiêu ngũ hành. Tiến hóa giữ vĩnh viễn.',
    fragments: 'Mảnh {element}', fragmentsOf: '{have}/{need} mảnh {element}', tierBase: 'Bản gốc', tiers: ['Bậc Trúc Cơ'],
    evolve: 'Tiến hóa ({count} mảnh)', done: 'Đã tiến hóa', soon: 'Sắp có', needFoundation: 'Cần Trúc Cơ', missing: 'Thiếu {count} mảnh',
    source: 'Rơi ở: {stages}. Lĩnh lệnh săn tinh anh ở bảng treo thưởng cũng được.', owned: 'Đang có',
    info: {
      sword: 'Thêm hai đường kiếm nhỏ chém chéo hai bên đường chính.',
      vines: 'Vùng dây rộng hơn, và sau nhịp cuối một chùm đại đằng trồi lên ở giữa.',
      iceSpikes: 'Vùng băng rộng hơn, và sau nhịp cuối thêm một đợt gai lớn.',
      fireSnake: 'Quạt lửa rộng hơn (90° thay vì 70°), và sau nhịp cuối ba đầu rắn nổ ở cuối ba làn.',
      mountainSeal: 'Sau ấn chính, hai ấn nhỏ giáng xuống hai bên.',
    },
    evolved: { sword: 'Kiếm Khí Tam Phân', vines: 'Cửu Đằng Tỏa', iceSpikes: 'Băng Liên Trận', fireSnake: 'Tam Xà Bạo', mountainSeal: 'Tam Sơn Ấn' },
    stage: 'Mảnh công pháp {element}', stageHow: 'Tinh anh rơi {champion} mảnh. Thắng ải được thêm {victory} mảnh. Dùng để tiến hóa chiêu ở trang Kỹ năng (phím G khi ở thôn).',
    pick: 'Chọn hệ Mảnh công pháp muốn nhận (+{count})',
  },
  bounties: {
    title: 'Bảng treo thưởng', note: 'Việc săn chỉ đếm ở các ải Chương 2.',
    ready: 'Sẵn sàng lĩnh thưởng', running: 'Đang tiến hành', claimNow: 'Nhận ngay', reposted: 'Đã treo thưởng mới!',
    claimed: 'Đã lĩnh: {count} lần', repost: 'Sau khi lĩnh thưởng, lệnh săn mới sẽ tự động treo lại, cần nhiều hơn và thưởng cao hơn.',
    order: 'Lệnh thứ {count}', tierOnly: 'chỉ tính bậc {tier} trở lên',
    progress: 'Tiến độ', reward: 'Thưởng {count} Linh Thạch', claim: 'Lĩnh thưởng', unfinished: 'Chưa đủ để lĩnh',
    names: { hunt: 'Diệt yêu', champions: 'Trảm tinh anh', victory: 'Trấn một phương' },
    tasks: { hunt: 'Diệt {count} yêu ma ở các ải Chương 2.', champions: 'Hạ {count} tinh anh ở các ải Chương 2.', victory: 'Thắng {count} trận ở các ải Chương 2.' },
  },
  usePortal: 'Chọn Ải',
  usePearl: 'Tu luyện',
  foundation: {
    eyebrow: 'Trúc Cơ · {grade}', step: '{phase} tầng {layer}', stepsTitle: 'Tu luyện Trúc Cơ', stepsBonus: 'Đang được cộng', core: 'Kết Đan', locked: 'Chưa đột phá. Chỉ xem trước, chưa tu được.', lockedButton: 'Cần đột phá Trúc Cơ', view: 'Xem cảnh giới Trúc Cơ', stepsNone: 'Chưa tu bậc nào.', stepsNext: 'Bậc kế cộng thêm', stepsDone: 'Đã viên mãn Trúc Cơ',
    baseSpeed: 'Tốc độ chạy cơ bản', realm: 'Trúc Cơ', seclusion: 'Bế quan', riteTab: 'Độ kiếp', breakTab: 'Đột phá', name: 'Trúc Cơ {grade}',
    titles: { pham: '', nhan: 'Nhân Đạo Chân Tu', dia: 'Địa Đạo Chân Nhân', thien: 'Thiên Đạo Chi Tử' }, noTitle: 'Không có danh hiệu',
    stats: { damage: 'Sát thương', maxHp: 'Máu tối đa', spirit: 'Hồi linh lực', moveSpeed: 'Tốc độ chạy', cooldown: 'Thời gian hồi', recovery: 'Giải bất lợi', rerolls: 'Lượt đổi thẻ', critChance: 'Tỉ lệ chí mạng', finalAmp: 'Sát thương cuối', dodge: 'Né tránh', finalReduce: 'Giảm thương cuối' },
    compare: 'So sánh bốn phẩm', conditions: 'Điều kiện',
    condCultivation: 'Ngưng Khí viên mãn', condDemon: 'Thắng Tâm ma, trúng tối đa {hits} đòn', condDemonAny: 'Thắng Tâm ma', condHerb: 'Một {herb}', condPill: 'Một Trúc Cơ Đan', condPillDone: 'Đan: đã dùng ở lần đầu',
    howCultivation: 'Tu luyện ở bảng Nhân vật (C).', howDemon: 'Độ kiếp ở đài này.', howHerb: 'Đang có {count}. Thắng Hậu sơn rơi {percent}%, hoặc ghép 3 gốc cấp dưới ở Túi đồ (B).', howPill: 'Đang có {count}. Mua ở Thương Các.',
    owned: 'Phẩm đang có', reached: 'Đã đạt phẩm này', higher: 'Đột phá được phẩm cao hơn', notReady: 'Chưa đủ điều kiện', breakNow: 'Đột phá',
    confirmTitle: 'Xác nhận đột phá', confirmCost: 'Sẽ mất', confirmGain: 'Nhận được', confirm: 'Đột phá ngay',
    doneTitle: 'Đột phá thành công', situ: 'Tư Đồ Nam: "Căn cơ đã vững. Chớ vội mừng, đường tu tiên của ngươi giờ mới bắt đầu."', keep: 'Tiếp tục tu luyện', running: 'Linh khí hội tụ...',
  },
  duel: {
    title: 'Tâm ma', text: 'Đối diện với cái bóng trong lòng mình.', hits: 'Trúng đòn', holding: 'Đang giữ phẩm', grade: 'Phẩm', best: 'Phẩm tốt nhất',
    grades: { thien: 'Thiên Đạo', dia: 'Địa Đạo', nhan: 'Nhân Đạo', pham: 'Phàm Đạo' },
    won: 'Phá được tâm ma', lost: 'Đạo tâm chưa vững', wonText: 'Cái bóng trong lòng đã tan.', lostText: 'Tâm ma thắng lần này. Thử lại ngay được.',
    note: 'Trận này không được ghi thành tích.', noteRecorded: 'Phẩm cao nhất được lưu lại, dùng khi đột phá Trúc Cơ.', retry: 'Thử lại',
  },
  useSeclusion: 'Bế quan',
  useShop: 'Thương Các',
  useMemory: 'Sổ ký ức',
  memory: { title: 'Sổ ký ức', tabs: { films: 'Phim', talks: 'Lời thoại' }, empty: { films: 'Chưa có phim nào để xem lại.', talks: 'Chưa có đoạn thoại nào để đọc lại.' }, replay: 'Xem lại', before: 'trước trận', after: 'sau trận' },
  herbs: {
    bag: 'Túi đồ', shop: 'Thương Các',
    names: { pham: 'Linh dược Phàm cấp', linh: 'Linh dược Linh cấp', thuong: 'Linh dược Thượng cấp', tien: 'Linh dược Tiên cấp' },
    rate: 'Cửu U Yêu Vương rơi {percent}%', owned: 'Đang có {count}', fuse: 'Ghép {count} → 1', highest: 'Cấp cao nhất',
    pill: 'Trúc Cơ Đan', pillText: 'Đan dược cần có cho lần đột phá Trúc Cơ đầu tiên.', pillHeld: 'Đang có sẵn một viên, chưa cần mua thêm.', pillDone: 'Đã đột phá Trúc Cơ, không cần đan nữa.',
    price: 'Giá {count} Linh Thạch', buy: 'Mua',
    tabs: { all: 'Tất cả', equipment: 'Trang bị', herbs: 'Linh dược', pills: 'Đan' },
    herbText: 'Cỏ cây hút linh khí, là vật dẫn khi đột phá. Cấp càng cao càng hiếm.',
    fuseInfo: '{count} gốc ghép thành 1 {name}',
    shopText: 'Nơi bày đan dược và bảo vật, giao dịch bằng Linh Thạch.', coming: 'Chờ khai mở',
  },
  rite: {
    title: 'Độ kiếp', text: 'Ngưng Khí viên mãn thì dẫn được thiên lôi. Vượt qua rồi còn phải thắng cái bóng trong lòng.',
    current: 'Cảnh giới', required: 'Cần đạt', requiredValue: 'Tầng 9 · Hậu kì', need: 'Còn {left} lần tu luyện nữa.', ready: 'Đã đủ cảnh giới.',
    notYet: 'Chưa đủ cảnh giới', start: 'Độ kiếp', running: 'Thiên lôi giáng xuống...', skip: 'Bỏ qua', pickSpecials: 'Chọn chiêu mang vào trận',
  },
  characterInfo: 'Nhân vật',
  stones: 'Linh Thạch',
  stonesTotal: 'Đang có',
  alchemy: {
    origin: 'Đan dược', recipes: 'Đan phương', stock: 'Linh dược đang có', source: 'rơi ở {stages}',
    teacher: 'Tư Đồ Nam: "Có dược mà không có phương thì nấu ra thuốc độc. Đan phương mua ở Thương Các, hoặc đoạt từ tay yêu thú."',
    materials: { huyet_sam: 'Huyết Sâm', han_tam: 'Hàn Tâm Thảo', u_minh: 'U Minh Hoa', xich_duong: 'Xích Dương Quả' },
    pills: { hoi_xuan: 'Hồi Xuân Đan', tinh_tam: 'Tĩnh Tâm Đan', cuong_sat: 'Cuồng Sát Đan', kim_cang: 'Kim Cang Đan', khinh_than: 'Khinh Thân Đan', chan_nguyen: 'Chân Nguyên Đan' },
    effects: {
      hoi_xuan: 'Hồi ngay 40% máu tối đa.',
      tinh_tam: 'Trong 60 giây: linh lực tối đa +30%, hồi linh lực nhanh hơn 50%.',
      cuong_sat: 'Sát thương +25% trong 20 giây.',
      kim_cang: 'Giảm 25% sát thương phải chịu trong 20 giây.',
      khinh_than: 'Di chuyển nhanh hơn 30% trong 20 giây.',
      chan_nguyen: 'Để dành cho lần đột phá Kết Đan. Không mang vào trận.',
    },
    unknown: 'Chưa học', ready: 'Luyện được', lacking: 'Thiếu dược', locked: 'Chưa có đan phương',
    dropOnly: 'Đan phương này chỉ rơi từ quái ở Chương 2.', atShop: 'Đan phương bán ở Thương Các, và cũng có thể rơi từ quái.',
    brew: 'Luyện đan', fee: '{count} Linh Thạch mỗi lần', rate: 'Tỉ lệ thành {rate}%. Thất bại chỉ mất Linh Thạch, linh dược còn nguyên.',
    success: 'Đan thành!', fail: 'Nổ lò!', owned: 'Đang có {count} viên.', stored: 'Chờ khai mở Kết Đan.',
    carry: 'Mang vào trận', carrying: '✓ Đang mang', carryFull: 'Đã mang đủ 3 loại', carriedMark: 'Mang',
    shelfGoods: 'Vật phẩm', shelfRecipes: 'Đan phương', shelfHerbs: 'Thu mua linh dược', shopNote: 'Học một lần, dùng mãi.', recipe: 'Đan phương {name}', recipeText: 'Học xong thì luyện được ở Chế tạo, trang Luyện đan.',
    learned: 'Đã học', needFoundation: 'Cần đột phá Trúc Cơ trước.', sellNote: 'Giá thu mua cố định. Linh dược Hậu sơn còn dùng để đột phá, hãy cân nhắc.', sell: 'Bán 1', sellAll: 'Bán hết', sellPrice: '{count} Linh Thạch một gốc', held: 'Đang có {count} gốc.',
    herbConfirm: 'Linh dược này còn dùng để đột phá. Bán 1 gốc lấy {count} Linh Thạch?', confirm: 'Bán', cancel: 'Giữ lại', nothing: 'Không còn gốc nào để bán.',
    brewing: 'Đang luyện…', shortHerbs: 'Thiếu linh dược', shortStones: 'Thiếu Linh Thạch', slot: 'Ô đan {key}', slotTag: 'Ô {key}', emptySlot: 'Ô trống', takeOut: 'Tháo', slotNote: 'Phím 1–3 hoặc chạm ô đan để dùng trong trận. Mỗi loại mang một viên. Luyện thêm ở Chế tạo, trang Luyện đan (phím H).', status: { hoi_xuan: 'Hồi 40% máu', tinh_tam: 'Linh lực tối đa +30%, hồi +50%', cuong_sat: 'Sát thương +25%', kim_cang: 'Giảm 25% sát thương nhận', khinh_than: 'Tốc chạy +30%', chan_nguyen: 'Để dành' }, lost: 'Mất {count} Linh Thạch, linh dược còn nguyên.', none: 'Không có đan phương nào ở mục này.', filters: { all: 'Tất cả', ready: 'Luyện được', known: 'Đã học', unknown: 'Chưa học' },
    battle: 'Đan mang theo', loot: 'Linh dược', yaoCore: 'Yêu Hạch', newRecipe: 'Đan phương mới',
  },
  bagView: {
    lore: {
      pham: 'Gốc thảo mọc nơi linh khí mỏng, là bước đầu của người tầm đạo.',
      linh: 'Lá ánh lên linh quang, hiếm khi gặp ngoài hiểm địa.',
      thuong: 'Trăm năm mới kết một gốc, hương thơm làm tĩnh tâm thần.',
      tien: 'Tương truyền rễ cắm vào long mạch, người phàm khó thấy.',
      huyet_sam: 'Củ sâm đỏ như máu, ấm nóng trong lòng bàn tay.',
      han_tam: 'Tâm hoa lạnh buốt, giữ được thần trí giữa chiến trận.',
      u_minh: 'Nấm mọc nơi âm khí, ánh tím lập loè.',
      xich_duong: 'Hoa hút nắng gắt, cánh còn vương hơi lửa.',
      hoi_xuan: 'Viên đan thơm mùi lá non, như xuân trở lại trong kinh mạch.',
      tinh_tam: 'Đan mát lạnh, ngậm vào là tạp niệm lắng xuống.',
      cuong_sat: 'Đan đỏ sẫm, sát khí cuộn trong từng vân.',
      kim_cang: 'Da thịt rắn như đồng đúc trong chốc lát.',
      khinh_than: 'Nhẹ như lông hồng, bước chân không dính bụi.',
      chan_nguyen: 'Tinh hoa của bốn loại linh dược, chìa khoá để kết đan.',
      foundation: 'Đan dược của người sắp đặt nền đại đạo.',
      yaoCore: 'Nội hạch của đại yêu, vẫn còn đập như một trái tim.',
    },
    have: 'Đang có: {count}', usedFor: 'Dùng cho', effect: 'Công dụng', learned: 'Đã học', unlearned: 'Chưa học', inSlot: 'Đang ở ô đan {key}, phím {key} trong trận.', notCarried: 'Chưa mang vào trận.', notBattle: 'Không mang vào trận, để dành cho Kết Đan.', breakUse: 'Đột phá Trúc Cơ', yaoText: 'Nguyên liệu độ kiếp, để dành tới khi kết đan.', yaoUse: 'Độ kiếp Kết Đan (sắp mở)', kinds: '{count} loại', sort: 'Sắp xếp', sorts: { grade: 'Phẩm', count: 'Số lượng', name: 'Tên' },
    nothing: 'Chưa có món nào để xem.', showEmpty: 'Hiện cả bậc chưa có (0)', sources: 'Nguồn thu thập', materialText: 'Linh dược dùng để luyện đan.',
    toFuse: 'Tới Ghép tinh', toAlchemy: 'Tới Luyện đan', toStages: 'Chọn Ải',
    empty: { all: 'Túi đang trống', herbs: 'Túi chưa có linh dược nào', pills: 'Túi chưa có đan nào', crystals: 'Túi chưa có Huyền Tinh nào' },
    hint: { all: 'Đánh quái trong các ải để nhặt linh dược và Huyền Tinh.', herbs: 'Quái Chương 2 và Cửu U Yêu Vương ở Hậu sơn làm rơi linh dược.', pills: 'Luyện đan ở màn Chế tạo, hoặc mua Trúc Cơ Đan ở Thương Các.', crystals: 'Quái, tinh anh và boss làm rơi Huyền Tinh; tách đồ đã cường hóa cũng ra.' },
    from: { chapter: 'ải Chương {chapter}', minion: 'Quái thường, hiếm', champion: 'Tinh anh', boss: 'Boss và tinh anh cuối', extract: 'Tách đồ đã cường hóa', fuse: 'Ghép {count} viên {level}', split: 'Tách 1 viên cấp {level}', shop: 'Mua ở Thương Các', herbBoss: 'Hạ Cửu U Yêu Vương ở Hậu sơn ({percent}%)', brew: 'Luyện ở Chế tạo, trang Luyện đan', recipeDrop: 'Đan phương rơi ở Chương 2', recipeShop: 'Đan phương bán ở Thương Các hoặc rơi ở Chương 2', recipeEarly: 'Đan phương bán ở Thương Các, rơi ở Chương 2, rơi hiếm ở Chương 1', yaoBoss: 'Thắng ải có boss ở Chương 2 (chắc chắn)' },
  },
  craft: {
    title: 'Chế tạo', tabs: { enhance: 'Cường hóa', transfer: 'Chuyển', extract: 'Tách', fuse: 'Ghép tinh', alchemy: 'Luyện đan', relic: 'Pháp bảo' }, soon: 'Sắp mở ở đợt sau.', crystals: 'Huyền Tinh', levelShort: 'Cấp {level}', keepPoints: 'Giữ nguyên {points} điểm, không tốn phí', modeFuse: 'Ghép (3 → 1)', modeSplit: 'Tách (1 → 3)', ctaFuse: 'Ghép thành {count} viên cấp {level}', ctaSplit: 'Tách thành {count} viên cấp {level}',
    crystal: 'Huyền Tinh cấp {level}', worth: '{points} điểm', owned: 'Đang có {count} viên', realms: { 1: 'Ngưng Khí', 2: 'Trúc Cơ' }, realmRule: 'Viên bậc nào chỉ dùng cho đồ bậc đó trở xuống. Viên Ngưng Khí có được khi tách đồ Ngưng Khí.',
    furnace: 'Lò luyện', furnaceEmpty: 'Bấm một viên bên dưới để bỏ vào lò.', takeBack: 'Lấy lại Huyền Tinh cấp {level}', clear: 'Xóa hết', hint: 'Bấm để bỏ một viên, giữ Shift thì mười viên. Bấm viên trong lò để lấy lại.', noCrystal: 'Chưa có Huyền Tinh. Quái, tinh anh và boss ở mọi ải làm rơi Huyền Tinh.',
    rate: 'Thành công', points: '{points} / {need} điểm', refundOn: 'Thất bại hoàn {value}%', rule: 'Thất bại giữ nguyên cấp và hoàn một phần Linh Thạch, Huyền Tinh: tỉ lệ càng cao hoàn càng nhiều, từ 10% tới 80%.', needMore: 'Cần ít nhất {value}%', enhance: 'Cường hóa', success: 'Thành công!', fail: 'Thất bại. Đã hoàn lại {value}%.', maxed: 'Đã đạt cấp cao nhất +{level}.',
    noneEnhanced: 'Chưa có món nào được cường hóa.', pickSource: '1. Chọn món nguồn', moveAsk: 'Chuyển +{level} từ {from} sang {to} (thành +{next}), phí {fee} Linh Thạch? Không lấy lại được.', moveYes: 'Chuyển', moveLose: '{name} về +0.', moveLoseLines: 'Tắt {count} dòng kích hoạt.', moveDone: 'Đã chuyển cường hóa!', pickTarget: '2. Chọn món đích', noTarget: 'Không có món nhận: cần cùng ô, đang +0 và không thấp bậc hơn.', transfer: 'Chuyển cường hóa', transferNote: 'Cùng bậc giữ nguyên cấp, lên một bậc còn một nửa. Không thất bại, không mất Huyền Tinh.',
    extract: 'Tách Huyền Tinh', extractGet: 'Nhận lại', extractNote: 'Hoàn 70% Huyền Tinh đã tiêu cho món này, đúng bậc viên đã bỏ vào. Món về +0.', extractAsk: 'Tách {name}? Tốn {fee} Linh Thạch, món về +0.', extractIntro: 'Rút lại 70% Huyền Tinh từ trang bị đã cường hóa, tốn phí Linh Thạch; trang bị trở về +0.', noneToExtract: 'Không có món nào đã cường hóa trong túi.', extractDone: 'Đã tách, Huyền Tinh đã vào túi!', extractWorn: 'Món này đang mặc!', extractHigh: 'Món này đã +{level}!', yesWorn: 'Tách món đang mặc', yesHigh: 'Tách món +{level}', yes: 'Tách', no: 'Thôi',
    fuse: 'Ghép {count} viên thành 1 viên cấp {level}', split: 'Tách 1 viên thành {count} viên cấp {level}', most: 'Tối đa ({count})', fuseNote: 'Ghép và tách giữ nguyên bậc, không tốn phí và không mất điểm.', locked: 'Tách Huyền Tinh trước khi bán hoặc ghép.', shopText: 'Huyền Tinh Trúc Cơ cấp thấp, dùng để cường hóa hoặc ghép lên cấp. Chỉ bán cho người đã Trúc Cơ.', buyTen: 'Mua 10 viên', worn: 'Đang mặc', stored: 'Trong túi', wornMark: 'Mặc', noneHere: 'Không có món nào.', overAsk: 'Dư {points} điểm so với 100%, phần dư sẽ mất. Vẫn cường hóa?', overYes: 'Vẫn cường hóa', maxedStats: 'Chỉ số: gốc ở +0 và hiện tại', activations: 'Dòng kích hoạt', fee: 'Phí {fee} Linh Thạch',
  },
  gear: {
    origin: 'Trang bị',
    sellMany: 'Bán nhiều', sellStop: 'Thôi bán', sellHint: 'Bấm vào từng món để tích. Đồ đã khoá hoặc đã cường hóa không bán được.', sellPickAll: 'Chọn tất cả Phàm, Linh', sellPickGrade: 'Chọn hết {grade}', sellClear: 'Bỏ chọn',
    sellNone: 'Chưa tích món nào.', sellButton: 'Bán {count} món', sellAsk: 'Bán {count} món lấy {total} Linh Thạch? Không lấy lại được.', sellRare: 'Trong đó có {count} món Địa, Thiên.', sellYes: 'Bán', sellBack: 'Quay lại', sellTotal: 'Thu về',
    slots: { sword: 'Pháp kiếm', bracer: 'Hộ uyển', crown: 'Đạo quan', robe: 'Đạo bào', boots: 'Đạo hài', pendant: 'Ngọc bội' },
    grades: { common: 'Phàm phẩm', spirit: 'Linh phẩm', earth: 'Địa phẩm', heaven: 'Thiên phẩm' },
    sets: { fire: 'Liệt Hỏa', water: 'Huyền Thủy', phoenix: 'Phượng Diệm', ocean: 'Thương Hải' },
    names: {
      fire_sword: 'Xích Diễm Kiếm', fire_bracer: 'Phần Thiên Hộ Uyển', fire_crown: 'Liệt Dương Quan',
      fire_robe: 'Xích Diễm Đạo Bào', fire_boots: 'Hỏa Vân Hài', fire_pendant: 'Chu Tước Bội',
      water_sword: 'Hàn Uyên Kiếm', water_bracer: 'Huyền Băng Hộ Uyển', water_crown: 'Ngưng Sương Quan',
      water_robe: 'Hàn Uyên Đạo Bào', water_boots: 'Đạp Lãng Hài', water_pendant: 'Huyền Vũ Bội',
      phoenix_sword: 'Phượng Diệm Kiếm', phoenix_bracer: 'Xích Vũ Hộ Uyển', phoenix_crown: 'Niết Bàn Quan',
      phoenix_robe: 'Phượng Diệm Đạo Bào', phoenix_boots: 'Đạp Hỏa Hài', phoenix_pendant: 'Hỏa Phượng Bội',
      ocean_sword: 'Thương Hải Kiếm', ocean_bracer: 'Giao Lân Hộ Uyển', ocean_crown: 'Triều Âm Quan',
      ocean_robe: 'Thương Hải Đạo Bào', ocean_boots: 'Lăng Ba Hài', ocean_pendant: 'Giao Châu Bội',
    },
    setLabel: 'Bộ {set}', equip: 'Mặc', needFoundation: 'Cần Trúc Cơ mới mặc được', unequip: 'Tháo', lock: 'Khoá', unlock: 'Mở khoá', sell: 'Bán +{price} Linh Thạch',
    count: 'Túi trữ vật: {count}/{max} món', empty: 'Chưa có món nào. Boss và tinh anh sẽ rơi trang bị.',
    found: 'Nhặt được', bagFull: 'Túi đã đầy {max} món. Đổi ngay được; rời bảng này thì món Phàm, Linh tự bán, Địa và Thiên được giữ chờ chỗ.', swap: 'Đổi lấy món trong túi…',
    sold: 'Túi đầy: đã tự bán {count} món, +{stones} Linh Thạch', autoFused: 'Túi đầy: đã tự ghép {count} lần, tốn {cost} Linh Thạch', waiting: '{count} món Địa, Thiên đang chờ chỗ trong túi', nearFull: 'Túi gần đầy ({count}/{max}). Hãy bán hoặc ghép bớt.',
    filter: 'Lọc theo phẩm', all: 'Tất cả', sortLabel: 'Sắp xếp', sorts: { grade: 'Phẩm cao', power: 'Lực chiến', newest: 'Mới nhận', slot: 'Theo ô', set: 'Theo bộ' }, noneOfGrade: 'Không có món {grade} trong túi.',
    tab: 'Trang bị', toForge: 'Tới Cường hóa', toBrew: 'Tới Luyện đan', toGear: 'Tới Trang bị (C)', bare: 'Còn trống', totals: 'Chỉ số từ trang bị', noTotals: 'Chưa mặc món nào.', mainLine: 'Dòng chính', subLines: 'Dòng phụ', capped: 'đã đạt trần', rolled: '{points}/{max} điểm', points: '{points} điểm',
    realmTags: { 1: 'NK', 2: 'TC' },
    setProgress: 'Kích hoạt bộ',
    setBonus: {
      fire: ['(2) Sát thương hệ Hỏa +10%', '(4) Quái đang cháy chết thì nổ lan'],
      water: ['(2) Hồi linh lực +10%', '(4) Đỡ hoàn hảo đóng băng quái xung quanh'],
      phoenix: ['(2) Tỉ lệ chí mạng +8%, sát thương chí mạng +20%', '(4) Thiên Hỏa: hạ 25 quái thì ba cầu lửa rơi xuống chỗ đông nhất'],
      ocean: ['(2) Máu tối đa +12%, giảm thương cuối +6%', '(4) Thủy Thuẫn: cứ 15 giây nhận khiên 15% máu, vỡ thì đẩy lùi và đóng băng'],
    }, noneForSlot: 'Chưa có {slot} nào. Boss và tinh anh sẽ rơi.',
    fuse: 'Ghép {have}/{count} · {cost} Linh Thạch', fuseAsk: 'Ghép ba món này với {cost} Linh Thạch thành một món {grade}? Ba món sẽ mất, dòng chỉ số bốc lại; khác bộ thì bộ bốc ngẫu nhiên.', fuseYes: 'Ghép', fuseNo: 'Thôi',
    power: 'Lực chiến', advised: 'Sức so với ải', ratings: { easy: 'Dễ', fit: 'Vừa sức', hard: 'Khó' }, yours: 'bạn {power}', drops: 'Trang bị có thể rơi', dropsBoss: 'Boss rơi 1 đến {max} món, tinh anh {chance}% rơi 1 món. Trỏ vào để xem tên các món.', dropsFinale: 'Tinh anh cuối rơi 1 đến {max} món, tinh anh khác {chance}% rơi 1 món. Trỏ vào để xem tên các món.',
  },
  cultivation: 'Tu luyện',
  realm: 'Ngưng Khí',
  realmStep: 'Tầng {layer} · {phase}',
  cultivationPhases: { early: 'Sơ kì', middle: 'Trung kì', late: 'Hậu kì' },
  cultivationBonus: 'Sát thương và máu tối đa',
  maxSpirit: 'Linh lực tối đa',
  cultivate: 'Tu luyện',
  stonesMissing: 'Còn thiếu {count} Linh Thạch',
  cultivationDone: 'Ngưng Khí đã viên mãn',
  realmLayer: 'Tầng {layer}',
  layerMilestone: 'tầng mốc',
  perks: {
    title: 'Mốc cảnh giới', noticeTitle: 'Mở mốc cảnh giới', noticeText: 'Tu vi tiến thêm, cách đánh của ngươi cũng đổi theo.', layer: 'Tầng {layer}', confirm: 'Đã hiểu',
    names: { reroll: 'Thêm 1 lượt đổi thẻ', startCard: 'Vào trận chọn ngay 1 thẻ', magnet: 'Tầm hút Linh Khí +50%' },
    texts: {
      reroll: 'Mỗi trận có thêm một lượt đổi thẻ lên cấp.',
      startCard: 'Vừa vào trận là được chọn một kỹ năng, không phải đợi lên cấp.',
      magnet: 'Linh Khí bay về từ xa hơn hẳn.',
    },
  },
  goals: {
    title: 'Mục tiêu kế tiếp',
    step: 'Còn {count} Linh Thạch để lên {name}',
    stepReady: 'Đã đủ Linh Thạch lên {name}: về thôn bấm C',
    stepReadyTouch: 'Đã đủ Linh Thạch lên {name}: về thôn mở Nhân vật',
    perk: 'Mốc {name} ({perk}): còn {count} Linh Thạch',
    perkReady: 'Đã đủ Linh Thạch tới mốc {name} ({perk})',
  },
  firstClear: 'Lần đầu thắng',
  stars: { title: 'Đánh giá ải', label: '{count} trên 3 sao', best: 'Cao nhất', rules: ['Thắng ải', 'Thắng không dùng Thiên Nghịch Châu', 'Và còn trên 50% máu'], hpRules: ['Thắng ải', 'Thắng còn trên {percent}% máu', 'Thắng còn trên {percent}% máu, không dùng Thiên Nghịch Châu'] },
  coop: {
    button: 'Chơi 2 người', title: 'Chơi 2 người',
    note: 'Bản thử: hai người cùng đánh quái và boss, cùng lên cấp, mỗi người tự chọn thẻ và Cơ Duyên. Vật phẩm ai chạm trước thì được, rương mở là cả hai có thưởng. Gục thì đồng đội đứng cạnh để cứu; mỗi người nhận phần thưởng riêng.',
    hostTitle: 'Tạo phòng', hostHint: 'Bạn làm chủ phòng ở ải {stage} và gửi mã cho bạn chơi.', locked: 'Bạn chưa mở ải {stage} nên chưa làm chủ phòng ở đây được.', create: 'Tạo phòng',
    joinTitle: 'Vào phòng của bạn chơi', code: 'Mã phòng', join: 'Vào phòng', copy: 'Chép mã', copied: 'Đã chép',
    waitingGuest: 'Đang chờ bạn chơi nhập mã…', connecting: 'Đang nối hai máy…', joined: 'Bạn chơi đã vào phòng.', waitingHost: 'Đã nối. Chờ chủ phòng bắt đầu…', start: 'Bắt đầu',
    playing: 'Chơi 2 người · bản thử', left: 'Bạn chơi đã rời trận.', waiting: 'Đang chờ máy bạn chơi…', choosing: 'Đang chọn thẻ',
    alone: 'Bạn chơi đã rời trận. Bạn đang chơi một mình.', downSelf: 'Bạn đã gục. Chờ đồng đội tới cứu.', downPartner: 'Đồng đội đã gục. Đứng vào vòng 3 giây để cứu.', partnerHp: 'Máu đồng đội',
    errors: {
      code: 'Không thấy phòng nào có mã này. Kiểm tra lại mã và chắc là chủ phòng vẫn đang chờ.',
      full: 'Phòng đã đủ hai người.',
      version: 'Hai máy đang chạy hai bản game khác nhau. Cả hai tải lại trang rồi thử lại.',
      connect: 'Không nối được hai máy. Thử lại, hoặc đổi mạng.',
      relay: 'Hết lượt chơi xa tháng này, và hai mạng này không nối trực tiếp được.',
      offline: 'Không liên lạc được máy chủ tìm phòng. Kiểm tra mạng rồi thử lại.',
      lost: 'Mất kết nối với bạn chơi.',
      desync: 'Hai máy tính ra hai trận khác nhau nên trận đã dừng. Vào lại phòng để chơi tiếp.',
    },
  },
  leaveRun: { title: 'Về thôn?', text: 'Trận đang dở sẽ kết thúc như khi thua: Linh Thạch đã nhặt được giữ lại, còn cấp, thẻ và tiến độ trận sẽ mất.', confirm: 'Về thôn' },
  loadoutNudge: { first: 'Chọn kỹ năng mang vào ải ở đây', skill: 'Có kỹ năng mới, vào chọn', slot: 'Vừa mở thêm ô kỹ năng' },
  freshSkill: 'Mới',
  newSkillSlot: 'Đã mở ô kỹ năng thường thứ {slot}',
  lockedSlot: 'Ô khoá. {how}',
  startCardTitle: 'Phần thưởng cảnh giới',
  startCardHint: 'Chọn một thẻ trước khi giao chiến',
  layerDone: 'Tầng này đã xong',
  layerLocked: 'Cần xong Tầng {layer}',
  nextRealm: 'Trúc Cơ',
  nextRealmLine: 'Đỉnh của Ngưng Khí, cửa vào cảnh giới sau.',
  nextRealmNeeds: 'Cần có để đột phá',
  nextRealmList: ['Ngưng Khí Tầng 9 · Hậu kì', 'Độ kiếp, thắng Tâm ma', 'Linh dược rơi từ Cửu U Yêu Vương', 'Trúc Cơ Đan'],
  heroName: 'Vương Lâm',
  statGroups: { attack: 'Tấn công', defence: 'Phòng thủ', utility: 'Tiện ích' },
  statLines: {
    damage: 'Nhân vào mọi đòn: kỹ năng thường, chiêu và đòn chém.',
    cooldown: 'Càng thấp thì kỹ năng thường và chiêu ra càng nhanh.',
    maxHp: 'Hết máu là thua ván.',
    regen: 'Máu tự hồi mỗi giây trong trận.',
    spirit: 'Tốc độ hồi linh lực, dùng cho lướt né và đỡ đòn.',
    maxSpirit: 'Càng nhiều thì càng lướt và đỡ được lâu.',
    critChance: 'Tỉ lệ một đòn đánh trúng quái gây thêm sát thương chí mạng.',
    critDamage: 'Đòn chí mạng gây chừng này phần sát thương.',
    finalAmp: 'Nhân sát thương gây ra sau cùng.',
    dodge: 'Tỉ lệ bỏ qua cả đòn. Không né được đòn chỉ đỡ hoàn hảo mới thoát.',
    finalReduce: 'Chia bớt sát thương nhận vào, sau cùng.', accuracy: 'Trừ thẳng vào tỉ lệ né của quái Chương 2 và tinh anh cuối.',
    moveSpeed: 'Quãng đường chạy được mỗi giây.',
    magnet: 'Đứng xa chừng nào thì Linh Khí tự bay về.',
    resist: 'Tỉ lệ không dính độc và các hiệu ứng xấu khác của địch. Tối đa 50%.',
    recovery: 'Càng cao thì hiệu ứng xấu trên người càng mau hết. Ở mức 100% thì chỉ còn nửa thời gian.',
  },
  statOriginal: 'Gốc',
  statNow: 'Hiện tại',
  statSources: 'Đến từ đâu',
  statNoSource: 'Chưa có gì cộng thêm',
  statRaisedByRealm: 'Tăng bằng tu luyện ở thôn và thẻ tu vi trong trận.',
  statRaisedByPassive: 'Tăng bằng thẻ tu vi trong trận.',
  statNotRaisedYet: 'Chưa có thứ gì tăng chỉ số này.',
  toCultivation: 'Tới Tu luyện',
  selfName: 'Vương Lâm',
  selfLine: 'Cứ theo khẩu quyết nhập môn mà hấp thu linh khí trong Linh Thạch.',
  pearlName: 'Tư Đồ Nam',
  pearlLine: 'Linh Thạch để không cũng chỉ là đá. Đưa đây, lão phu chỉ cho cách nuốt.',
  pearlPraise: ['Khá lắm, nuốt không sót một giọt linh khí.', 'Hừ, tiểu tử ngươi cũng không đến nỗi ngu.', 'Linh khí vào đan điền rồi, giữ cho chắc.', 'Được! Cứ thế mà leo, lão phu trông cho.'],
  pearlPraiseComplete: 'Ngưng Khí viên mãn rồi! Ngẩng lên đi, Trúc Cơ ở ngay trên đỉnh kia.',
  breakthroughTitle: 'Đột phá thành công',
  breakthroughComplete: 'Ngưng Khí viên mãn',
  talk: 'Nói chuyện',
  dialogueNext: 'Tiếp',
  dialogueEnd: 'Xong',
  dialogueSkip: 'Bỏ qua',
  toVillage: 'Về thôn',
  loading: 'Đang tải...',
  loadFailedShared: 'Không tải được một số hình nhân vật và yêu ma. Hãy kiểm tra mạng rồi thử lại.',
  loadFailedStage: 'Không tải được hình của nơi này. Hãy kiểm tra mạng rồi thử lại.',
  retry: 'Thử lại',
  playAnyway: 'Chơi với hình đơn giản',
  chooseStage: 'Chọn Ải',
  worldMap: 'Bản đồ các chương',
  world: 'Thiên hạ',
  pickChapter: 'Chọn một chương để xem các ải',
  chapterProgress: 'Đã thắng {won}/{total} ải',
  regions: {
    chapter_1: { name: 'Phàm nhân cầu đạo', text: 'Một thiếu niên thôn quê bước vào con đường tu tiên.' },
    chapter_2: { name: 'Huyết cừu', text: 'Gia tộc gặp đại nạn, mối thù máu bắt đầu từ đây.' },
    chapter_3: { name: 'Cổ Thần Chi Địa', text: 'Di tích của Cổ Thần, nơi truyền thừa còn say ngủ.' },
    chapter_4: { name: 'Tu Ma Hải', text: 'Biển sương vô tận, nơi ma đầu và hải thú ẩn mình.' },
    chapter_5: { name: 'Trở về', text: 'Trở lại Chu Tước quốc để đòi món nợ năm xưa.' },
    practice: { name: 'Luyện tập', text: 'Trận ngắn để thử mọi kỹ năng, nằm ngoài cốt truyện.' },
  },
  comingSoon: 'Sắp ra mắt',
  nextUp: 'Tiếp theo',
  stageStates: { locked: 'Chưa mở', new: 'Chưa thắng', won: 'Đã thắng', practice: 'Chỉ để thử' },
  practiceNote: 'Ải này chỉ để thử: dùng được mọi kỹ năng, E và R mở sẵn. Không có Linh Thạch, kỷ lục hay mở khoá.',
  tiers: {
    label: 'Bậc độ khó', names: { normal: 'Thường', hard: 'Khó', perilous: 'Hiểm' }, badge: 'Bậc {tier}', rating: 'Đánh giá bậc {tier}',
    normalEffects: 'Độ khó gốc của ải.', effects: 'Máu, sát thương quái ×{power} · tốc chạy +{speed}% · Linh Thạch ×{stones} · tinh anh +{champions} · XP +{xp}% · trần cấp +{levels}', decimal: ',',
    locked: { normal: '', hard: 'Thắng ải ở bậc Thường để mở', perilous: 'Thắng ải ở bậc Khó để mở' },
    recordsNote: 'Kỷ lục và thưởng thắng lần đầu chỉ tính ở bậc Thường.', opened: 'Đã mở bậc {tier} của ải này',
    wiki: 'Mỗi ải có ba bậc: Thường, Khó (quái máu và sát thương ×1,4, chạy nhanh hơn 5%, Linh Thạch ×1,25, thêm 1 tinh anh, XP +15%, trần cấp +3) và Hiểm (×1,7, chạy nhanh hơn 10%, Linh Thạch ×1,5, thêm 2 tinh anh, XP +30%, trần cấp +5). Thắng Thường thì mở Khó của ải đó, thắng Khó thì mở Hiểm. Riêng các ải 5 phút thì Khó đánh 6 phút (trần cấp 18), Hiểm đánh 7 phút (trần cấp 21). Mỗi bậc có ba sao riêng. Cốt truyện chỉ cần bậc Thường.',
  },
  loot: 'Chiến lợi phẩm', achievements: 'Thành tựu & Mở khóa', stonesHow: 'Dùng để tu luyện và mua đồ ở Thương Các.',
  pearl: {
    name: 'Thiên Nghịch Châu', ready: 'Thiên Nghịch Châu: còn một lượt', spent: 'Thiên Nghịch Châu: đã dùng',
    lead: 'Đạo hữu đã ngã xuống. Nghịch chuyển thời gian? Mỗi ván chỉ một lần.',
    gainTitle: 'Nghịch chuyển', gainRewind: 'Quay về chỗ đứng {seconds} giây trước', gainHp: 'Sống lại với {hp}% máu',
    gainGuard: 'Bất tử {seconds} giây, đẩy lùi quái quanh mình',
    priceTitle: 'Cái giá', priceStones: 'Mất {percent}% Linh Thạch kiếm trong ván', priceDrops: 'Tỉ lệ rơi đồ giảm {percent}%', priceRecords: 'Ván này không tính kỷ lục',
    keeps: 'Thắng vẫn mở ải và kỹ năng. Không dùng thì không bị phạt.', use: 'Dùng Thiên Nghịch Châu', decline: 'Chấp nhận bại trận',
    usedNote: 'Đã dùng Thiên Nghịch Châu: không tính kỷ lục, Linh Thạch và tỉ lệ rơi đồ đã giảm.', noHerb: 'Lần này boss không rơi linh dược.',
    awakened: 'Trong hang sói có thứ gì đang sáng. Từ giờ, mỗi ván được nghịch chuyển sinh tử một lần.',
  },
  practiceBag: 'Bộ riêng của ải Luyện tập. Chọn được cả kỹ năng chưa mở.',
  practiceOnly: 'Hiện chỉ dùng được ở ải Luyện tập',
  stageTraits: { resist: 'Quái kháng', weak: 'Quái sợ', dodge: 'Né tránh', suppressed: 'Bị áp chế: Linh Thạch và đồ rơi còn {value}%' },
  stageTexts: { ha_son: 'Ra khỏi sơn môn là hết luật. Ngoài này, người ta giết nhau vì một viên đá.', no_cu: 'Triệu Khôi đã tìm được chủ mới, và chặn đường giữa đêm để đòi viên châu.', dam_suong: 'Đầm sương dày không thấy bờ, trong đó có thứ đang giữ linh thảo.', dang_le: 'Cháu cưng của Đằng Hoá Nguyên thích sưu tầm hồn người. Hôm nay hắn muốn thêm một viên châu.', truy_sat: 'Gia tướng họ Đằng mang hồn bài lùng theo trong đêm.', quyet_minh: 'Cốc này không giữ người. Nó nuôi một thứ ăn hồn đã đói cả trăm năm.', thon_chay: 'Khói bốc lên từ phía nhà. Trong thôn chỉ còn lửa và hồn nô.', huyet_cuu: 'Đằng Hoá Nguyên mang theo hồn của cả một họ. Vương Lâm biết mình yếu hơn, vẫn đứng đó.',
    khao_hach: 'Sân trước chính điện Hằng Nhạc. Triệu Khôi đòi khảo hạch lại kẻ không linh căn.',
    ngoai_mon: 'Triệu Khôi dồn người chặn đường lúc chiều tối. Hắn muốn thứ Vương Lâm giấu trong ngực áo.',
    rung_thon: 'Đường tới tiên môn đi qua cánh rừng cạnh thôn. Đêm nay bầy sói không tru, chúng đang chờ.',
    duong_nui: 'Đường núi lên môn phái giăng đầy tơ nhện. Ba đêm nay không đệ tử nào dám đi tuần.',
    loi_hau_son: 'Cổng phong ấn dẫn vào hậu sơn mở toang trong đêm. Đá gác cổng đang cựa mình.',
    khe_linh_mach: 'Khe đá dẫn xuống đầm cổ. Yêu khí đang theo mạch nước chảy xuống, hồn yêu thú bám theo sau.',
    stage_1: 'Hậu sơn Hằng Nhạc phái bị phong từ lâu. Phong ấn đã nứt, yêu khí tràn ra khắp sân đá.',
    co_dam: 'Đầm nước cổ trong lòng Hậu sơn, nơi linh khí cả ngọn núi đổ về. Yêu khí đã ngấm xuống đáy, và thứ ngủ ở đó đang tỉnh.',
    trial: 'Ảo trận của môn phái. Yêu ma trong đây là giả, nhưng đòn đánh vẫn rất đau.',
  },
  stageLines: { ha_son: 'Ngoài sơn môn không còn luật.', no_cu: 'Triệu Khôi quay lại đòi nợ.', dam_suong: 'Sương dày, không thấy bờ.', dang_le: 'Đằng Lệ muốn viên châu.', truy_sat: 'Lão tổ có lệnh, bắt sống.', quyet_minh: 'Thứ ăn hồn đang đói.', thon_chay: 'Cơm còn để phần.', huyet_cuu: 'Đằng Hoá Nguyên đã tới.',
    khao_hach: 'Triệu Khôi đặt lệ mới để làm khó người mới.',
    ngoai_mon: 'Triệu Khôi ra tay cướp viên châu.',
    rung_thon: 'Đêm nay bầy sói không tru, chúng đang chờ.',
    duong_nui: 'Ba đêm rồi không ai dám đi tuần đường núi.',
    loi_hau_son: 'Cổng phong ấn mở toang giữa đêm.',
    khe_linh_mach: 'Yêu khí theo khe đá chảy xuống đầm cổ.',
    stage_1: 'Phong ấn đã nứt, yêu khí tràn khắp sân đá.',
    co_dam: 'Yêu khí ngấm xuống đáy đầm, thứ ngủ ở đó đang tỉnh.',
    trial: 'Yêu ma là ảo ảnh, nhưng đòn đánh vẫn rất đau.',
  },
  stageOpenings: { co_dam: 'Nước trong đầm đang chảy ngược.' },
  enterStage: 'Vào Ải',
  duration: 'Thời lượng',
  difficulty: 'Độ khó',
  rewards: 'Phần thưởng',
  rewardChests: '{count} Rương Tinh Anh',
  rewardChestsHow: 'Hạ tinh anh để nhận rương',
  rewardStage: 'Mở khoá: {name}',
  foeKinds: { minion: 'Quái thường', champion: 'Tinh anh', boss: 'Boss' },
  minions: {
    de_tu: { name: 'Đệ tử ngoại môn', text: 'Cầm kiếm áp sát rồi đâm lao tới. Từ ải 3 đổi sang phóng kiếm khí.' },
    khoi_loi: { name: 'Khôi lỗi gỗ', text: 'Chậm nhưng lì đòn, khó đẩy lùi. Từ ải 3 biết xoay chuỳ quanh mình.' },
    am_hon: { name: 'Âm Hồn', text: 'Yếu nhưng đông và nhanh. Đừng để bị vây. Từ ải 3, con nào phát sáng thì tự nổ khi tới gần: giết sớm hoặc chạy ra.' },
    yeu_lang: { name: 'Yêu Lang', text: 'Lấy đà rồi lao thẳng. Né sang ngang là trượt. Từ ải 3 vồ hai lần liền.' },
    thach_ma: { name: 'Thạch Ma', text: 'Chậm và trâu, nhưng dậm đất rất đau. Từ ải 3 thôi dậm đất mà húc đá.' },
    doc_chu: { name: 'Độc Chu', text: 'Đứng xa phun độc. Mỏng máu, áp sát là hạ được. Từ ải 3 phun thành vũng độc đọng trên sàn, đỡ không chặn được: bước ra hoặc lướt đi.' },
    quy_hoa: { name: 'Quỷ Hỏa', text: 'Lơ lửng giữ khoảng cách, phun cầu lửa. Từ ải 3 đổi sang gọi hoả vũ.' },
    thuy_linh: { name: 'Thủy Linh', text: 'Đứng xa bắn thủy cầu đẩy lùi. Từ ải 3 đổi sang toả vòng thủy hoàn.' },
    no_khoi: { name: 'Khôi lỗi nỏ', text: 'Giữ xa, bắn một mũi tên rất nhanh. Từ ải 3 đổi sang giương nỏ lâu rồi bắn mũi xuyên tâm rất đau.' },
    phu_de_tu: { name: 'Đệ tử phù lục', text: 'Đứng xa ném ba lá bùa xoè quạt. Từ ải 3 đổi sang gọi lôi phù.' },
    hon_no: { name: 'Hồn Nô', text: 'Hồn bị xiềng. Quăng xích từ xa, trúng thì đi chậm.' },
    tan_tu_cuop: { name: 'Tán tu cướp', text: 'Ném đao bay đi rồi quay về. Coi chừng lượt về.' },
    gia_tuong: { name: 'Gia tướng họ Đằng', text: 'Đâm thương lao thẳng, rồi quăng lưới giữ chân.' },
    phu_su: { name: 'Phù sư họ Đằng', text: 'Cắm ba lá bùa thành tam giác rồi giáng sét. Chạy ra khỏi trận.' },
    no_thu: { name: 'Nỏ thủ họ Đằng', text: 'Bắn liền ba mũi tên theo một đường.' },
    thiet_khoi: { name: 'Thiết Khôi', text: 'Ném chuỳ xích rồi kéo về, rất nặng tay.' },
    huyet_lang: { name: 'Huyết Lang', text: 'Vồ tới, để lại vệt máu cháy trên sàn.' },
    chuong_thiem: { name: 'Chướng Thiềm', text: 'Nhảy tới, đáp xuống toả vũng độc.' },
    vu_xa: { name: 'Vụ Xà', text: 'Lặn vào sương rồi hiện ra sát người mà quất.' },
    oan_hoa: { name: 'Oán Hỏa', text: 'Vút lên rồi bổ nhào xuống chỗ ngươi đứng.' },
    cot_ma: { name: 'Cốt Ma', text: 'Đấm đất cho gai xương mọc lan thành hàng. Né ngang.' },
  },
  championTexts: {
    truy_binh: 'Xông giáo tới, rồi quăng lưới bắt sống.',
    chap_phap: 'Đâm lao tới, rồi phóng ba luồng kiếm khí.',
    lang_vuong: 'Lao xa và mạnh hơn Yêu Lang thường.',
    thach_vuong: 'Dậm đất xong toả đạn thành vòng.',
    chu_vuong: 'Phun một lúc năm viên độc xoè rộng.',
    hon_vuong: 'Bắn đạn liên tục theo nhiều hướng.',
    hon_no_chua: 'Phóng ba sợi xích làm chậm, rồi gọi hồn rơi xuống chỗ ngươi đứng.',
  },
  skipIntro: 'Nhấn hoặc chạm để bỏ qua',
  stages: { ha_son: 'Rời Hằng Nhạc', no_cu: 'Nợ cũ', dam_suong: 'Đầm sương', dang_le: 'Đằng Lệ', truy_sat: 'Truy sát', quyet_minh: 'Quyết Minh Cốc', thon_chay: 'Thôn cháy', huyet_cuu: 'Huyết cừu', rung_thon: 'Rừng gần thôn', duong_nui: 'Đường núi trong đêm', khao_hach: 'Khảo hạch sơn môn', ngoai_mon: 'Ngoại môn dậy sóng', loi_hau_son: 'Lối vào hậu sơn', khe_linh_mach: 'Khe Linh Mạch', stage_1: 'Hậu sơn', co_dam: 'Linh Mạch Cổ Đàm', trial: 'Luyện tập' },
  playAgain: 'Chơi lại',
  nextStage: 'Ải tiếp theo',
  toMenu: 'Về màn hình chính',
  victory: 'Chiến thắng',
  victoryText: '{name} đã bị tiêu diệt.',
  fledText: '{name} đã bỏ chạy.',
  gameOver: 'Bại trận',
  gameOverText: 'Bạn đã ngã xuống trước bầy yêu ma.',
  time: 'Thời gian',
  bosses: { 
    dang_le: { name: 'Đằng Lệ', title: 'Cháu cưng của Đằng Hoá Nguyên', text: 'Roi xương quét hai nhát rồi bổ dọc để lại hồn hoả, phóng xích câu kéo lại gần, cắm vòng cờ nối xích hồn (đánh vỡ cờ để mở đường). Nửa máu gọi hồn nô về hút và dội trời hồn xuống từng mảng ô, đứng vào ô trống. Còn 30% máu thì cắm Vạn Hồn Phiên giữa sân: xích hồn quay quanh cờ, quỷ thủ chộp từ đất, rồi Hồn Diệt nổ toàn sân (phá ba trụ hồn để mở vòng an toàn).', lines: { enraged: 'Đánh nữa đi, ta đang vui.', shout: 'Ông nội ta sẽ lột hồn ngươi.' }, warning: 'Đằng Lệ Xuất Hiện', enraged: 'Đằng Lệ nổi sát tâm!' },
    thon_hon_thu: { name: 'Thôn Hồn Thú', title: 'Kẻ ăn hồn dưới đáy cốc', text: 'Há miệng hút rồi táp, sau đó chấn động nổ quanh mình (đi vòng tới khe). Nhả ba vòng hồn, khe xoay dần. Tụ cầu năng lượng bắn Tia Phệ Hồn quét theo bạn (chạy vòng, lướt, hoặc giữ đỡ tới hết). Giậm chân cho cọc đá trồi năm hướng và lao cắn. Nửa máu thì há miệng khổng lồ giữa sân hút bạn trong lúc đá rơi, và lặn đất trồi lên dưới chân.', warning: 'Thôn Hồn Thú Xuất Hiện', enraged: 'Thôn Hồn Thú cuồng nộ!' },
    dang_hoa_nguyen: { name: 'Đằng Hoá Nguyên', title: 'Lão tổ họ Đằng', text: 'Không thể hạ, chỉ có thể trụ cho đủ giờ. Cửu U Chưởng đập xuống rồi lan sóng (lướt qua sóng, tránh hố làm chậm), Hồn Phiên quét nửa sân rồi quét nốt nửa kia, xích hồn toả tia làm chậm, vòng hồn khép phải lách qua khe. Còn 1:20 thì bàn tay Che Trời đổ xuống từng mảng sân. Còn 0:40 là Vạn Hồn Thiên La: phá hết trụ hồn rồi đứng vào vòng xanh, hoặc đỡ đúng lúc vòng vàng khép.', warning: 'Đằng Hoá Nguyên Giáng Lâm', enraged: 'Đằng Hoá Nguyên nổi giận!', quote: 'Ngươi giết một đứa cháu ta. Ta lấy cả họ ngươi. Vẫn chưa đủ.', lines: { enraged: 'Nghe không, Thiết Trụ? Cha ngươi gọi ngươi như thế đấy.', lastStand: 'Đôi mắt đó... ngươi luyện thứ gì trong cốc?', shout: 'Vạn Hồn Thiên La!' } },
    trieu_khoi: {
      name: 'Triệu Khôi', title: 'Sư huynh ngoại môn', text: 'Phóng phi kiếm, gọi mưa kiếm rồi đâm lao. Từ 66% máu bày Thất Tinh Kiếm Trận (bị khoá chân, đỡ đúng lúc vòng vàng khép) và dịch chuyển chém hai nhát. Dưới 33% xé trấn phù nhập thể: toả kiếm khắp sân và tung Cự Kiếm Khai Sơn (đứng ngoài vệt đỏ), xong thì kiệt sức. Miễn nhiễm Ngự Kiếm Thuật; chạm vào người hắn không mất máu.', quote: 'Giao viên châu ra, ta để ngươi lành lặn về thôn.', warning: 'Triệu Khôi Ra Tay!', enraged: 'Triệu Khôi Nổi Giận!', ultimate: 'Cự Kiếm Khai Sơn!',
      lines: { enraged: 'Bảy năm của ta... không thể thua một tên gánh củi!', lastStand: 'Trấn phù, nhập thể! Hôm nay ngươi đừng hòng rời sơn môn!', ultimate: 'Cự Kiếm... Khai Sơn!', shout: 'Thất Tinh Kiếm Trận!', defeated: 'Đừng lên hậu sơn... thứ ở đó... đã tỉnh rồi.', victorious: 'Phàm nhân vẫn là phàm nhân.' },
    },
    yeu_lang_vuong: { name: 'Yêu Lang Vương', title: 'Chúa tể rừng đêm', text: 'Lao và vồ rất nhanh. Mất nửa máu thì toả thêm đạn.', warning: 'Lang Vương Xuất Hiện!', enraged: 'Lang Vương Nổi Giận!' },
    cuu_u_yeu_vuong: { name: 'Cửu U Yêu Vương', title: 'Kẻ phá phong ấn Cửu U', text: 'Lao và toả đạn khắp sân, hai lần tung tuyệt kỹ khi cạn máu.', warning: 'Yêu Vương Giáng Lâm!', enraged: 'Yêu Vương Nổi Giận!', ultimate: 'Cửu U Diệt Thế!' },
    tam_ma: { name: 'Tâm Ma', title: 'Cái bóng trong lòng', quote: 'Ngươi trốn được trời... trốn được chính mình sao?', text: 'Tung chính chiêu của ngươi. Lao chém, dịch chuyển ra sau lưng mà chém, chém vòng quanh người, kiếm khí hình quạt và nổ dưới chân. Tung chưởng rồng, và gọi mưa để chạy nhanh hơn. Nửa máu thì gọi lôi kiếp, ra đòn dồn dập.', warning: 'Tâm Ma Hiện Thân!', enraged: 'Tâm Ma Cuồng Loạn!' },
    thanh_moc_giao_long: { name: 'Thanh Mộc Giao Long', title: 'Rồng cổ ngủ dưới Linh Mạch', quote: 'Nghìn năm yên giấc... kẻ nào mang mùi máu tới đây?',
      lines: {
        enraged: 'Đau... Yêu khí trong máu ta... Cút ra, hoặc chết cùng ta!',
        ultimate: 'Cửu thiên, nghe lệnh ta!',
        defeated: 'Phàm nhân... mà không lùi một bước. Cầm lấy, đây là chưởng của tộc ta.',
        victorious: 'Về đi. Đừng chôn mình ở đây.',
      },
      text: 'Cuộn thân siết, quật đuôi, lặn xuống đất rồi vọt lên, và gầm ra sóng chỉ đỡ được chứ không né được. Mất nửa máu thì lao từ chín tầng mây và nhả Long Châu dẫn sét, đánh vỡ Long Châu thì rồng choáng. Miễn nhiễm lôi hệ: Thiên Lôi Phù không có tác dụng.', warning: 'Giao Long Thức Tỉnh!', enraged: 'Giao Long Nổi Giận!', ultimate: 'Cửu Thiên Giáng Long!' },
  },
  bossSurvive: 'Không hạ được. Trụ thêm {time}',
  immunities: {
    metal: 'Miễn nhiễm kim hệ', wood: 'Miễn nhiễm mộc hệ', water: 'Miễn nhiễm thủy hệ', fire: 'Miễn nhiễm hỏa hệ', earth: 'Miễn nhiễm thổ hệ',
    lightning: 'Miễn nhiễm lôi hệ', light: 'Miễn nhiễm quang hệ', dark: 'Miễn nhiễm ám hệ',
  },
  elements: { metal: 'Kim', wood: 'Mộc', water: 'Thủy', fire: 'Hỏa', earth: 'Thổ', lightning: 'Lôi', light: 'Quang', dark: 'Ám' },
  weakTo: 'Sợ',
  countersLine: 'Khắc {beaten}: +{strong}% sát thương. Bị {beater} khắc: -{weak}%.',
  poisoned: 'Trúng độc! Lướt để giải',
  afflictions: {
    sunder: 'Phá giáp: mỗi lần trúng thêm một tầng, tối đa {stacks}. Mỗi tầng làm địch nhận thêm {ratio}% sát thương.',
    poison: 'Độc: mỗi lần trúng thêm một tầng, tối đa {stacks}. Mỗi tầng gây {ratio}% sát thương mỗi giây.',
    stun: 'Choáng {seconds} giây. Tinh anh và boss không bị.',
    burn: 'Thiêu đốt: mất thêm {ratio}% sát thương trong {seconds} giây.',
    chill: 'Làm chậm: mỗi lần trúng chậm {slow}%, trúng {stacks} lần thì đóng băng {seconds} giây.',
  },
  afflictionResist: 'Hiệu ứng giảm {minion}% ở quái thường, {boss}% ở boss.',
  afflictionNames: { sunder: 'Phá giáp', poison: 'Độc', stun: 'Choáng', burn: 'Thiêu đốt', chill: 'Làm chậm' },
  elementWords: { dodge: 'Né', frozen: 'Đóng băng!', toxicBlast: 'Độc bạo!', shatter: 'Vỡ băng!' },
  anomalies: {
    bloodMoon: { name: 'Trăng máu', rule: 'Quái di chuyển nhanh hơn 10% và đánh đau hơn 20%. Linh Thạch trong trận ×1,5.' },
    mist: { name: 'Sương mù', rule: 'Chỉ nhìn rõ quanh mình, cảnh báo đòn vẫn hiện xuyên sương. Sát thương hệ Hỏa giảm 20%, hệ Thủy tăng 20%. Linh Thạch trong trận ×1,25.' },
    thunder: { name: 'Mưa Sét', rule: 'Sét giáng liên hồi, đánh cả bạn lẫn yêu ma. Tránh vòng đỏ. Linh Thạch trong trận ×1,5.' },
    tide: { name: 'Linh Triều', rule: 'Linh khí dâng tràn: XP +20%, kỹ năng và chiêu hồi nhanh hơn 15%.' },
  },
  anomalyWiki: 'Khoảng 35% số trận có dị tượng, đổi luật cả trận, ở mọi ải và mọi bậc. Không có ở Luyện tập và Tâm ma. Bấm Chơi lại thì giữ nguyên dị tượng của trận trước; rời trận rồi vào lại mới bốc mới.',
  encounters: {
    treasureBeast: { name: 'Linh thú ôm bảo vật', rule: 'Hạ nó trước khi nó trốn mất', done: 'Bảo vật rơi ra, mau nhặt rương', failed: 'Linh thú đã trốn mất' },
    sealedChest: { name: 'Rương phong ấn', rule: 'Đứng trong vòng để phá phong ấn', done: 'Phá được phong ấn', failed: 'Phong ấn khép lại' },
    altar: { name: 'Tế đàn', rule: 'Đứng trong vòng {hold} giây: mất {hp}% máu tối đa, thêm {damage}% sát thương tới hết trận', done: 'Đã hiến tế, sức mạnh theo bạn tới hết trận', failed: 'Tế đàn đã tắt' },
    slayer: { name: 'Nhiệm vụ: Trừ yêu', rule: 'Hạ {kills} yêu ma trong {seconds} giây', done: 'Hoàn thành nhiệm vụ', failed: 'Chưa kịp hạ đủ' },
    unscathed: { name: 'Nhiệm vụ: Giữ mình', rule: 'Không trúng đòn trong {seconds} giây. Đỡ được thì không tính', done: 'Hoàn thành nhiệm vụ', failed: 'Đã trúng đòn' },
  },
  reactions: {
    toxicBlast: 'Từ {stacks} tầng độc gặp Hỏa: nổ, gây ngay {seconds} giây độc lên cả đám.',
    shatter: 'Đóng băng hoặc từ {stacks} tầng lạnh gặp Thổ: vỡ băng, thêm {ratio}% sát thương.',
  },
  champions: { truy_binh: 'Thủ lĩnh truy sát Đằng gia', lang_vuong: 'Huyết Lang Vương', chap_phap: 'Đệ tử chấp pháp', thach_vuong: 'Thạch Ma Vương', chu_vuong: 'Độc Chu Vương', hon_vuong: 'U Hồn Vương', hon_no_chua: 'Hồn Nô Đầu Đàn' },
  championAppears: 'xuất hiện!',
  forecast: {
    title: 'Chỉ số thay đổi', chestTitle: 'Chỉ số đã nhận', stat: 'Chỉ số', now: 'Hiện tại', next: 'Sau khi chọn', before: 'Trước', after: 'Sau',
    none: 'Chưa có', capped: 'Đã chạm trần', active: 'Khi kích hoạt', dashCost: 'Linh lực mỗi cú lướt', damageTaken: 'Sát thương nhận khi máu dưới {hp}',
  },
  chestOpening: 'Đang mở rương...',
  chestTiers: { wood: 'Rương Gỗ', jade: 'Rương Ngọc', gold: 'Rương Kim' },
  chestMaxed: 'Mọi công pháp đã viên mãn. Rương hồi máu cho bạn.',
  chestOdds: 'Tỉ lệ từng bậc',
  chestUpgrades: 'nâng cấp',
  chestTake: 'Nhận (Enter)',
  chestSkip: 'Mở ngay (Enter)',
  debug: 'Debug',
  summonBoss: 'Gọi boss ngay',
  summonChampion: 'Gọi tinh anh',
  takePact: 'Lấy Thẻ Nghịch Thiên',
  immortal: 'Bất tử',
  states: {
    IDLE: 'Đứng yên',
    MOVE: 'Di chuyển',
    ATTACK: 'Tấn công',
    BLOCK: 'Đỡ đòn',
    BLOCK_IMPACT: 'Đỡ trúng đòn',
    HIT: 'Trúng đòn',
    CAST_SKILL: 'Tung chiêu',
  },
  presets: { phamNhan: 'Phàm Nhân', bachBao: 'Bạch Bào', hacBao: 'Hắc Bào' },
  hp: 'Máu',
  guard: 'Linh lực',
  dash: 'Lướt né',
  slam: 'Bất Khuất Quyền',
  nguHanh: 'Ngũ Hành Đại Trận',
  nguHanhQuyen: 'Ngũ Hành Quyền',
  honPhien: 'Hồn Phiên', nguHanhPhien: 'Ngũ Hành Phiên', huyenBangKiem: 'Huyền Băng Kiếm', nguHanhKiem: 'Ngũ Hành Kiếm',
  fiveMissing: 'Còn thiếu:',
  fiveReady: 'Đủ năm hệ: trận tự bày, chiêu Q thành Ngũ Hành Quyền',
  fiveComplete: 'Đủ Ngũ Hành!',
  fiveInfo: 'Đủ Kim, Mộc, Thủy, Hỏa, Thổ thì trận tự tung: năm cánh nổ lần lượt quanh bạn, mỗi cánh bán kính {radius}, gây {damage} sát thương, thêm {perLevel} mỗi cấp kỹ năng thường. Hồi chiêu theo hệ thấp nhất: cấp 1 đến 5 là {steps} giây, tối thượng {last} giây.',
  sword: 'Nhất Kiếm Trảm',
  dragon: 'Giáng Long Chưởng',
  bagua: 'Bát Hoang Lục Hợp',
  baguaVerses: ['Bát Hoang Lục Hợp', 'Duy Ngã Độc Tôn'],
  freeze: 'Định Thân Thuật',
  rain: 'Hoán Vũ',
  fireSnake: 'Hoả Xà Thuật',
  tamXa: 'Tam Xà Bạo',
  kiemTam: 'Kiếm Khí Tam Phân',
  bangLien: 'Băng Liên Trận',
  cuuDang: 'Cửu Đằng Tỏa',
  tamSon: 'Tam Sơn Ấn',
  iceSpikes: 'Băng Trùy Thuật',
  vines: 'Thanh Đằng Thuật',
  mountainSeal: 'Trấn Sơn Ấn',
  soulSeal: 'Cửu U Trấn Hồn',
  specialLevelNote: 'Đặt ở phím E, R: sát thương tăng {bonus} mỗi cấp trong trận.',
  specialTexts: {
    sword: 'Chém ra một đường kiếm khí bay thẳng theo hướng ngắm, xuyên qua mọi yêu ma trên đường. Hồi chiêu nhanh.',
    fireSnake: 'Phun rắn lửa thành hình quạt theo hướng ngắm, đánh {pulses} nhịp và thiêu đốt yêu ma. Trong lúc phun, bạn nhận ít hơn {guard} sát thương.',
    iceSpikes: 'Gai băng trồi lên quanh bạn {pulses} đợt, mỗi đợt thêm một tầng lạnh làm yêu ma chậm lại.',
    vines: 'Dây leo mọc lên ở chỗ ngắm, giữ chân yêu ma {seconds} giây và siết {pulses} nhịp, mỗi nhịp thêm một tầng độc. Tinh anh và boss không bị giữ chân.',
    mountainSeal: 'Ấn đá từ trên trời giáng xuống chỗ ngắm, đánh mạnh cả đám và làm choáng. Yêu ma đang lạnh thì vỡ băng, đau thêm.',
    soulSeal: 'Phong ấn Cửu U đã vỡ, Vương Lâm thu lại các mảnh để trấn yêu ma. {pulses} huyết ấn sáng lần lượt quanh chỗ ngắm, mỗi ấn gây {damage} và kéo yêu ma vào giữa, rồi trận khép lại nổ {blast}. Thu Hồn: mỗi yêu ma chết trong trận trước lúc nổ cho cú nổ thêm {soul} sát thương, tối đa {max}. Tinh anh và boss không bị kéo. Cửu U Yêu Vương cũng thuộc hệ Ám nên miễn nhiễm chiêu này.',
    dragon: 'Rồng xoay quanh người rồi lao theo hướng ngắm, xuyên qua yêu ma và nổ ở cuối đường.',
    bagua: 'Dịch chuyển qua tám góc trận bát quái rồi nện xuống, nổ tung cả trận. Bất tử trong lúc dịch chuyển.',
    freeze: 'Vòng khí toả khắp sân, chạm yêu ma nào thì con đó đứng yên {seconds} giây rồi mất {damage} máu tối đa. Boss và tinh anh đứng yên {bossSeconds} giây, mất {bossDamage} máu hiện tại.',
    rain: 'Mưa phủ cả sân trong {seconds} giây: bạn chạy nhanh hơn {speed}, yêu ma chậm đi {slow} và nhận thêm {damage} sát thương. Hồi chiêu tính từ lúc mưa tạnh.',
  },
  slamText: 'Dồn sức đấm xuống đất, hất văng yêu ma quanh bạn. Máu càng thấp đòn càng mạnh, tối đa thêm {bonus} sát thương khi còn {hp} máu.',
  honPhienText: 'Cắm hồn phiên tại chỗ nhắm, lôi và hoả đánh luân phiên quanh phiên trong 3 giây. Máu càng thấp đánh càng đau, tối đa thêm {bonus} khi còn {hp} máu. Đủ ngũ hành thành Ngũ Hành Phiên: năm phiên năm hệ vây một vùng rồi nổ lần lượt.',
  huyenBangKiemText: 'Phóng ba đợt kiếm băng hình quạt về hướng nhắm, hệ Thủy làm chậm yêu ma. Máu càng thấp đánh càng đau, tối đa thêm {bonus} khi còn {hp} máu. Đủ ngũ hành thành Ngũ Hành Kiếm: năm đợt kiếm năm hệ.',
  qSkinsNote: 'Đây là chiêu Q của Phàm Nhân. Skin khác có chiêu Q riêng, xem ở trang Skin.',
  dashText: 'Lướt nhanh theo hướng đang đi, bất tử trong lúc lướt. Giữ phím để lướt xa hơn.',
  dashCosts: 'Tốn {cost}% linh lực, giữ lướt hết đà tốn thêm {stretch}%.',
  guardCosts: 'Giữ đỡ tốn {hold}% linh lực mỗi giây. Đỡ trúng một đòn tốn {hit}%, đòn càng nặng tốn càng nhiều.',
  loadout: 'Bộ kỹ năng',
  loadoutHint: 'Chọn chiêu cho phím {key}',
  lastSkill: 'Cần ít nhất một kỹ năng',
  needSkills: 'Cần mang đủ kỹ năng mới vào được ải: {count}/{need}',
  pickSkills: 'Chọn kỹ năng {count}/{need}',
  bagHint: 'Vào ải chưa có kỹ năng nào. Lên cấp thì thẻ chỉ ra kỹ năng trong bộ này.',
  bagFull: 'Bộ đã đầy. Bỏ bớt một kỹ năng để đổi.',
  autoFill: 'Tự điền',
  resetBag: 'Đặt lại',
  equip: 'Trang bị',
  unequip: 'Gỡ bỏ',
  equipTo: 'Đặt vào ô {key}',
  equippedAt: 'Đang ở ô {key}',
  locked: 'Chưa mở',
  sharedPassive: 'Dùng chung tu vi với',
  milestones: { stage: 'Thắng {name} để mở', champion: 'Hạ {name} để mở', challenge: 'Đạt thử thách {name} để mở' },
  guardBroken: 'Trận vỡ',
  combo: 'Liên kích',
  progress: 'Tiến trình',
  character: 'Nhân vật',
  skin: {
    tab: 'Skin', origin: 'Nội tại skin', change: 'Đổi skin', blackHair: 'Để tóc đen', whiteHair: 'Để tóc bạc',
    lore: {
      phamNhan: 'Thiếu niên thôn núi, một đao một khiên, chưa có gì ngoài ý chí.',
      hacBao: 'Áo đen, tay cầm hồn phiên. Sát ý dẫn lôi, gọi hoả.',
      bachBao: 'Áo trắng kiếm xanh, tâm lạnh như nước hàn đàm.',
    },
    passive: 'Nội tại', noPassive: 'Không cộng chỉ số. Đây là mốc so sánh của mọi skin.', element: 'Sát thương hệ {element}',
    skillQ: 'Chiêu Q', skillFive: 'Đủ ngũ hành',
    q: { phamNhan: 'Bất Khuất Quyền', hacBao: 'Hồn Phiên', bachBao: 'Huyền Băng Kiếm' },
    five: { phamNhan: 'Ngũ Hành Quyền', hacBao: 'Ngũ Hành Phiên', bachBao: 'Ngũ Hành Kiếm' },
    use: 'Dùng skin này', inUse: 'Đang dùng', locked: 'Chưa mở',
  },
  challenges: {
    tab: 'Thử thách',
    claimedTitle: 'Đã nhận', claimedText: 'Ô lưu này đã đủ điều kiện của các thử thách sau. Phần thưởng đã được cộng.', claimedConfirm: 'Đã hiểu',
    all: 'Tất cả', filterGroup: 'Nhóm thử thách', filterStatus: 'Trạng thái', noneShown: 'Không có thử thách nào khớp bộ lọc.', viewSkin: 'Xem Skin', viewArt: 'Xem Chiêu', toStages: 'Tới Chọn Ải',
    specialGroup: 'Phần thưởng đặc biệt', groups: { combat: 'Chiến đấu', growth: 'Tu luyện và trang bị', craft: 'Chế tạo và luyện đan', milestone: 'Cột mốc' }, tally: 'Đã được {done} trên {total}',
    names: {
      no_dash: 'Bất Động Như Sơn', few_hits: 'Thân Nhẹ Như Yến', two_skills: 'Đại Đạo Chí Giản', win_hard: 'Phá Khó', win_perilous: 'Vào Chỗ Hiểm',
      chapter_stars: 'Viên Mãn Chương Một', tam_ma: 'Đạo Tâm Vững Vàng', foundation: 'Trúc Cơ', co_dam_perilous: 'Đoạt Mệnh Cổ Đàm', cuu_u_perilous: 'Trấn Áp Cửu U',
      slay_horde: 'Trảm Yêu',
      slay_legion: 'Vạn Yêu Phục',
      boss_unhurt: 'Bất Thương',
      one_skill: 'Nhất Kiếm',
      boss_fast: 'Tốc Sát',
      blood_moon: 'Huyết Nguyệt',
      mist: 'Mê Vụ',
      pacts: 'Nghịch Thiên',
      five_elements: 'Ngũ Hành Quy Nhất',
      cultivation_top: 'Ngưng Khí Viên Mãn',
      heaven_foundation: 'Thiên Phẩm Đạo Cơ',
      vuong_body: 'Vương Thể',
      full_set: 'Đủ Bộ',
      heaven_gear: 'Thiên Binh',
      first_fuse: 'Luyện Khí Sư',
      chapter_perilous: 'Chương Một Hiểm Địa',
      dragon_clean: 'Đồ Long',
      total_kills: 'Sát Nghiệp',
      total_wins: 'Bách Chiến',
      first_brew: 'Lò Đầu Tiên',
      brew_master: 'Đan Sư',
      all_recipes: 'Bách Phương',
      three_pills: 'Dược Lực Toàn Khai',
      no_pills: 'Không Mượn Ngoại Lực',
      enhance_4: 'Sơ Luyện',
      enhance_8: 'Bách Luyện',
      enhance_10: 'Thần Binh Xuất Thế',
      enhance_all: 'Toàn Thân Tinh Luyện',
      first_transfer: 'Di Hoa Tiếp Mộc',
      first_extract: 'Phá Khí Thu Tinh',
      crystal_5: 'Tụ Tinh',
      crystal_10: 'Cực Phẩm Huyền Tinh',
    },
    goals: {
      no_dash: 'Thắng một trận mà không lướt lần nào.',
      few_hits: 'Thắng một trận mà trúng đòn không quá 10 lần. Đỡ được và độc ngấm không tính.',
      two_skills: 'Thắng một trận khi chỉ học tối đa 2 kỹ năng thường.',
      win_hard: 'Thắng một ải bất kỳ ở bậc Khó.',
      win_perilous: 'Thắng một ải bất kỳ ở bậc Hiểm.',
      chapter_stars: 'Đạt 3 sao bậc Thường ở cả 8 ải Chương 1.',
      tam_ma: 'Thắng Tâm ma lúc độ kiếp mà trúng đòn không quá 7 lần.',
      foundation: 'Đột phá Trúc Cơ ở đài bế quan.',
      co_dam_perilous: 'Thắng Linh Mạch Cổ Đàm ở bậc Hiểm.',
      cuu_u_perilous: 'Hạ Cửu U Yêu Vương ở Hậu sơn, bậc Hiểm.',
      slay_horde: 'Hạ 1.000 quái trong một trận thắng.',
      slay_legion: 'Hạ 2.200 quái trong một trận thắng.',
      boss_unhurt: 'Thắng ải có boss từ Hậu sơn trở đi, trúng không quá 5 đòn.',
      one_skill: 'Thắng từ Hậu sơn trở đi, chỉ học 1 kỹ năng thường.',
      boss_fast: 'Hạ boss Hậu sơn hoặc Cổ Đàm trong 60 giây kể từ lúc nó ra.',
      blood_moon: 'Thắng một trận có Trăng máu.',
      mist: 'Thắng một trận có Sương mù.',
      pacts: 'Thắng khi đã lấy 3 thẻ Nghịch Thiên.',
      five_elements: 'Kích hoạt Ngũ Hành Đại Trận (đủ kỹ năng năm hệ) rồi thắng trận đó.',
      cultivation_top: 'Tu luyện tới Ngưng Khí tầng 9 Hậu kì.',
      heaven_foundation: 'Trúc Cơ phẩm Thiên.',
      vuong_body: 'Khai thông đủ Vương Thể.',
      full_set: 'Mặc 4 món cùng một bộ.',
      heaven_gear: 'Có một món trang bị phẩm Thiên.',
      first_fuse: 'Ghép phẩm trang bị một lần.',
      chapter_perilous: 'Thắng mọi ải ở bậc Hiểm, không dùng Thiên Nghịch Châu.',
      dragon_clean: 'Thắng Thanh Mộc Giao Long mà trúng không quá 10 đòn.',
      total_kills: 'Tổng cộng hạ 30.000 quái.',
      total_wins: 'Thắng tổng cộng 50 trận.',
      first_brew: 'Luyện thành 1 viên đan.',
      brew_master: 'Luyện thành 20 viên đan.',
      all_recipes: 'Học đủ mọi đan phương.',
      three_pills: 'Thắng một trận đã uống đủ 3 viên đan.',
      no_pills: 'Thắng một ải Chương 2 mà không uống viên đan nào.',
      enhance_4: 'Đưa một món trang bị lên +4.',
      enhance_8: 'Đưa một món trang bị lên +8.',
      enhance_10: 'Đưa một món trang bị lên +10.',
      enhance_all: 'Mặc đủ sáu món đều từ +4 trở lên.',
      first_transfer: 'Chuyển cường hóa một lần.',
      first_extract: 'Tách Huyền Tinh từ trang bị một lần.',
      crystal_5: 'Có một viên Huyền Tinh cấp 5 trở lên.',
      crystal_10: 'Có một viên Huyền Tinh cấp 10.',
    },
    count: 'Đã đạt {done}/{total}', done: 'Đã đạt', notDone: 'Chưa đạt', condition: 'Điều kiện', reward: 'Phần thưởng', progress: 'Tiến độ',
    stones: '{count} Linh Thạch', skin: 'Skin {name}', art: 'Chiêu {name}',
    rules: 'Trận dùng Thiên Nghịch Châu, công cụ Debug, Luyện tập hay Phòng thử không tính. Linh Thạch thưởng chỉ nhận một lần.',
    starStages: '{done}/{total} ải đủ 3 sao', missing: 'Còn thiếu', tamMaBest: 'Phẩm cao nhất đã đạt: {grade}', tamMaNone: 'Chưa thắng Tâm ma lần nào.',
    foundationNone: 'Chưa đột phá.', tierReady: 'Bậc này của {stage} đã mở.', tierLocked: 'Cần thắng bậc {tier} của {stage} trước.',
    fromStage: 'Chỉ tính từ ải {stage} trở đi, bậc nào cũng được.', earned: 'Thử thách đạt:',
  },
  mute: 'Tắt tiếng',
  unmute: 'Bật tiếng',
  inspector: 'Kiểm tra animation',
  timeScale: 'Tốc độ thời gian',
  dragonTurns: 'Số vòng rồng xoay',
  trigger: 'Kích hoạt trạng thái',
  reset: 'Về 1x',
  controls: 'Điều khiển',
  controlList: [
    ['WASD / mũi tên', 'Di chuyển'],
    ['J / chuột trái', 'Tấn công, giữ để chém liên tục. Chuột trái chém về phía con trỏ'],
    ['K / chuột phải (giữ)', 'Đỡ đòn, đúng lúc thì choáng mạnh'],
    ['Q / Space / L', 'Tung chiêu'],
    ['E / U', 'Chiêu thứ nhất, chọn ở bảng Chọn Ải'],
    ['R / O', 'Chiêu thứ hai. Chiêu có hướng bay về phía con trỏ khi bấm E hoặc R, theo hướng đang đi khi bấm U hoặc O'],
    ['Shift / I', 'Lướt né (Khinh Công), giữ để lướt xa hơn. Tốn linh lực'],
    ['F', 'Chọn sớm các thẻ đang chờ. Ở thôn: nói chuyện, mở chỗ đang đứng gần'],
    ['V', 'Bật Cực Cảnh khi thanh sát ý đã đầy (mở sau khi hạ ải Thôn cháy)'],
    ['C', 'Bảng nhân vật và tu luyện, chỉ mở ở thôn'],
    ['B', 'Túi đồ, chỉ ở thôn'],
    ['H', 'Chế tạo, chỉ ở thôn'],
    ['1 / 2 / 3', 'Dùng đan mang theo trong trận'],
    ['G', 'Trang Kỹ năng và tiến hóa chiêu, ở thôn và Phường thị'],
    ['X', 'Bảng xếp hạng, ở thôn. Trong bảng chọn thẻ thì bỏ qua thẻ'],
    ['Tab', 'Xem chỉ số và những gì đang có'],
    ['Esc', 'Tạm dừng'],
  ],
  padControls: 'Tay cầm',
  padHints: {
    choose: 'Chữ thập: chọn  ·  A: xác nhận',
    talk: 'A: tiếp  ·  B: bỏ qua',
    panel: 'Chữ thập: chọn  ·  A: xác nhận  ·  B: quay lại  ·  X: nút chính',
    tabs: 'Chữ thập: chọn  ·  A: xác nhận  ·  B: quay lại  ·  LB/RB: đổi tab',
    village: 'X: tương tác  ·  Y: túi đồ  ·  View: nhân vật  ·  Menu: tạm dừng',
  },
  extreme: 'Cực Cảnh',
  extremeMeter: 'Sát ý',
  wanted: { label: 'Truy nã', warned: 'Đằng gia đã lần ra dấu vết!', hunting: 'Còn {left} thủ lĩnh truy sát', fled: 'Toán truy sát đã rút lui.', caught: '+{stones} Linh Thạch, {count} Huyền Tinh cấp {level}, {herbs} linh dược.', recipe: 'Kèm một đan phương.' },
  extremeHint: 'Hạ quái, đánh boss, đỡ hoàn hảo và lướt xuyên đòn để tích sát ý. Đầy thì bấm V: sát ý nổ quanh người, boss khựng, mạnh và nhanh hơn hẳn trong 10 giây. Lúc đang bật, tối đa 3 tia sét Tử đi lần lượt qua quái con và giết chúng. Mỗi trận bật được 2 lần, boss cuối ra thì thêm 2 lần.',
  padList: [
    ['R3', 'Bật Cực Cảnh khi thanh sát ý đã đầy'],
    ['Cần trái', 'Di chuyển'],
    ['Cần phải', 'Ngắm. Thả ra thì đánh theo hướng đang đi'],
    ['X / RT', 'Tấn công, giữ để chém liên tục'],
    ['LT (giữ)', 'Đỡ đòn'],
    ['A / LB', 'Lướt né'],
    ['RB', 'Tung chiêu (phím Q)'],
    ['Y / B', 'Chiêu thứ nhất và thứ hai (phím E, R)'],
    ['Chữ thập lên', 'Chọn sớm các thẻ đang chờ'],
    ['View', 'Bảng chỉ số'],
    ['Menu', 'Tạm dừng và chơi tiếp'],
    ['Trong menu', 'Chữ thập hoặc cần trái chọn, A xác nhận, B quay lại, X nút chính, LB và RB đổi tab'],
    ['Ở thôn', 'X tương tác, Y túi đồ, View bảng nhân vật'],
  ],
  padNotice: { connected: 'Đã kết nối tay cầm', disconnected: 'Đã rút tay cầm', nonStandard: 'Bố cục nút lạ, một số nút có thể lệch' },
  language: 'Ngôn ngữ',
  opponents: 'Đối thủ',
  horde: 'Bầy Yêu Ma',
  hordeBurst: 'Thả thêm quái:',
  spriteEffects: 'Hiệu ứng pixelfx (thử)',
  spriteToggle: 'Dùng khi chơi',
  spritePreview: { lightning: 'Sét giáng', groundSlam: 'Dậm đất', dragonBlast: 'Long bạo', soulBlast: 'Hồn bạo', soulCracks: 'Nứt sàn', earthBlast: 'Nổ Thổ', earthScar: 'Sàn nứt Thổ', fireBlast: 'Nổ Hỏa', fireScar: 'Sàn cháy Hỏa', woodBlast: 'Nổ Mộc', woodScar: 'Rễ Mộc', metalBlast: 'Mưa kiếm Kim', metalScar: 'Vết chém Kim', waterBlast: 'Hoa băng Thủy', waterScar: 'Sàn băng Thủy' },
  dummy: 'Hình nộm tập luyện',
  dummyAttacks: 'Hình nộm tấn công',
  wave: 'Đợt',
  enemies: 'Yêu Ma',
  kills: 'Đã diệt',
  level: 'Cấp',
  skillSlots: 'Kỹ năng thường',
  battleBar: 'Kỹ năng',
  stageProgress: 'Tiến trình của màn',
  levelUp: 'Đột phá cảnh giới',
  levelUpHint: 'Chọn một công pháp (phím 1, 2, 3)',
  specialUnlocked: 'Đã mở kỹ năng đặc biệt:',
  unlocksAt: 'mở ở cấp',
  justUnlocked: 'Vừa mở',
  key: 'Phím',
  cards: 'Thẻ đang chờ',
  cardsText: 'Sau cấp {level}, đủ {size} thẻ thì bảng chọn tự mở. Nhấn F để chọn sớm khi đã có thẻ.',
  cardsRemaining: 'Còn lượt chọn sau:',
  tip: 'Mẹo:',
  tips: {
    crush: 'Đòn này không né được. Bấm chuột phải đúng lúc vòng vàng khít vào chân bạn.',
    cards: 'Từ giờ cứ {size} cấp mở bảng thẻ một lần. Nhấn F để chọn sớm.',
    guard: 'Linh lực dùng cho cả lướt và đỡ đòn. Ngừng một lúc thì nó tự hồi.',
    champion: 'Diệt tinh anh thì rơi rương. Chạm vào rương để nâng kỹ năng đang có hoặc nhận tu vi.',
    tribulation: 'Thiên lôi đánh vào vòng đỏ dưới chân bạn. Thấy vòng thì chạy ra ngay.',
    ultimate: '{name} đã đủ cấp. Lấy tu vi {passive} để mở dạng tối thượng.',
    special: '{name} đã hồi xong. Nhấn {key} để tung.',
    dash: 'Nhấn Shift để lướt né. Trong lúc lướt bạn không mất máu.',
    block: 'Giữ chuột phải để đỡ. Đỡ đúng lúc đòn tới thì không mất máu và làm yêu ma choáng.',
    stats: 'Nhấn Tab để xem chỉ số và mọi kỹ năng đang có.',
  },
  tipsToggle: 'Hiện mẹo chơi trong trận',
  body: {
    tab: 'Thể Tu', realmTab: 'Cảnh giới', crit: 'Tỉ lệ chí mạng +{value}%', notUnlocked: 'Chưa mở khóa', needFoundation: 'Cần Trúc Cơ trước', needVuong: 'Cần đầy Vương Thể trước', refundTitle: 'Huyệt đã được hoàn lại', refundText: 'Giá huyệt Thể Tu đã đổi (đầy Vương Thể cần 32 điểm, Bách Hội cần Trúc Cơ). Các huyệt đã khai được gỡ, điểm còn nguyên để bạn chọn lại.', noPoints: 'Thiếu điểm', complete: 'Hoàn tất', total: 'Tổng {at} điểm', totalHint: 'Số điểm tính cộng dồn từ Vương Thể', totalTitle: 'Tổng hiệu quả Thể Tu', totalEmpty: 'Chưa khai mở huyệt nào.', skill: 'Kỹ năng: {name}', lockedPaths: { arts: { name: 'Thần Thông', note: 'Lối tu chiêu thức. Mở ở chương sau.' }, heart: { name: 'Đạo Tâm', note: 'Lối tu tâm tính và cơ duyên. Mở ở chương sau.' } }, title: 'Thể Tu', left: 'Điểm còn', spent: 'Đã dùng', reset: 'Tẩy điểm', resetConfirm: 'Bấm lần nữa để gỡ hết',
    open: 'Khai mở · {cost} điểm', opened: 'Đã khai mở', needPrevious: 'Cần thông {node} trước', needPoints: 'Còn thiếu {count} điểm',
    cost: 'Giá: {cost} điểm', pointUnit: 'điểm', locked: 'Mở ở chương sau', grandAt: 'Nút lớn · đủ {at} điểm',
    sources: 'Điểm đến từ Trúc Cơ, thắng lần đầu các ải lớn Chương 1, mọi ải Chương 2 và thử thách. Tẩy điểm miễn phí.',
    auraToggle: 'Hào quang Thể Tu',
    tiers: {
      vuong: { name: 'Vương Thể', realm: 'Khai thông toàn thân', grand: 'Phân thân dụ địch', grandDesc: 'Lướt để lại phân thân ở chỗ vừa đứng. Quái thường đuổi theo nó rồi nó nổ. Hồi 8 giây.' },
      than: { name: 'Thần Thể', realm: 'Nhâm mạch, thân mình', grand: 'Lướt chấn sóng', grandDesc: 'Nâng cấp cú lướt (phím Shift): dội một vòng sóng hất lùi quái thường và gây sát thương nhỏ. Tinh anh, boss không bị đẩy. Dội sóng xong chạy nhanh hơn 15% trong 2 giây. Sóng hồi 3 giây.' },
      thanh: { name: 'Thánh Thể', realm: 'Thủ kinh, hai tay', grand: 'Hộ thể bất tử', grandDesc: 'Máu dưới 30% thì bất tử 2 giây, mỗi ván một lần.' },
      tien: { name: 'Tiên Thể', realm: 'Đốc mạch, thiên linh', grand: 'Pháp thân khổng lồ', grandDesc: 'Hiện pháp thân lớn cùng ra đòn.' },
    },
    nodes: {
      khi_hai: 'Khí Hải', hoan_khieu: 'Hoàn Khiêu', tuc_tam_ly: 'Túc Tam Lý', dung_tuyen: 'Dũng Tuyền', trung_quan: 'Trung Quản', dan_trung: 'Đản Trung',
      kien_tinh: 'Kiên Tỉnh', khuc_tri: 'Khúc Trì', lao_cung: 'Lao Cung', thien_dot: 'Thiên Đột', an_duong: 'Ấn Đường', bach_hoi: 'Bách Hội',
      hoi_am: 'Hội Âm', quan_nguyen: 'Quan Nguyên', than_khuyet: 'Thần Khuyết', ha_quan: 'Hạ Quản', kien_ly: 'Kiến Lý', cu_khuyet: 'Cự Khuyết',
      cuu_vi: 'Cưu Vĩ', ngoc_duong: 'Ngọc Đường', hoa_cai: 'Hoa Cái', liem_tuyen: 'Liêm Tuyền',
    },
    effects: {
      maxHp: 'Máu tối đa +{value}%', spirit: 'Hồi linh lực +{value}%', dashCost: 'Lướt né tốn ít linh lực hơn {value}%',
      dashCooldown: 'Lướt né hồi nhanh hơn {value}%', guardDrain: 'Trận hộ thân tốn ít linh lực hơn {value}%', parryRefund: 'Đỡ hoàn hảo trả lại {value} điểm linh lực', knockback: 'Bị đẩy lùi ít hơn {value}%',
      finalReduce: 'Giảm sát thương nhận vào +{value}%', decoyCooldown: 'Phân thân hồi nhanh hơn {value} giây', decoyDamage: 'Phân thân nổ mạnh hơn {value}%', decoyRadius: 'Phân thân nổ rộng hơn {value}%',
    },
  },
  infoToggle: 'Hiện mô tả kỹ năng',
  newUpgrade: 'Mới',
  pact: 'Nghịch Thiên',
  tribulation: 'Thiên Phạt',
  pactRevive: 'Sống lại mỗi trận',
  pactReviveValue: '1 lần, {hp} máu',
  pactNoHeal: 'Hồi máu (trừ Đan Dược nhặt được)',
  pactNoHealValue: 'bị chặn',
  tribulationHint: 'Thiên lôi đánh xuống chỗ bạn, bậc càng cao càng dày. Nhìn vòng đỏ mà né.',
  tribulationPace: 'cứ {interval} giây một loạt, {count} tia',
  tribulationNext: 'Bậc sau:',
  boon: 'Cơ Duyên',
  boonHint: 'Chọn một cơ duyên, giữ tới hết trận',
  boonIntro: 'Cơ duyên khả ngộ bất khả cầu. Đạo hữu gặp được, chớ để lỡ.',
  boonCost: 'Cái giá',
  boonTiers: { common: 'Phàm phẩm', rare: 'Linh phẩm', immortal: 'Tiên phẩm' },
  boonPressure: 'Quái {count} số, {hp} máu',
  boonPressureHint: 'Quái mạnh thêm theo điểm thẻ, từ đợt kế tiếp.',
  boonChampion: 'thêm 1 tinh anh có rương',
  boonPair: 'Cặp mạnh với {name}',
  boonRecord: 'Cơ Duyên {points} điểm',
  boons: {
    khinh_than: { name: 'Khinh Thân', text: 'Lướt ngắn tốn ít linh lực hơn 43%.' },
    thua_thang: { name: 'Thừa Thắng', text: 'Lướt xong, mọi sát thương tăng 25% trong 1,5 giây.' },
    co_thu: { name: 'Cố Thủ', text: 'Máu dưới 40% thì nhận ít hơn 25% sát thương.' },
    duong_khi: { name: 'Dưỡng Khí', text: '5 giây không trúng đòn thì hồi 1% máu mỗi giây, tới khi trúng đòn.' },
    loi_bo: { name: 'Lôi Bộ', text: 'Lướt để lại vệt lôi điện 3 giây, đánh quái chạm vào.' },
    kiem_khi: { name: 'Kiếm Khí', text: 'Nhát chém thứ 3 liên tiếp phóng kiếm khí xuyên cả hàng.' },
    hoi_phong: { name: 'Hồi Phong', text: 'Đỡ hoàn hảo thì lướt hồi ngay, Q, E, R hồi nhanh thêm 3 giây.' },
    tan_hon: { name: 'Tàn Hồn', text: 'Quái chết có 12% hoá hồn, bay tới đánh con gần nhất.' },
    lien_hoan_bao: { name: 'Liên Hoàn Bạo', text: 'Quái chết có 50% phát nổ, nổ dây chuyền tối đa 2 đời.' },
    huyet_chu: { name: 'Huyết Chú', text: 'Q, E, R chưa hồi vẫn tung được, trả bằng 15% máu tối đa.' },
    phap_thien: { name: 'Pháp Thiên Tượng Địa', text: 'Người to gấp 1,5 lần, húc văng quái thường khi chạm, chạy nhanh hơn 15%, thêm 20% máu tối đa.' },
    tu_khi: { name: 'Tụ Khí', text: 'Đứng yên 1 giây thì mọi sát thương tăng 25%, di chuyển thì mất.' },
    hap_tinh: { name: 'Hấp Tinh', text: 'Hạ 30 quái thì hồi 8% máu, cách nhau ít nhất 10 giây.' },
    tat_phong: { name: 'Tật Phong', text: 'Chạy liên tục 2 giây thì cuốn gió đẩy quái quanh người ra xa và gây 25 sát thương.' },
    pha_dich: { name: 'Phá Địch', text: 'Mọi sát thương lên tinh anh và boss tăng 15%.' },
    ho_the: { name: 'Hộ Thể Cương Khí', text: 'Chặn trọn một đòn. Tụ lại sau (35 trừ cấp nhân vật) giây, nhanh nhất 10 giây.' },
    cong_minh: { name: 'Ngũ Hành Cộng Minh', text: 'Phản ứng giữa hai hệ mạnh thêm 30%.' },
    loi_dan: { name: 'Lôi Dẫn', text: 'Mỗi 10 giây dẫn một đạo kim lôi xuống chỗ quái đông nhất.' },
    kiem_vuc: { name: 'Kiếm Vực', text: 'Vòng kiếm quanh người chém liên tục và đánh tan đạn lọt vào.' },
    than_ngoai: { name: 'Thân Ngoại Hoá Thân', text: 'Phân thân đi theo, tự quay chém con gần nó nhất và tung chiêu Q, E, R cùng bạn bằng 40% lực. Không nhân đôi Hoán Vũ, Định Thân Thuật, Bát Hoang.' },
    van_kiem: { name: 'Vạn Kiếm Giáng Thế', text: 'Tung Q, E hoặc R thì 8 kiếm rơi xuống quái quanh người, mỗi kiếm 30 sát thương (kiếm thứ hai trở đi trên cùng một con còn 50%), cách nhau ít nhất 5 giây.' },
  },
  stats: 'Chỉ số',
  statsTabs: { run: 'Kỹ năng trong trận', stats: 'Chỉ số' },
  statsSets: 'Bộ trang bị',
  statsNoSet: 'Chưa mặc món thuộc bộ nào.',
  statsCarried: 'Chưa học',
  skillColumns: { damage: 'Sát thương', cooldown: 'Hồi chiêu', count: 'Số lượng', radius: 'Bán kính', pierce: 'Xuyên', chain: 'Nảy', echoes: 'Nở thêm', rings: 'Số vòng', burn: 'Thiêu đốt', width: 'Bề rộng', collapse: 'Đá lở', link: 'Tầm nối ấn', bind: 'Trói', burst: 'Bán kính nổ', spread: 'Góc toả', sweep: 'Góc quét', range: 'Tầm', speed: 'Tốc độ bay', knockback: 'Đẩy lùi', hitInterval: 'Nhịp trúng lại', chainRange: 'Tầm truyền sét', burnTime: 'Thời gian cháy', burnInterval: 'Nhịp cháy', limit: 'Số ấn tối đa', life: 'Ấn tồn tại', armTime: 'Chờ kích hoạt', orbitDamage: 'Sát thương vòng', pierceDamage: 'Sát thương xuyên', blastDamage: 'Sát thương nổ', orbitRadius: 'Bán kính vòng', pierceRadius: 'Bán kính xuyên', blastRadius: 'Bán kính nổ', invulnerable: 'Bất tử', holdMinion: 'Giữ quái thường', bonusMinion: 'Quái thường mất máu', holdBoss: 'Giữ boss', bonusBoss: 'Boss mất máu', duration: 'Kéo dài', moveBonus: 'Tăng tốc chạy', slow: 'Làm chậm quái', damageTaken: 'Quái chịu thêm', pulses: 'Số nhịp', angle: 'Góc phun', guard: 'Giảm đòn nhận', root: 'Giữ chân', delay: 'Rơi sau', harvest: 'Mỗi hồn thêm', harvestMax: 'Số hồn tối đa', interval: 'Nhịp bày trận' },
  statsNumbersNote: 'Số xanh là sau buff, chưa tính chí mạng và khắc chế.',
  fiveActive: 'Đang kích hoạt · cấp {rank} · mỗi {seconds} giây',
  fiveInactive: 'Chưa đủ năm hệ',
  statsNote: 'Tu vi và cảnh giới được cộng dồn trước, rồi nhân với phần của Thẻ Nghịch Thiên.',
  statsSkills: 'Kỹ năng thường',
  statsSpecials: 'Kỹ năng đặc biệt',
  statsPassives: 'Tu vi',
  statsNone: 'Chưa có',
  ultimate: 'Tối thượng',
  ultimateWith: 'Tối thượng cùng',
  reroll: 'Đổi thẻ (C), còn',
  skip: 'Bỏ qua để hồi máu (X), còn',
  maxLevel: 'Cấp tối đa',
  addLevel: 'Lên một cấp',
  pause: 'Tạm dừng',
  paused: 'Đang tạm dừng',
  resume: 'Tiếp tục',
  upgrades: {
    ngu_kiem: { name: 'Ngự Kiếm Thuật', text: 'Phi kiếm tự bay tới yêu ma gần nhất.' },
    kiem_tran: { name: 'Hộ Thân Kiếm Trận', text: 'Linh kiếm xoay quanh thân, chém mọi thứ lại gần.' },
    thanh_lien: { name: 'Thanh Liên Trận', text: 'Sen xanh nở quanh thân theo từng nhịp, đẩy lùi yêu ma.' },
    thien_loi: { name: 'Thiên Lôi Phù', text: 'Sét giáng xuống yêu ma ngẫu nhiên quanh bạn.' },
    phong_luan: { name: 'Phong Hoả Luân', text: 'Bánh xe lửa bay ra rồi quay về, xuyên qua cả bầy.' },
    tich_diet_chi: { name: 'Huyễn Âm Chỉ', text: 'Chỉ kình xám bắn thẳng, xuyên cả hàng yêu ma.' },
    dia_liet: { name: 'Địa Liệt', text: 'Mặt đất nứt về phía yêu ma, đá nhọn trồi lên từng mũi.' },
    hoa_cau: { name: 'Hoả Cầu Thuật', text: 'Cầu lửa rơi vào chỗ yêu ma đông nhất, để lại vùng cháy.' },
    pha_diet_cam: { name: 'Phá Diệt Cấm', text: 'Đặt ấn cấm chế quanh bạn, yêu ma giẫm vào thì nổ.' },
    luyen_hon: { name: 'Luyện Hồn', text: 'Hồn phách tự đuổi theo yêu ma, mỗi hồn một con.' },
    damage: { name: 'Kiếm Ý', text: 'Tăng sát thương của mọi đòn đánh.' },
    moveSpeed: { name: 'Khinh Thân Quyết', text: 'Tăng tốc độ di chuyển.' },
    maxHp: { name: 'Kim Thân', text: 'Tăng máu tối đa và hồi phần vừa tăng.' },
    magnet: { name: 'Tụ Linh Quyết', text: 'Hút Linh Khí từ xa hơn.' },
    cooldown: { name: 'Tĩnh Tâm Quyết', text: 'Mọi kỹ năng hồi nhanh hơn.' },
    regen: { name: 'Hồi Xuân Quyết', text: 'Máu tự hồi nhanh hơn.' },
    critChance: { name: 'Sát Tâm Quyết', text: 'Tăng tỉ lệ chí mạng.' },
    spirit: { name: 'Linh Hải Quyết', text: 'Tăng linh lực tối đa, lướt và đỡ được nhiều hơn.' },
    huyet_te: { name: 'Huyết Tế', text: 'Hiến máu mình cho kiếm.' },
    cuong_tam: { name: 'Cuồng Tâm Quyết', text: 'Ra chiêu dồn dập, bước chân nặng nề.' },
    ma_khu: { name: 'Ma Khu', text: 'Thân thể hoá ma, chiêu thức chậm lại.' },
    pha_khong: { name: 'Phá Không Bộ', text: 'Nhanh như gió và mong manh như gió.' },
    nghich_menh: { name: 'Nghịch Mệnh', text: 'Sức mạnh cướp từ trời, linh khí lánh xa.' },
    sat_luc_dao: { name: 'Sát Lục Đạo', text: 'Lấy sát chứng đạo, chiêu nào cũng nhắm tử huyệt.' },
    hu_anh: { name: 'Hư Ảnh', text: 'Thân như bóng mờ, khó trúng mà cũng khó đánh mạnh.' },
    phe_linh: { name: 'Phệ Linh', text: 'Nuốt linh khí của chính mình, chỉ còn đan dược chữa được vết thương.' },
    bat_diet: { name: 'Bất Diệt', text: 'Giữ một hơi tàn, ngã xuống rồi vẫn đứng dậy.' },
  },
  ultimates: {
    ngu_kiem: { name: 'Vạn Kiếm Quy Tông', text: 'Mười hai phi kiếm toả ra mọi hướng cùng lúc.' },
    kiem_tran: { name: 'Kim Cang Kiếm Vực', text: 'Hai vòng linh kiếm quay ngược chiều nhau.' },
    thanh_lien: { name: 'Vạn Liên Tịnh Thế', text: 'Sen nở liền ba lần, lần sau rộng hơn lần trước.' },
    thien_loi: { name: 'Cửu Thiên Huyền Lôi', text: 'Mỗi tia sét còn nhảy tiếp sang yêu ma ở gần.' },
    phong_luan: { name: 'Phần Thiên Thần Luân', text: 'Năm bánh xe lửa lớn bay ra mọi hướng.' },
    tich_diet_chi: { name: 'Thái Huyễn Âm Chỉ', text: 'Dòng âm hà tuôn ra từ đầu ngón tay, quét rộng trước mặt.' },
    dia_liet: { name: 'Sơn Băng', text: 'Sáu vết nứt toả mọi hướng, cuối mỗi vết có đá tảng đổ xuống.' },
    hoa_cau: { name: 'Phần Thiên Hoả Vũ', text: 'Tám cầu lửa trút xuống liên tiếp, đốt cháy cả bầy.' },
    pha_diet_cam: { name: 'Sinh Tử Cấm', text: 'Các ấn nối với nhau, một ấn nổ thì cả chuỗi nổ theo.' },
    luyen_hon: { name: 'Toả Hồn', text: 'Hồn phách trói yêu ma lại rồi nổ. Boss và tinh anh vẫn cử động được.' },
  },
  skillStats: {
    damage: 'Sát thương', cooldown: 'Hồi (giây)', count: 'Số lượng', pierce: 'Xuyên thêm', radius: 'Bán kính', width: 'Bề rộng', burn: 'Vùng cháy',
    rings: 'Số vòng', echoes: 'Nở thêm', chain: 'Sét nhảy thêm',
  },
  passiveStats: {
    damage: 'Sát thương', moveSpeed: 'Tốc độ chạy', maxHp: 'Máu tối đa', magnet: 'Tầm hút', cooldown: 'Thời gian hồi', regen: 'Hồi máu', spirit: 'Hồi linh lực', maxSpirit: 'Linh lực tối đa', critChance: 'Tỉ lệ chí mạng', critDamage: 'Sát thương chí mạng', finalAmp: 'Sát thương cuối', dodge: 'Né tránh', finalReduce: 'Giảm thương cuối', accuracy: 'Chính xác',
    resist: 'Kháng bất lợi', recovery: 'Giảm thời gian bất lợi',
  },
  owned: 'Đang có',
  partnerOwned: 'đã có',
  camera: 'Camera',
  cameraSettings: {
    distance: 'Khoảng cách',
    pitch: 'Góc nhìn xuống',
    fov: 'Góc mở ống kính',
    lookHeight: 'Độ cao điểm nhìn',
    followSpeed: 'Tốc độ bám theo',
  },
  cameraReset: 'Về mặc định',
  fog: 'Sương mù',
  joystick: 'Cần điều khiển di chuyển',
  webglError: 'Không khởi tạo được WebGL. Hãy bật tăng tốc phần cứng rồi tải lại trang.',
  settings: 'Cài đặt',
  settingGroups: { sound: 'Âm thanh', experience: 'Trải nghiệm và ngôn ngữ' },
  settingTabs: { general: 'Chung', keys: 'Phím bấm' },
  settingSliders: { volume: 'Âm lượng tổng', music: 'Nhạc nền', sfx: 'Hiệu ứng', voice: 'Giọng nói', shake: 'Rung màn hình', hudScale: 'Cỡ HUD trong trận' },
  graphics: 'Đồ hoạ',
  graphicsLevels: { high: 'Cao', balanced: 'Cân bằng' },
  villageTime: 'Trời ở thôn',
  villageTimes: { story: 'Theo truyện', day: 'Ngày', night: 'Đêm' },
  bossWarning: 'Cảnh báo chiêu boss',
  bossWarnings: { full: 'Đầy đủ', minimal: 'Tối giản', off: 'Tắt' },
  bossWarningNotes: {
    full: 'Vùng đỏ trên sàn đầy dần cho tới lúc đòn nổ.',
    minimal: 'Chỉ còn viền mảnh, sáng rõ ngay trước lúc đòn nổ.',
    off: 'Không hiện vùng đỏ. Khó hơn nhiều, dành cho người đã thuộc chiêu.',
  },
  close: 'Đóng',
  changelog: 'Có gì mới',
  changelogNote: '',
  changelogError: 'Không tải được nhật ký. Hãy kiểm tra mạng rồi tải lại trang.',
  changelogCurrent: 'đang chơi',
  changelogMore: 'Xem thêm',
  changeTags: {
    'Tính năng': 'Tính năng', 'Sửa lỗi': 'Sửa lỗi', 'Cân bằng': 'Cân bằng', Save: 'Ô lưu', 'Giao diện': 'Giao diện',
    'Công cụ dev': 'Công cụ dev', 'Tài liệu': 'Tài liệu',
  },
  slots: 'Ô lưu',
  slot: 'Ô',
  slotEmpty: 'Trống',
  slotActive: 'Đang dùng',
  slotUse: 'Dùng ô này',
  slotDelete: 'Xoá',
  slotConfirm: 'Xoá hẳn',
  slotConfirmAccount: 'Xoá cả trên tài khoản',
  slotsGuest: 'Ô lưu khách, chỉ nằm trên máy này.',
  slotsAccount: 'Ô lưu của tài khoản {name}. Không nhập được file vào đây.',
  slotExport: 'Xuất file',
  slotImport: 'Nhập file',
  slotOverwrite: 'Ghi đè ô {slot}',
  slotFileNote: 'File lưu chứa một ô (không kèm Cài đặt) và đã được mã hoá.',
  slotExported: 'Đã xuất file {name}.',
  slotImported: 'Đã nhập file vào ô {slot}.',
  slotImportFailed: 'Không đọc được file. File hỏng, bị sửa, hoặc do bản game mới hơn tạo ra.',
  cancel: 'Giữ lại',
  lastPlayed: 'Chơi lần cuối',
  notPersistent: 'Trình duyệt đang chặn việc lưu. Kỷ lục và cài đặt sẽ mất khi đóng trang.',
  leaderboard: {
    title: 'Bảng xếp hạng', you: 'Bạn', mine: 'Hạng của bạn', rank: 'Hạng', name: 'Đạo hữu', realm: 'Cảnh giới', power: 'Lực chiến', refresh: 'Làm mới',
    empty: 'Chưa có ai trên bảng.', unranked: 'Bạn chưa có tên trên bảng. Vào thôn tu luyện rồi bấm Làm mới.',
    boards: { realm: 'Xếp hạng Cảnh giới', power: 'Xếp hạng Lực chiến' },
    status: { loading: 'Đang tải bảng xếp hạng…', 'signed-out': 'Đăng nhập tài khoản để xem bảng xếp hạng.', offline: 'Chưa nối được máy chủ. Kiểm tra mạng rồi bấm Làm mới.', error: 'Chưa tải được bảng xếp hạng. Thử lại sau.' },
  },
  account: {
    title: 'Tài khoản', signIn: 'Đăng nhập', register: 'Đăng ký', signOut: 'Đăng xuất', username: 'Tên đăng nhập', password: 'Mật khẩu', repeat: 'Nhập lại mật khẩu',
    nameRule: '3 đến 20 ký tự: chữ không dấu, số và dấu _', passwordRule: 'Ít nhất 8 ký tự', mismatch: 'Hai mật khẩu chưa giống nhau',
    forgot: 'Không lấy lại được mật khẩu qua thư. Quên thì nhờ chủ trò chơi đặt lại.',
    guest: 'Đang chơi khách: ô lưu chỉ nằm trên máy này. Đăng nhập để dùng ô lưu của tài khoản; đăng ký mới thì ô lưu này được chép sang.', signedIn: 'Đang đăng nhập',
    syncNow: 'Đồng bộ ngay', syncing: 'Đang đồng bộ…', synced: 'Đã đồng bộ lúc {time}', never: 'Chưa đồng bộ', offline: 'Chưa nối được máy chủ. Tiến trình được giữ tạm, sẽ đồng bộ sau.',
    outdated: 'Ô lưu trên mạng do bản game mới hơn ghi. Tải lại trang để đồng bộ.', reload: 'Tải lại trang',
    errors: {
      taken: 'Tên này đã có người dùng.', credentials: 'Sai tên đăng nhập hoặc mật khẩu.', weak: 'Mật khẩu quá yếu, hãy chọn mật khẩu khác.',
      rate: 'Thử quá nhiều lần. Đợi vài phút rồi thử lại.', session: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.', unknown: 'Có lỗi từ máy chủ. Thử lại sau.',
    },
    conflictTitle: 'Chọn bản lưu', conflictText: 'Máy này và tài khoản đang khác nhau. Chọn bản muốn giữ cho từng ô; bản còn lại được cất một bản sao trên máy.',
    onDevice: 'Trên máy này', onCloud: 'Trên mạng', empty: 'Ô trống', keep: 'Giữ bản này', later: 'Để sau', resolve: 'Dùng bản đã chọn',
    played: 'Chơi lần cuối', realm: 'Cảnh giới', stars: 'Sao', challenges: 'Thử thách',
    playLocked: 'Đăng nhập để chơi', required: 'Cần đăng nhập để chơi. Đăng ký mới thì tiến trình đang có trên máy này được chép sang tài khoản.',
  },
  records: 'Kỷ lục',
  noRecords: 'Chưa có kỷ lục ở ải này.',
  recordKinds: { fastestWin: 'Thắng nhanh nhất', longestRun: 'Sống lâu nhất', mostKills: 'Diệt nhiều nhất' },
  wins: 'Số lần thắng',
  newRecord: 'Kỷ lục mới:',
  newSkills: 'Kỹ năng vừa mở:',
  newStages: 'Ải vừa mở:',
  assisted: 'Ván này đã dùng công cụ Debug nên không tính kỷ lục, không có Linh Thạch và không mở kỹ năng hay ải.',
  damageTitle: 'Sát thương',
  damageShare: 'Tỉ lệ',
  damagePerSecond: 'Mỗi giây',
  damageTotal: 'Tổng',
  slash: 'Đòn chém',
  reflect: 'Phản đạn',
  environment: 'Môi trường',
  gearBurst: 'Kích hoạt bộ trang bị',
  phan_than: 'Phân thân Thể Tu',
  chan_song: 'Lướt chấn sóng',
  wiki: WIKI_VI,
};

const en: Strings = {
  numberLocale: 'en-US',
  title: 'Defy the Mortal Realm',
  titleLines: ['DEFY THE', 'MORTAL REALM'],
  tagline: 'Survive the horde, then bring down the Demon King.',
  start: 'Start',
  continueGame: 'Continue',
  films: { prologue: 'Opening film', thien_chau: 'The bead in the wolf den', co_dam: 'Ancient Spirit Pool', ngoai_mon: 'Storm in the Outer Sect', chuong2_mo: 'Leaving Heng Yue', no_cu: 'An Old Debt', dang_le: 'Teng Li', quyet_minh: 'Jue Ming Valley', huyet_cuu: 'Blood Debt', chuong2_ket: 'The Outer Battlefield' },
  stageBossLines: { no_cu: { lastStand: 'The Teng clan gave me one more talisman. You will not pass tonight!', defeated: 'If I cannot take it... the Teng clan will.' } },
  filmList: 'Memoirs',
  prologueNext: 'Press or tap for the next scene',
  prologueSkip: 'Skip the film',
  village: { name: 'The Mountain Village', text: 'Smoke is rising from the kitchens. Father sits in the yard, carving a wooden doll.' },
  villageGoals: { talk: 'Go and see Father', pearl: 'Situ Nan has something to say. Go to the pearl', gate: 'Leave by the north gate to enter the forest', portal: 'The village gate is locked. Use the teleport array in the middle of the village to travel on', market: 'Take a job at the bounty board, or use the teleport array to enter a stage' },
  market: { name: 'The Market Town', text: 'A cultivators\' market on a stone wharf. Boats tie up, lanterns still burn, and everyone haggles in Spirit Stones.' },
  toMarket: 'Go to the Market Town',
  marketNeedsFoundation: '🔒 Market Town: reach Foundation first',
  stageNeedsFoundation: 'Reach Foundation first',
  useBoard: 'Bounty board',
  skillsPage: { title: 'Skills', tabs: { kit: 'Loadout', evolve: 'Evolve', secret: 'Secret arts' }, secretNote: 'Secret arts are coming soon.' },
  manuals: {
    title: 'Arts', note: 'Gather Art Fragments in Chapter 2 stages and evolve your five-element skills. Evolution is permanent.',
    fragments: '{element} fragments', fragmentsOf: '{have}/{need} {element} fragments', tierBase: 'Original', tiers: ['Foundation tier'],
    evolve: 'Evolve ({count} fragments)', done: 'Evolved', soon: 'Coming soon', needFoundation: 'Requires Foundation', missing: '{count} fragments short',
    source: 'Drops in: {stages}. The champion bounty also pays them.', owned: 'Held',
    info: {
      sword: 'Two smaller slashes fan out beside the main one.',
      vines: 'A wider snare, then a burst of giant vines in the middle.',
      iceSpikes: 'A wider field, then one last wave of large spikes.',
      fireSnake: 'A wider fire cone, then three serpent heads burst at the end of the lanes.',
      mountainSeal: 'Two smaller seals crash down beside the main one.',
    },
    evolved: { sword: 'Threefold Sword Qi', vines: 'Ninefold Vine Lock', iceSpikes: 'Ice Lotus Array', fireSnake: 'Triple Serpent Burst', mountainSeal: 'Triple Mountain Seal' },
    stage: '{element} art fragments', stageHow: 'Champions drop {champion}. Winning the stage gives {victory} more. Spend them on the Skills page (G in town).',
    pick: 'Pick the fragment element you want (+{count})',
  },
  bounties: {
    title: 'Bounty Board', note: 'Hunts only count in Chapter 2 stages.',
    ready: 'Ready to claim', running: 'In progress', claimNow: 'Claim now', reposted: 'New bounty posted!',
    claimed: 'Claimed {count} times', repost: 'After you claim, a harder hunt order with a bigger reward is posted.',
    order: 'Order {count}', tierOnly: '{tier} or higher only',
    progress: 'Progress', reward: 'Reward: {count} Spirit Stones', claim: 'Claim reward', unfinished: 'Not yet complete',
    names: { hunt: 'Cull the demons', champions: 'Slay the champions', victory: 'Hold the region' },
    tasks: { hunt: 'Slay {count} demons in Chapter 2 stages.', champions: 'Defeat {count} champions in Chapter 2 stages.', victory: 'Win {count} battles in Chapter 2 stages.' },
  },
  usePortal: 'Choose stage',
  usePearl: 'Cultivate',
  foundation: {
    eyebrow: 'Foundation · {grade}', step: '{phase} layer {layer}', stepsTitle: 'Foundation cultivation', stepsBonus: 'Current bonus', core: 'Golden Core', locked: 'Not broken through yet. Preview only.', lockedButton: 'Break through to Foundation first', view: 'View Foundation realm', stepsNone: 'No step taken yet.', stepsNext: 'Next step adds', stepsDone: 'Foundation complete',
    baseSpeed: 'Base move speed', realm: 'Foundation', seclusion: 'Seclusion', riteTab: 'Tribulation', breakTab: 'Breakthrough', name: '{grade} Foundation',
    titles: { pham: '', nhan: 'True Cultivator of Man', dia: 'True Master of Earth', thien: 'Child of Heaven' }, noTitle: 'No title',
    stats: { damage: 'Damage', maxHp: 'Max HP', spirit: 'Spirit regen', moveSpeed: 'Move speed', cooldown: 'Cooldown', recovery: 'Ailment recovery', rerolls: 'Card rerolls', critChance: 'Crit chance', finalAmp: 'Final damage', dodge: 'Dodge', finalReduce: 'Final reduction' },
    compare: 'Compare the four grades', conditions: 'Requirements',
    condCultivation: 'Qi Condensation complete', condDemon: 'Beat the Inner Demon with at most {hits} hits taken', condDemonAny: 'Beat the Inner Demon', condHerb: 'One {herb}', condPill: 'One Foundation Pill', condPillDone: 'Pill: already used the first time',
    howCultivation: 'Cultivate on the Character screen (C).', howDemon: 'Face the tribulation at this altar.', howHerb: 'Owned {count}. Back Mountain victory drop {percent}%, or fuse 3 lower herbs in the Bag (B).', howPill: 'Owned {count}. Sold at the Trading Pavilion.',
    owned: 'Current grade', reached: 'Grade already reached', higher: 'A higher grade is within reach', notReady: 'Requirements not met', breakNow: 'Break through',
    confirmTitle: 'Confirm breakthrough', confirmCost: 'You will spend', confirmGain: 'You will gain', confirm: 'Break through now',
    doneTitle: 'Breakthrough complete', situ: 'Situ Nan: "Your foundation holds. Do not celebrate yet, your road starts now."', keep: 'Keep cultivating', running: 'Spirit energy gathers...',
  },
  duel: {
    title: 'Inner Demon', text: 'Face the shadow within.', hits: 'Hits taken', holding: 'Current grade', grade: 'Grade', best: 'Best grade',
    grades: { thien: 'Heaven Dao', dia: 'Earth Dao', nhan: 'Human Dao', pham: 'Mortal Dao' },
    won: 'The inner demon is broken', lost: 'Your heart wavers', wonText: 'The shadow within has faded.', lostText: 'The inner demon wins this time. You can retry right away.',
    note: 'This fight is not recorded.', noteRecorded: 'Your best grade is kept for the Foundation breakthrough.', retry: 'Retry',
  },
  useSeclusion: 'Seclusion',
  useShop: 'Pavilion',
  useMemory: 'Memory book',
  memory: { title: 'Memory book', tabs: { films: 'Films', talks: 'Conversations' }, empty: { films: 'No films to replay yet.', talks: 'No conversations to reread yet.' }, replay: 'Watch again', before: 'before the fight', after: 'after the fight' },
  herbs: {
    bag: 'Bag', shop: 'Trading Pavilion',
    names: { pham: 'Mortal-grade herb', linh: 'Spirit-grade herb', thuong: 'Superior-grade herb', tien: 'Immortal-grade herb' },
    rate: 'Nether King drop {percent}%', owned: 'Owned {count}', fuse: 'Fuse {count} → 1', highest: 'Highest grade',
    pill: 'Foundation Pill', pillText: 'A pill needed for your first breakthrough to Foundation.', pillHeld: 'You already hold one.', pillDone: 'You have broken through; no more pills are needed.',
    price: 'Costs {count} Spirit Stones', buy: 'Buy',
    tabs: { all: 'All', equipment: 'Equipment', herbs: 'Herbs', pills: 'Pills' },
    herbText: 'A plant steeped in spirit energy, used to guide a breakthrough. Higher grades are rarer.',
    fuseInfo: '{count} of these fuse into 1 {name}',
    shopText: 'Pills and treasures, traded for Spirit Stones.', coming: 'Not yet open',
  },
  rite: {
    title: 'Heavenly Tribulation', text: 'A full Qi Condensation draws the heavenly lightning. Survive it, then defeat the shadow within.',
    current: 'Realm', required: 'Required', requiredValue: 'Layer 9 · Late', need: '{left} more cultivation steps to go.', ready: 'Your realm is sufficient.',
    notYet: 'Realm too low', start: 'Face the tribulation', running: 'The heavenly lightning falls...', skip: 'Skip', pickSpecials: 'Choose your arts for the fight',
  },
  characterInfo: 'Character',
  stones: 'Spirit Stones',
  stonesTotal: 'Total',
  alchemy: {
    origin: 'Elixirs', recipes: 'Pill recipes', stock: 'Herbs in stock', source: 'drops in {stages}',
    teacher: 'Situ Nan: "Herbs without a recipe only brew poison. Buy recipes at the Trade Pavilion, or wrest them from beasts."',
    materials: { huyet_sam: 'Blood Ginseng', han_tam: 'Frostheart Grass', u_minh: 'Netherbloom', xich_duong: 'Crimson Sun Fruit' },
    pills: { hoi_xuan: 'Rejuvenation Pill', tinh_tam: 'Still Mind Pill', cuong_sat: 'Bloodlust Pill', kim_cang: 'Diamond Pill', khinh_than: 'Featherstep Pill', chan_nguyen: 'True Essence Pill' },
    effects: {
      hoi_xuan: 'Restores 40% of max HP at once.',
      tinh_tam: 'For 60 seconds: +30% max spirit and 50% faster spirit recovery.',
      cuong_sat: '+25% damage for 20 seconds.',
      kim_cang: 'Take 25% less damage for 20 seconds.',
      khinh_than: 'Move 30% faster for 20 seconds.',
      chan_nguyen: 'Saved for the Core Formation breakthrough. Not carried into battle.',
    },
    unknown: 'Not learned', ready: 'Can brew', lacking: 'Herbs missing', locked: 'Recipe unknown',
    dropOnly: 'This recipe only drops from Chapter 2 monsters.', atShop: 'Sold at the Trade Pavilion, and may also drop.',
    brew: 'Brew', fee: '{count} Spirit Stones each time', rate: '{rate}% success. Failure costs only Spirit Stones; the herbs are kept.',
    success: 'The pill is formed!', fail: 'The furnace bursts!', owned: 'You have {count}.', stored: 'Core Formation is not open yet.',
    carry: 'Carry into battle', carrying: '✓ Carried', carryFull: 'Already carrying 3', carriedMark: 'Carried',
    shelfGoods: 'Goods', shelfRecipes: 'Pill recipes', shelfHerbs: 'Herb buyer', shopNote: 'Learn once, brew forever.', recipe: 'Recipe: {name}', recipeText: 'Once learned, brew it under Crafting, Alchemy.',
    learned: 'Learned', needFoundation: 'Reach Foundation first.', sellNote: 'Fixed prices. Back Mountain herbs are still needed for breakthroughs.', sell: 'Sell 1', sellAll: 'Sell all', sellPrice: '{count} Spirit Stones each', held: 'You have {count}.',
    herbConfirm: 'This herb is still needed for breakthroughs. Sell 1 for {count} Spirit Stones?', confirm: 'Sell', cancel: 'Keep', nothing: 'None left to sell.',
    brewing: 'Brewing…', shortHerbs: 'Herbs missing', shortStones: 'Not enough stones', slot: 'Pill slot {key}', slotTag: 'Slot {key}', emptySlot: 'Empty slot', takeOut: 'Take out', slotNote: 'Press 1–3 or tap a pill slot to use it in battle. One pill of each kind. Brew more under Crafting, Alchemy (H).', status: { hoi_xuan: 'Healed 40% HP', tinh_tam: 'Max spirit +30%, recovery +50%', cuong_sat: 'Damage +25%', kim_cang: 'Take 25% less damage', khinh_than: 'Move speed +30%', chan_nguyen: 'Saved' }, lost: '{count} Spirit Stones lost, herbs kept.', none: 'No recipes here.', filters: { all: 'All', ready: 'Can brew', known: 'Learned', unknown: 'Unknown' },
    battle: 'Carried pills', loot: 'Herbs', yaoCore: 'Beast Core', newRecipe: 'New recipe',
  },
  bagView: {
    lore: {
      pham: 'A root from thin soil, where every seeker begins.',
      linh: 'Its leaves glint with spirit light, seldom found outside danger.',
      thuong: 'A century to grow, its scent stills the mind.',
      tien: 'Said to root in dragon veins, unseen by mortals.',
      huyet_sam: 'A blood red ginseng, warm in the palm.',
      han_tam: 'A frozen flower heart that keeps the mind clear.',
      u_minh: 'A fungus of the gloom, flickering violet.',
      xich_duong: 'A sun drinking bloom, its petals still hot.',
      hoi_xuan: 'Smells of new leaves, spring returning to the veins.',
      tinh_tam: 'Cool on the tongue, stray thoughts settle.',
      cuong_sat: 'Dark red, killing intent coiled in every grain.',
      kim_cang: 'For a moment, skin like cast bronze.',
      khinh_than: 'Light as down, steps that raise no dust.',
      chan_nguyen: 'The essence of four herbs, the key to the Golden Core.',
      foundation: 'For one about to lay the foundation of the Dao.',
      yaoCore: 'The core of a great beast, still beating like a heart.',
    },
    have: 'Owned: {count}', usedFor: 'Used for', effect: 'Effect', learned: 'Learned', unlearned: 'Not learned', inSlot: 'In pill slot {key}, key {key} in battle.', notCarried: 'Not carried into battle.', notBattle: 'Not carried into battle, kept for the Golden Core.', breakUse: 'Foundation breakthrough', yaoText: 'Tribulation material, kept for the Golden Core.', yaoUse: 'Golden Core tribulation (coming soon)', kinds: '{count} kinds', sort: 'Sort', sorts: { grade: 'Grade', count: 'Count', name: 'Name' },
    nothing: 'Nothing to inspect yet.', showEmpty: 'Show levels you lack (0)', sources: 'Where to obtain', materialText: 'An herb used for alchemy.',
    toFuse: 'To Fuse crystals', toAlchemy: 'To Alchemy', toStages: 'Pick a stage',
    empty: { all: 'Your bag is empty', herbs: 'No herbs yet', pills: 'No pills yet', crystals: 'No Dark Crystals yet' },
    hint: { all: 'Fight in the stages to gather herbs and crystals.', herbs: 'Chapter 2 monsters and the Nether King in Back Mountain drop herbs.', pills: 'Brew pills under Crafting, or buy a Foundation Pill at the Trade Pavilion.', crystals: 'Monsters, elites and bosses drop crystals; extracting enhanced gear returns them too.' },
    from: { chapter: 'Chapter {chapter} stages', minion: 'Lesser monsters, rarely', champion: 'Elites', boss: 'Bosses and final elites', extract: 'Extracting enhanced gear', fuse: 'Fuse {count} of {level}', split: 'Split 1 level {level}', shop: 'Sold at the Trade Pavilion', herbBoss: 'Defeat the Nether King in Back Mountain ({percent}%)', brew: 'Brewed under Crafting, Alchemy', recipeDrop: 'The recipe drops in Chapter 2', recipeShop: 'The recipe is sold or drops in Chapter 2', recipeEarly: 'The recipe is sold, drops in Chapter 2, and rarely in Chapter 1', yaoBoss: 'Win a Chapter 2 boss stage (guaranteed)' },
  },
  craft: {
    title: 'Crafting', tabs: { enhance: 'Enhance', transfer: 'Transfer', extract: 'Extract', fuse: 'Fuse crystals', alchemy: 'Alchemy', relic: 'Relics' }, soon: 'Coming in a later update.', crystals: 'Dark Crystals', levelShort: 'Lv {level}', keepPoints: '{points} points kept, no fee', modeFuse: 'Fuse (3 → 1)', modeSplit: 'Split (1 → 3)', ctaFuse: 'Fuse into {count} level {level}', ctaSplit: 'Split into {count} level {level}',
    crystal: 'Dark Crystal level {level}', worth: '{points} points', owned: 'You have {count}', realms: { 1: 'Qi Condensation', 2: 'Foundation' }, realmRule: 'A crystal only works on gear of its realm or lower. Qi Condensation crystals come from extracting Qi Condensation gear.',
    furnace: 'Furnace', furnaceEmpty: 'Click a crystal below to add it.', takeBack: 'Take back a level {level} crystal', clear: 'Empty', hint: 'Click adds one crystal, Shift adds ten. Click one in the furnace to take it back.', noCrystal: 'No crystals yet. Monsters, champions and bosses drop them on every stage.',
    rate: 'Success', points: '{points} / {need} points', refundOn: 'Failure refunds {value}%', rule: 'Failure keeps the level and refunds part of the stones and crystals: the higher the chance, the bigger the refund, 10% to 80%.', needMore: 'Needs at least {value}%', enhance: 'Enhance', success: 'Success!', fail: 'Failed. {value}% refunded.', maxed: 'Already at the top level, +{level}.',
    noneEnhanced: 'No enhanced gear yet.', pickSource: '1. Pick the source', moveAsk: 'Move +{level} from {from} to {to} (becomes +{next}) for {fee} Spirit Stones? This cannot be undone.', moveYes: 'Move', moveLose: '{name} goes back to +0.', moveLoseLines: '{count} awakened line(s) turn off.', moveDone: 'Enhancement moved!', pickTarget: '2. Pick the target', noTarget: 'No valid target: same slot, at +0, not a lower realm.', transfer: 'Transfer', transferNote: 'Same realm keeps the level, one realm up halves it. Never fails, loses no crystals.',
    extract: 'Extract crystals', extractGet: 'You get back', extractNote: 'Returns 70% of the crystals spent on this item, in the realms you used. The item goes back to +0.', extractAsk: 'Extract {name}? Costs {fee} Spirit Stones, the item goes back to +0.', extractIntro: 'Take back 70% of the crystals from an enhanced item for a Spirit Stone fee; the item returns to +0.', noneToExtract: 'No enhanced gear in the bag.', extractDone: 'Extracted, the crystals are in your bag!', extractWorn: 'You are wearing this item!', extractHigh: 'This item is +{level}!', yesWorn: 'Extract worn item', yesHigh: 'Extract +{level} item', yes: 'Extract', no: 'Cancel',
    fuse: 'Fuse {count} into 1 level {level}', split: 'Split 1 into {count} level {level}', most: 'Max ({count})', fuseNote: 'Fusing and splitting keep the realm, are free and lose no points.', locked: 'Extract the crystals before selling or fusing.', shopText: 'Low-level Foundation crystals for enhancing or fusing. Sold only after Foundation.', buyTen: 'Buy 10', worn: 'Equipped', stored: 'In bag', wornMark: 'On', noneHere: 'Nothing here.', overAsk: '{points} points over 100% will be lost. Enhance anyway?', overYes: 'Enhance anyway', maxedStats: 'Stats: base at +0 and current', activations: 'Awakened lines', fee: 'Fee: {fee} Spirit Stones',
  },
  gear: {
    origin: 'Equipment',
    sellMany: 'Sell several', sellStop: 'Stop selling', sellHint: 'Click items to mark them. Locked or enhanced items cannot be sold.', sellPickAll: 'Select all Common, Spirit', sellPickGrade: 'All {grade}', sellClear: 'Clear',
    sellNone: 'Nothing marked yet.', sellButton: 'Sell {count}', sellAsk: 'Sell {count} items for {total} Spirit Stones? This cannot be undone.', sellRare: 'Includes {count} Earth or Heaven items.', sellYes: 'Sell', sellBack: 'Back', sellTotal: 'You get',
    slots: { sword: 'Sword', bracer: 'Bracer', crown: 'Crown', robe: 'Robe', boots: 'Boots', pendant: 'Pendant' },
    grades: { common: 'Common', spirit: 'Spirit', earth: 'Earth', heaven: 'Heaven' },
    sets: { fire: 'Blazing Fire', water: 'Abyssal Water', phoenix: 'Phoenix Flame', ocean: 'Vast Ocean' },
    names: {
      fire_sword: 'Crimson Flame Sword', fire_bracer: 'Skyburn Bracer', fire_crown: 'Blazing Sun Crown',
      fire_robe: 'Crimson Flame Robe', fire_boots: 'Fire Cloud Boots', fire_pendant: 'Vermilion Bird Pendant',
      water_sword: 'Cold Abyss Sword', water_bracer: 'Black Ice Bracer', water_crown: 'Frostfall Crown',
      water_robe: 'Cold Abyss Robe', water_boots: 'Wavetread Boots', water_pendant: 'Black Tortoise Pendant',
      phoenix_sword: 'Phoenix Flame Sword', phoenix_bracer: 'Crimson Plume Bracer', phoenix_crown: 'Nirvana Crown',
      phoenix_robe: 'Phoenix Flame Robe', phoenix_boots: 'Firewalk Boots', phoenix_pendant: 'Fire Phoenix Pendant',
      ocean_sword: 'Vast Ocean Sword', ocean_bracer: 'Dragonscale Bracer', ocean_crown: 'Tidesong Crown',
      ocean_robe: 'Vast Ocean Robe', ocean_boots: 'Ripplestep Boots', ocean_pendant: 'Leviathan Pearl Pendant',
    },
    setLabel: '{set} set', equip: 'Equip', needFoundation: 'Foundation required to equip', unequip: 'Unequip', lock: 'Lock', unlock: 'Unlock', sell: 'Sell +{price} Spirit Stones',
    count: 'Storage bag: {count}/{max}', empty: 'Nothing yet. Bosses and champions drop equipment.',
    found: 'Found', bagFull: 'The bag is full ({max}). Swap now; leaving this screen sells waiting Common and Spirit items, Earth and Heaven are kept.', swap: 'Swap with an item…',
    sold: 'Bag full: sold {count} item(s), +{stones} Spirit Stones', autoFused: 'Bag full: fused {count} time(s) for {cost} Spirit Stones', waiting: '{count} Earth or Heaven item(s) waiting for room', nearFull: 'Bag almost full ({count}/{max}). Sell or fuse some.',
    filter: 'Filter by grade', all: 'All', sortLabel: 'Sort', sorts: { grade: 'Grade', power: 'Power', newest: 'Newest', slot: 'Slot', set: 'Set' }, noneOfGrade: 'No {grade} items in the bag.',
    tab: 'Equipment', toForge: 'Go to Enhance', toBrew: 'Go to Alchemy', toGear: 'Go to Equipment (C)', bare: 'Empty', totals: 'From equipment', noTotals: 'Nothing equipped.', mainLine: 'Main stat', subLines: 'Sub stats', capped: 'at cap', rolled: '{points}/{max} pts', points: '{points} pts',
    realmTags: { 1: 'QC', 2: 'FD' },
    setProgress: 'Set bonuses',
    setBonus: {
      fire: ['(2) Fire damage +10%', '(4) Burning enemies explode on death'],
      water: ['(2) Spirit regeneration +10%', '(4) Perfect block freezes nearby enemies'],
      phoenix: ['(2) Crit chance +8%, crit damage +20%', '(4) Heavenfire: every 25 kills, three fireballs hit the densest crowds'],
      ocean: ['(2) Max HP +12%, final damage reduction +6%', '(4) Water Ward: every 15s gain a 15% HP shield; breaking it knocks back and freezes'],
    }, noneForSlot: 'No {slot} yet. Bosses and champions drop them.',
    fuse: 'Fuse {have}/{count} · {cost} Spirit Stones', fuseAsk: 'Fuse these three with {cost} Spirit Stones into one {grade} item? All three are consumed and the lines are rerolled; with mixed sets the set is random.', fuseYes: 'Fuse', fuseNo: 'Cancel',
    power: 'Power', advised: 'Your strength here', ratings: { easy: 'Easy', fit: 'Fair', hard: 'Tough' }, yours: 'you {power}', drops: 'Possible equipment', dropsBoss: 'The boss drops 1 to {max} items, champions 1 item at {chance}%. Hover to see the items.', dropsFinale: 'The final champion drops 1 to {max} items, others 1 item at {chance}%. Hover to see the items.',
  },
  cultivation: 'Cultivation',
  realm: 'Qi Condensation',
  realmStep: 'Layer {layer} · {phase}',
  cultivationPhases: { early: 'Early', middle: 'Middle', late: 'Late' },
  cultivationBonus: 'Damage and max HP',
  maxSpirit: 'Max spirit',
  cultivate: 'Cultivate',
  stonesMissing: '{count} more Spirit Stones needed',
  cultivationDone: 'Qi Condensation is complete',
  realmLayer: 'Layer {layer}',
  layerMilestone: 'milestone layer',
  perks: {
    title: 'Realm milestones', noticeTitle: 'Realm milestone reached', noticeText: 'Your cultivation has advanced, and so has the way you fight.', layer: 'Layer {layer}', confirm: 'Understood',
    names: { reroll: '+1 card reroll', startCard: 'Pick a card as battle starts', magnet: '+50% Spirit Qi pickup range' },
    texts: {
      reroll: 'One extra level-up card reroll in every battle.',
      startCard: 'Choose a skill the moment a battle begins, without waiting to level up.',
      magnet: 'Spirit Qi flies to you from much farther away.',
    },
  },
  goals: {
    title: 'Next goal',
    step: '{count} more Spirit Stones to reach {name}',
    stepReady: 'Enough Spirit Stones for {name}: press C in the village',
    stepReadyTouch: 'Enough Spirit Stones for {name}: open Character in the village',
    perk: 'Milestone {name} ({perk}): {count} Spirit Stones to go',
    perkReady: 'Enough Spirit Stones to reach milestone {name} ({perk})',
  },
  firstClear: 'First victory',
  stars: { title: 'Stage rating', label: '{count} of 3 stars', best: 'Best', rules: ['Win the stage', 'Win without the Heaven-Defying Pearl', 'And keep over 50% HP'], hpRules: ['Win the stage', 'Win with over {percent}% HP', 'Win with over {percent}% HP without the Heaven-Defying Pearl'] },
  coop: {
    button: '2 players', title: '2 players',
    note: 'Test build: both players fight monsters and the boss, level up together and pick their own cards and boons. Items go to whoever touches them first, chests reward both. A downed player is revived by standing next to them; rewards are separate.',
    hostTitle: 'Create a room', hostHint: 'You host {stage} and send the code to your friend.', locked: 'You have not unlocked {stage}, so you cannot host it.', create: 'Create room',
    joinTitle: 'Join a friend', code: 'Room code', join: 'Join', copy: 'Copy code', copied: 'Copied',
    waitingGuest: 'Waiting for your friend to enter the code…', connecting: 'Connecting…', joined: 'Your friend joined.', waitingHost: 'Connected. Waiting for the host to start…', start: 'Start',
    playing: '2 players · test build', left: 'Your partner left the run.', waiting: 'Waiting for your partner…', choosing: 'Choosing cards',
    alone: 'Your friend left. You are playing alone.', downSelf: 'You are down. Wait for your friend.', downPartner: 'Your friend is down. Stand in the ring for 3 seconds.', partnerHp: 'Friend health',
    errors: {
      code: 'No room with this code. Check the code and make sure the host is still waiting.',
      full: 'This room already has two players.',
      version: 'The two machines run different game versions. Reload both pages and try again.',
      connect: 'Could not connect the two machines. Try again or switch networks.',
      relay: 'No long-distance play left this month, and these two networks cannot connect directly.',
      offline: 'Cannot reach the room server. Check your connection and try again.',
      lost: 'Lost connection to your friend.',
      desync: 'The two devices computed different battles, so the run stopped. Join a room again.',
    },
  },
  leaveRun: { title: 'Return to the village?', text: 'The run ends as a defeat: you keep the Spirit Stones you picked up, but lose your level, cards and progress.', confirm: 'Back to the village' },
  loadoutNudge: { first: 'Pick the skills you bring here', skill: 'New skills to choose', slot: 'A new skill slot is open' },
  freshSkill: 'New',
  newSkillSlot: 'Normal skill slot {slot} unlocked',
  lockedSlot: 'Locked slot. {how}',
  startCardTitle: 'Realm reward',
  startCardHint: 'Pick a card before the fight',
  layerDone: 'This layer is complete',
  layerLocked: 'Finish layer {layer} first',
  nextRealm: 'Foundation',
  nextRealmLine: 'The peak of Qi Condensation, and the gate to the next realm.',
  nextRealmNeeds: 'Needed to break through',
  nextRealmList: ['Qi Condensation Layer 9 · Late', 'Pass the tribulation and beat the Inner Demon', 'A spirit herb from the Nether Demon King', 'A Foundation Pill'],
  heroName: 'Wang Lin',
  statGroups: { attack: 'Attack', defence: 'Defence', utility: 'Utility' },
  statLines: {
    damage: 'Multiplies every hit: skills, specials and slashes.',
    cooldown: 'The lower it is, the faster skills and specials come back.',
    maxHp: 'The run ends when it reaches zero.',
    regen: 'HP restored every second in battle.',
    spirit: 'How fast spirit energy returns, used for dashing and guarding.',
    maxSpirit: 'More spirit means more dashes and blocks.',
    critChance: 'Chance for a hit on an enemy to deal critical damage.',
    critDamage: 'A critical hit deals this much damage.',
    finalAmp: 'Multiplies damage dealt, applied last.',
    dodge: 'Chance to ignore a whole attack. Perfect-guard-only attacks cannot be dodged.',
    finalReduce: 'Reduces damage taken, applied last.', accuracy: 'Cancels out the dodge of Chapter 2 foes and final elites.',
    moveSpeed: 'Distance covered every second.',
    magnet: 'How far away Spirit Qi starts flying to you.',
    resist: 'Chance to ignore poison and other harmful effects. 50% at most.',
    recovery: 'The higher it is, the sooner harmful effects wear off. At 100% they last half as long.',
  },
  statOriginal: 'Base',
  statNow: 'Now',
  statSources: 'Where it comes from',
  statNoSource: 'Nothing adds to it yet',
  statRaisedByRealm: 'Raised by cultivation in the village and passive cards in battle.',
  statRaisedByPassive: 'Raised by passive cards in battle.',
  statNotRaisedYet: 'Nothing raises this stat yet.',
  toCultivation: 'Go to Cultivation',
  selfName: 'Wang Lin',
  selfLine: 'Follow the novice mantra and draw the qi out of the Spirit Stones.',
  pearlName: 'Situ Nan',
  pearlLine: 'Spirit Stones left idle are only stones. Hand them over and I will show you how to swallow them.',
  pearlPraise: ['Not bad. You swallowed every drop of it.', 'Hmph, you are not as dull as you look, boy.', 'The qi is in your dantian now. Hold it tight.', 'Good! Keep climbing, I am watching.'],
  pearlPraiseComplete: 'Qi Condensation is complete! Look up, Foundation waits on that peak.',
  breakthroughTitle: 'Breakthrough',
  breakthroughComplete: 'Qi Condensation complete',
  talk: 'Talk',
  dialogueNext: 'Next',
  dialogueEnd: 'Done',
  dialogueSkip: 'Skip',
  toVillage: 'Back to the village',
  loading: 'Loading...',
  loadFailedShared: 'Some character and demon art could not be loaded. Check your connection and try again.',
  loadFailedStage: 'The art for this place could not be loaded. Check your connection and try again.',
  retry: 'Try again',
  playAnyway: 'Play with simple art',
  chooseStage: 'Choose a Stage',
  worldMap: 'Map of the chapters',
  world: 'The World',
  pickChapter: 'Pick a chapter to see its stages',
  chapterProgress: '{won}/{total} stages won',
  regions: {
    chapter_1: { name: 'A Mortal Seeks the Dao', text: 'A village boy takes his first step on the path of cultivation.' },
    chapter_2: { name: 'Blood Feud', text: 'Disaster strikes the clan, and a blood debt begins.' },
    chapter_3: { name: 'Land of the Ancient God', text: 'Ruins of an Ancient God, where his legacy still sleeps.' },
    chapter_4: { name: 'Sea of Devils', text: 'An endless sea of mist that hides devils and beasts.' },
    chapter_5: { name: 'The Return', text: 'Back to the land of Suzaku to collect an old debt.' },
    practice: { name: 'Training', text: 'A short battle to try every skill, outside the story.' },
  },
  comingSoon: 'Coming soon',
  nextUp: 'Next',
  stageStates: { locked: 'Locked', new: 'Not won yet', won: 'Won', practice: 'For practice' },
  practiceNote: 'This stage is for practice only: every skill is usable, and E and R start unlocked. No Spirit Stones, records or unlocks.',
  tiers: {
    label: 'Difficulty tier', names: { normal: 'Normal', hard: 'Hard', perilous: 'Perilous' }, badge: '{tier} tier', rating: '{tier} rating',
    normalEffects: 'The stage as designed.', effects: 'Demon HP, damage ×{power} · speed +{speed}% · Spirit Stones ×{stones} · champions +{champions} · XP +{xp}% · level cap +{levels}', decimal: '.',
    locked: { normal: '', hard: 'Win the stage on Normal to open', perilous: 'Win the stage on Hard to open' },
    recordsNote: 'Records and first-win rewards count on Normal only.', opened: '{tier} is now open for this stage',
    wiki: 'Every stage has three tiers: Normal, Hard (demon HP and damage ×1.4, 5% faster, Spirit Stones ×1.25, 1 extra champion, +15% XP, level cap +3) and Perilous (×1.7, 10% faster, Spirit Stones ×1.5, 2 extra champions, +30% XP, level cap +5). Winning Normal opens Hard for that stage, winning Hard opens Perilous. The 5-minute stages last 6 minutes on Hard (level cap 18) and 7 minutes on Perilous (level cap 21). Each tier has its own three stars. The story only needs Normal.',
  },
  loot: 'Loot', achievements: 'Achievements & Unlocks', stonesHow: 'Used to cultivate and to buy goods at the shop.',
  pearl: {
    name: 'Heaven-Defying Pearl', ready: 'Heaven-Defying Pearl: one use left', spent: 'Heaven-Defying Pearl: spent',
    lead: 'You have fallen. Turn back time? Once per run.',
    gainTitle: 'Rewind', gainRewind: 'Return to where you stood {seconds} seconds ago', gainHp: 'Revive with {hp}% HP',
    gainGuard: 'Invulnerable for {seconds} seconds, nearby foes are pushed back',
    priceTitle: 'The price', priceStones: 'Lose {percent}% of the Spirit Stones earned this run', priceDrops: 'Drop rates down {percent}%', priceRecords: 'No records for this run',
    keeps: 'Winning still unlocks stages and skills. Declining costs nothing.', use: 'Use the Pearl', decline: 'Accept defeat',
    usedNote: 'The Heaven-Defying Pearl was used: no records, fewer Spirit Stones and lower drop rates.', noHerb: 'The boss dropped no herb this time.',
    awakened: 'Something glows in the wolf den. From now on you may defy death once per run.',
  },
  practiceBag: 'A separate set for the Training stage. Locked skills can be picked too.',
  practiceOnly: 'For now, only usable in Training',
  stageTraits: { resist: 'Foes resist', weak: 'Foes fear', dodge: 'Dodge', suppressed: 'Suppressed: only {value}% Spirit Stones and gear' },
  stageTexts: { ha_son: 'Beyond the sect gate there is no law. Out here they kill for a single stone.', no_cu: 'Zhao Kui has found new masters and bars the road by night to take the bead.', dam_suong: 'A marsh so thick with mist the shore is lost, and something guards the spirit herbs.', dang_le: 'The favourite grandson of Teng Huayuan collects souls. Today he wants a bead as well.', truy_sat: 'Retainers of the Teng clan hunt through the night.', quyet_minh: 'This valley does not keep people. It feeds a soul eater that has starved for a century.', thon_chay: 'Smoke rises from home. Only fire and soul slaves remain.', huyet_cuu: 'Teng Huayuan carries the souls of a whole clan. Wang Lin knows he is weaker, and stands.',
    khao_hach: 'The court before the main hall of Heng Yue. Zhao Kui demands a second trial for the one with no spirit root.',
    ngoai_mon: 'At dusk Zhao Kui gathers his men to block the way. He wants what Wang Lin keeps against his chest.',
    rung_thon: 'The road to the sect runs through the woods by the village. Tonight the wolves do not howl. They are waiting.',
    duong_nui: 'Spider silk smothers the mountain road to the sect. For three nights no disciple has dared patrol it.',
    loi_hau_son: 'The seal gate to the back mountain stands open in the night. The stones that guard it are stirring.',
    khe_linh_mach: 'A rocky cleft leads down to the ancient pool. Demonic energy follows the water, and the souls of beasts follow it.',
    stage_1: 'The back mountain of the Heng Yue Sect was sealed long ago. The seal has cracked, and demonic energy floods the court.',
    co_dam: 'An ancient pool in the heart of the back mountain, where all its spirit energy gathers. Demonic energy has sunk to the bottom, and what sleeps there is waking.',
    trial: 'An illusion array of the sect. The demons here are not real, but their blows still hurt.',
  },
  stageLines: { ha_son: 'Beyond the gate there is no law.', no_cu: 'Zhao Kui is back to collect.', dam_suong: 'Thick mist, no shore.', dang_le: 'Teng Li wants the bead.', truy_sat: 'The patriarch wants him alive.', quyet_minh: 'The soul eater is hungry.', thon_chay: 'The rice is still waiting.', huyet_cuu: 'Teng Huayuan has come.',
    khao_hach: 'Zhao Kui makes up a rule to break the newcomer.',
    ngoai_mon: 'Zhao Kui comes for the bead.',
    rung_thon: 'Tonight the wolves do not howl. They are waiting.',
    duong_nui: 'Three nights, and no one dares patrol the mountain road.',
    loi_hau_son: 'The seal gate stands open in the dead of night.',
    khe_linh_mach: 'Demonic energy seeps down the cleft into the ancient pool.',
    stage_1: 'The seal has cracked, and demonic energy floods the court.',
    co_dam: 'Demonic energy has sunk into the pool, and what sleeps there is waking.',
    trial: 'The demons are illusions, but their blows still hurt.',
  },
  stageOpenings: { co_dam: 'The water in the pool is flowing backwards.' },
  enterStage: 'Enter Stage',
  duration: 'Length',
  difficulty: 'Difficulty',
  rewards: 'Rewards',
  rewardChests: 'Champion Chest ×{count}',
  rewardChestsHow: 'Defeat champions to earn chests',
  rewardStage: 'Unlocks: {name}',
  foeKinds: { minion: 'Common demon', champion: 'Champion', boss: 'Boss' },
  minions: {
    de_tu: { name: 'Outer Disciple', text: 'Closes in with a sword, then lunges. From stage 3 it throws sword waves instead.' },
    khoi_loi: { name: 'Wooden Puppet', text: 'Slow but tough and hard to push back. From stage 3 it spins its mace.' },
    am_hon: { name: 'Wraith', text: 'Weak, but fast and many. Do not get surrounded. From stage 3, glowing ones blow up when close: kill them early or back off.' },
    yeu_lang: { name: 'Demon Wolf', text: 'Winds up, then charges straight. Sidestep it. From stage 3 it pounces twice.' },
    thach_ma: { name: 'Stone Fiend', text: 'Slow and tough, with a very painful ground slam. From stage 3 it charges instead of slamming.' },
    doc_chu: { name: 'Venom Spider', text: 'Spits venom from afar. Fragile once you get close. From stage 3 it leaves venom pools on the floor that cannot be blocked: walk or dash out.' },
    quy_hoa: { name: 'Ghost Fire', text: 'Hovers at a distance and spits fireballs. From stage 3 it rains fire instead.' },
    thuy_linh: { name: 'Water Wisp', text: 'Shoots water orbs that push you back. From stage 3 it releases a ring of water instead.' },
    no_khoi: { name: 'Crossbow Puppet', text: 'Keeps away and fires one very fast bolt. From stage 3 it takes a long aim for a heavy piercing shot instead.' },
    phu_de_tu: { name: 'Talisman Disciple', text: 'Throws a fan of three talismans from afar. From stage 3 it calls talisman lightning instead.' },
    hon_no: { name: 'Soul Thrall', text: 'A chained soul. Throws its chain from afar and slows you.' },
    tan_tu_cuop: { name: 'Rogue Bandit', text: 'Throws a sabre that comes back. Watch the return.' },
    gia_tuong: { name: 'Teng Guard', text: 'Charges with a spear, then casts a net that roots you.' },
    phu_su: { name: 'Teng Talisman Master', text: 'Plants three talismans in a triangle and calls lightning. Get out.' },
    no_thu: { name: 'Teng Crossbowman', text: 'Fires three bolts down the same line.' },
    thiet_khoi: { name: 'Iron Puppet', text: 'Hurls a chained mace and drags it back. Hits hard.' },
    huyet_lang: { name: 'Blood Wolf', text: 'Pounces and leaves a burning blood trail.' },
    chuong_thiem: { name: 'Miasma Toad', text: 'Leaps in and lands in a poison pool.' },
    vu_xa: { name: 'Mist Serpent', text: 'Melts into mist, reappears beside you and lashes.' },
    oan_hoa: { name: 'Grudge Fire', text: 'Soars up, then dives onto your spot.' },
    cot_ma: { name: 'Bone Fiend', text: 'Punches the ground and bone spikes race forward. Sidestep.' },
  },
  championTexts: {
    truy_binh: 'Charges with a spear, then throws nets.',
    chap_phap: 'Lunges, then throws three blades of sword qi.',
    lang_vuong: 'Charges farther and harder than a Demon Wolf.',
    thach_vuong: 'Slams the ground and throws out a ring of shots.',
    chu_vuong: 'Spits five venom shots in a wide fan.',
    hon_vuong: 'Keeps firing shots in many directions.',
    hon_no_chua: 'Throws three slowing chains, then drops souls where you stand.',
  },
  skipIntro: 'Press or tap to skip',
  stages: { ha_son: 'Leaving Heng Yue', no_cu: 'An Old Debt', dam_suong: 'The Misty Marsh', dang_le: 'Teng Li', truy_sat: 'The Hunt', quyet_minh: 'Jue Ming Valley', thon_chay: 'The Burning Village', huyet_cuu: 'Blood Debt', rung_thon: 'Village Woods', duong_nui: 'Mountain Road by Night', khao_hach: 'Trial at the Sect Gate', ngoai_mon: 'Storm in the Outer Sect', loi_hau_son: 'Gate of the Back Mountain', khe_linh_mach: 'Spirit Vein Cleft', stage_1: 'Back Mountain', co_dam: 'Ancient Spirit Pool', trial: 'Training' },
  playAgain: 'Play again',
  nextStage: 'Next stage',
  toMenu: 'Main menu',
  victory: 'Victory',
  victoryText: '{name} has fallen.',
  fledText: '{name} has fled.',
  gameOver: 'Defeated',
  gameOverText: 'You fell before the horde.',
  time: 'Time',
  bosses: { 
    dang_le: { name: 'Teng Li', title: 'Favourite grandson of Teng Huayuan', text: 'Sweeps a bone whip twice then slams it down leaving soul fire, hooks you with a soul chain, and cages you in banners linked by chains (break a banner to get out). At half health he devours soul slaves and rains souls on alternating tiles; stand in a clear one. At 30% he plants the Ten Thousand Soul Banner mid-arena: soul chains sweep round it, ghost hands claw from below, then the whole arena detonates (break the three soul pillars to open a safe ring).', lines: { enraged: 'More. I am enjoying this.', shout: 'Grandfather will flay your soul.' }, warning: 'Teng Li appears!', enraged: 'Teng Li turns vicious!' },
    thon_hon_thu: { name: 'Soul Devourer', title: 'Eater of souls in the valley', text: 'Inhales and snaps, then a shockwave bursts around it (go round to the gap). Spits three closing rings of souls with a turning gap. Charges an orb and fires a Soul Devouring Beam that follows you (circle it, dash, or hold your guard until it ends). Stamps stone spikes out in five lines and lunges. At half health it opens a giant maw mid-arena that drags you in under falling rocks, and burrows to burst out underfoot.', warning: 'The Soul Devourer appears!', enraged: 'The Soul Devourer rages!' },
    dang_hoa_nguyen: { name: 'Teng Huayuan', title: 'Patriarch of the Teng clan', text: 'He cannot be slain, only outlasted. A giant palm slams down and sends a ripple (dash through it and avoid the slowing pit), the soul banner sweeps one half of the circle and then the other, soul chains radiate and slow you, and closing soul rings must be slipped through their gap. At 1:20 left giant hands crash across the arena. At 0:40 left comes the Ten Thousand Soul Net: break every soul pillar and stand in the green ring, or block just as the gold ring closes.', warning: 'Teng Huayuan descends!', enraged: 'Teng Huayuan is furious!', quote: 'You killed one grandson of mine. I will take your whole clan. It is still not enough.', lines: { enraged: 'Do you hear, Tie Zhu? That is what your father calls you.', lastStand: 'Those eyes... what did you learn in that valley?', shout: 'Ten Thousand Soul Net!' } },
    trieu_khoi: {
      name: 'Zhao Kui', title: 'Senior outer disciple', text: 'Throws flying swords, rains blades and lunges. From 66% he casts the Seven Star Sword Array (you are rooted; block just as the gold ring closes) and blinks in for two slashes. Below 33% he tears the sealing talisman: swords burst outward and a giant sword cleaves three times (stay out of the red lanes), leaving him exhausted. Immune to Flying Swords; touching him does no damage.', quote: 'Hand over the bead and you may walk home in one piece.', warning: 'Zhao Kui strikes!', enraged: 'Zhao Kui is enraged!', ultimate: 'Mountain-Cleaving Sword!',
      lines: { enraged: 'Seven years of mine... will not lose to a wood hauler!', lastStand: 'Talisman, enter me! You will not walk out of this gate today!', ultimate: 'Mountain... Cleaver!', shout: 'Seven Star Sword Array!', defeated: 'Do not go up the back mountain... the thing there... is awake.', victorious: 'A mortal is still a mortal.' },
    },
    yeu_lang_vuong: { name: 'Demon Wolf King', title: 'Lord of the Night Woods', text: 'Pounces fast. Adds rings of shots at half health.', warning: 'The Wolf King appears!', enraged: 'The Wolf King is enraged!' },
    cuu_u_yeu_vuong: { name: 'Nine Nether Demon King', title: 'Breaker of the Nether Seal', text: 'Charges and floods the arena with shots. Unleashes an ultimate twice when hurt.', warning: 'The Demon King descends!', enraged: 'The Demon King is enraged!', ultimate: 'Nine Nether Cataclysm!' },
    tam_ma: { name: 'Inner Demon', title: 'The Shadow Within', quote: 'You may hide from heaven... but from yourself?', text: 'Casts your own skills. Charging slash, a blink behind you, spinning slash, a fan of sword qi and blasts underfoot. Sends a dragon palm and calls rain to move faster. Below half health it calls down lightning and strikes faster.', warning: 'The Inner Demon appears!', enraged: 'The Inner Demon rages!' },
    thanh_moc_giao_long: { name: 'Verdant Flood Dragon', title: 'Ancient Sleeper of the Spirit Vein', quote: 'A thousand years of peace... who brings the smell of blood here?',
      lines: {
        enraged: 'It hurts... the demon taint in my blood... Leave, or die with me!',
        ultimate: 'Nine heavens, heed my command!',
        defeated: 'A mortal... who never took one step back. Take it. This is the palm of my kin.',
        victorious: 'Go home. Do not bury yourself here.',
      },
      text: 'Coils to crush, sweeps its tail, dives underground and bursts out, and roars a wave you must block, not dodge. At half health it dives from the heavens and spits a lightning orb: shatter the orb to stun it. Immune to lightning: Heavenly Thunder Talisman does nothing.', warning: 'The Flood Dragon awakens!', enraged: 'The Flood Dragon is enraged!', ultimate: 'Ninefold Heaven Descent!' },
  },
  bossSurvive: 'He cannot be slain. Survive {time}',
  immunities: {
    metal: 'Immune to metal', wood: 'Immune to wood', water: 'Immune to water', fire: 'Immune to fire', earth: 'Immune to earth',
    lightning: 'Immune to lightning', light: 'Immune to light', dark: 'Immune to dark',
  },
  elements: { metal: 'Metal', wood: 'Wood', water: 'Water', fire: 'Fire', earth: 'Earth', lightning: 'Lightning', light: 'Light', dark: 'Dark' },
  weakTo: 'Weak to',
  countersLine: 'Beats {beaten}: +{strong}% damage. Beaten by {beater}: -{weak}%.',
  poisoned: 'Poisoned! Dash to cure',
  afflictions: {
    sunder: 'Sunder: each hit adds a stack, up to {stacks}. Each stack makes the target take {ratio}% more damage.',
    poison: 'Poison: each hit adds a stack, up to {stacks}. Each stack deals {ratio}% damage per second.',
    stun: 'Stuns for {seconds} seconds. Champions and bosses are not affected.',
    burn: 'Burn: {ratio}% extra damage over {seconds} s.',
    chill: 'Chill: each hit slows by {slow}%, {stacks} hits freeze for {seconds} s.',
  },
  afflictionResist: 'Effects: -{minion}% on common demons, -{boss}% on bosses.',
  afflictionNames: { sunder: 'Sunder', poison: 'Poison', stun: 'Stun', burn: 'Burn', chill: 'Chill' },
  elementWords: { dodge: 'Dodged', frozen: 'Frozen!', toxicBlast: 'Toxic Blast!', shatter: 'Shatter!' },
  anomalies: {
    bloodMoon: { name: 'Blood Moon', rule: 'Demons move 10% faster and hit 20% harder. Spirit Stones earned in this battle ×1.5.' },
    mist: { name: 'Mist', rule: 'You only see clearly around yourself; attack warnings still show through. Your Fire damage is 20% lower, Water 20% higher. Spirit Stones earned in this battle ×1.25.' },
    thunder: { name: 'Thunderstorm', rule: 'Lightning keeps falling on you and the demons alike. Avoid the red circles. Spirit Stones ×1.5.' },
    tide: { name: 'Spirit Tide', rule: 'Spirit energy surges: +20% XP, skills recover 15% faster.' },
  },
  anomalyWiki: 'About 35% of battles carry an anomaly that changes the rules, on every stage and tier. Never in Practice or against the Inner Demon. Play again keeps the last battle\'s result; leave and enter again to roll anew.',
  encounters: {
    treasureBeast: { name: 'Treasure beast', rule: 'Kill it before it gets away', done: 'It dropped the treasure, grab the chest', failed: 'The beast got away' },
    sealedChest: { name: 'Sealed chest', rule: 'Stand in the circle to break the seal', done: 'Seal broken', failed: 'The seal closed again' },
    altar: { name: 'Blood altar', rule: 'Stand for {hold} s: lose {hp}% max HP, gain {damage}% damage until the run ends', done: 'Offering taken, the power stays with you', failed: 'The altar went dark' },
    slayer: { name: 'Task: Cull', rule: 'Kill {kills} fiends within {seconds} s', done: 'Task complete', failed: 'Not enough in time' },
    unscathed: { name: 'Task: Unscathed', rule: 'Take no hits for {seconds} s. Blocked hits do not count', done: 'Task complete', failed: 'You were hit' },
  },
  reactions: {
    toxicBlast: '{stacks}+ poison stacks meet Fire: explodes for {seconds} s of poison to all nearby.',
    shatter: 'Frozen or {stacks}+ chill stacks meet Earth: shatters for {ratio}% extra damage.',
  },
  champions: { truy_binh: 'Teng Hunt Leader', lang_vuong: 'Blood Wolf King', chap_phap: 'Enforcer Disciple', thach_vuong: 'Stone Fiend King', chu_vuong: 'Venom Spider King', hon_vuong: 'Wraith King', hon_no_chua: 'Thrall Chief' },
  championAppears: 'appears!',
  forecast: {
    title: 'Stat changes', chestTitle: 'Stats received', stat: 'Stat', now: 'Now', next: 'After picking', before: 'Before', after: 'After',
    none: 'None yet', capped: 'Capped', active: 'While active', dashCost: 'Spirit per dash', damageTaken: 'Damage taken below {hp} HP',
  },
  chestOpening: 'Opening the chest...',
  chestTiers: { wood: 'Wooden Chest', jade: 'Jade Chest', gold: 'Golden Chest' },
  chestMaxed: 'Every art is already mastered. The chest heals you instead.',
  chestOdds: 'Odds of each tier',
  chestUpgrades: 'upgrades',
  chestTake: 'Take (Enter)',
  chestSkip: 'Open now (Enter)',
  debug: 'Debug',
  summonBoss: 'Summon the boss now',
  summonChampion: 'Summon a champion',
  takePact: 'Take a Defiance card',
  immortal: 'Immortal',
  states: {
    IDLE: 'Idle',
    MOVE: 'Move',
    ATTACK: 'Attack',
    BLOCK: 'Block',
    BLOCK_IMPACT: 'Block impact',
    HIT: 'Hit',
    CAST_SKILL: 'Cast skill',
  },
  presets: { phamNhan: 'Mortal', bachBao: 'White Robe', hacBao: 'Black Robe' },
  hp: 'HP',
  guard: 'Spirit',
  dash: 'Dash',
  slam: 'Unyielding Fist',
  nguHanh: 'Five Elements Formation',
  nguHanhQuyen: 'Five Elements Fist',
  honPhien: 'Soul Banner', nguHanhPhien: 'Five Elements Banner', huyenBangKiem: 'Frost Sword', nguHanhKiem: 'Five Elements Sword',
  fiveInfo: 'With Metal, Wood, Water, Fire and Earth the formation casts itself: five petals burst around you, each with radius {radius}, dealing {damage} damage plus {perLevel} per normal skill level. Cooldown follows your weakest element: levels 1 to 5 give {steps} s, ultimate {last} s.',
  fiveMissing: 'Missing:',
  fiveReady: 'All five elements: the formation casts itself and Q becomes the Five Elements Fist',
  fiveComplete: 'Five Elements complete!',
  sword: 'One Sword Slash',
  dragon: 'Dragon Palm',
  bagua: 'Eight Desolations',
  baguaVerses: ['Eight Desolations, Six Harmonies', 'I Alone Am Supreme'],
  freeze: 'Body Binding',
  rain: 'Rain Calling',
  fireSnake: 'Fire Serpents',
  tamXa: 'Triple Serpent Burst',
  kiemTam: 'Threefold Sword Qi',
  bangLien: 'Ice Lotus Array',
  cuuDang: 'Ninefold Vine Lock',
  tamSon: 'Triple Mountain Seal',
  iceSpikes: 'Ice Spikes',
  vines: 'Verdant Vines',
  mountainSeal: 'Mountain Seal',
  soulSeal: 'Nine Nether Soul Seal',
  specialLevelNote: 'On E and R: damage grows by {bonus} with each level in battle.',
  specialTexts: {
    sword: 'Slash out a blade of sword qi that flies straight where you aim, cutting through every demon in its path. Short cooldown.',
    fireSnake: 'Breathe fire serpents in a cone where you aim, hitting {pulses} times and setting demons ablaze. You take {guard} less damage while breathing fire.',
    iceSpikes: 'Ice spikes burst from the ground around you {pulses} times. Each burst adds a layer of chill that slows demons down.',
    vines: 'Vines sprout where you aim, rooting demons for {seconds} seconds and squeezing {pulses} times. Each squeeze adds a stack of poison. Champions and bosses cannot be rooted.',
    mountainSeal: 'A stone seal crashes down where you aim, hitting hard and stunning demons. Chilled demons shatter for extra damage.',
    soulSeal: 'Wang Lin gathers the shards of the broken Nine Nether seal to bind demons. {pulses} blood seals light up around where you aim. Each deals {damage} and drags demons inward, then the array closes and explodes for {blast}. Soul harvest: each demon that dies inside before the blast adds {soul} blast damage, up to {max}. Champions and bosses are not dragged. The Nine Nether Demon King is also Dark, so he is immune.',
    dragon: 'A dragon circles you, then charges where you aim, piercing demons and exploding at the end of its path.',
    bagua: 'Blink through the eight corners of a bagua seal, then crash down and blow it up. Untouchable while blinking.',
    freeze: 'A ring of qi sweeps the whole arena. Demons it touches stand still for {seconds} seconds, then lose {damage} of max HP. Bosses and champions: {bossSeconds} seconds and {bossDamage} of current HP.',
    rain: 'Rain covers the arena for {seconds} seconds: you run {speed} faster, demons slow down by {slow} and take {damage} more damage. The cooldown starts when the rain stops.',
  },
  slamText: 'Pour your strength into a punch to the ground, throwing back every demon around you. The lower your HP, the harder it hits, up to {bonus} more damage at {hp} HP.',
  honPhienText: 'Plant a soul banner where you aim; thunder and fire strike around it in turn for 3 seconds. The lower your HP, the harder it hits, up to {bonus} more at {hp} HP. With all five elements it becomes the Five Elements Banner: five banners ring an area and burst one after another.',
  huyenBangKiemText: 'Loose three fanned waves of ice swords where you aim; their water element slows demons. The lower your HP, the harder it hits, up to {bonus} more at {hp} HP. With all five elements it becomes the Five Elements Sword: five waves, one per element.',
  qSkinsNote: 'This is the Mortal skin Q skill. Other skins have their own, see the Skins page.',
  dashText: 'Dash along your movement, untouchable while dashing. Hold the key to go farther.',
  dashCosts: 'Costs {cost}% of your spirit, plus {stretch}% for a full long dash.',
  guardCosts: 'Holding guard costs {hold}% of your spirit per second. A blocked hit costs {hit}%, more for heavier hits.',
  loadout: 'Skill set',
  loadoutHint: 'Choose a skill for key {key}',
  lastSkill: 'Keep at least one skill',
  needSkills: 'Bring enough skills to enter a stage: {count}/{need}',
  pickSkills: 'Pick skills {count}/{need}',
  bagHint: 'You enter a stage with no skills. Level-up cards only offer skills from this set.',
  bagFull: 'The set is full. Remove a skill to swap.',
  autoFill: 'Auto-fill',
  resetBag: 'Reset',
  equip: 'Equip',
  unequip: 'Remove',
  equipTo: 'Put in slot {key}',
  equippedAt: 'In slot {key}',
  locked: 'Locked',
  sharedPassive: 'Shares its passive with',
  milestones: { stage: 'Win {name} to unlock', champion: 'Defeat {name} to unlock', challenge: 'Complete the {name} challenge to unlock' },
  guardBroken: 'Guard broken',
  combo: 'Combo',
  progress: 'Progress',
  character: 'Character',
  skin: {
    tab: 'Skins', origin: 'Skin trait', change: 'Change skin', blackHair: 'Wear black hair', whiteHair: 'Wear white hair',
    lore: {
      phamNhan: 'A boy from a mountain village, with a blade, a shield and nothing but will.',
      hacBao: 'Black robe and soul banner. Killing intent draws thunder and fire.',
      bachBao: 'White robe and jade sword, a heart as cold as a winter spring.',
    },
    passive: 'Traits', noPassive: 'No stat bonus. The baseline every skin is compared against.', element: '{element} damage',
    skillQ: 'Q skill', skillFive: 'All five elements',
    q: { phamNhan: 'Unyielding Fist', hacBao: 'Soul Banner', bachBao: 'Frost Sword' },
    five: { phamNhan: 'Five Elements Fist', hacBao: 'Five Elements Banner', bachBao: 'Five Elements Sword' },
    use: 'Wear this skin', inUse: 'Wearing', locked: 'Coming later',
  },
  challenges: {
    tab: 'Challenges',
    claimedTitle: 'Rewards received', claimedText: 'This save already met the challenges below. Their rewards have been added.', claimedConfirm: 'Got it',
    all: 'All', filterGroup: 'Challenge group', filterStatus: 'Status', noneShown: 'No challenge matches the filter.', viewSkin: 'View Skin', viewArt: 'View Art', toStages: 'Choose a Stage',
    specialGroup: 'Special rewards', groups: { combat: 'Combat', growth: 'Cultivation and gear', craft: 'Crafting and alchemy', milestone: 'Milestones' }, tally: '{done} of {total}',
    names: {
      no_dash: 'Unmoving Mountain', few_hits: 'Light as a Swallow', two_skills: 'The Simplest Way', win_hard: 'Past Hard', win_perilous: 'Into Peril',
      chapter_stars: 'Chapter One Perfected', tam_ma: 'Steady Dao Heart', foundation: 'Foundation', co_dam_perilous: 'Master of the Old Pool', cuu_u_perilous: 'Nine Nethers Subdued',
      slay_horde: 'Demon Slayer',
      slay_legion: 'Bane of Thousands',
      boss_unhurt: 'Unscathed',
      one_skill: 'One Blade',
      boss_fast: 'Swift Kill',
      blood_moon: 'Blood Moon',
      mist: 'Lost in Mist',
      pacts: 'Heaven Defier',
      five_elements: 'Five Become One',
      cultivation_top: 'Qi Perfected',
      heaven_foundation: 'Heavenly Foundation',
      vuong_body: 'King Body',
      full_set: 'Full Set',
      heaven_gear: 'Heavenly Arms',
      first_fuse: 'Artificer',
      chapter_perilous: 'Perilous Chapter',
      dragon_clean: 'Dragon Slayer',
      total_kills: 'Karma of Slaughter',
      total_wins: 'Hundred Battles',
      first_brew: 'First Furnace',
      brew_master: 'Pill Master',
      all_recipes: 'Every Recipe',
      three_pills: 'Full Potency',
      no_pills: 'By My Own Strength',
      enhance_4: 'First Tempering',
      enhance_8: 'Hundredfold Tempering',
      enhance_10: 'A Divine Arm Is Born',
      enhance_all: 'Tempered Head to Toe',
      first_transfer: 'Grafting',
      first_extract: 'Salvage',
      crystal_5: 'Gathering Stars',
      crystal_10: 'Perfect Crystal',
    },
    goals: {
      no_dash: 'Win a battle without dashing.',
      few_hits: 'Win a battle taking no more than 10 hits. Blocks and poison ticks do not count.',
      two_skills: 'Win a battle learning no more than 2 skills.',
      win_hard: 'Win any stage on Hard.',
      win_perilous: 'Win any stage on Perilous.',
      chapter_stars: 'Earn 3 stars on Normal in all 8 stages of Chapter 1.',
      tam_ma: 'Beat your Inner Demon during tribulation, taking no more than 7 hits.',
      foundation: 'Break through to Foundation at the seclusion altar.',
      co_dam_perilous: 'Win the Ancient Spirit Pool on Perilous.',
      cuu_u_perilous: 'Defeat the Nether Demon King at the Back Mountain on Perilous.',
      slay_horde: 'Defeat 1,000 enemies in one winning run.',
      slay_legion: 'Defeat 2,200 enemies in one winning run.',
      boss_unhurt: 'Win a boss stage (Back Mountain or later) taking at most 5 hits.',
      one_skill: 'Win from the Back Mountain on learning only 1 common skill.',
      boss_fast: 'Defeat the Back Mountain or Ancient Pool boss within 60 seconds of its arrival.',
      blood_moon: 'Win a run under the Blood Moon.',
      mist: 'Win a run in the Mist.',
      pacts: 'Win with 3 pact cards taken.',
      five_elements: 'Activate the Five Element Array and win that run.',
      cultivation_top: 'Reach Qi Condensation layer 9, late phase.',
      heaven_foundation: 'Reach a Heaven grade Foundation.',
      vuong_body: 'Complete the King Body.',
      full_set: 'Wear 4 pieces of one set.',
      heaven_gear: 'Own a Heaven grade item.',
      first_fuse: 'Fuse equipment once.',
      chapter_perilous: 'Win every stage on Perilous without the Pearl.',
      dragon_clean: 'Defeat the Azure Wood Dragon taking at most 10 hits.',
      total_kills: 'Defeat 30,000 enemies in total.',
      total_wins: 'Win 50 runs in total.',
      first_brew: 'Brew 1 pill successfully.',
      brew_master: 'Brew 20 pills successfully.',
      all_recipes: 'Learn every pill recipe.',
      three_pills: 'Win a run after taking 3 pills.',
      no_pills: 'Win a Chapter 2 stage without taking any pill.',
      enhance_4: 'Enhance one item to +4.',
      enhance_8: 'Enhance one item to +8.',
      enhance_10: 'Enhance one item to +10.',
      enhance_all: 'Wear six items, each +4 or higher.',
      first_transfer: 'Transfer an enhancement once.',
      first_extract: 'Extract crystals from an item once.',
      crystal_5: 'Own a level 5 or higher Dark Crystal.',
      crystal_10: 'Own a level 10 Dark Crystal.',
    },
    count: '{done}/{total} completed', done: 'Completed', notDone: 'Not yet', condition: 'Condition', reward: 'Reward', progress: 'Progress',
    stones: '{count} Spirit Stones', skin: '{name} skin', art: '{name} art',
    rules: 'Battles using the Heaven Defying Pearl, debug tools, Training or the test room do not count. Spirit Stone rewards are paid once.',
    starStages: '{done}/{total} stages with 3 stars', missing: 'Still missing', tamMaBest: 'Best grade: {grade}', tamMaNone: 'Inner Demon not beaten yet.',
    foundationNone: 'No breakthrough yet.', tierReady: 'This tier of {stage} is open.', tierLocked: 'Win {stage} on {tier} first.',
    fromStage: 'Counts from {stage} onward, on any tier.', earned: 'Challenges completed:',
  },
  mute: 'Mute',
  unmute: 'Unmute',
  inspector: 'Animation inspector',
  timeScale: 'Time scale',
  dragonTurns: 'Dragon orbit turns',
  trigger: 'Trigger a state',
  reset: 'Reset to 1x',
  controls: 'Controls',
  controlList: [
    ['WASD / arrows', 'Move'],
    ['J / left click', 'Attack, hold to keep slashing. Left click slashes toward the cursor'],
    ['K / right click (hold)', 'Block, time it for a big stun'],
    ['Q / Space / L', 'Cast skill'],
    ['E / U', 'First skill, chosen on the stage screen'],
    ['R / O', 'Second skill. Aimed skills fly toward the cursor with E or R, along your movement with U or O'],
    ['Shift / I', 'Dash, hold to go farther. Costs spirit'],
    ['F', 'Pick waiting cards early. In the village: talk, or open what you stand next to'],
    ['V', 'Unleash Cực Cảnh when the killing intent bar is full (unlocks after the burning village)'],
    ['C', 'Character and cultivation, village only'],
    ['B', 'Bag, village only'],
    ['H', 'Crafting, village only'],
    ['1 / 2 / 3', 'Use a carried pill in battle'],
    ['G', 'Skills page and art evolution, in the village and the market'],
    ['X', 'Leaderboard, in the village. On the card screen it skips'],
    ['Tab', 'View stats and everything you own'],
    ['Esc', 'Pause'],
  ],
  padControls: 'Gamepad',
  padHints: {
    choose: 'D-pad: select  ·  A: confirm',
    talk: 'A: next  ·  B: skip',
    panel: 'D-pad: select  ·  A: confirm  ·  B: back  ·  X: main button',
    tabs: 'D-pad: select  ·  A: confirm  ·  B: back  ·  LB/RB: switch tab',
    village: 'X: interact  ·  Y: bag  ·  View: character  ·  Menu: pause',
  },
  extreme: 'Cực Cảnh',
  extremeMeter: 'Intent',
  wanted: { label: 'Wanted', warned: 'The Teng clan has found your trail!', hunting: '{left} hunt leaders left', fled: 'The hunters have withdrawn.', caught: '+{stones} Spirit Stones, {count} level {level} crystals, {herbs} herbs.', recipe: 'Plus a pill recipe.' },
  extremeHint: 'Kill, hit bosses, perfect block and dash through attacks to build killing intent. When full, press V: it bursts around you, staggers bosses, and you are far stronger and faster for 10 seconds. While active, up to 3 death bolts hop from one lesser monster to the next, killing each. Twice per fight, plus twice more when the final boss arrives.',
  padList: [
    ['R3', 'Unleash Cực Cảnh when the killing intent bar is full'],
    ['Left stick', 'Move'],
    ['Right stick', 'Aim. Release it to attack along your movement'],
    ['X / RT', 'Attack, hold to keep slashing'],
    ['LT (hold)', 'Block'],
    ['A / LB', 'Dash'],
    ['RB', 'Cast skill (Q key)'],
    ['Y / B', 'First and second skill (E and R keys)'],
    ['D-pad up', 'Pick waiting cards early'],
    ['View', 'Stats'],
    ['Menu', 'Pause and resume'],
    ['In menus', 'D-pad or left stick to select, A confirm, B back, X main button, LB and RB switch tabs'],
    ['Village', 'X interact, Y bag, View character'],
  ],
  padNotice: { connected: 'Gamepad connected', disconnected: 'Gamepad disconnected', nonStandard: 'Unknown button layout, some buttons may be off' },
  language: 'Language',
  opponents: 'Opponents',
  horde: 'Demon horde',
  hordeBurst: 'Drop more demons:',
  spriteEffects: 'pixelfx effects (trial)',
  spriteToggle: 'Use in play',
  spritePreview: { lightning: 'Lightning', groundSlam: 'Ground slam', dragonBlast: 'Dragon blast', soulBlast: 'Soul blast', soulCracks: 'Soul cracks', earthBlast: 'Earth burst', earthScar: 'Earth scar', fireBlast: 'Fire burst', fireScar: 'Fire scar', woodBlast: 'Wood burst', woodScar: 'Wood roots', metalBlast: 'Metal sword rain', metalScar: 'Metal slashes', waterBlast: 'Water ice bloom', waterScar: 'Water frost' },
  dummy: 'Training dummy',
  dummyAttacks: 'Dummy attacks',
  wave: 'Wave',
  enemies: 'Demons',
  kills: 'Slain',
  level: 'Level',
  skillSlots: 'Normal skills',
  battleBar: 'Skills',
  stageProgress: 'Stage progress',
  levelUp: 'Breakthrough',
  levelUpHint: 'Choose a technique (keys 1, 2, 3)',
  specialUnlocked: 'Special skill unlocked:',
  unlocksAt: 'unlocks at level',
  justUnlocked: 'Just unlocked',
  key: 'Key',
  cards: 'Waiting cards',
  cardsText: 'After level {level}, the card screen opens once {size} cards are waiting. Press F to pick early when you have one.',
  cardsRemaining: 'Picks left after this:',
  tip: 'Tip:',
  tips: {
    crush: 'This attack cannot be dodged. Right click just as the gold ring closes on your feet.',
    cards: 'From now on the card screen opens every {size} levels. Press F to pick early.',
    guard: 'Dashing and blocking share your spirit. Rest for a moment and it refills.',
    champion: 'Champions drop a chest. Touch it to level your skills or gain passives.',
    tribulation: 'Heavenly lightning strikes the red circle under you. Leave it right away.',
    ultimate: '{name} is fully leveled. Take {passive} to unlock its ultimate form.',
    special: '{name} is ready. Press {key} to cast it.',
    dash: 'Press Shift to dash. You take no damage while dashing.',
    block: 'Hold right click to block. Block just as a hit lands to take no damage and stun demons.',
    stats: 'Press Tab to see your stats and every skill you own.',
  },
  tipsToggle: 'Show tips during battle',
  body: {
    tab: 'Body', realmTab: 'Realm', crit: 'Crit chance +{value}%', notUnlocked: 'Not unlocked', needFoundation: 'Reach Foundation first', needVuong: 'Complete the King Body first', refundTitle: 'Acupoints refunded', refundText: 'Body Cultivation costs have changed (the King Body needs 32 points and Baihui needs Foundation). Your opened acupoints were cleared; all points are yours to spend again.', noPoints: 'Not enough points', complete: 'Complete', total: '{at} points in total', totalHint: 'Points accumulate from King Body onwards', totalTitle: 'Body cultivation totals', totalEmpty: 'No meridian points opened yet.', skill: 'Skill: {name}', lockedPaths: { arts: { name: 'Divine Arts', note: 'The path of skills. Opens in a later chapter.' }, heart: { name: 'Dao Heart', note: 'The path of insight and fortune. Opens in a later chapter.' } }, title: 'Body cultivation', left: 'Points left', spent: 'Used', reset: 'Reset points', resetConfirm: 'Press again to remove all',
    open: 'Open · {cost} points', opened: 'Opened', needPrevious: 'Open {node} first', needPoints: '{count} more points needed',
    cost: 'Cost: {cost} points', pointUnit: 'points', locked: 'Opens in a later chapter', grandAt: 'Keystone · {at} points',
    sources: 'Points come from Foundation, first wins of major Chapter 1 stages and every Chapter 2 stage, and challenges. Resetting is free.',
    auraToggle: 'Body cultivation aura',
    tiers: {
      vuong: { name: 'King Body', realm: 'Opening the whole body', grand: 'Luring double', grandDesc: 'Dashing leaves a double behind. Common enemies chase it, then it explodes. 8 s cooldown.' },
      than: { name: 'God Body', realm: 'Conception vessel, torso', grand: 'Shockwave dash', grandDesc: 'Upgrades your dash (Shift): a wave knocks common enemies back and deals light damage. Champions and bosses are not pushed. After a wave you move 15% faster for 2 s. The wave recharges in 3 s.' },
      thanh: { name: 'Saint Body', realm: 'Hand meridians, arms', grand: 'Undying guard', grandDesc: 'Below 30% HP you are invincible for 2 s, once per run.' },
      tien: { name: 'Immortal Body', realm: 'Governing vessel, crown', grand: 'Giant dharma body', grandDesc: 'A giant dharma body strikes beside you.' },
    },
    nodes: {
      khi_hai: 'Qihai', hoan_khieu: 'Huantiao', tuc_tam_ly: 'Zusanli', dung_tuyen: 'Yongquan', trung_quan: 'Zhongwan', dan_trung: 'Danzhong',
      kien_tinh: 'Jianjing', khuc_tri: 'Quchi', lao_cung: 'Laogong', thien_dot: 'Tiantu', an_duong: 'Yintang', bach_hoi: 'Baihui',
      hoi_am: 'Huiyin', quan_nguyen: 'Guanyuan', than_khuyet: 'Shenque', ha_quan: 'Xiawan', kien_ly: 'Jianli', cu_khuyet: 'Juque',
      cuu_vi: 'Jiuwei', ngoc_duong: 'Yutang', hoa_cai: 'Huagai', liem_tuyen: 'Lianquan',
    },
    effects: {
      maxHp: 'Max HP +{value}%', spirit: 'Spirit recovery +{value}%', dashCost: 'Dashing costs {value}% less spirit',
      dashCooldown: 'Dash recharges {value}% faster', guardDrain: 'Guarding costs {value}% less spirit', parryRefund: 'A perfect guard returns {value} spirit points', knockback: 'Knocked back {value}% less',
      finalReduce: 'Damage reduction +{value}%', decoyCooldown: 'The double recharges {value} s faster', decoyDamage: 'The double bursts {value}% harder', decoyRadius: 'The double bursts {value}% wider',
    },
  },
  infoToggle: 'Show skill descriptions',
  newUpgrade: 'New',
  pact: 'Defiance',
  tribulation: 'Tribulation',
  pactRevive: 'Revive per run',
  pactReviveValue: 'once, {hp} HP',
  pactNoHeal: 'Healing (except picked-up pills)',
  pactNoHealValue: 'blocked',
  tribulationHint: 'Heavenly lightning strikes where you stand, more often at higher ranks. Leave the red circles.',
  tribulationPace: 'every {interval} seconds, bolts: {count}',
  tribulationNext: 'Next rank:',
  boon: 'Fortune',
  boonHint: 'Pick one fortune; it lasts until the run ends',
  boonIntro: 'Fortune cannot be sought, only met. Do not let it pass.',
  boonCost: 'The price',
  boonTiers: { common: 'Common', rare: 'Rare', immortal: 'Immortal' },
  boonPressure: 'Foes {count} count, {hp} HP',
  boonPressureHint: 'Foes grow with your card points, starting next wave.',
  boonChampion: 'plus 1 champion with a chest',
  boonPair: 'Strong pair with {name}',
  boonRecord: 'Augment points: {points}',
  boons: {
    khinh_than: { name: 'Light Body', text: 'A short dash costs 43% less spirit.' },
    thua_thang: { name: 'Momentum', text: 'After a dash, all damage is 25% higher for 1.5 seconds.' },
    co_thu: { name: 'Last Stand', text: 'Below 40% HP you take 25% less damage.' },
    duong_khi: { name: 'Nurtured Qi', text: 'After 5 seconds unhit, recover 1% HP per second until hit.' },
    loi_bo: { name: 'Thunder Step', text: 'Dashes leave a lightning trail for 3 seconds that strikes foes.' },
    kiem_khi: { name: 'Sword Qi', text: 'Every third slash in a row sends a blade through the whole line.' },
    hoi_phong: { name: 'Returning Wind', text: 'A perfect block resets your dash and cuts 3 seconds off Q, E and R.' },
    tan_hon: { name: 'Lingering Soul', text: 'Slain foes have a 12% chance to become a soul that hunts the nearest one.' },
    lien_hoan_bao: { name: 'Chain Burst', text: 'Slain foes have a 50% chance to explode, chaining up to 2 times.' },
    huyet_chu: { name: 'Blood Curse', text: 'Cast Q, E or R while cooling down by paying 15% of max HP.' },
    phap_thien: { name: 'Colossus Form', text: 'Grow half again as large, knock minions aside, move 15% faster, gain 20% max HP.' },
    tu_khi: { name: 'Gathered Breath', text: 'Stand still for 1 second to deal 25% more damage. Moving loses it.' },
    hap_tinh: { name: 'Essence Drain', text: 'Every 30 kills restore 8% HP, at least 10 seconds apart.' },
    tat_phong: { name: 'Gale Step', text: 'Run for 2 seconds straight to raise a wind that pushes foes away and deals 25 damage.' },
    pha_dich: { name: 'Foe Breaker', text: 'All damage to champions and bosses is 15% higher.' },
    ho_the: { name: 'Guardian Qi', text: 'Blocks one hit outright. Recharges after (35 minus your level) seconds, 10 at the fastest.' },
    cong_minh: { name: 'Elemental Resonance', text: 'Reactions between two elements deal 30% more.' },
    loi_dan: { name: 'Thunder Lure', text: 'Every 10 seconds a golden bolt strikes the densest crowd.' },
    kiem_vuc: { name: 'Sword Domain', text: 'A ring of swords slashes around you and shatters bullets that enter it.' },
    than_ngoai: { name: 'Second Body', text: 'A phantom follows, slashing the foe nearest to it and casting Q, E, R with you at 40% power. Rain, Stillness Seal and Eight Trigrams are not copied.' },
    van_kiem: { name: 'Sword Rain', text: 'Casting Q, E or R drops 8 swords on nearby foes, 30 damage each (50% for extra swords on the same foe), at least 5 seconds apart.' },
  },
  stats: 'Stats',
  statsTabs: { run: 'Skills in this run', stats: 'Stats' },
  statsSets: 'Gear sets',
  statsNoSet: 'No set pieces equipped.',
  statsCarried: 'Not learned',
  skillColumns: { damage: 'Damage', cooldown: 'Cooldown', count: 'Count', radius: 'Radius', pierce: 'Pierce', chain: 'Chains', echoes: 'Echoes', rings: 'Rings', burn: 'Burn', width: 'Width', collapse: 'Rockfall', link: 'Seal link', bind: 'Bind', burst: 'Burst radius', spread: 'Spread', sweep: 'Sweep', range: 'Range', speed: 'Speed', knockback: 'Knockback', hitInterval: 'Hit interval', chainRange: 'Chain range', burnTime: 'Burn time', burnInterval: 'Burn tick', limit: 'Max seals', life: 'Seal lifetime', armTime: 'Arm time', orbitDamage: 'Orbit damage', pierceDamage: 'Pierce damage', blastDamage: 'Blast damage', orbitRadius: 'Orbit radius', pierceRadius: 'Pierce radius', blastRadius: 'Blast radius', invulnerable: 'Invulnerable', holdMinion: 'Holds minions', bonusMinion: 'Minion health lost', holdBoss: 'Holds bosses', bonusBoss: 'Boss health lost', duration: 'Duration', moveBonus: 'Move speed', slow: 'Enemy slow', damageTaken: 'Enemies take more', pulses: 'Hits', angle: 'Cone angle', guard: 'Damage reduction', root: 'Root', delay: 'Falls after', harvest: 'Per soul', harvestMax: 'Max souls', interval: 'Interval' },
  statsNumbersNote: 'Green numbers include buffs, but not crits or counters.',
  fiveActive: 'Active · level {rank} · every {seconds}s',
  fiveInactive: 'Missing elements',
  statsNote: 'Passives and cultivation add up first, then Defiance cards multiply the total.',
  statsSkills: 'Skills',
  statsSpecials: 'Special skills',
  statsPassives: 'Passives',
  statsNone: 'None yet',
  ultimate: 'Ultimate',
  ultimateWith: 'Ultimate with',
  reroll: 'Reroll (C), left:',
  skip: 'Skip and heal (X), left:',
  maxLevel: 'Max level',
  addLevel: 'Gain a level',
  pause: 'Pause',
  paused: 'Paused',
  resume: 'Resume',
  upgrades: {
    ngu_kiem: { name: 'Flying Swords', text: 'Spirit swords fly at the nearest demon.' },
    kiem_tran: { name: 'Guardian Sword Array', text: 'Spirit blades circle you and cut anything close.' },
    thanh_lien: { name: 'Azure Lotus Array', text: 'A jade lotus blooms around you in pulses, pushing demons back.' },
    thien_loi: { name: 'Heavenly Thunder Talisman', text: 'Lightning strikes random demons around you.' },
    phong_luan: { name: 'Wind Fire Wheel', text: 'A burning wheel flies out and returns, cutting through the horde.' },
    tich_diet_chi: { name: 'Phantom Yin Finger', text: 'A grey finger force pierces a whole line of demons.' },
    dia_liet: { name: 'Earth Rend', text: 'The ground splits toward demons and stone spikes burst out one by one.' },
    hoa_cau: { name: 'Fireball Art', text: 'A fireball drops where demons are thickest and leaves the ground burning.' },
    pha_diet_cam: { name: 'Ruin Seal', text: 'Lays seals around you that explode when a demon steps on them.' },
    luyen_hon: { name: 'Soul Refining', text: 'Spirits hunt demons on their own, each after a different one.' },
    damage: { name: 'Sword Intent', text: 'All your attacks deal more damage.' },
    moveSpeed: { name: 'Light Body Art', text: 'You move faster.' },
    maxHp: { name: 'Golden Body', text: 'Raises maximum HP and heals the amount gained.' },
    magnet: { name: 'Spirit Gathering', text: 'Pulls Spirit Qi from farther away.' },
    cooldown: { name: 'Tranquil Mind', text: 'All your skills recover faster.' },
    regen: { name: 'Evergreen Art', text: 'Your HP regenerates faster.' },
    critChance: { name: 'Killing Heart', text: 'Raises critical hit chance.' },
    spirit: { name: 'Spirit Sea', text: 'Raises maximum spirit for more dashes and blocks.' },
    huyet_te: { name: 'Blood Offering', text: 'Feed your own blood to the blade.' },
    cuong_tam: { name: 'Frenzied Heart', text: 'Arts come faster, steps grow heavy.' },
    ma_khu: { name: 'Demon Body', text: 'A demonic body with slower arts.' },
    pha_khong: { name: 'Void Step', text: 'Swift as wind, and as fragile.' },
    nghich_menh: { name: 'Defy Fate', text: 'Power stolen from heaven; spirit qi keeps away.' },
    sat_luc_dao: { name: 'Path of Slaughter', text: 'Every strike seeks a vital point.' },
    hu_anh: { name: 'Phantom Shade', text: 'Hard to hit, and hard to hit hard with.' },
    phe_linh: { name: 'Spirit Devourer', text: 'Feed on your own spirit; only pills can mend your wounds.' },
    bat_diet: { name: 'Undying', text: 'Keep one last breath and rise after you fall.' },
  },
  ultimates: {
    ngu_kiem: { name: 'Ten Thousand Swords', text: 'Twelve swords fly out in every direction at once.' },
    kiem_tran: { name: 'Vajra Sword Domain', text: 'Two rings of blades spin in opposite directions.' },
    thanh_lien: { name: 'Myriad Lotus Purge', text: 'The lotus blooms three times, wider each time.' },
    thien_loi: { name: 'Ninefold Dark Thunder', text: 'Every bolt also leaps to nearby demons.' },
    phong_luan: { name: 'Sky Burning Wheels', text: 'Five great wheels fly out in every direction.' },
    tich_diet_chi: { name: 'Supreme Phantom Yin Finger', text: 'A river of yin energy pours from your fingertip and sweeps the ground ahead.' },
    dia_liet: { name: 'Mountain Collapse', text: 'Six rifts tear outward, and a boulder crashes down at the end of each.' },
    hoa_cau: { name: 'Heaven Burning Rain', text: 'Eight fireballs pour down in a row and set the horde ablaze.' },
    pha_diet_cam: { name: 'Life and Death Seal', text: 'Seals are linked. When one explodes, the whole chain follows.' },
    luyen_hon: { name: 'Soul Lock', text: 'Spirits bind demons, then explode. Bosses and champions can still move.' },
  },
  skillStats: {
    damage: 'Damage', cooldown: 'Cooldown (s)', count: 'Count', pierce: 'Extra pierce', radius: 'Radius', width: 'Width', burn: 'Burning ground',
    rings: 'Rings', echoes: 'Extra blooms', chain: 'Extra leaps',
  },
  passiveStats: {
    damage: 'Damage', moveSpeed: 'Move speed', maxHp: 'Max HP', magnet: 'Pull range', cooldown: 'Cooldown', regen: 'HP regen', spirit: 'Spirit regen', maxSpirit: 'Max spirit', critChance: 'Crit chance', critDamage: 'Crit damage', finalAmp: 'Final damage', dodge: 'Dodge', finalReduce: 'Final reduction', accuracy: 'Accuracy',
    resist: 'Effect resistance', recovery: 'Effect recovery',
  },
  owned: 'Owned',
  partnerOwned: 'owned',
  camera: 'Camera',
  cameraSettings: {
    distance: 'Distance',
    pitch: 'Downward angle',
    fov: 'Field of view',
    lookHeight: 'Look-at height',
    followSpeed: 'Follow speed',
  },
  cameraReset: 'Reset to default',
  fog: 'Fog',
  joystick: 'Movement joystick',
  webglError: 'WebGL could not start. Turn on hardware acceleration and reload the page.',
  settings: 'Settings',
  settingGroups: { sound: 'Sound', experience: 'Experience and language' },
  settingTabs: { general: 'General', keys: 'Controls' },
  settingSliders: { volume: 'Master volume', music: 'Music', sfx: 'Effects', voice: 'Voices', shake: 'Screen shake', hudScale: 'Battle HUD size' },
  graphics: 'Graphics',
  graphicsLevels: { high: 'High', balanced: 'Balanced' },
  villageTime: 'Village time',
  villageTimes: { story: 'Story', day: 'Day', night: 'Night' },
  bossWarning: 'Boss attack warnings',
  bossWarnings: { full: 'Full', minimal: 'Minimal', off: 'Off' },
  bossWarningNotes: {
    full: 'Red zones on the floor fill up until the attack lands.',
    minimal: 'Only a thin outline that lights up just before the attack lands.',
    off: 'No red zones. Much harder, for players who know every attack.',
  },
  close: 'Close',
  changelog: "What's new",
  changelogNote: 'Update notes are only available in Vietnamese.',
  changelogError: 'Could not load the update notes. Check your connection and reload the page.',
  changelogCurrent: 'current',
  changelogMore: 'Show more',
  changeTags: {
    'Tính năng': 'Feature', 'Sửa lỗi': 'Fix', 'Cân bằng': 'Balance', Save: 'Save', 'Giao diện': 'Interface',
    'Công cụ dev': 'Dev tools', 'Tài liệu': 'Docs',
  },
  slots: 'Save slots',
  slot: 'Slot',
  slotEmpty: 'Empty',
  slotActive: 'In use',
  slotUse: 'Use this slot',
  slotDelete: 'Delete',
  slotConfirm: 'Delete for good',
  slotConfirmAccount: 'Delete from account too',
  slotsGuest: 'Guest saves, kept on this device only.',
  slotsAccount: 'Saves of account {name}. Files cannot be imported here.',
  slotExport: 'Export',
  slotImport: 'Import',
  slotOverwrite: 'Overwrite slot {slot}',
  slotFileNote: 'A save file holds one slot (no settings) and is encrypted.',
  slotExported: 'Exported {name}.',
  slotImported: 'Imported the file into slot {slot}.',
  slotImportFailed: 'Could not read the file. It is damaged, edited, or made by a newer version.',
  cancel: 'Keep it',
  lastPlayed: 'Last played',
  notPersistent: 'Your browser is blocking saves. Records and settings will be lost when you close the page.',
  leaderboard: {
    title: 'Leaderboard', you: 'You', mine: 'Your rank', rank: 'Rank', name: 'Cultivator', realm: 'Realm', power: 'Combat power', refresh: 'Refresh',
    empty: 'Nobody is ranked yet.', unranked: 'You are not ranked yet. Train in the village, then refresh.',
    boards: { realm: 'Realm ranking', power: 'Power ranking' },
    status: { loading: 'Loading the leaderboard…', 'signed-out': 'Sign in to see the leaderboard.', offline: 'Cannot reach the server. Check your connection, then refresh.', error: 'Could not load the leaderboard. Try again later.' },
  },
  account: {
    title: 'Account', signIn: 'Sign in', register: 'Sign up', signOut: 'Sign out', username: 'Username', password: 'Password', repeat: 'Repeat password',
    nameRule: '3 to 20 characters: letters a–z, digits and _', passwordRule: 'At least 8 characters', mismatch: 'The passwords do not match',
    forgot: 'There is no password recovery by email. Ask the game owner to reset it.',
    guest: 'Playing as guest: saves stay on this device. Sign in to use your account saves; a new account gets a copy of these.', signedIn: 'Signed in',
    syncNow: 'Sync now', syncing: 'Syncing…', synced: 'Synced at {time}', never: 'Not synced yet', offline: 'Cannot reach the server. Progress is kept here and will sync later.',
    outdated: 'The online save comes from a newer game version. Reload the page to sync.', reload: 'Reload',
    errors: {
      taken: 'That username is taken.', credentials: 'Wrong username or password.', weak: 'That password is too weak, choose another.',
      rate: 'Too many attempts. Wait a few minutes and try again.', session: 'Your session ended. Please sign in again.', unknown: 'The server returned an error. Try again later.',
    },
    conflictTitle: 'Choose a save', conflictText: 'This device and your account differ. Pick which one to keep for each slot; a copy of the other stays on this device.',
    onDevice: 'This device', onCloud: 'Online', empty: 'Empty slot', keep: 'Keep this one', later: 'Later', resolve: 'Use selected',
    played: 'Last played', realm: 'Realm', stars: 'Stars', challenges: 'Challenges',
    playLocked: 'Sign in to play', required: 'Sign in to play. A new account gets a copy of the progress on this device.',
  },
  records: 'Records',
  noRecords: 'No records on this stage yet.',
  recordKinds: { fastestWin: 'Fastest win', longestRun: 'Longest run', mostKills: 'Most slain' },
  wins: 'Wins',
  newRecord: 'New record:',
  newSkills: 'Skills unlocked:',
  newStages: 'Stage unlocked:',
  assisted: 'Debug tools were used, so this run does not count for records, earn Spirit Stones, or unlock skills or maps.',
  damageTitle: 'Damage',
  damageShare: 'Share',
  damagePerSecond: 'Per second',
  damageTotal: 'Total',
  slash: 'Slash',
  reflect: 'Reflected shots',
  environment: 'Environment',
  gearBurst: 'Set effects',
  phan_than: 'Body double',
  chan_song: 'Shockwave dash',
  wiki: WIKI_EN,
};

export const DEFAULT_LANG: Lang = 'vi';
export const LOCALES: Readonly<Record<Lang, Strings>> = { vi, en };

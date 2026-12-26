/**
 * @file Toàn bộ chữ hiển thị trên UI, bằng tiếng Việt (mặc định) và tiếng Anh.
 * Các component trong src/components/ đọc chữ từ đây. Thêm chữ mới thì khai báo trong `Strings` rồi viết đủ cả hai ngôn ngữ.
 */
import type { CameraSettingKey } from './cameraConfig';
import type { PresetId, TriggerAction } from './characterConfig';
import type { ChampionId } from './champions';
import type { ChestTierId } from './chests';
import type { DamageElement } from './elements';
import type { BossId, MinionId } from './enemies';
import type { RegionId } from './regions';
import type { GraphicsId } from './graphics';
import type { VillageTime } from './story';
import type { BossWarningId, SettingSlider } from './settings';
import type { SpriteEffectId } from './spriteEffects';
import type { StageId } from './stages';
import type { TipId } from './tips';
import type { PactId, PassiveId } from './upgrades';
import type { SkillId, SlottedSpecialId } from './skills';
import type { MilestoneKind } from './unlocks';
import type { ChangeTag } from '../schema/changelog';

export type Lang = 'vi' | 'en';

/** Các chỉ số theo cấp của kỹ năng thường, xem `skills.ts`. */
export type SkillStat = 'damage' | 'cooldown' | 'count' | 'pierce' | 'radius' | 'width' | 'burn' | 'rings' | 'echoes' | 'chain';

export interface Strings {
  title: string;
  /** Tên game viết hoa, chia dòng cho `TitleMark` vẽ. */
  titleLines: readonly string[];
  /** Dòng giới thiệu dưới tên game ở màn hình bắt đầu. */
  tagline: string;
  start: string;
  /** Nút vào phần cốt truyện ở menu. */
  story: string;
  prologue: string;
  prologueNext: string;
  prologueSkip: string;
  prologueReplay: string;
  /** Tên và câu dẫn của thôn ở màn hình loading. Lời thoại thì ở story.ts. */
  village: { name: string; text: string };
  /** Việc nên làm tiếp khi đang ở thôn. */
  villageGoals: Record<'talk' | 'gate' | 'closed', string>;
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
  regions: Record<RegionId, { name: string; text: string }>;
  comingSoon: string;
  stageStates: Record<'locked' | 'new' | 'won', string>;
  /** Câu dẫn truyện của từng ải, hiện ở màn hình loading. */
  stageTexts: Record<StageId, string>;
  /** Bản một câu của `stageTexts`, hiện ở bảng chọn ải. */
  stageLines: Record<StageId, string>;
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
  foeKinds: Record<'champion' | 'boss', string>;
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
  gameOver: string;
  gameOverText: string;
  /** Nhãn của đồng hồ màn, trong ván và ở bảng tổng kết. */
  time: string;
  /** `enraged` hiện lúc boss gầm lên và sang mỗi giai đoạn sau, `ultimate` hiện thay vào khi giai đoạn đó mở đầu bằng tuyệt kỹ. */
  /** `ultimate` là tên tuyệt kỹ, chỉ cần khi boss có `frenzy`. `title` là danh hiệu và `quote` là câu thoại trong cảnh xuất hiện. */
  bosses: Record<BossId, { name: string; title: string; text: string; quote?: string; warning: string; enraged: string; ultimate?: string }>;
  /** Nhãn dưới thanh máu của boss miễn nhiễm một hệ sát thương. */
  immunities: Record<DamageElement, string>;
  champions: Record<ChampionId, string>;
  /** Đứng sau tên tinh anh. */
  championAppears: string;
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
  dragon: string;
  /** Tên chiêu riêng của từng nhân vật, hiện lên lúc tung chiêu. */
  slams: Record<PresetId, string>;
  /** Tên ngắn của Bát Hoang Lục Hợp, và hai vế hiện lên lúc dịch chuyển và lúc nổ. */
  bagua: string;
  baguaVerses: readonly [blink: string, blast: string];
  freeze: string;
  rain: string;
  /** Mô tả trong bảng chọn chiêu. Số trong `{...}` do `specialInfo.ts` điền từ dữ liệu. */
  specialTexts: Readonly<Record<SlottedSpecialId, string>>;
  slamText: string;
  dashText: string;
  /** Tiêu đề bảng chọn bộ kỹ năng, và lời nhắc ở tab kỹ năng đặc biệt với `{key}` là phím của ô đang chọn. */
  loadout: string;
  loadoutHint: string;
  /** Nhãn của kỹ năng khởi đầu, không bỏ ra khỏi bộ được. */
  startingSkill: string;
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
  infoToggle: string;
  newUpgrade: string;
  /** Nhãn của Thẻ Nghịch Thiên, cũng dùng trong bảng tổng kết. */
  pact: string;
  tribulation: string;
  /** Hiện khi rê chuột vào bậc Thiên Phạt. */
  tribulationHint: string;
  /** `{interval}` là số giây giữa hai loạt sét, `{count}` là số tia mỗi loạt. */
  tribulationPace: string;
  /** Đứng trước nhịp của bậc kế tiếp. */
  tribulationNext: string;
  /** Tên bảng chỉ số, cũng là nhãn nút trong bảng tạm dừng. */
  stats: string;
  statsBase: string;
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
  passiveStats: Record<PassiveId, string>;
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
  cancel: string;
  /** Theo sau là ngày. */
  lastPlayed: string;
  notPersistent: string;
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
  /** Tên của đòn chém và chiêu riêng trong bảng sát thương. */
  slash: string;
  slam: string;
  /** Đạn bay ngược về nhờ đỡ hoàn hảo, trong bảng sát thương. */
  reflect: string;
  /** Nguồn sát thương từ vật trên sân: thùng dầu, nước dẫn điện, cây đổ. */
  environment: string;
}

const vi: Strings = {
  title: 'Nghịch Trần Giới',
  titleLines: ['NGHỊCH', 'TRẦN GIỚI'],
  tagline: 'Trụ vững trước bầy yêu ma, rồi diệt Yêu Vương.',
  start: 'Bắt đầu',
  story: 'Cốt truyện',
  prologue: 'Phim mở đầu',
  prologueNext: 'Bấm để sang cảnh tiếp theo',
  prologueSkip: 'Bỏ qua phim',
  prologueReplay: 'Xem lại phim',
  village: { name: 'Thôn dưới núi', text: 'Khói bếp vừa lên. Cha đã ngồi trước sân, tay đẽo dở con rối gỗ.' },
  villageGoals: { talk: 'Tới gặp cha', gate: 'Ra cổng thôn ở phía bắc để vào rừng', closed: 'Cổng thôn đã khoá. Về màn hình chính, vào Chọn Ải để lên Hậu sơn' },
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
  regions: {
    chapter_1: { name: 'Phàm nhân cầu đạo', text: 'Một thiếu niên thôn quê bước vào con đường tu tiên.' },
    chapter_2: { name: 'Huyết cừu', text: 'Gia tộc gặp đại nạn, mối thù máu bắt đầu từ đây.' },
    chapter_3: { name: 'Cổ Thần Chi Địa', text: 'Di tích của Cổ Thần, nơi truyền thừa còn say ngủ.' },
    chapter_4: { name: 'Tu Ma Hải', text: 'Biển sương vô tận, nơi ma đầu và hải thú ẩn mình.' },
    chapter_5: { name: 'Trở về', text: 'Trở lại Chu Tước quốc để đòi món nợ năm xưa.' },
    practice: { name: 'Luyện tập', text: 'Trận ngắn để làm quen, nằm ngoài cốt truyện.' },
  },
  comingSoon: 'Sắp ra mắt',
  stageStates: { locked: 'Chưa mở', new: 'Chưa thắng', won: 'Đã thắng' },
  stageTexts: {
    rung_thon: 'Đường tới tiên môn đi qua cánh rừng cạnh thôn. Đêm nay bầy sói không tru, chúng đang chờ.',
    stage_1: 'Hậu sơn Hằng Nhạc phái bị phong từ lâu. Phong ấn đã nứt, yêu khí tràn ra khắp sân đá.',
    trial: 'Ảo trận của môn phái. Yêu ma trong đây là giả, nhưng đòn đánh vẫn rất đau.',
  },
  stageLines: {
    rung_thon: 'Đêm nay bầy sói không tru, chúng đang chờ.',
    stage_1: 'Phong ấn đã nứt, yêu khí tràn khắp sân đá.',
    trial: 'Yêu ma là ảo ảnh, nhưng đòn đánh vẫn rất đau.',
  },
  enterStage: 'Vào Ải',
  duration: 'Thời lượng',
  difficulty: 'Độ khó',
  rewards: 'Phần thưởng',
  rewardChests: '{count} Rương Tinh Anh',
  rewardChestsHow: 'Hạ tinh anh để nhận rương',
  rewardStage: 'Mở khoá: {name}',
  foeKinds: { champion: 'Tinh anh', boss: 'Boss' },
  minions: {
    am_hon: { name: 'Âm Hồn', text: 'Yếu nhưng đông và nhanh. Đừng để bị vây.' },
    yeu_lang: { name: 'Yêu Lang', text: 'Lấy đà rồi lao thẳng. Né sang ngang là trượt.' },
    thach_ma: { name: 'Thạch Ma', text: 'Chậm và trâu, nhưng dậm đất rất đau.' },
    doc_chu: { name: 'Độc Chu', text: 'Đứng xa phun độc. Mỏng máu, áp sát là hạ được.' },
  },
  championTexts: {
    lang_vuong: 'Lao xa và mạnh hơn Yêu Lang thường.',
    thach_vuong: 'Dậm đất xong toả đạn thành vòng.',
    chu_vuong: 'Phun một lúc năm viên độc xoè rộng.',
    hon_vuong: 'Bắn đạn liên tục theo nhiều hướng.',
  },
  skipIntro: 'Nhấn hoặc chạm để bỏ qua',
  stages: { rung_thon: 'Rừng gần thôn', stage_1: 'Hậu sơn', trial: 'Luyện tập' },
  playAgain: 'Chơi lại',
  nextStage: 'Ải tiếp theo',
  toMenu: 'Về màn hình chính',
  victory: 'Chiến thắng',
  victoryText: '{name} đã bị tiêu diệt.',
  gameOver: 'Bại trận',
  gameOverText: 'Bạn đã ngã xuống trước bầy yêu ma.',
  time: 'Thời gian',
  bosses: {
    yeu_lang_vuong: { name: 'Yêu Lang Vương', title: 'Chúa tể rừng đêm', text: 'Lao và vồ rất nhanh. Mất nửa máu thì toả thêm đạn.', warning: 'Lang Vương Xuất Hiện!', enraged: 'Lang Vương Nổi Giận!' },
    cuu_u_yeu_vuong: { name: 'Cửu U Yêu Vương', title: 'Kẻ phá phong ấn Cửu U', text: 'Lao và toả đạn khắp sân, hai lần tung tuyệt kỹ khi cạn máu.', warning: 'Yêu Vương Giáng Lâm!', enraged: 'Yêu Vương Nổi Giận!', ultimate: 'Cửu U Diệt Thế!' },
    thanh_moc_giao_long: { name: 'Thanh Mộc Giao Long', title: 'Rồng cổ ngủ dưới Linh Mạch', text: 'Cuộn thân siết, quật đuôi, lặn xuống đất rồi vọt lên, và gầm ra sóng chỉ đỡ được chứ không né được. Mất nửa máu thì lao từ chín tầng mây và nhả Long Châu dẫn sét, đánh vỡ Long Châu thì rồng choáng. Miễn nhiễm lôi hệ: Thiên Lôi Phù không có tác dụng.', warning: 'Giao Long Thức Tỉnh!', enraged: 'Giao Long Nổi Giận!', ultimate: 'Cửu Thiên Giáng Long!' },
  },
  immunities: { lightning: 'Miễn nhiễm lôi hệ' },
  champions: { lang_vuong: 'Huyết Lang Vương', thach_vuong: 'Thạch Ma Vương', chu_vuong: 'Độc Chu Vương', hon_vuong: 'U Hồn Vương' },
  championAppears: 'xuất hiện!',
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
  presets: { swordCultivator: 'Kiếm Tu', spellCultivator: 'Pháp Tu', phamNhan: 'Phàm Nhân', bachBao: 'Bạch Bào', hacBao: 'Hắc Bào' },
  hp: 'Máu',
  guard: 'Linh lực',
  dash: 'Lướt né',
  dragon: 'Giáng Long Chưởng',
  slams: {
    swordCultivator: 'Kiếm Khí Trấn Sơn', spellCultivator: 'Liệt Diễm Phù Trận', phamNhan: 'Phá Thạch Quyền', bachBao: 'Bạch Liên Chấn Địa',
    hacBao: 'Hắc Kỳ Trấn Địa',
  },
  bagua: 'Bát Hoang Lục Hợp',
  baguaVerses: ['Bát Hoang Lục Hợp', 'Duy Ngã Độc Tôn'],
  freeze: 'Định Thân Thuật',
  rain: 'Hoán Vũ',
  specialTexts: {
    dragon: 'Rồng xoay quanh người rồi lao theo hướng ngắm, xuyên qua yêu ma và nổ ở cuối đường.',
    bagua: 'Dịch chuyển qua tám góc trận bát quái rồi nện xuống, nổ tung cả trận. Bất tử trong lúc dịch chuyển.',
    freeze: 'Vòng khí toả khắp sân, chạm yêu ma nào thì con đó đứng yên {seconds} giây rồi mất {damage} máu tối đa. Boss và tinh anh đứng yên {bossSeconds} giây, mất {bossDamage} máu hiện tại.',
    rain: 'Mưa phủ cả sân trong {seconds} giây: bạn chạy nhanh hơn {speed}, yêu ma chậm đi {slow} và nhận thêm {damage} sát thương. Hồi chiêu tính từ lúc mưa tạnh.',
  },
  slamText: 'Nện xuống đất, đánh và đẩy lùi mọi yêu ma quanh bạn.',
  dashText: 'Lướt nhanh theo hướng đang đi, bất tử trong lúc lướt. Giữ phím để lướt xa hơn. Tốn linh lực.',
  loadout: 'Bộ kỹ năng',
  loadoutHint: 'Chọn chiêu cho phím {key}',
  startingSkill: 'Khởi đầu',
  bagHint: 'Thẻ lên cấp chỉ ra kỹ năng trong bộ này. Để trống ô vẫn vào ải được.',
  bagFull: 'Bộ đã đầy. Bỏ bớt một kỹ năng để đổi.',
  autoFill: 'Tự điền',
  resetBag: 'Đặt lại',
  equip: 'Trang bị',
  unequip: 'Gỡ bỏ',
  equipTo: 'Đặt vào ô {key}',
  equippedAt: 'Đang ở ô {key}',
  locked: 'Chưa mở',
  sharedPassive: 'Dùng chung tu vi với',
  milestones: { stage: 'Thắng {name} để mở', champion: 'Hạ {name} để mở' },
  guardBroken: 'Trận vỡ',
  combo: 'Liên kích',
  progress: 'Tiến trình',
  character: 'Nhân vật',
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
    ['E / U', 'Chiêu thứ nhất, chọn ở màn hình chính'],
    ['R / O', 'Chiêu thứ hai. Giáng Long Chưởng bay về phía con trỏ khi bấm E hoặc R, theo hướng đang đi khi bấm U hoặc O'],
    ['Shift / I', 'Lướt né (Khinh Công), giữ để lướt xa hơn. Tốn linh lực'],
    ['F', 'Chọn sớm các thẻ đang chờ'],
    ['Tab', 'Xem chỉ số và những gì đang có'],
    ['Esc', 'Tạm dừng'],
  ],
  language: 'Ngôn ngữ',
  opponents: 'Đối thủ',
  horde: 'Bầy Yêu Ma',
  hordeBurst: 'Thả thêm quái:',
  spriteEffects: 'Hiệu ứng pixelfx (thử)',
  spriteToggle: 'Dùng khi chơi',
  spritePreview: { lightning: 'Sét giáng', groundSlam: 'Dậm đất', dragonBlast: 'Long bạo' },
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
    champion: 'Diệt tinh anh thì rơi rương. Chạm vào rương để nhận nâng cấp.',
    tribulation: 'Thiên lôi đánh vào vòng đỏ dưới chân bạn. Thấy vòng thì chạy ra ngay.',
    ultimate: '{name} đã đủ cấp. Lấy tu vi {passive} để mở dạng tối thượng.',
    special: '{name} đã hồi xong. Nhấn {key} để tung.',
    dash: 'Nhấn Shift để lướt né. Trong lúc lướt bạn không mất máu.',
    block: 'Giữ chuột phải để đỡ. Đỡ đúng lúc đòn tới thì không mất máu và làm yêu ma choáng.',
    stats: 'Nhấn Tab để xem chỉ số và mọi kỹ năng đang có.',
  },
  tipsToggle: 'Hiện mẹo chơi trong trận',
  infoToggle: 'Hiện mô tả kỹ năng',
  newUpgrade: 'Mới',
  pact: 'Nghịch Thiên',
  tribulation: 'Thiên Phạt',
  tribulationHint: 'Thiên lôi đánh xuống chỗ bạn, bậc càng cao càng dày. Nhìn vòng đỏ mà né.',
  tribulationPace: 'cứ {interval} giây một loạt, {count} tia',
  tribulationNext: 'Bậc sau:',
  stats: 'Chỉ số',
  statsBase: 'Chỉ số cơ bản',
  statsNote: 'Tu vi được cộng dồn trước, rồi nhân với phần của Thẻ Nghịch Thiên.',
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
    tich_diet_chi: { name: 'Tịch Diệt Chỉ', text: 'Chỉ kình xám bắn thẳng, xuyên cả hàng yêu ma.' },
    dia_liet: { name: 'Địa Liệt', text: 'Mặt đất nứt về phía yêu ma, đá nhọn trồi lên từng mũi.' },
    hoa_cau: { name: 'Hoả Cầu Thuật', text: 'Cầu lửa rơi vào chỗ yêu ma đông nhất, để lại vùng cháy.' },
    pha_diet_cam: { name: 'Phá Diệt Cấm', text: 'Đặt ấn cấm chế quanh bạn, yêu ma giẫm vào thì nổ.' },
    luyen_hon: { name: 'Luyện Hồn', text: 'Hồn phách tự đuổi theo yêu ma, mỗi hồn một con.' },
    damage: { name: 'Kiếm Ý', text: 'Tăng sát thương của mọi đòn đánh.' },
    moveSpeed: { name: 'Khinh Thân Quyết', text: 'Tăng tốc độ di chuyển.' },
    maxHp: { name: 'Kim Thân', text: 'Tăng máu tối đa và hồi phần vừa tăng.' },
    magnet: { name: 'Tụ Linh Quyết', text: 'Hút Linh Thạch từ xa hơn.' },
    cooldown: { name: 'Tĩnh Tâm Quyết', text: 'Mọi kỹ năng hồi nhanh hơn.' },
    regen: { name: 'Hồi Xuân Quyết', text: 'Máu tự hồi nhanh hơn.' },
    huyet_te: { name: 'Huyết Tế', text: 'Hiến máu mình cho kiếm.' },
    cuong_tam: { name: 'Cuồng Tâm Quyết', text: 'Ra chiêu dồn dập, bước chân nặng nề.' },
    ma_khu: { name: 'Ma Khu', text: 'Thân thể hoá ma, chiêu thức chậm lại.' },
    pha_khong: { name: 'Phá Không Bộ', text: 'Nhanh như gió và mong manh như gió.' },
    nghich_menh: { name: 'Nghịch Mệnh', text: 'Sức mạnh cướp từ trời, linh khí lánh xa.' },
  },
  ultimates: {
    ngu_kiem: { name: 'Vạn Kiếm Quy Tông', text: 'Mười hai phi kiếm toả ra mọi hướng cùng lúc.' },
    kiem_tran: { name: 'Kim Cang Kiếm Vực', text: 'Hai vòng linh kiếm quay ngược chiều nhau.' },
    thanh_lien: { name: 'Vạn Liên Tịnh Thế', text: 'Sen nở liền ba lần, lần sau rộng hơn lần trước.' },
    thien_loi: { name: 'Cửu Thiên Huyền Lôi', text: 'Mỗi tia sét còn nhảy tiếp sang yêu ma ở gần.' },
    phong_luan: { name: 'Phần Thiên Thần Luân', text: 'Năm bánh xe lửa lớn bay ra mọi hướng.' },
    tich_diet_chi: { name: 'Hoàng Tuyền Chỉ', text: 'Dòng Hoàng Tuyền tuôn ra từ đầu ngón tay, quét rộng trước mặt.' },
    dia_liet: { name: 'Sơn Băng', text: 'Sáu vết nứt toả mọi hướng, cuối mỗi vết có đá tảng đổ xuống.' },
    hoa_cau: { name: 'Phần Thiên Hoả Vũ', text: 'Tám cầu lửa trút xuống liên tiếp, đốt cháy cả bầy.' },
    pha_diet_cam: { name: 'Sinh Tử Cấm', text: 'Các ấn nối với nhau, một ấn nổ thì cả chuỗi nổ theo.' },
    luyen_hon: { name: 'Toả Hồn', text: 'Hồn phách trói yêu ma lại rồi nổ. Boss và tinh anh vẫn cử động được.' },
  },
  skillStats: {
    damage: 'Sát thương', cooldown: 'Hồi (giây)', count: 'Số lượng', pierce: 'Xuyên thêm', radius: 'Bán kính', width: 'Bề rộng', burn: 'Thiêu đốt',
    rings: 'Số vòng', echoes: 'Nở thêm', chain: 'Sét nhảy thêm',
  },
  passiveStats: {
    damage: 'Sát thương', moveSpeed: 'Tốc độ chạy', maxHp: 'Máu tối đa', magnet: 'Tầm hút', cooldown: 'Thời gian hồi', regen: 'Hồi máu',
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
  cancel: 'Giữ lại',
  lastPlayed: 'Chơi lần cuối',
  notPersistent: 'Trình duyệt đang chặn việc lưu. Kỷ lục và cài đặt sẽ mất khi đóng trang.',
  records: 'Kỷ lục',
  noRecords: 'Chưa có kỷ lục ở ải này.',
  recordKinds: { fastestWin: 'Thắng nhanh nhất', longestRun: 'Sống lâu nhất', mostKills: 'Diệt nhiều nhất' },
  wins: 'Số lần thắng',
  newRecord: 'Kỷ lục mới:',
  newSkills: 'Kỹ năng vừa mở:',
  newStages: 'Ải vừa mở:',
  assisted: 'Ván này đã dùng công cụ Debug nên không tính kỷ lục và không mở kỹ năng hay ải.',
  damageTitle: 'Sát thương',
  damageShare: 'Tỉ lệ',
  damagePerSecond: 'Mỗi giây',
  damageTotal: 'Tổng',
  slash: 'Đòn chém',
  slam: 'Chiêu riêng',
  reflect: 'Phản đạn',
  environment: 'Môi trường',
};

const en: Strings = {
  title: 'Defy the Mortal Realm',
  titleLines: ['DEFY THE', 'MORTAL REALM'],
  tagline: 'Survive the horde, then bring down the Demon King.',
  start: 'Start',
  story: 'Story',
  prologue: 'Opening film',
  prologueNext: 'Press or tap for the next scene',
  prologueSkip: 'Skip the film',
  prologueReplay: 'Watch the film again',
  village: { name: 'The Mountain Village', text: 'Smoke is rising from the kitchens. Father sits in the yard, carving a wooden doll.' },
  villageGoals: { talk: 'Go and see Father', gate: 'Leave by the north gate to enter the forest', closed: 'The village gate is locked. Return to the main menu and choose a stage to reach the Back Mountain' },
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
  regions: {
    chapter_1: { name: 'A Mortal Seeks the Dao', text: 'A village boy takes his first step on the path of cultivation.' },
    chapter_2: { name: 'Blood Feud', text: 'Disaster strikes the clan, and a blood debt begins.' },
    chapter_3: { name: 'Land of the Ancient God', text: 'Ruins of an Ancient God, where his legacy still sleeps.' },
    chapter_4: { name: 'Sea of Devils', text: 'An endless sea of mist that hides devils and beasts.' },
    chapter_5: { name: 'The Return', text: 'Back to the land of Suzaku to collect an old debt.' },
    practice: { name: 'Training', text: 'A short battle to learn the ropes, outside the story.' },
  },
  comingSoon: 'Coming soon',
  stageStates: { locked: 'Locked', new: 'Not won yet', won: 'Won' },
  stageTexts: {
    rung_thon: 'The road to the sect runs through the woods by the village. Tonight the wolves do not howl. They are waiting.',
    stage_1: 'The back mountain of the Heng Yue Sect was sealed long ago. The seal has cracked, and demonic energy floods the court.',
    trial: 'An illusion array of the sect. The demons here are not real, but their blows still hurt.',
  },
  stageLines: {
    rung_thon: 'Tonight the wolves do not howl. They are waiting.',
    stage_1: 'The seal has cracked, and demonic energy floods the court.',
    trial: 'The demons are illusions, but their blows still hurt.',
  },
  enterStage: 'Enter Stage',
  duration: 'Length',
  difficulty: 'Difficulty',
  rewards: 'Rewards',
  rewardChests: 'Champion Chest ×{count}',
  rewardChestsHow: 'Defeat champions to earn chests',
  rewardStage: 'Unlocks: {name}',
  foeKinds: { champion: 'Champion', boss: 'Boss' },
  minions: {
    am_hon: { name: 'Wraith', text: 'Weak, but fast and many. Do not get surrounded.' },
    yeu_lang: { name: 'Demon Wolf', text: 'Winds up, then charges straight. Sidestep it.' },
    thach_ma: { name: 'Stone Fiend', text: 'Slow and tough, with a very painful ground slam.' },
    doc_chu: { name: 'Venom Spider', text: 'Spits venom from afar. Fragile once you get close.' },
  },
  championTexts: {
    lang_vuong: 'Charges farther and harder than a Demon Wolf.',
    thach_vuong: 'Slams the ground and throws out a ring of shots.',
    chu_vuong: 'Spits five venom shots in a wide fan.',
    hon_vuong: 'Keeps firing shots in many directions.',
  },
  skipIntro: 'Press or tap to skip',
  stages: { rung_thon: 'Village Woods', stage_1: 'Back Mountain', trial: 'Training' },
  playAgain: 'Play again',
  nextStage: 'Next stage',
  toMenu: 'Main menu',
  victory: 'Victory',
  victoryText: '{name} has fallen.',
  gameOver: 'Defeated',
  gameOverText: 'You fell before the horde.',
  time: 'Time',
  bosses: {
    yeu_lang_vuong: { name: 'Demon Wolf King', title: 'Lord of the Night Woods', text: 'Pounces fast. Adds rings of shots at half health.', warning: 'The Wolf King appears!', enraged: 'The Wolf King is enraged!' },
    cuu_u_yeu_vuong: { name: 'Nine Nether Demon King', title: 'Breaker of the Nether Seal', text: 'Charges and floods the arena with shots. Unleashes an ultimate twice when hurt.', warning: 'The Demon King descends!', enraged: 'The Demon King is enraged!', ultimate: 'Nine Nether Cataclysm!' },
    thanh_moc_giao_long: { name: 'Verdant Flood Dragon', title: 'Ancient Sleeper of the Spirit Vein', text: 'Coils to crush, sweeps its tail, dives underground and bursts out, and roars a wave you must block, not dodge. At half health it dives from the heavens and spits a lightning orb: shatter the orb to stun it. Immune to lightning: Heavenly Thunder Talisman does nothing.', warning: 'The Flood Dragon awakens!', enraged: 'The Flood Dragon is enraged!', ultimate: 'Ninefold Heaven Descent!' },
  },
  immunities: { lightning: 'Immune to lightning' },
  champions: { lang_vuong: 'Blood Wolf King', thach_vuong: 'Stone Fiend King', chu_vuong: 'Venom Spider King', hon_vuong: 'Wraith King' },
  championAppears: 'appears!',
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
  presets: { swordCultivator: 'Sword Cultivator', spellCultivator: 'Spell Cultivator', phamNhan: 'Mortal', bachBao: 'White Robe', hacBao: 'Black Robe' },
  hp: 'HP',
  guard: 'Spirit',
  dash: 'Dash',
  dragon: 'Dragon Palm',
  slams: {
    swordCultivator: 'Mountain Sealing Sword', spellCultivator: 'Blazing Talisman Array', phamNhan: 'Stone Breaking Fist', bachBao: 'White Lotus Quake',
    hacBao: 'Black Banner Quake',
  },
  bagua: 'Eight Desolations',
  baguaVerses: ['Eight Desolations, Six Harmonies', 'I Alone Am Supreme'],
  freeze: 'Body Binding',
  rain: 'Rain Calling',
  specialTexts: {
    dragon: 'A dragon circles you, then charges where you aim, piercing demons and exploding at the end of its path.',
    bagua: 'Blink through the eight corners of a bagua seal, then crash down and blow it up. Untouchable while blinking.',
    freeze: 'A ring of qi sweeps the whole arena. Demons it touches stand still for {seconds} seconds, then lose {damage} of max HP. Bosses and champions: {bossSeconds} seconds and {bossDamage} of current HP.',
    rain: 'Rain covers the arena for {seconds} seconds: you run {speed} faster, demons slow down by {slow} and take {damage} more damage. The cooldown starts when the rain stops.',
  },
  slamText: 'Smash the ground, hitting and pushing back every demon around you.',
  dashText: 'Dash along your movement, untouchable while dashing. Hold the key to go farther. Costs spirit.',
  loadout: 'Skill set',
  loadoutHint: 'Choose a skill for key {key}',
  startingSkill: 'Starting',
  bagHint: 'Level-up cards only offer skills from this set. You can start with empty slots.',
  bagFull: 'The set is full. Remove a skill to swap.',
  autoFill: 'Auto-fill',
  resetBag: 'Reset',
  equip: 'Equip',
  unequip: 'Remove',
  equipTo: 'Put in slot {key}',
  equippedAt: 'In slot {key}',
  locked: 'Locked',
  sharedPassive: 'Shares its passive with',
  milestones: { stage: 'Win {name} to unlock', champion: 'Defeat {name} to unlock' },
  guardBroken: 'Guard broken',
  combo: 'Combo',
  progress: 'Progress',
  character: 'Character',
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
    ['E / U', 'First skill, chosen on the main menu'],
    ['R / O', 'Second skill. Dragon Palm flies toward the cursor with E or R, along your movement with U or O'],
    ['Shift / I', 'Dash, hold to go farther. Costs spirit'],
    ['F', 'Pick waiting cards early'],
    ['Tab', 'View stats and everything you own'],
    ['Esc', 'Pause'],
  ],
  language: 'Language',
  opponents: 'Opponents',
  horde: 'Demon horde',
  hordeBurst: 'Drop more demons:',
  spriteEffects: 'pixelfx effects (trial)',
  spriteToggle: 'Use in play',
  spritePreview: { lightning: 'Lightning', groundSlam: 'Ground slam', dragonBlast: 'Dragon blast' },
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
    champion: 'Champions drop a chest. Touch the chest to get upgrades.',
    tribulation: 'Heavenly lightning strikes the red circle under you. Leave it right away.',
    ultimate: '{name} is fully leveled. Take {passive} to unlock its ultimate form.',
    special: '{name} is ready. Press {key} to cast it.',
    dash: 'Press Shift to dash. You take no damage while dashing.',
    block: 'Hold right click to block. Block just as a hit lands to take no damage and stun demons.',
    stats: 'Press Tab to see your stats and every skill you own.',
  },
  tipsToggle: 'Show tips during battle',
  infoToggle: 'Show skill descriptions',
  newUpgrade: 'New',
  pact: 'Defiance',
  tribulation: 'Tribulation',
  tribulationHint: 'Heavenly lightning strikes where you stand, more often at higher ranks. Leave the red circles.',
  tribulationPace: 'every {interval} seconds, bolts: {count}',
  tribulationNext: 'Next rank:',
  stats: 'Stats',
  statsBase: 'Base stats',
  statsNote: 'Passives add up first, then Defiance cards multiply the total.',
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
    tich_diet_chi: { name: 'Finger of Annihilation', text: 'A grey finger force pierces a whole line of demons.' },
    dia_liet: { name: 'Earth Rend', text: 'The ground splits toward demons and stone spikes burst out one by one.' },
    hoa_cau: { name: 'Fireball Art', text: 'A fireball drops where demons are thickest and leaves the ground burning.' },
    pha_diet_cam: { name: 'Ruin Seal', text: 'Lays seals around you that explode when a demon steps on them.' },
    luyen_hon: { name: 'Soul Refining', text: 'Spirits hunt demons on their own, each after a different one.' },
    damage: { name: 'Sword Intent', text: 'All your attacks deal more damage.' },
    moveSpeed: { name: 'Light Body Art', text: 'You move faster.' },
    maxHp: { name: 'Golden Body', text: 'Raises maximum HP and heals the amount gained.' },
    magnet: { name: 'Spirit Gathering', text: 'Pulls Spirit Stones from farther away.' },
    cooldown: { name: 'Tranquil Mind', text: 'All your skills recover faster.' },
    regen: { name: 'Evergreen Art', text: 'Your HP regenerates faster.' },
    huyet_te: { name: 'Blood Offering', text: 'Feed your own blood to the blade.' },
    cuong_tam: { name: 'Frenzied Heart', text: 'Arts come faster, steps grow heavy.' },
    ma_khu: { name: 'Demon Body', text: 'A demonic body with slower arts.' },
    pha_khong: { name: 'Void Step', text: 'Swift as wind, and as fragile.' },
    nghich_menh: { name: 'Defy Fate', text: 'Power stolen from heaven; spirit stones keep away.' },
  },
  ultimates: {
    ngu_kiem: { name: 'Ten Thousand Swords', text: 'Twelve swords fly out in every direction at once.' },
    kiem_tran: { name: 'Vajra Sword Domain', text: 'Two rings of blades spin in opposite directions.' },
    thanh_lien: { name: 'Myriad Lotus Purge', text: 'The lotus blooms three times, wider each time.' },
    thien_loi: { name: 'Ninefold Dark Thunder', text: 'Every bolt also leaps to nearby demons.' },
    phong_luan: { name: 'Sky Burning Wheels', text: 'Five great wheels fly out in every direction.' },
    tich_diet_chi: { name: 'Finger of the Yellow Springs', text: 'The Yellow River pours from your fingertip and sweeps the ground ahead.' },
    dia_liet: { name: 'Mountain Collapse', text: 'Six rifts tear outward, and a boulder crashes down at the end of each.' },
    hoa_cau: { name: 'Heaven Burning Rain', text: 'Eight fireballs pour down in a row and set the horde ablaze.' },
    pha_diet_cam: { name: 'Life and Death Seal', text: 'Seals are linked. When one explodes, the whole chain follows.' },
    luyen_hon: { name: 'Soul Lock', text: 'Spirits bind demons, then explode. Bosses and champions can still move.' },
  },
  skillStats: {
    damage: 'Damage', cooldown: 'Cooldown (s)', count: 'Count', pierce: 'Extra pierce', radius: 'Radius', width: 'Width', burn: 'Burn',
    rings: 'Rings', echoes: 'Extra blooms', chain: 'Extra leaps',
  },
  passiveStats: {
    damage: 'Damage', moveSpeed: 'Move speed', maxHp: 'Max HP', magnet: 'Pull range', cooldown: 'Cooldown', regen: 'HP regen',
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
  cancel: 'Keep it',
  lastPlayed: 'Last played',
  notPersistent: 'Your browser is blocking saves. Records and settings will be lost when you close the page.',
  records: 'Records',
  noRecords: 'No records on this stage yet.',
  recordKinds: { fastestWin: 'Fastest win', longestRun: 'Longest run', mostKills: 'Most slain' },
  wins: 'Wins',
  newRecord: 'New record:',
  newSkills: 'Skills unlocked:',
  newStages: 'Stage unlocked:',
  assisted: 'Debug tools were used, so this run does not count for records or unlock skills or maps.',
  damageTitle: 'Damage',
  damageShare: 'Share',
  damagePerSecond: 'Per second',
  damageTotal: 'Total',
  slash: 'Slash',
  slam: 'Signature move',
  reflect: 'Reflected shots',
  environment: 'Environment',
};

export const DEFAULT_LANG: Lang = 'vi';
export const LOCALES: Readonly<Record<Lang, Strings>> = { vi, en };

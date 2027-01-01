/**
 * @file Cốt truyện đi lại được: thôn nhà Vương Lâm (`VILLAGE`), người trong thôn (`NPCS`, và Tư Đồ Nam trong viên châu ở `PEARL`) và mọi đoạn thoại (`DIALOGUES`, đủ tiếng Việt và tiếng Anh).
 * `CHAPTER_BRIDGE` là đoạn cầu nối sang Chương 2.
 * `STAGE_STORY` là lời của từng ải: đoạn thoại trước trận, câu trong trận (`BATTLE_LINES`, không dừng trận) và đoạn sau khi thắng; mỗi đoạn một lần cho mỗi ô lưu.
 * `StoryFlow` chọn đoạn thoại và gửi đi, `VillageScene` vẽ người, `DialogueBox` hiện chữ. Các đoạn phim nằm ở films.ts. `Destination` là những nơi vào được: ải, thôn, trận Tâm ma.
 */
import type { ArenaId } from './arenas';
import type { Lang } from './locale';
import type { StageId } from './stages';

/** Nơi nghỉ đi lại được: thôn của Chương 1, Phường thị của Chương 2. */
export type HubId = 'village' | 'market';

/** Nơi có thể tới: một ải, hoặc một nơi nghỉ. */
export type Destination = StageId | HubId | 'tam_ma';

/** Những gì đã trải qua trong cốt truyện, lưu trong ô lưu. Đổi mã thì phải thêm bước nâng cấp ở `SaveStore`. */
export const STORY_FLAGS = ['prologue', 'father_intro', 'forest_won', 'film_thien_chau', 'situ_awaken', 'father_won', 'situ_omen', 'film_co_dam', 'situ_dragon', 'tribulation',
  'duong_nui_intro', 'duong_nui_opening', 'duong_nui_finale', 'duong_nui_won', 'loi_hau_son_intro', 'loi_hau_son_finale', 'loi_hau_son_won',
  'khe_linh_mach_opening', 'khe_linh_mach_finale', 'khe_linh_mach_won', 'khao_hach_intro', 'khao_hach_finale', 'khao_hach_won', 'film_ngoai_mon',
  'wanted_arrive', 'wanted_caught',
  'chapter_bridge', 'ha_son_intro', 'ha_son_opening', 'ha_son_won', 'no_cu_intro', 'dam_suong_intro', 'dam_suong_opening', 'dam_suong_won',
  'dang_le_intro', 'dang_le_won', 'truy_sat_intro', 'truy_sat_opening', 'truy_sat_won', 'quyet_minh_intro', 'quyet_minh_won', 'thon_chay_opening', 'thon_chay_won', 'huyet_cuu_ending', 'huyet_cuu_won',
  'film_chuong2_mo', 'film_no_cu', 'film_dang_le', 'film_quyet_minh', 'film_huyet_cuu', 'film_chuong2_ket'] as const;
export type StoryFlag = (typeof STORY_FLAGS)[number];

/** Người chơi chọn thôn là ngày hay đêm. `story`: chiều lúc mới vào truyện, tối sau khi có `NIGHT_FLAG`. */
export const VILLAGE_TIMES = ['story', 'day', 'night'] as const;
export type VillageTime = (typeof VILLAGE_TIMES)[number];
export const NIGHT_FLAG: StoryFlag = 'forest_won';

export interface VillageDefinition {
  arena: ArenaId;
  /** Chỗ người chơi xuất hiện mỗi lần về thôn: ngay phía nam truyền tống trận, ngoài tầm mở bảng. */
  spawn: { x: number; z: number };
  /** Lần đầu vào thôn của một ô lưu, sau phim mở đầu: trước cửa nhà, để gặp cha. */
  firstSpawn: { x: number; z: number };
  /** Bước qua vạch này ở giữa lối đi là ra khỏi thôn. */
  gate: { x: number; z: number; halfWidth: number };
  /** Vùng không cho đứng khi cổng đã khoá. Rộng ra trước mái hiên, để mái không che ngang mặt nhân vật. */
  barrier: { x: number; z: number; width: number; depth: number };
  /** Ải nằm sau cổng thôn. */
  stage: StageId;
}

export const VILLAGE: VillageDefinition = {
  arena: 'thon_que',
  spawn: { x: 0, z: 5.6 },
  firstSpawn: { x: -18, z: -14.2 },
  gate: { x: 0, z: -31, halfWidth: 2.6 },
  barrier: { x: 0, z: -31.6, width: 10.4, depth: 1.8 },
  stage: 'rung_thon',
};

/** Mũi tên quanh chân người chơi chỉ tới việc cần làm. Khoảng cách tính theo đơn vị world. */
export const GOAL_ARROW = {
  size: 1.15, height: 0.07, opacity: 0.95,
  /** Cách người chơi bao xa, nhấp nhô bao nhiêu và nhanh chậm. */
  radius: 1.7, bob: 0.12, speed: 4.5,
  /** Còn cách đích `full` thì bắt đầu mờ, tới `gone` thì ẩn hẳn. */
  fade: { full: 7, gone: 3 },
} as const;

/** `situ_nan` là Tư Đồ Nam, hiện ra bằng viên châu phát sáng và mở trang Tu luyện. Mã nào có bảng dáng thì nằm ở `SpriteNpcId`. */
export type NpcId = SpriteNpcId | 'situ_nan';
export type SpriteNpcId = 'father';

export interface NpcDefinition {
  /** Bảng dáng do `npm run sprites:poses` tạo: mỗi hàng bốn ô. */
  sheet: string;
  rows: number;
  /** Bề cao của một ô theo đơn vị world, và phần ô nằm dưới bàn chân. */
  scale: number;
  ground: number;
  position: { x: number; z: number };
  /** Người chơi không đứng gần hơn mức này. */
  radius: number;
  /** Trong tầm này thì ngừng tay, quay lại nhìn người chơi. */
  noticeRange: number;
  /** Trong tầm này thì nói chuyện được. */
  talkRange: number;
  /** Các ô chạy lúc đang nhìn người chơi, và lúc đang làm việc một mình. */
  idle: { frames: readonly number[]; seconds: number };
  work: { frames: readonly number[]; seconds: number };
}

/** Một nhát rìu: ngắm, giơ cao, bổ xuống, chạm gỗ, nhấc lên. */
const CHOP = [8, 8, 8, 9, 9, 9, 9, 9, 10, 11, 11, 11, 11, 12, 12];

export const NPCS: Readonly<Record<SpriteNpcId, NpcDefinition>> = {
  father: {
    sheet: 'assets/npcs/cha.webp', rows: 4,
    scale: 2.6, ground: 0.024,
    position: { x: -17.4, z: -10.2 }, radius: 0.45, noticeRange: 5.5, talkRange: 2.6,
    idle: { frames: [0, 1, 2, 3, 4, 5, 6, 7], seconds: 0.28 },
    // Ba nhát rìu, rồi giơ con búp bê lên ngắm. Ô lặp lại là giữ dáng đó lâu hơn.
    work: { frames: [...CHOP, ...CHOP, ...CHOP, 8, 8, ...Array<number>(16).fill(13), 8, 8], seconds: 0.09 },
  },
};

/**
 * Truyền tống trận giữa thôn: đứng vào thì mở được bảng Chọn Ải. Đài và tám trụ dựng trong scripts/blender/village.py (PORTAL, PILLARS) và
 * va chạm ở pillars của thon_que, nên đổi chỗ thì sửa cả ba. Trận đồ, tinh thể và cột sáng vẽ bằng code ở `TeleportArray`.
 */
export const PORTAL = {
  position: { x: 0, z: 0 },
  /** Bán kính trận đồ, cũng là tầm mở được bảng. Nhỏ hơn vòng trụ (4.4). */
  radius: 3.9,
  color: 0x5fc8f0, opacity: 0.85, spin: 0.16,
  /** Cột sáng ở giữa: cao, rộng và đậm bao nhiêu. */
  beam: 9, beamWidth: 2.2, beamOpacity: 0.16,
  /** Tinh thể lơ lửng giữa trận: độ cao của tâm, bề ngang, và nhấp nhô bao nhiêu. */
  crystal: { height: 3.6, size: 0.5, bob: 0.18 },
  /** Đốm linh khí bay lên: số đốm, cao tối đa, cỡ, và đơn vị mỗi giây. */
  motes: { count: 60, height: 4.5, size: 0.09, speed: 0.55 },
} as const;

/** Viên châu của Tư Đồ Nam trong sân nhà. Hình vẽ bằng code ở `SpiritPearl`. Độ dài theo đơn vị world. */
export const PEARL = {
  position: { x: -14.2, z: -8.6 },
  /** Tâm viên châu cao bao nhiêu, to bao nhiêu, và quầng sáng to gấp mấy lần nó. */
  height: 1.15, size: 0.68, halo: 3.6, haloColor: 0x7ff0dc,
  /** Nhấp nhô bao nhiêu và nhanh chậm, radian mỗi giây. */
  bob: 0.1, speed: 1.7,
  /** Đốm linh khí bay quanh: số đốm, bán kính quỹ đạo, cỡ. */
  motes: 5, orbit: 0.72, moteSize: 0.13,
  /** Người chơi không đứng gần hơn `radius`, và trong `talkRange` thì mở được trang Tu luyện. */
  radius: 0.35, talkRange: 2.2,
} as const;

type Point = Readonly<{ x: number; z: number }>;

/**
 * Chỗ đứng của những thứ bấm được ở mỗi nơi nghỉ. `board` là bảng treo thưởng, chỉ Phường thị có; hình của bảng dựng trong
 * scripts/blender/phuong_thi.py và va chạm ở buildings của phuong_thi, nên đổi chỗ thì sửa cả ba.
 */
export interface HubDefinition { arena: ArenaId; spawn: Point; portal: Point; shop: Point; pearl: Point; board: Point | null }

/** Mốc mở đường sang Phường thị: đã hạ rồng ở Cổ Đàm, tức là Chương 2 đã mở. */
export const MARKET_MILESTONE = 'stage:co_dam';

/** Tầm mở được bảng treo thưởng. */
export const BOARD = { talkRange: 2.6 } as const;

/**
 * Động phủ bế quan ở phía tây thôn. Vách đá, cửa động, hồ sen và bệ đá dựng trong scripts/blender/village.py (CAVE), va chạm ở pillars
 * và buildings của thon_que, nên đổi chỗ thì sửa cả ba. Trận tụ linh, thác nước, vân nước và bọt vẽ bằng code ở `SeclusionAltar`.
 */
export const SECLUSION = {
  /** Tâm bệ tụ linh, chỗ có bồ đoàn. */
  position: { x: -21.5, z: 0.4 },
  /** Bán kính bệ. */
  radius: 2.25,
  /** Trong tầm này thì mở được bảng Độ kiếp. */
  talkRange: 2.4,
  color: 0x6fffd8, glow: 0.7, spin: 0.12,
  /** Hai thác nước hai bên cửa động: lệch tâm bao nhiêu theo x, đỉnh cao bao nhiêu, rộng bao nhiêu, và chảy nhanh chậm. */
  falls: { offset: 4.1, height: [3.0, 2.6], width: 1.25, z: -1.7, speed: 0.9 },
  /** Hai hồ sen: tâm lệch so với bệ, nửa bề ngang và nửa bề sâu. */
  ponds: { offset: 4.3, z: -1, rx: 1.45, rz: 1.05, caustics: 0.16, foam: 0.45 },
  /** Vòng phù văn trên cửa động. */
  seal: { height: 1.9, z: -2.6, radius: 0.75 },
} as const;

/** Gian Thương Các bên mép sân giữa thôn, bán Trúc Cơ Đan. Hình vẽ bằng code ở `MarketStall`. */
export const SHOP = {
  position: { x: 7.4, z: 1.2 },
  /** Người chơi không đứng gần tâm hơn `radius`, và trong `talkRange` thì mở được Thương Các. */
  radius: 1.5, talkRange: 2.8,
} as const;

/** Ba người ở Phường thị. Lại gần thì nói câu chào, bấm F mở bảng `opens`. `robe`, `trim` là màu áo của hình tạm. */
export const MARKET_NPC_IDS = ['chuong_quay', 'giao_viec', 'thuyet_thu'] as const;
export type MarketNpcId = (typeof MARKET_NPC_IDS)[number];
export const MARKET_NPCS = {
  chuong_quay: { name: { vi: 'Chưởng quầy', en: 'Shopkeeper' }, opens: 'shop', position: { x: 6.4, z: -1.6 }, radius: 0.45, talkRange: 2, robe: '#8a5a2a', trim: '#e8c264' },
  giao_viec: { name: { vi: 'Người giao việc', en: 'Broker' }, opens: 'board', position: { x: 2.6, z: -8.8 }, radius: 0.45, talkRange: 2, robe: '#3a3f4c', trim: '#8a6a3a' },
  thuyet_thu: { name: { vi: 'Lão thuyết thư', en: 'Old Storyteller' }, opens: 'memory', position: { x: -6.6, z: 3.4 }, radius: 0.45, talkRange: 2.4, robe: '#2f5f74', trim: '#b9d6c8' },
} as const;

/** Câu chào theo tiến độ: lấy câu cuối cùng mà ô lưu đã đạt mốc `after`. */
export const MARKET_GREETINGS: Readonly<Record<MarketNpcId, readonly { after?: string; vi: string; en: string }[]>> = {
  chuong_quay: [
    { vi: 'Khách quan cứ xem, hàng thật giá thật.', en: 'Look around, friend. Fair goods at fair prices.' },
    { after: 'stage:dang_le', vi: 'Nghe nói Đằng gia đang tìm một người. Khách quan mua nhanh rồi đi cho.', en: 'The Teng clan is looking for someone. Buy quickly and move along.' },
    { after: 'stage:huyet_cuu', vi: 'Còn sống trở về là hồng phúc. Hôm nay ta mời trà.', en: 'You came back alive. The tea is on me today.' },
  ],
  giao_viec: [
    { vi: 'Việc có đó, tiền có đó. Chỉ thiếu người dám nhận.', en: 'The jobs are here, and the silver. Only the takers are missing.' },
    { after: 'stage:dang_le', vi: 'Giá cái đầu ngươi lại tăng. Ta chưa bán, tạm thời là vậy.', en: 'The price on your head rose again. I have not sold you. Yet.' },
    { after: 'stage:huyet_cuu', vi: 'Ai cũng hỏi về người tóc trắng. Ta bảo không quen.', en: 'Everyone asks about a white-haired man. I say I never met him.' },
  ],
  thuyet_thu: [
    { vi: 'Chuyện đời ai lão cũng chép. Muốn nghe lại chuyện của mình không?', en: 'I write down every life. Care to hear yours again?' },
    { after: 'stage:dang_le', vi: 'Trang mới nhất của cậu nhiều máu quá.', en: 'Your latest page has a great deal of blood on it.' },
    { after: 'stage:huyet_cuu', vi: 'Tóc đã bạc, chuyện thì chưa hết.', en: 'Your hair has turned white, but the tale is not over.' },
  ],
};

/** Câu của người giao việc khi còn thưởng chưa lĩnh. */
export const MARKET_REWARD_LINE = { vi: 'Xong việc rồi thì lại đây lĩnh thưởng.', en: 'The job is done. Come and collect.' } as const;

export const HUBS: Readonly<Record<HubId, HubDefinition>> = {
  village: { arena: VILLAGE.arena, spawn: VILLAGE.spawn, portal: PORTAL.position, shop: SHOP.position, pearl: PEARL.position, board: null },
  market: { arena: 'phuong_thi', spawn: { x: 0, z: 5.6 }, portal: { x: 0, z: 0 }, shop: { x: 8.4, z: -2.5 }, pearl: { x: -6.8, z: -3 }, board: { x: 0, z: -10 } },
};

/** Cảnh độ kiếp ở đài: trời tối dần, camera kéo gần, sét đánh quanh người, rồi sang trận Tâm ma. Thời gian tính bằng giây. */
export const TRIBULATION_RITE = {
  seconds: 5,
  /** Trời tối hẳn sau chừng này giây. */
  darken: 1.4,
  /** Tia đầu tiên đánh lúc nào, rồi cách nhau bao lâu, càng về sau càng dày tới `lastGap`. */
  firstBolt: 1.2, gap: 0.55, lastGap: 0.18,
  /** Sét đánh cách người chơi trong khoảng này, to chừng này. */
  near: 0.8, far: 3.6, radius: 0.9,
  color: 0xb9c8ff,
} as const;

/** Cảnh đột phá Trúc Cơ: ngắn hơn độ kiếp, sét đổi màu theo phẩm, lúc nào cũng bỏ qua được. */
export const BREAKTHROUGH_SECONDS = 3.2;

/** `chap_su`, `trieu_khoi` và `chap_phap` chỉ xuất hiện trong khung thoại và câu giữa trận. */
export type SpeakerId = NpcId | 'wang_lin' | 'chap_su' | 'trieu_khoi' | 'chap_phap' | 'giao_viec' | 'dang_le' | 'gia_tuong' | 'hoa_nguyen';

export interface Speaker {
  name: Readonly<Record<Lang, string>>;
  /** Vai trò, hiện nhỏ cạnh tên. Bỏ trống thì chỉ hiện tên. */
  role?: Readonly<Record<Lang, string>>;
  portrait: string;
}

/** Chữ trong khung thoại chạy ra bao nhiêu ký tự mỗi giây. */
export const DIALOGUE_SPEED = 60;

export const SPEAKERS: Readonly<Record<SpeakerId, Speaker>> = {
  father: { name: { vi: 'Vương Thiên Thủy', en: 'Wang Tianshui' }, role: { vi: 'Cha · Thợ mộc trong thôn', en: 'Father · Village carpenter' }, portrait: 'assets/npcs/cha-portrait.webp' },
  situ_nan: { name: { vi: 'Tư Đồ Nam', en: 'Situ Nan' }, role: { vi: 'Tàn hồn trong viên châu', en: 'Remnant soul in the pearl' }, portrait: 'assets/npcs/tu_do_nam-portrait.svg' },
  wang_lin: { name: { vi: 'Vương Lâm', en: 'Wang Lin' }, portrait: 'assets/npcs/vuong_lam-portrait.webp' },
  chap_su: { name: { vi: 'Đệ tử chấp sự', en: 'Duty Disciple' }, role: { vi: 'Giao việc ở ngoại môn', en: 'Assigns chores in the outer sect' }, portrait: 'assets/npcs/chap_su-portrait.webp' },
  trieu_khoi: { name: { vi: 'Triệu Khôi', en: 'Zhao Kui' }, role: { vi: 'Sư huynh ngoại môn', en: 'Senior outer disciple' }, portrait: 'assets/npcs/trieu_khoi-portrait.webp' },
  chap_phap: { name: { vi: 'Đệ tử chấp pháp', en: 'Enforcer Disciple' }, role: { vi: 'Giữ môn quy', en: 'Keeper of sect rules' }, portrait: 'assets/npcs/chap_phap-portrait.webp' },
  giao_viec: { name: { vi: 'Người giao việc', en: 'Broker' }, role: { vi: 'Treo việc ở Phường thị', en: 'Posts jobs at the market' }, portrait: 'assets/npcs/giao_viec-portrait.webp' },
  dang_le: { name: { vi: 'Đằng Lệ', en: 'Teng Li' }, role: { vi: 'Cháu cưng của Đằng Hoá Nguyên', en: 'Favourite grandson of Teng Huayuan' }, portrait: 'assets/npcs/dang_le-portrait.webp' },
  gia_tuong: { name: { vi: 'Gia tướng', en: 'Retainer' }, role: { vi: 'Người của Đằng gia', en: 'Sworn to the Teng clan' }, portrait: 'assets/npcs/gia_tuong-portrait.webp' },
  hoa_nguyen: { name: { vi: 'Đằng Hoá Nguyên', en: 'Teng Huayuan' }, role: { vi: 'Lão tổ họ Đằng', en: 'Patriarch of the Teng clan' }, portrait: 'assets/npcs/hoa_nguyen-portrait.webp' },
};

export type DialogueId = 'father_intro' | 'father_waiting' | 'father_lost' | 'father_won' | 'father_after' | 'situ_awaken' | 'situ_omen' | 'situ_dragon'
  | 'duong_nui_intro' | 'duong_nui_won' | 'loi_hau_son_intro' | 'loi_hau_son_won' | 'khe_linh_mach_won'
  | 'khao_hach_intro' | 'khao_hach_won'
  | 'chapter_bridge' | 'ha_son_intro' | 'ha_son_won' | 'no_cu_intro' | 'dam_suong_intro' | 'dam_suong_won' | 'dang_le_intro' | 'dang_le_won'
  | 'truy_sat_intro' | 'truy_sat_won' | 'quyet_minh_intro' | 'quyet_minh_won' | 'thon_chay_won' | 'huyet_cuu_won';

export interface DialogueLine extends Readonly<Record<Lang, string>> {
  who: SpeakerId;
}

export interface Dialogue {
  /** Ghi lại khi nghe xong hoặc bỏ qua, để không phát lại. */
  flag?: StoryFlag;
  lines: readonly DialogueLine[];
}

export const DIALOGUES: Readonly<Record<DialogueId, Dialogue>> = {
  father_intro: {
    flag: 'father_intro',
    lines: [
      { who: 'father', vi: 'Thiết Trụ, con thu xếp xong chưa? Tứ thúc đã xin cho con một suất dự tuyển ở Hằng Nhạc phái rồi.', en: 'Tie Zhu, are you packed? Fourth Uncle has won you a place in the Heng Yue Sect trials.' },
      { who: 'wang_lin', vi: 'Con sẽ không để cha mẹ thất vọng.', en: 'I will not let you and Mother down.' },
      { who: 'father', vi: 'Đường lên núi phải qua rừng. Mấy đêm nay bầy sói không tru tiếng nào, lạ lắm.', en: 'The road up the mountain runs through the forest. The wolves have not howled for nights now. It is strange.' },
      { who: 'wang_lin', vi: 'Để con đi xem thử.', en: 'Let me go and see.' },
      { who: 'father', vi: 'Không qua được thì quay về. Nhà mình không thiếu bát cơm của con.', en: 'If you cannot get through, come home. There will always be a bowl of rice for you here.' },
    ],
  },
  father_waiting: {
    lines: [{ who: 'father', vi: 'Cổng thôn ở phía trên kia. Cẩn thận nghe con.', en: 'The village gate is up that way. Be careful, son.' }],
  },
  father_lost: {
    lines: [
      { who: 'father', vi: 'Về được là tốt rồi. Ngồi xuống, để cha xem vết thương.', en: 'You made it back, that is what matters. Sit down, let me see that wound.' },
      { who: 'wang_lin', vi: 'Con chưa chịu thua đâu.', en: 'I am not beaten yet.' },
      { who: 'father', vi: 'Con đầu đàn hay lao thẳng. Đợi nó lao rồi hãy né sang bên.', en: 'The pack leader charges in a straight line. Wait for the charge, then step aside.' },
    ],
  },
  father_won: {
    flag: 'father_won',
    lines: [
      { who: 'father', vi: 'Cả thôn nghe tiếng nó gục. Tứ thúc vừa nhắn: Hằng Nhạc phái nhận con rồi.', en: 'The whole village heard it fall. Fourth Uncle just sent word: the Heng Yue Sect has taken you.' },
      { who: 'wang_lin', vi: 'Thật sao cha?', en: 'Truly, Father?' },
      { who: 'father', vi: 'Thật. Họ đặt cho con một truyền tống trận giữa thôn, còn đường rừng thì phong lại.', en: 'Truly. They have laid a teleport array for you in the middle of the village, and sealed the forest road.' },
      { who: 'wang_lin', vi: 'Vậy con đi rồi lại về được.', en: 'So I can leave and still come home.' },
      { who: 'father', vi: 'Đi đi. Nhớ về ăn cơm với mẹ con.', en: 'Go on. And come home to eat with your mother.' },
    ],
  },
  // Ngay sau phim viên châu: Tư Đồ Nam ra mắt, và dẫn sang Hậu sơn.
  situ_awaken: {
    flag: 'situ_awaken',
    lines: [
      { who: 'situ_nan', vi: 'Nhìn gì mà nhìn? Lão phu là Tư Đồ Nam, còn lại chút tàn hồn trong viên châu này.', en: 'What are you staring at? I am Situ Nan, what remains of a soul inside this bead.' },
      { who: 'wang_lin', vi: 'Viên châu này là thứ gì, thưa tiền bối?', en: 'What is this bead, senior?' },
      { who: 'situ_nan', vi: 'Thiên Nghịch Châu. Lúc ngươi sắp mất mạng, nó xoay ngược được thời gian. Mỗi trận một lần, và phải trả giá.', en: 'The Heaven Defying Bead. When you are about to die it can turn time back. Once a battle, and at a price.' },
      { who: 'situ_nan', vi: 'Muốn mạnh lên thì mang Linh Thạch tới đây, lão phu dạy ngươi cách nuốt.', en: 'If you want to grow stronger, bring me Spirit Stones and I will teach you to swallow them.' },
      { who: 'situ_nan', vi: 'Có điều châu đã cạn linh khí. Hậu sơn Hằng Nhạc đang rò ra đúng thứ nó cần.', en: 'The bead is drained, though. The back mountain of Heng Yue is leaking exactly what it needs.' },
      { who: 'wang_lin', vi: 'Hậu sơn bị phong từ lâu rồi.', en: 'The back mountain has long been sealed.' },
      { who: 'situ_nan', vi: 'Phong ấn nứt rồi, tiểu tử.', en: 'The seal has cracked, boy.' },
    ],
  },
  // Sau khi thắng Hậu sơn, dẫn sang ải Linh Mạch Cổ Đàm.
  situ_omen: {
    flag: 'situ_omen',
    lines: [
      { who: 'situ_nan', vi: 'Tiểu tử, ngươi có nghe thấy không? Dưới núi có thứ gì đang thở.', en: 'Boy, do you hear that? Something is breathing beneath the mountain.' },
      { who: 'wang_lin', vi: 'Yêu Vương đã chết rồi mà.', en: 'But the Demon King is dead.' },
      { who: 'situ_nan', vi: 'Nó chết, nhưng yêu khí của nó đã ngấm xuống linh mạch. Thứ ngủ dưới đó sắp tỉnh.', en: 'Dead, yes, but its demonic energy has seeped into the spirit vein. What sleeps down there is about to wake.' },
      { who: 'wang_lin', vi: 'Là thứ gì?', en: 'What is it?' },
      { who: 'situ_nan', vi: 'Một con giao long. Lão phu ngày trước gặp nó cũng phải đi đường vòng.', en: 'A flood dragon. In my day, even I took the long way around it.' },
    ],
  },
  situ_dragon: {
    flag: 'situ_dragon',
    lines: [
      { who: 'situ_nan', vi: 'Nó cho ngươi Giáng Long Chưởng? Hừ, lão phu xin nó ba lần nó còn không cho.', en: 'It gave you the Dragon Subduing Palm? Hmph. I asked three times and it refused me.' },
      { who: 'wang_lin', vi: 'Tiền bối cũng từng thua nó?', en: 'So you lost to it too, senior?' },
      { who: 'situ_nan', vi: 'Nói nhiều. Đi luyện công đi.', en: 'You talk too much. Go and train.' },
    ],
  },
  duong_nui_intro: {
    flag: 'duong_nui_intro',
    lines: [{ who: 'chap_su', vi: 'Người mới thì đi tuần đường núi. Ba đêm rồi, người đi trước chưa ai dám quay lại đó.', en: 'New arrivals patrol the mountain road. Three nights now, and none who went before will go back.' }],
  },
  duong_nui_won: {
    flag: 'duong_nui_won',
    lines: [
      { who: 'wang_lin', vi: 'Linh khí rò từ đâu?', en: 'Where is the spirit energy leaking from?' },
      { who: 'situ_nan', vi: 'Phía hậu sơn. Lên được trên đó đã rồi tính.', en: 'The back mountain. Get up there first, then we will talk.' },
    ],
  },
  khao_hach_intro: {
    flag: 'khao_hach_intro',
    lines: [
      { who: 'trieu_khoi', vi: 'Phàm nhân không linh căn mà cũng được nhận? Theo lệ, khảo hạch lại.', en: 'A mortal with no spirit root, and they took him in? By the rule, he is tested again.' },
      { who: 'wang_lin', vi: 'Lệ nào?', en: 'What rule?' },
      { who: 'trieu_khoi', vi: 'Lệ ta vừa đặt.', en: 'The one I just made.' },
    ],
  },
  khao_hach_won: {
    flag: 'khao_hach_won',
    lines: [{ who: 'trieu_khoi', vi: 'Tiến nhanh quá... Trên người ngươi giấu thứ gì?', en: 'You improve far too fast... What are you hiding on you?' }],
  },
  loi_hau_son_intro: {
    flag: 'loi_hau_son_intro',
    lines: [{ who: 'situ_nan', vi: 'Thằng nhãi kia bóc mất trấn phù rồi.', en: 'That whelp has torn off the warding talisman.' }],
  },
  loi_hau_son_won: {
    flag: 'loi_hau_son_won',
    lines: [{ who: 'situ_nan', vi: 'Nó chỉ là kẻ gác cửa. Thứ phá phong ấn còn ở trong.', en: 'That was only the doorkeeper. Whatever broke the seal is still inside.' }],
  },
  khe_linh_mach_won: {
    flag: 'khe_linh_mach_won',
    lines: [{ who: 'wang_lin', vi: 'Muộn rồi. Nước bắt đầu chảy ngược.', en: 'Too late. The water has begun to flow backwards.' }],
  },
  father_after: {
    lines: [{ who: 'father', vi: 'Nghe nói hậu sơn của môn phái cũng không yên. Giữ mình nhé con.', en: 'They say the back mountain of the sect is restless too. Look after yourself, son.' }],
  },
  // Chương 2. Đoạn cầu nối diễn ra trong thôn, sau khi hạ rồng; xem `CHAPTER_BRIDGE`.
  chapter_bridge: {
    flag: 'chapter_bridge',
    lines: [
      { who: 'situ_nan', vi: 'Thằng Triệu Khôi trốn khỏi sơn môn, mà nó đã thấy viên châu. Ngươi còn ở đây ngày nào, cái thôn này còn nguy ngày đó.', en: 'That Zhao Kui has fled the sect, and he has seen the bead. Every day you stay, this village is in danger.' },
      { who: 'wang_lin', vi: 'Vậy con đi.', en: 'Then I will go.' },
      { who: 'father', vi: 'Lại đi nữa à, Thiết Trụ? Lần này xa không con?', en: 'Leaving again, Tie Zhu? Is it far this time?' },
      { who: 'wang_lin', vi: 'Xa hơn lần trước, cha.', en: 'Farther than last time, Father.' },
      { who: 'father', vi: 'Cầm lấy. Cha đẽo từ gỗ đầu hồi nhà mình. Đi đâu cũng còn một miếng nhà bên người.', en: 'Take this. I carved it from the gable of our house. Wherever you go, a piece of home goes with you.' },
      { who: 'wang_lin', vi: 'Con đi ít lâu rồi về.', en: 'I will be back before long.' },
      { who: 'father', vi: 'Ừ. Mẹ con để phần cơm.', en: 'Good. Your mother will keep your rice warm.' },
    ],
  },
  ha_son_intro: {
    flag: 'ha_son_intro',
    lines: [
      { who: 'situ_nan', vi: 'Ra khỏi sơn môn là hết luật. Ở ngoài này, người ta giết nhau vì một viên đá.', en: 'Beyond the sect gate there is no law. Out here they kill for a single stone.' },
    ],
  },
  ha_son_won: {
    flag: 'ha_son_won',
    lines: [
      { who: 'wang_lin', vi: 'Họ cũng là tu sĩ sao?', en: 'They were cultivators too?' },
      { who: 'situ_nan', vi: 'Tu sĩ đói thì cũng là cướp.', en: 'A starving cultivator is just another bandit.' },
    ],
  },
  no_cu_intro: {
    flag: 'no_cu_intro',
    lines: [
      { who: 'trieu_khoi', vi: 'Tên gánh củi. Ta mất sơn môn, còn ngươi mất viên châu. Công bằng chứ?', en: 'Wood hauler. I lost my sect, so you lose your bead. Fair, is it not?' },
    ],
  },
  dam_suong_intro: {
    flag: 'dam_suong_intro',
    lines: [
      { who: 'giao_viec', vi: 'Đầm sương có con thú giữ linh thảo. Mang về được thì ta trả Linh Thạch.', en: 'A beast guards spirit herbs in the misty marsh. Bring them back and I pay in Spirit Stones.' },
    ],
  },
  dam_suong_won: {
    flag: 'dam_suong_won',
    lines: [
      { who: 'giao_viec', vi: 'Có kẻ hỏi thăm một người mang châu. Ta chưa nói gì. Nhưng giá họ trả đang tăng.', en: 'Someone is asking after a man who carries a bead. I have said nothing. But their price keeps rising.' },
    ],
  },
  dang_le_intro: {
    flag: 'dang_le_intro',
    lines: [
      { who: 'dang_le', vi: 'Họ Triệu bán tin không rẻ. Để xem viên châu có đáng không.', en: 'Zhao did not sell the news cheaply. Let us see whether the bead is worth it.' },
    ],
  },
  dang_le_won: {
    flag: 'dang_le_won',
    lines: [
      { who: 'situ_nan', vi: 'Ngươi vừa giết cháu của Đằng Hoá Nguyên. Chạy. Ngay bây giờ.', en: 'You just killed a grandson of Teng Huayuan. Run. Now.' },
    ],
  },
  truy_sat_intro: {
    flag: 'truy_sat_intro',
    lines: [
      { who: 'situ_nan', vi: 'Trong người chúng có hồn bài. Giết một đứa, lão già kia biết một chỗ.', en: 'They carry soul tablets. Kill one, and the old man learns where you are.' },
    ],
  },
  truy_sat_won: {
    flag: 'truy_sat_won',
    lines: [
      { who: 'situ_nan', vi: 'Quyết Minh Cốc. Vào được đó thì lão chưa theo ngay được.', en: 'Jue Ming Valley. Get inside and the old man cannot follow at once.' },
    ],
  },
  quyet_minh_intro: {
    flag: 'quyet_minh_intro',
    lines: [
      { who: 'wang_lin', vi: 'Tiền bối, lão có tìm ra thôn của vãn bối không?', en: 'Senior, will he find my village?' },
      { who: 'situ_nan', vi: 'Lo sống đã.', en: 'Worry about staying alive first.' },
    ],
  },
  quyet_minh_won: {
    flag: 'quyet_minh_won',
    lines: [
      { who: 'hoa_nguyen', vi: 'Tiểu tử, ngươi không ra thì ta đi thăm nhà ngươi.', en: 'Boy, if you will not come out, I shall pay your home a visit.' },
      { who: 'wang_lin', vi: 'Ta phải về.', en: 'I have to go home.' },
    ],
  },
  thon_chay_won: {
    flag: 'thon_chay_won',
    lines: [
      { who: 'wang_lin', vi: 'Cơm còn để phần.', en: 'The rice is still waiting.' },
      { who: 'situ_nan', vi: 'Tiểu tử... hồn họ không ở đây. Có kẻ mang đi rồi.', en: 'Boy... their souls are not here. Someone has taken them.' },
      { who: 'wang_lin', vi: 'Mang đi đâu?', en: 'Taken where?' },
      { who: 'hoa_nguyen', vi: 'Trong tay ta. Muốn thì tới mà đòi.', en: 'In my hand. If you want them, come and claim them.' },
    ],
  },
  huyet_cuu_won: {
    flag: 'huyet_cuu_won',
    lines: [
      { who: 'wang_lin', vi: 'Đằng Hoá Nguyên. Nhớ mặt ta. Ta sẽ về.', en: 'Teng Huayuan. Remember my face. I will be back.' },
    ],
  },
};

/**
 * Đoạn cầu nối sang Chương 2: cha nói trong thôn sau khi hạ rồng và nghe xong `situ_dragon`. Ai đi thẳng tới `stage` mà chưa nghe
 * thì nghe ngay trước khi vào, để không ai bị khoá. Đã thắng `stage` rồi thì thôi.
 */
export const CHAPTER_BRIDGE = { dialogue: 'chapter_bridge', after: 'situ_dragon', stage: 'ha_son' } as const satisfies { dialogue: DialogueId; after: StoryFlag; stage: StageId };

/** Câu nói giữa trận, hiện như phụ đề và không dừng trận. Mã cũng là cờ đã nghe trong ô lưu. */
export type BattleLineId = 'duong_nui_opening' | 'duong_nui_finale' | 'loi_hau_son_finale' | 'khe_linh_mach_opening' | 'khe_linh_mach_finale' | 'khao_hach_finale'
  | 'ha_son_opening' | 'dam_suong_opening' | 'truy_sat_opening' | 'thon_chay_opening' | 'huyet_cuu_ending' | 'wanted_arrive' | 'wanted_caught';

export const BATTLE_LINES: Readonly<Record<BattleLineId, DialogueLine>> = {
  wanted_arrive: { who: 'gia_tuong', vi: 'Thấy rồi! Lấy đầu hắn lĩnh thưởng.', en: 'There he is! His head is worth a bounty.' },
  wanted_caught: { who: 'situ_nan', vi: 'Lục túi chúng đi. Bọn săn người mang theo không ít đâu.', en: 'Search their bags. Man-hunters never travel light.' },
  ha_son_opening: { who: 'situ_nan', vi: 'Chúng nhìn túi của ngươi, không nhìn mặt ngươi đâu.', en: 'They are looking at your pouch, not your face.' },
  dam_suong_opening: { who: 'wang_lin', vi: 'Sương dày quá, không thấy bờ.', en: 'The mist is so thick I cannot see the shore.' },
  truy_sat_opening: { who: 'gia_tuong', vi: 'Lão tổ có lệnh, bắt sống.', en: 'The patriarch wants him alive.' },
  thon_chay_opening: { who: 'wang_lin', vi: 'Cha! Mẹ!', en: 'Father! Mother!' },
  huyet_cuu_ending: { who: 'situ_nan', vi: 'Thân này không giữ được nữa. Bỏ đi, lão phu đỡ hồn ngươi.', en: 'This body cannot be saved. Let it go, I will carry your soul.' },
  duong_nui_opening: { who: 'wang_lin', vi: 'Tơ nhện giăng kín lối.', en: 'Spider silk chokes the whole path.' },
  duong_nui_finale: { who: 'situ_nan', vi: 'Con nhện kia ăn linh khí rò từ trên núi nên mới to thế.', en: 'That spider has been feeding on energy leaking down the mountain. No wonder it is so big.' },
  khao_hach_finale: { who: 'chap_phap', vi: 'Trụ được một nén nhang thì ta tha.', en: 'Last one stick of incense and I will let you go.' },
  loi_hau_son_finale: { who: 'wang_lin', vi: 'Đá... đang đứng dậy.', en: 'The stones... are standing up.' },
  khe_linh_mach_opening: { who: 'wang_lin', vi: 'Yêu khí chảy theo khe đá xuống dưới.', en: 'The demonic energy runs down through the cracks in the rock.' },
  khe_linh_mach_finale: { who: 'situ_nan', vi: 'Hồn của đám yêu thú chết theo Yêu Vương. Đừng để chúng xuống tới đầm.', en: 'The souls of the beasts that died with the Demon King. Do not let them reach the pool.' },
};

/** Lời của một ải ngoài phim: thoại trước khi vào, câu lúc vào trận, câu lúc tinh anh cuối ra, câu lúc trận trụ đủ giờ sắp hết, và thoại sau khi thắng. */
export interface StageStory {
  intro?: DialogueId;
  opening?: BattleLineId;
  finale?: BattleLineId;
  ending?: BattleLineId;
  won?: DialogueId;
}

export const STAGE_STORY: Readonly<Partial<Record<StageId, StageStory>>> = {
  duong_nui: { intro: 'duong_nui_intro', opening: 'duong_nui_opening', finale: 'duong_nui_finale', won: 'duong_nui_won' },
  khao_hach: { intro: 'khao_hach_intro', finale: 'khao_hach_finale', won: 'khao_hach_won' },
  loi_hau_son: { intro: 'loi_hau_son_intro', finale: 'loi_hau_son_finale', won: 'loi_hau_son_won' },
  // Đoạn trước trận dùng lại lời báo trước của Tư Đồ Nam; đã nghe ở thôn thì không nghe lại.
  khe_linh_mach: { intro: 'situ_omen', opening: 'khe_linh_mach_opening', finale: 'khe_linh_mach_finale', won: 'khe_linh_mach_won' },
  ha_son: { intro: 'ha_son_intro', opening: 'ha_son_opening', won: 'ha_son_won' },
  // Câu lúc thua của Triệu Khôi ở ải này nằm ở `stageBossLines` trong locale.ts.
  no_cu: { intro: 'no_cu_intro' },
  dam_suong: { intro: 'dam_suong_intro', opening: 'dam_suong_opening', won: 'dam_suong_won' },
  dang_le: { intro: 'dang_le_intro', won: 'dang_le_won' },
  truy_sat: { intro: 'truy_sat_intro', opening: 'truy_sat_opening', won: 'truy_sat_won' },
  quyet_minh: { intro: 'quyet_minh_intro', won: 'quyet_minh_won' },
  thon_chay: { opening: 'thon_chay_opening', won: 'thon_chay_won' },
  huyet_cuu: { ending: 'huyet_cuu_ending', won: 'huyet_cuu_won' },
};

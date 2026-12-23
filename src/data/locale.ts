import type { CameraSettingKey } from './cameraConfig';
import type { PresetId, TriggerAction } from './characterConfig';
import type { SpriteEffectId } from './spriteEffects';
import type { PassiveId } from './upgrades';
import type { WeaponId } from './weapons';

export type Lang = 'vi' | 'en';

/** Các chỉ số theo cấp của vũ khí tự động, xem `weapons.ts`. */
export type WeaponStat = 'damage' | 'cooldown' | 'count' | 'pierce' | 'radius' | 'rings' | 'echoes' | 'chain';

export interface Strings {
  title: string;
  states: Record<TriggerAction, string>;
  presets: Record<PresetId, string>;
  hp: string;
  /** Thanh linh lực của trận hộ thân, và chữ hiện khi trận vỡ. */
  guard: string;
  /** Nhãn của nút lướt. */
  dash: string;
  dragon: string;
  guardBroken: string;
  combo: string;
  progress: string;
  character: string;
  mute: string;
  unmute: string;
  inspector: string;
  timeScale: string;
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
  weaponSlots: string;
  levelUp: string;
  levelUpHint: string;
  newUpgrade: string;
  /** Nhãn của thẻ tiến hoá. */
  evolution: string;
  /** Đứng trước tên tu vi hoặc vũ khí cần có để tiến hoá. */
  evolvesWith: string;
  /** Theo sau là số lượt còn lại. */
  reroll: string;
  skip: string;
  maxLevel: string;
  addLevel: string;
  pause: string;
  paused: string;
  resume: string;
  upgrades: Record<WeaponId | PassiveId, { name: string; text: string }>;
  /** Dạng tiến hoá của từng vũ khí. */
  evolutions: Record<WeaponId, { name: string; text: string }>;
  weaponStats: Record<WeaponStat, string>;
  camera: string;
  cameraSettings: Record<CameraSettingKey, string>;
  cameraReset: string;
  fog: string;
  joystick: string;
  webglError: string;
}

const vi: Strings = {
  title: 'Phòng thử nhân vật',
  states: {
    IDLE: 'Đứng yên',
    MOVE: 'Di chuyển',
    ATTACK: 'Tấn công',
    BLOCK: 'Đỡ đòn',
    BLOCK_IMPACT: 'Đỡ trúng đòn',
    HIT: 'Trúng đòn',
    CAST_SKILL: 'Tung chiêu',
  },
  presets: { swordCultivator: 'Kiếm Tu', spellCultivator: 'Pháp Tu', phamNhan: 'Phàm Nhân', bachBao: 'Bạch Bào' },
  hp: 'Máu',
  guard: 'Linh lực',
  dash: 'Lướt né',
  dragon: 'Giáng Long Chưởng',
  guardBroken: 'Trận vỡ',
  combo: 'Liên kích',
  progress: 'Tiến trình',
  character: 'Nhân vật',
  mute: 'Tắt tiếng',
  unmute: 'Bật tiếng',
  inspector: 'Kiểm tra animation',
  timeScale: 'Tốc độ thời gian',
  trigger: 'Kích hoạt trạng thái',
  reset: 'Về 1x',
  controls: 'Điều khiển',
  controlList: [
    ['WASD / mũi tên', 'Di chuyển'],
    ['J / chuột trái', 'Tấn công, giữ để chém liên tục'],
    ['K / chuột phải (giữ)', 'Đỡ đòn, đúng lúc thì choáng mạnh'],
    ['Space / L', 'Tung chiêu'],
    ['U', 'Giáng Long Chưởng'],
    ['Shift / I', 'Lướt né (Khinh Công)'],
    ['Esc', 'Tạm dừng'],
    ['H', 'Thử trúng đòn'],
  ],
  language: 'Ngôn ngữ',
  opponents: 'Đối thủ',
  horde: 'Bầy Yêu Ma',
  hordeBurst: 'Thả thêm quái:',
  spriteEffects: 'Hiệu ứng pixelfx (thử)',
  spriteToggle: 'Dùng khi chơi',
  spritePreview: { lightning: 'Sét giáng', groundSlam: 'Dậm đất', darkExplosion: 'Hắc bạo', dragonBlast: 'Long bạo' },
  dummy: 'Hình nộm tập luyện',
  dummyAttacks: 'Hình nộm tấn công',
  wave: 'Đợt',
  enemies: 'Yêu Ma',
  kills: 'Đã diệt',
  level: 'Cấp',
  weaponSlots: 'Vũ khí tự động',
  levelUp: 'Đột phá cảnh giới',
  levelUpHint: 'Chọn một công pháp (phím 1, 2, 3)',
  newUpgrade: 'Mới',
  evolution: 'Tiến hoá',
  evolvesWith: 'Tiến hoá cùng',
  reroll: 'Đổi thẻ (R), còn',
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
    damage: { name: 'Kiếm Ý', text: 'Tăng sát thương của mọi đòn đánh.' },
    moveSpeed: { name: 'Khinh Thân Quyết', text: 'Tăng tốc độ di chuyển.' },
    maxHp: { name: 'Kim Thân', text: 'Tăng máu tối đa và hồi phần vừa tăng.' },
    magnet: { name: 'Tụ Linh Quyết', text: 'Hút Linh Thạch từ xa hơn.' },
    cooldown: { name: 'Tĩnh Tâm Quyết', text: 'Chiêu và vũ khí tự động hồi nhanh hơn.' },
  },
  evolutions: {
    ngu_kiem: { name: 'Vạn Kiếm Quy Tông', text: 'Mười hai phi kiếm toả ra mọi hướng cùng lúc.' },
    kiem_tran: { name: 'Kim Cang Kiếm Vực', text: 'Hai vòng linh kiếm quay ngược chiều nhau.' },
    thanh_lien: { name: 'Vạn Liên Tịnh Thế', text: 'Sen nở liền ba lần, lần sau rộng hơn lần trước.' },
    thien_loi: { name: 'Cửu Thiên Huyền Lôi', text: 'Mỗi tia sét còn nhảy tiếp sang yêu ma ở gần.' },
    phong_luan: { name: 'Phần Thiên Thần Luân', text: 'Năm bánh xe lửa lớn bay ra mọi hướng.' },
  },
  weaponStats: {
    damage: 'Sát thương', cooldown: 'Hồi (giây)', count: 'Số lượng', pierce: 'Xuyên thêm', radius: 'Bán kính',
    rings: 'Số vòng', echoes: 'Nở thêm', chain: 'Sét nhảy thêm',
  },
  camera: 'Camera',
  cameraSettings: {
    distance: 'Khoảng cách',
    pitch: 'Góc nhìn xuống',
    fov: 'Góc mở ống kính',
    lookHeight: 'Độ cao điểm nhìn',
    followSpeed: 'Tốc độ bám theo',
    shake: 'Rung màn hình',
  },
  cameraReset: 'Về mặc định',
  fog: 'Sương mù',
  joystick: 'Cần điều khiển di chuyển',
  webglError: 'Không khởi tạo được WebGL. Hãy bật tăng tốc phần cứng rồi tải lại trang.',
};

const en: Strings = {
  title: 'Character sandbox',
  states: {
    IDLE: 'Idle',
    MOVE: 'Move',
    ATTACK: 'Attack',
    BLOCK: 'Block',
    BLOCK_IMPACT: 'Block impact',
    HIT: 'Hit',
    CAST_SKILL: 'Cast skill',
  },
  presets: { swordCultivator: 'Sword Cultivator', spellCultivator: 'Spell Cultivator', phamNhan: 'Mortal', bachBao: 'White Robe' },
  hp: 'HP',
  guard: 'Spirit',
  dash: 'Dash',
  dragon: 'Dragon Palm',
  guardBroken: 'Guard broken',
  combo: 'Combo',
  progress: 'Progress',
  character: 'Character',
  mute: 'Mute',
  unmute: 'Unmute',
  inspector: 'Animation inspector',
  timeScale: 'Time scale',
  trigger: 'Trigger a state',
  reset: 'Reset to 1x',
  controls: 'Controls',
  controlList: [
    ['WASD / arrows', 'Move'],
    ['J / left click', 'Attack, hold to keep slashing'],
    ['K / right click (hold)', 'Block, time it for a big stun'],
    ['Space / L', 'Cast skill'],
    ['U', 'Dragon Palm'],
    ['Shift / I', 'Dash'],
    ['Esc', 'Pause'],
    ['H', 'Take a test hit'],
  ],
  language: 'Language',
  opponents: 'Opponents',
  horde: 'Demon horde',
  hordeBurst: 'Drop more demons:',
  spriteEffects: 'pixelfx effects (trial)',
  spriteToggle: 'Use in play',
  spritePreview: { lightning: 'Lightning', groundSlam: 'Ground slam', darkExplosion: 'Dark blast', dragonBlast: 'Dragon blast' },
  dummy: 'Training dummy',
  dummyAttacks: 'Dummy attacks',
  wave: 'Wave',
  enemies: 'Demons',
  kills: 'Slain',
  level: 'Level',
  weaponSlots: 'Auto-weapons',
  levelUp: 'Breakthrough',
  levelUpHint: 'Choose a technique (keys 1, 2, 3)',
  newUpgrade: 'New',
  evolution: 'Evolution',
  evolvesWith: 'Evolves with',
  reroll: 'Reroll (R), left:',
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
    damage: { name: 'Sword Intent', text: 'All your attacks deal more damage.' },
    moveSpeed: { name: 'Light Body Art', text: 'You move faster.' },
    maxHp: { name: 'Golden Body', text: 'Raises maximum HP and heals the amount gained.' },
    magnet: { name: 'Spirit Gathering', text: 'Pulls Spirit Stones from farther away.' },
    cooldown: { name: 'Tranquil Mind', text: 'Your skill and auto-weapons recover faster.' },
  },
  evolutions: {
    ngu_kiem: { name: 'Ten Thousand Swords', text: 'Twelve swords fly out in every direction at once.' },
    kiem_tran: { name: 'Vajra Sword Domain', text: 'Two rings of blades spin in opposite directions.' },
    thanh_lien: { name: 'Myriad Lotus Purge', text: 'The lotus blooms three times, wider each time.' },
    thien_loi: { name: 'Ninefold Dark Thunder', text: 'Every bolt also leaps to nearby demons.' },
    phong_luan: { name: 'Sky Burning Wheels', text: 'Five great wheels fly out in every direction.' },
  },
  weaponStats: {
    damage: 'Damage', cooldown: 'Cooldown (s)', count: 'Count', pierce: 'Extra pierce', radius: 'Radius',
    rings: 'Rings', echoes: 'Extra blooms', chain: 'Extra leaps',
  },
  camera: 'Camera',
  cameraSettings: {
    distance: 'Distance',
    pitch: 'Downward angle',
    fov: 'Field of view',
    lookHeight: 'Look-at height',
    followSpeed: 'Follow speed',
    shake: 'Screen shake',
  },
  cameraReset: 'Reset to default',
  fog: 'Fog',
  joystick: 'Movement joystick',
  webglError: 'WebGL could not start. Turn on hardware acceleration and reload the page.',
};

export const DEFAULT_LANG: Lang = 'vi';
export const LOCALES: Readonly<Record<Lang, Strings>> = { vi, en };

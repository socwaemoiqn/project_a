import type { CameraSettingKey } from './cameraConfig';
import type { PresetId, TriggerAction } from './characterConfig';
import type { PassiveId } from './upgrades';
import type { WeaponId } from './weapons';

export type Lang = 'vi' | 'en';

/** Các chỉ số theo cấp của vũ khí tự động, xem `weapons.ts`. */
export type WeaponStat = 'damage' | 'cooldown' | 'count' | 'pierce' | 'radius';

export interface Strings {
  title: string;
  states: Record<TriggerAction, string>;
  presets: Record<PresetId, string>;
  hp: string;
  /** Thanh linh lực của trận hộ thân, và chữ hiện khi trận vỡ. */
  guard: string;
  /** Nhãn của nút lướt. */
  dash: string;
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
  addLevel: string;
  pause: string;
  paused: string;
  resume: string;
  upgrades: Record<WeaponId | PassiveId, { name: string; text: string }>;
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
    ['Shift / I', 'Lướt né (Khinh Công)'],
    ['Esc', 'Tạm dừng'],
    ['H', 'Thử trúng đòn'],
  ],
  language: 'Ngôn ngữ',
  opponents: 'Đối thủ',
  horde: 'Bầy Yêu Ma',
  hordeBurst: 'Thả thêm quái:',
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
  addLevel: 'Lên một cấp',
  pause: 'Tạm dừng',
  paused: 'Đang tạm dừng',
  resume: 'Tiếp tục',
  upgrades: {
    ngu_kiem: { name: 'Ngự Kiếm Thuật', text: 'Phi kiếm tự bay tới yêu ma gần nhất.' },
    kiem_tran: { name: 'Hộ Thân Kiếm Trận', text: 'Linh kiếm xoay quanh thân, chém mọi thứ lại gần.' },
    thanh_lien: { name: 'Thanh Liên Trận', text: 'Sen xanh nở quanh thân theo từng nhịp, đẩy lùi yêu ma.' },
    damage: { name: 'Kiếm Ý', text: 'Tăng sát thương của mọi đòn đánh.' },
    moveSpeed: { name: 'Khinh Thân Quyết', text: 'Tăng tốc độ di chuyển.' },
    maxHp: { name: 'Kim Thân', text: 'Tăng máu tối đa và hồi phần vừa tăng.' },
    magnet: { name: 'Tụ Linh Quyết', text: 'Hút Linh Thạch từ xa hơn.' },
    cooldown: { name: 'Tĩnh Tâm Quyết', text: 'Chiêu và vũ khí tự động hồi nhanh hơn.' },
  },
  weaponStats: {
    damage: 'Sát thương', cooldown: 'Hồi (giây)', count: 'Số kiếm', pierce: 'Xuyên thêm', radius: 'Bán kính',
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
    ['Shift / I', 'Dash'],
    ['Esc', 'Pause'],
    ['H', 'Take a test hit'],
  ],
  language: 'Language',
  opponents: 'Opponents',
  horde: 'Demon horde',
  hordeBurst: 'Drop more demons:',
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
  addLevel: 'Gain a level',
  pause: 'Pause',
  paused: 'Paused',
  resume: 'Resume',
  upgrades: {
    ngu_kiem: { name: 'Flying Swords', text: 'Spirit swords fly at the nearest demon.' },
    kiem_tran: { name: 'Guardian Sword Array', text: 'Spirit blades circle you and cut anything close.' },
    thanh_lien: { name: 'Azure Lotus Array', text: 'A jade lotus blooms around you in pulses, pushing demons back.' },
    damage: { name: 'Sword Intent', text: 'All your attacks deal more damage.' },
    moveSpeed: { name: 'Light Body Art', text: 'You move faster.' },
    maxHp: { name: 'Golden Body', text: 'Raises maximum HP and heals the amount gained.' },
    magnet: { name: 'Spirit Gathering', text: 'Pulls Spirit Stones from farther away.' },
    cooldown: { name: 'Tranquil Mind', text: 'Your skill and auto-weapons recover faster.' },
  },
  weaponStats: { damage: 'Damage', cooldown: 'Cooldown (s)', count: 'Swords', pierce: 'Extra pierce', radius: 'Radius' },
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

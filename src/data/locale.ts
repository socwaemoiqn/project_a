import type { CameraSettingKey } from './cameraConfig';
import type { PresetId, TriggerAction } from './characterConfig';

export type Lang = 'vi' | 'en';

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
  camera: string;
  cameraSettings: Record<CameraSettingKey, string>;
  cameraReset: string;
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
    ['J / chuột trái', 'Tấn công'],
    ['K / chuột phải (giữ)', 'Đỡ đòn, đúng lúc thì choáng mạnh'],
    ['Space / L', 'Tung chiêu'],
    ['Shift / I', 'Lướt né (Khinh Công)'],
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
    ['J / left click', 'Attack'],
    ['K / right click (hold)', 'Block, time it for a big stun'],
    ['Space / L', 'Cast skill'],
    ['Shift / I', 'Dash'],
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
  joystick: 'Movement joystick',
  webglError: 'WebGL could not start. Turn on hardware acceleration and reload the page.',
};

export const DEFAULT_LANG: Lang = 'vi';
export const LOCALES: Readonly<Record<Lang, Strings>> = { vi, en };

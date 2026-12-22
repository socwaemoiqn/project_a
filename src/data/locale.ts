import type { CameraSettingKey } from './cameraConfig';
import type { PresetId, TriggerAction } from './characterConfig';

export type Lang = 'vi' | 'en';

export interface Strings {
  title: string;
  states: Record<TriggerAction, string>;
  presets: Record<PresetId, string>;
  hp: string;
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
  dummyAttacks: string;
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
    ['K / chuột phải (giữ)', 'Đỡ đòn'],
    ['Space / L', 'Tung chiêu'],
    ['H', 'Thử trúng đòn'],
  ],
  language: 'Ngôn ngữ',
  dummyAttacks: 'Hình nộm tấn công',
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
    ['K / right click (hold)', 'Block'],
    ['Space / L', 'Cast skill'],
    ['H', 'Take a test hit'],
  ],
  language: 'Language',
  dummyAttacks: 'Dummy attacks',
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

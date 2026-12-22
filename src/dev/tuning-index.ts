export interface TuningEntry {
  group: string;
  /** Viết theo cách người chỉnh game nghĩ, không theo tên hằng số. */
  goal: string;
  file: string;
  /** Tên hằng số, có thể đi sâu bằng dấu chấm. Xem `findSymbol` để biết các dạng được hỗ trợ. */
  symbols: readonly string[];
  note?: string;
}

const CONFIG = 'src/data/characterConfig.ts';
const CAMERA = 'src/data/cameraConfig.ts';
const LOCALE = 'src/data/locale.ts';
const ANIMATOR = 'src/engine/character/CharacterAnimator.ts';
const CONTROLLER = 'src/engine/character/CharacterController.ts';
const PARTS = 'src/engine/character/CharacterPartsFactory.ts';
const SHEET_RIG = 'src/engine/character/SpriteSheetRig.ts';
const RIG = 'src/engine/character/ModularCharacterRig.ts';
const AUDIO = 'src/engine/core/AudioSFX.ts';
const INPUT = 'src/engine/core/InputManager.ts';
const ENGINE = 'src/engine/sandbox/SandboxEngine.ts';
const ARENA = 'src/engine/sandbox/ArenaBuilder.ts';
const DUMMY = 'src/engine/sandbox/TrainingDummy.ts';
const VFX = 'src/engine/sandbox/VFXManager.ts';
const NUMBERS = 'src/engine/sandbox/DamageNumbers.ts';
const JOYSTICK = 'src/components/VirtualJoystick.tsx';
const STYLES = 'src/styles/global.css';

/** Cùng một chỉ số của mọi preset, để so sánh cạnh nhau. */
const perPreset = (path: string): string[] => [
  `CHARACTER_PRESETS.swordCultivator.${path}`,
  `CHARACTER_PRESETS.spellCultivator.${path}`,
  `CHARACTER_PRESETS.phamNhan.${path}`,
  `CHARACTER_PRESETS.bachBao.${path}`,
];

/** Chỉ mục "muốn chỉnh X thì sửa ở đâu", hiện ở trang `#/dev`. Cập nhật theo skill `dev-docs-sync`. */
export const TUNING: readonly TuningEntry[] = [
  { group: 'Nhân vật', goal: 'Máu tối đa', file: CONFIG, symbols: perPreset('maxHp') },
  { group: 'Nhân vật', goal: 'Tốc độ di chuyển', file: CONFIG, symbols: perPreset('moveSpeed'), note: 'Đơn vị world mỗi giây.' },
  {
    group: 'Nhân vật', goal: 'Đi chậm lại bao nhiêu khi đang đánh', file: CONFIG, symbols: perPreset('attackMoveFactor'),
    note: 'Hệ số nhân với tốc độ di chuyển. 0 là đứng yên.',
  },
  {
    group: 'Nhân vật', goal: 'Đi chậm lại bao nhiêu khi đang đỡ', file: CONFIG, symbols: perPreset('blockMoveFactor'),
    note: 'Hệ số nhân với tốc độ di chuyển. 0 là đứng yên.',
  },
  {
    group: 'Nhân vật', goal: 'Đỡ đòn giảm bao nhiêu sát thương', file: CONFIG, symbols: perPreset('blockReduction'),
    note: 'Tỉ lệ 0..1. 1 là chặn hết.',
  },
  {
    group: 'Nhân vật', goal: 'Bất tử bao lâu sau khi trúng đòn', file: CONFIG, symbols: perPreset('iFrames'),
    note: 'Giây, tính cả animation trúng đòn. Đòn đỡ được không cho bất tử.',
  },
  { group: 'Nhân vật', goal: 'Bán kính va chạm', file: CONFIG, symbols: perPreset('radius') },
  { group: 'Nhân vật', goal: 'Màu trận bát quái khi đỡ', file: CONFIG, symbols: perPreset('guardColor'), note: 'Cũng là màu linh quang của khiên khi không đỡ.' },
  { group: 'Nhân vật', goal: 'Bị đẩy lùi dừng nhanh hay chậm', file: CONTROLLER, symbols: ['KNOCKBACK_DAMPING'], note: 'Lớn hơn thì dừng nhanh hơn.' },
  {
    group: 'Nhân vật', goal: 'Nghiêng cần bao nhiêu thì đổi hướng mặt', file: CONTROLLER, symbols: ['FACING_DEADZONE', 'AIM_DEADZONE'],
    note: 'Theo input ngang 0..1. AIM_DEADZONE chỉ dùng đúng lúc ra đòn hoặc tung chiêu.',
  },
  { group: 'Nhân vật', goal: 'Cỡ của mọi nhân vật và hình nộm', file: PARTS, symbols: ['PIXEL'], note: 'Tầm đánh và bán kính va chạm không tự đổi theo.' },

  { group: 'Vũ khí và chiêu', goal: 'Sát thương đòn thường', file: CONFIG, symbols: perPreset('weapon.damage') },
  { group: 'Vũ khí và chiêu', goal: 'Tầm đánh', file: CONFIG, symbols: perPreset('weapon.reach'), note: 'Đo từ tâm nhân vật. Kiếm khí tự to theo.' },
  {
    group: 'Vũ khí và chiêu', goal: 'Góc đánh rộng hay hẹp', file: CONFIG, symbols: perPreset('weapon.halfArc'),
    note: 'Nửa góc, tính bằng radian. Khoảng 3.14 là đánh trúng cả phía sau.',
  },
  { group: 'Vũ khí và chiêu', goal: 'Màu kiếm khí', file: CONFIG, symbols: perPreset('weapon.slashColor') },
  { group: 'Vũ khí và chiêu', goal: 'Sát thương chiêu', file: CONFIG, symbols: perPreset('weapon.skill.damage') },
  { group: 'Vũ khí và chiêu', goal: 'Bán kính chiêu', file: CONFIG, symbols: perPreset('weapon.skill.radius') },
  { group: 'Vũ khí và chiêu', goal: 'Màu chiêu', file: CONFIG, symbols: perPreset('weapon.skill.color'), note: 'Hiệu ứng cộng sáng lên sàn xanh nên màu vàng phải chọn ngả cam.' },

  {
    group: 'Nhịp chiến đấu', goal: 'Đòn thường nhanh hay chậm, trúng lúc nào', file: CONFIG,
    symbols: ['ANIMATION_TIMING.attack.duration', 'ANIMATION_TIMING.attack.hitFrame'],
    note: 'duration là giây. hitFrame là tỉ lệ 0..1 của duration. Dùng chung cho mọi nhân vật.',
  },
  {
    group: 'Nhịp chiến đấu', goal: 'Chiêu niệm bao lâu, nổ lúc nào', file: CONFIG,
    symbols: ['ANIMATION_TIMING.cast.duration', 'ANIMATION_TIMING.cast.channelEnd', 'ANIMATION_TIMING.cast.releaseFrame'],
    note: 'releaseFrame phải lớn hơn channelEnd và nhỏ hơn 0.8, vì clip chiêu còn một keyframe ở 0.8.',
  },
  { group: 'Nhịp chiến đấu', goal: 'Choáng bao lâu khi trúng đòn', file: CONFIG, symbols: ['ANIMATION_TIMING.hit.duration'] },
  { group: 'Nhịp chiến đấu', goal: 'Khựng bao lâu khi đỡ trúng đòn', file: CONFIG, symbols: ['ANIMATION_TIMING.blockImpact.duration'] },
  { group: 'Nhịp chiến đấu', goal: 'Combo giữ được bao lâu', file: CONFIG, symbols: ['ANIMATION_TIMING.comboWindow'] },
  { group: 'Nhịp chiến đấu', goal: 'Bấm sớm vẫn được tính', file: CONFIG, symbols: ['ANIMATION_TIMING.inputBuffer'] },
  { group: 'Nhịp chiến đấu', goal: 'Trạng thái nào ngắt được trạng thái nào', file: CONFIG, symbols: ['STATE_PRIORITY'] },

  { group: 'Hình nộm', goal: 'Máu hình nộm', file: CONFIG, symbols: ['TRAINING_DUMMY.maxHp'] },
  { group: 'Hình nộm', goal: 'Đánh thường xuyên đến mức nào', file: CONFIG, symbols: ['TRAINING_DUMMY.interval'] },
  { group: 'Hình nộm', goal: 'Cảnh báo trước đòn bao lâu', file: CONFIG, symbols: ['TRAINING_DUMMY.telegraph'], note: 'Phải nhỏ hơn interval.' },
  { group: 'Hình nộm', goal: 'Đòn chém khi đứng gần', file: CONFIG, symbols: ['TRAINING_DUMMY.slash'] },
  { group: 'Hình nộm', goal: 'Đạn khi đứng xa', file: CONFIG, symbols: ['TRAINING_DUMMY.projectile'] },
  { group: 'Hình nộm', goal: 'Bao lâu thì đứng dậy, bao lâu thì về chỗ cũ', file: CONFIG, symbols: ['TRAINING_DUMMY.respawnDelay', 'TRAINING_DUMMY.returnDelay'] },
  { group: 'Hình nộm', goal: 'Chỗ đứng ban đầu', file: ENGINE, symbols: ['DUMMY_SPAWN'] },
  { group: 'Hình nộm', goal: 'Màu cảnh báo và màu đòn', file: DUMMY, symbols: ['WARNING_COLOR', 'STRIKE_COLOR'] },

  {
    group: 'Camera và cảm giác va chạm', goal: 'Góc nhìn, khoảng cách và độ bám của camera', file: CAMERA,
    symbols: ['CAMERA_RANGES', 'DEFAULT_CAMERA'],
    note: 'Sửa trường default trong CAMERA_RANGES; DEFAULT_CAMERA tự lấy theo. Thử trước bằng panel Camera trong game.',
  },
  {
    group: 'Camera và cảm giác va chạm', goal: 'Khựng hình khi đánh trúng', file: ENGINE,
    symbols: ['HIT_STOP_SCALE', 'SandboxEngine.onAttack', 'SandboxEngine.onSkill', 'SandboxEngine.onPlayerHit'],
    note: 'Thời gian khựng là các dòng gán hitStop trong ba hàm này.',
  },
  {
    group: 'Camera và cảm giác va chạm', goal: 'Rung màn hình', file: ENGINE,
    symbols: ['SandboxEngine.shake', 'SandboxEngine.updateCamera'],
    note: 'Mức rung của từng đòn là số truyền vào shake. Biên độ và tốc độ tắt nằm trong updateCamera. Hệ số chung là shake trong CAMERA_RANGES.',
  },
  { group: 'Camera và cảm giác va chạm', goal: 'Nhân vật nháy sáng khi trúng đòn', file: CONFIG, symbols: ['ANIMATION_TIMING.hitFlash'] },
  { group: 'Camera và cảm giác va chạm', goal: 'Ánh sáng, sương mù và bóng đổ', file: ENGINE, symbols: ['FOG_COLOR', 'FOG_RANGE', 'SandboxEngine.buildScene'] },

  { group: 'Animation', goal: 'Dáng đòn chém, chiêu và trúng đòn', file: ANIMATOR, symbols: ['CLIPS.slashDown', 'CLIPS.slashUp', 'CLIPS.cast', 'CLIPS.hit'] },
  { group: 'Animation', goal: 'Dáng đỡ đòn', file: ANIMATOR, symbols: ['BLOCK_POSE'] },
  { group: 'Animation', goal: 'Dáng đứng yên và chạy', file: ANIMATOR, symbols: ['CharacterAnimator.sampleIdle', 'CharacterAnimator.sampleMove'] },
  { group: 'Animation', goal: 'Tư thế nghỉ', file: RIG, symbols: ['REST_POSE'], note: 'Là gốc của mọi tư thế khác, sửa ở đây là đổi tất cả.' },
  { group: 'Animation', goal: 'Nhún mạnh hay nhẹ khi quay mặt', file: RIG, symbols: ['TURN_POP'] },
  { group: 'Animation', goal: 'Chuyển động tác mượt hay gắt', file: ANIMATOR, symbols: ['BLEND_TIME'] },

  {
    group: 'Animation', goal: 'Sprite sheet nghiêng và nhún theo động tác', file: SHEET_RIG, symbols: ['TORSO_LEAN'],
    note: 'Phần còn lại lấy thẳng từ tư thế của búp bê giấy: hips, lean, scale.',
  },
  { group: 'Animation', goal: 'Sprite sheet rung khi đỡ trúng đòn', file: ANIMATOR, symbols: ['SHEET_BLOCK_SHAKE'] },

  { group: 'Hình vẽ và hiệu ứng', goal: 'Hình vẽ nhân vật', file: PARTS, symbols: ['SWORD_CULTIVATOR', 'SPELL_CULTIVATOR', 'PHAM_NHAN'], note: 'PHAM_NHAN chỉ là hình dự phòng khi thiếu sprite sheet.' },
  {
    group: 'Hình vẽ và hiệu ứng', goal: 'Ảnh và cỡ của nhân vật dùng sprite sheet', file: CONFIG,
    symbols: ['CHARACTER_PRESETS.phamNhan.spriteSheet', 'CHARACTER_PRESETS.bachBao.spriteSheet'],
    note: 'scale là chiều cao cả ô, gồm phần trống. Vị trí bàn chân tự đo từ ảnh khi tải.',
  },
  {
    group: 'Hình vẽ và hiệu ứng', goal: 'Trạng thái nào dùng frame nào khi thiếu spritesheet.json', file: CONFIG,
    symbols: ['DEFAULT_SPRITE_SHEET'], note: 'Bình thường thứ tự frame và fps nằm trong spritesheet.json cạnh ảnh.',
  },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Sprite sheet nháy sáng mạnh hay nhẹ khi trúng đòn', file: RIG, symbols: ['SHEET_FLASH'], note: '0..1. Búp bê giấy luôn nháy hết mức.' },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Màu y phục, tóc và dải lụa', file: PARTS, symbols: ['JADE_ROBE', 'VIOLET_ROBE', 'HEMP_ROBE'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Dải buộc tóc bay mạnh hay nhẹ', file: RIG, symbols: ['SILK'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Khiên phát sáng mạnh hay nhẹ khi không đỡ', file: RIG, symbols: ['SHIELD_GLOW'] },
  {
    group: 'Hình vẽ và hiệu ứng', goal: 'Kiếm khí bay xa và lâu bao nhiêu', file: VFX, symbols: ['SLASH_TRAVEL', 'SLASH_TIME'],
    note: 'Chỉ là hình ảnh, tầm đánh thật là weapon.reach.',
  },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Sương khinh công', file: VFX, symbols: ['VFXManager.mistPuff', 'VFXManager.mistRing', 'MIST_COLOR'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Lớp nào che lớp nào', file: PARTS, symbols: ['PART_Z'], note: 'Mỗi bộ phận phải có một giá trị riêng.' },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Hiệu ứng tung chiêu', file: VFX, symbols: ['VFXManager.skillRelease'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Hiệu ứng trúng đòn', file: VFX, symbols: ['VFXManager.impact', 'VFXManager.sparkBurst'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Số sát thương hiện bao lâu', file: NUMBERS, symbols: ['LIFETIME'] },

  { group: 'Âm thanh', goal: 'Âm của từng hiệu ứng', file: AUDIO, symbols: ['AudioSFX.play'] },
  { group: 'Âm thanh', goal: 'Tiếng ngân khi niệm chiêu', file: AUDIO, symbols: ['AudioSFX.startChannel'] },
  {
    group: 'Âm thanh', goal: 'Âm lượng chung', file: AUDIO, symbols: ['AudioSFX.unlock', 'AudioSFX.setMuted'],
    note: 'Cùng một con số nằm ở cả hai hàm, phải sửa cả hai.',
  },

  { group: 'Đấu trường', goal: 'Kích thước sân', file: ARENA, symbols: ['ARENA_HALF_SIZE'], note: 'Tăng nhiều thì tăng cả khung bóng đổ và sương mù trong buildScene.' },
  { group: 'Đấu trường', goal: 'Vị trí và cỡ các cột', file: ARENA, symbols: ['PILLARS'] },
  { group: 'Đấu trường', goal: 'Màu rêu và nét khắc đá', file: ARENA, symbols: ['MOSS', 'CARVE_DARK', 'CARVE_LIGHT'] },
  { group: 'Đấu trường', goal: 'Cỡ trận đồ giữa sân', file: ARENA, symbols: ['MEDALLION_RADIUS'], note: 'Chỉ để trang trí.' },

  { group: 'Điều khiển và giao diện', goal: 'Đổi phím', file: INPUT, symbols: ['MOVE_KEYS', 'PRESS_KEYS', 'BLOCK_KEY'], note: 'Sửa cả controlList trong locale.ts.' },
  { group: 'Điều khiển và giao diện', goal: 'Độ nhạy cần điều khiển cảm ứng', file: JOYSTICK, symbols: ['TRAVEL', 'DEAD_ZONE'] },
  { group: 'Điều khiển và giao diện', goal: 'Câu chữ trong game', file: LOCALE, symbols: ['vi', 'en', 'LOCALES'] },
  { group: 'Điều khiển và giao diện', goal: 'Ngôn ngữ mặc định', file: LOCALE, symbols: ['DEFAULT_LANG'] },
  { group: 'Điều khiển và giao diện', goal: 'Màu giao diện', file: STYLES, symbols: ['--accent', '--panel', '--line', '--text', '--muted'] },

  { group: 'Công cụ thử nghiệm', goal: 'Đòn thử của phím H', file: CONFIG, symbols: ['DEBUG_HIT'] },
  { group: 'Công cụ thử nghiệm', goal: 'Khoảng chỉnh tốc độ thời gian', file: CONFIG, symbols: ['TIME_SCALE'] },
];

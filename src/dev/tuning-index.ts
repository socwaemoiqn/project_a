/**
 * @file Bảng tra "muốn chỉnh gì thì sửa ở đâu" cho trang dev #/dev, mỗi mục trỏ tới một hằng số hoặc trường dữ liệu.
 * `npm run check:docs` kiểm tra mọi mục còn trỏ đúng chỗ không.
 */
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
const ENEMY_DATA = 'src/data/enemies.ts';
const CHAMPION_NUMBERS = 'src/data/champions.json';
const CHEST_DATA = 'src/data/chests.ts';
const BOON_DATA = 'src/data/boons.ts';
const TRIBULATION_DATA = 'src/data/tribulation.ts';
const DUEL_DATA = 'src/data/tamMa.ts';
const ENEMY_NUMBERS = 'src/data/enemies.json';
const DIFFICULTY = 'src/data/difficulty.ts';
const STAGE_DATA = 'src/data/stages.ts';
const ARENA_DATA = 'src/data/arenas.ts';
const SKILL_DATA = 'src/data/skills.ts';
const SKILL_NUMBERS = 'src/data/skills.json';
const UPGRADE_DATA = 'src/data/upgrades.ts';
const ITEM_DATA = 'src/data/items.ts';
const SWORD = 'src/data/swordStrike.ts';
const SPELL_DATA = 'src/data/spells.ts';
const FIST = 'src/data/unyieldingFist.ts';
const DRAGON = 'src/data/dragonPalm.ts';
const SKIN_Q_DATA = 'src/data/skinSkills.ts';
const SERPENT = 'src/data/serpentDragon.ts';
const BAGUA = 'src/data/baguaStrike.ts';
const FREEZE = 'src/data/freezeSpell.ts';
const RAIN = 'src/data/rainSpell.ts';
const SPRITE_FX = 'src/data/spriteEffects.ts';
const MENU_BG = 'src/data/menuBackgrounds.ts';
const STORY_DATA = 'src/data/story.ts';
const MUSIC_DATA = 'src/data/music.ts';
const SURFACE_DATA = 'src/data/surfaces.ts';
const GRAPHICS_DATA = 'src/data/graphics.ts';
const SETTINGS = 'src/data/settings.ts';
const LOCALE = 'src/data/locale.ts';
const ANIMATOR = 'src/engine/character/CharacterAnimator.ts';
const CONTROLLER = 'src/engine/character/CharacterController.ts';
const PARTS = 'src/engine/character/CharacterPartsFactory.ts';
const SHEET_RIG = 'src/engine/character/SpriteSheetRig.ts';
const RIG = 'src/engine/character/ModularCharacterRig.ts';
const AUDIO = 'src/engine/core/AudioSFX.ts';
const INPUT = 'src/engine/core/InputManager.ts';
const GAMEPAD = 'src/data/gamepad.ts';
const ENEMY = 'src/engine/entities/Enemy.ts';
const ENEMY_ART = 'src/engine/entities/enemyArt.ts';
const SPAWN = 'src/engine/systems/SpawnSystem.ts';
const ENGINE = 'src/engine/sandbox/SandboxEngine.ts';
const ACTIONS = 'src/engine/sandbox/PlayerActions.ts';
const CAMERA_RIG = 'src/engine/sandbox/CameraRig.ts';
const STATS = 'src/data/stats.ts';
const ARENA = 'src/engine/sandbox/ArenaBuilder.ts';
const BUILDER_NOTE = 'Trường buildings. Đây là va chạm. Hình nằm ở scripts/blender/buildings.py (rừng là forest.py), phải sửa kèm rồi xuất lại.';
const ARENA_MODEL = 'src/engine/sandbox/arenaModel.ts';
const DUMMY = 'src/engine/sandbox/TrainingDummy.ts';
const VFX = 'src/engine/sandbox/VFXManager.ts';
const MIASMA_FILE = 'src/engine/sandbox/MiasmaBurst.ts';
const SPRAY_FILE = 'src/engine/sandbox/HitSpray.ts';
const NUMBERS = 'src/engine/sandbox/DamageNumbers.ts';
const JOYSTICK = 'src/components/VirtualJoystick.tsx';
const STYLES = 'src/styles/global.css';

/** Cùng một chỉ số của mọi preset, để so sánh cạnh nhau. */
const perPreset = (path: string): string[] => [
  `CHARACTER_PRESETS.phamNhan.${path}`,
  `CHARACTER_PRESETS.bachBao.${path}`,
  `CHARACTER_PRESETS.hacBao.${path}`,
];

/** Cùng một chỉ số của mọi loại quái trong bầy. Boss có nhóm riêng. */
const perEnemy = (path: string): string[] => [`enemies.am_hon.${path}`, `enemies.yeu_lang.${path}`, `enemies.thach_ma.${path}`];

/** Chỉ mục \"muốn chỉnh X thì sửa ở đâu", hiện ở trang `#/dev`. Cập nhật theo skill `dev-docs-sync`. */
export const TUNING: readonly TuningEntry[] = [
  { group: 'Điều khiển và giao diện', goal: 'Bảng xếp hạng hiện bao nhiêu người, phím mở ở thôn', file: 'src/data/leaderboard.ts', symbols: ['LEADERBOARD', 'LEADERBOARD_IDS'] },
  { group: 'Nhân vật', goal: 'Skin: khoá hay mở, nội tại, cộng sát thương theo hệ', file: 'src/data/skins.ts', symbols: ['SKINS', 'SKIN_IDS', 'isSkinOpen'], note: 'Đổi số xong chỉ đo cân bằng khi người dùng xác nhận.' },
  { group: 'Nhân vật', goal: 'Máu tối đa', file: CONFIG, symbols: perPreset('maxHp') },
  { group: 'Nhân vật', goal: 'Những nhân vật chọn được, và thứ tự trong bảng Nhân vật', file: CONFIG, symbols: ['DEFAULT_PRESET', 'PRESET_IDS', 'CHARACTER_PRESETS'], note: 'Skin nào khoá thì xem SKINS. PRESET_IDS tự lấy theo CHARACTER_PRESETS.' },
  { group: 'Nhân vật', goal: 'Máu tự hồi mỗi giây', file: CONFIG, symbols: ['HP_REGEN'], note: 'Tu vi regen trong PASSIVES nhân thêm vào số này.' },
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
  { group: 'Nhân vật', goal: 'Vòng sáng dưới chân: kiểu nào, to bao nhiêu, sáng hay mờ', file: 'src/data/footRings.ts', symbols: ['PRESET_FOOT_RINGS', 'NPC_FOOT_RINGS', 'FOOT_RING_STYLES', 'FIVE_ELEMENTS_RING'], note: 'Mỗi skin một kiểu và màu vòng riêng.' },
  { group: 'Nhân vật', goal: 'Bị đẩy lùi dừng nhanh hay chậm', file: CONTROLLER, symbols: ['KNOCKBACK_DAMPING'], note: 'Lớn hơn thì dừng nhanh hơn.' },
  {
    group: 'Nhân vật', goal: 'Nghiêng cần bao nhiêu thì đổi hướng mặt', file: CONTROLLER, symbols: ['FACING_DEADZONE', 'AIM_DEADZONE'],
    note: 'Theo input ngang 0..1. AIM_DEADZONE chỉ dùng đúng lúc ra đòn hoặc tung chiêu.',
  },
  { group: 'Nhân vật', goal: 'Cỡ của mọi nhân vật và hình nộm', file: PARTS, symbols: ['PIXEL'], note: 'Tầm đánh và bán kính va chạm không tự đổi theo.' },

  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Sát thương đòn thường', file: CONFIG, symbols: perPreset('weapon.damage') },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Tầm đánh', file: CONFIG, symbols: perPreset('weapon.reach'), note: 'Đo từ tâm nhân vật. Kiếm khí tự to theo.' },
  {
    group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Góc đánh rộng hay hẹp', file: CONFIG, symbols: perPreset('weapon.halfArc'),
    note: 'Nửa góc, tính bằng radian. Khoảng 3.14 là đánh trúng cả phía sau.',
  },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Màu kiếm khí', file: CONFIG, symbols: perPreset('weapon.slashColor') },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Bất Khuất Quyền: sát thương lúc đầy máu', file: CONFIG, symbols: perPreset('weapon.slam.damage') },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Bất Khuất Quyền: bán kính', file: CONFIG, symbols: perPreset('weapon.slam.radius') },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Bất Khuất Quyền: hồi bao lâu', file: CONFIG, symbols: perPreset('weapon.slam.cooldown'), note: 'Giây, tính từ lúc chiêu nổ. Phải lớn hơn 0.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Bất Khuất Quyền: mạnh thêm bao nhiêu khi máu thấp, mức trần', file: FIST, symbols: ['UNYIELDING_FIST'], note: 'Đổi xong thì chạy máy chơi thử của skill balance-game, vì chiêu này có từ đầu ván.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Nhất Kiếm Trảm: quãng bay, bề rộng, sát thương, hồi chiêu', file: SWORD, symbols: ['SWORD_STRIKE'], note: 'Dùng chung cho mọi skin. Đổi xong thì chạy máy chơi thử của skill balance-game.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Hoả Xà, Băng Trùy, Thanh Đằng, Trấn Sơn Ấn, Cửu U Trấn Hồn: sát thương, số nhịp, tầm, giữ chân, kéo quái, che chở, hồi chiêu', file: SPELL_DATA, symbols: ['SPELLS', 'SPELL_IDS'], note: 'damage là của một nhịp. Đổi xong thì chạy máy chơi thử của skill balance-game.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Chiêu ngắm vào một chỗ: không dùng chuột thì đánh cách người bao xa, cách mép sân bao nhiêu', file: SPELL_DATA, symbols: ['SPOT_FORWARD', 'SPOT_MARGIN'] },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Giữ chân: hạng quái nào bị giữ, nghỉ bao lâu mới giữ lại được', file: 'src/data/afflictions.ts', symbols: ['ROOT'] },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Cửu U Trấn Hồn kéo được hạng quái nào, và độc của Thanh Đằng Thuật mạnh gấp mấy', file: 'src/data/afflictions.ts', symbols: ['PULL_RANKS', 'POISON_POWER'] },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Giáng Long Chưởng: số vòng xoay, tầm bay, sát thương, hồi chiêu', file: DRAGON, symbols: ['DRAGON_PALM', 'DRAGON_TURNS'], note: 'orbit.turns là số vòng rồng bay quanh nhân vật. Dùng chung cho mọi nhân vật. Đổi xong thì chạy máy chơi thử của skill balance-game.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Bát Hoang Lục Hợp: cỡ trận, nhịp dịch chuyển, sát thương, hồi chiêu', file: BAGUA, symbols: ['BAGUA_STRIKE'], note: 'Dùng chung cho mọi nhân vật. Đổi xong thì chạy máy chơi thử của skill balance-game.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Định Thân Thuật: tốc độ lan, đứng yên bao lâu, mất bao nhiêu máu, hồi chiêu', file: FREEZE, symbols: ['FREEZE_SPELL'], note: 'effects chia theo hạng quái. Đổi xong thì chạy máy chơi thử của skill balance-game.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Hoán Vũ: mưa bao lâu, nhanh chậm, thêm sát thương, hồi chiêu', file: RAIN, symbols: ['RAIN_SPELL'], note: 'Hồi chiêu tính từ lúc mưa tạnh.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Ô chiêu E và R mở ở cấp mấy, hai chiêu mặc định', file: SKILL_DATA, symbols: ['SPECIAL_SLOT_LEVELS', 'DEFAULT_LOADOUT', 'SLOTTED_SPECIAL_IDS', 'SPECIAL_SKILL_IDS'], note: 'Cấp tính theo ô, dù đặt chiêu nào.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Chiêu E, R mạnh thêm bao nhiêu mỗi cấp trong trận', file: SKILL_DATA, symbols: ['SPECIAL_LEVEL_DAMAGE'], note: 'Tính từ cấp 2, gồm cả cháy và độc do chiêu gây ra.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Ở ải Luyện tập, E và R mở ở cấp mấy', file: SKILL_DATA, symbols: ['PRACTICE_SLOT_LEVELS'] },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Bất Khuất Quyền: màu theo skin', file: CONFIG, symbols: perPreset('weapon.slam.color'), note: 'Hiệu ứng cộng sáng lên sàn xanh nên màu vàng phải chọn ngả cam.' },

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
  {
    group: 'Nhịp chiến đấu', goal: 'Đỡ được bao lâu thì vỡ trận', file: CONFIG,
    symbols: ['GUARD.max', 'GUARD.holdCost', 'GUARD.hitCost', 'GUARD.hitCostPerDamage'],
  },
  { group: 'Nhịp chiến đấu', goal: 'Lướt né xa, nhanh, hồi bao lâu', file: CONFIG, symbols: ['DASH.distance', 'DASH.duration', 'DASH.invulnerable', 'DASH.cooldown'] },
  { group: 'Nhịp chiến đấu', goal: 'Lướt tốn bao nhiêu linh lực, giữ phím thì xa thêm bao nhiêu', file: CONFIG, symbols: ['DASH.cost', 'DASH.stretch', 'DASH.stretchCost'], note: 'Tổng linh lực là GUARD.max. stretch là phần của DASH.distance.' },
  { group: 'Nhịp chiến đấu', goal: 'Máu thấp đến đâu thì hiện viền đỏ', file: CONFIG, symbols: ['LOW_HP_RATIO'] },
  { group: 'Nhịp chiến đấu', goal: 'Linh lực hồi nhanh hay chậm', file: CONFIG, symbols: ['GUARD.regen', 'GUARD.regenDelay', 'GUARD.recoverAt'] },
  { group: 'Nhịp chiến đấu', goal: 'Vòng vàng báo nhịp đỡ to hay nhỏ, thu nhanh hay chậm', file: 'src/engine/sandbox/VFXManager.ts', symbols: ['CUE_RADIUS', 'CUE_SPEED'], note: 'Đòn không né được của boss: choáng bao lâu, mất bao nhiêu máu ở guardCrush trong enemies.json.' },
  { group: 'Nhịp chiến đấu', goal: 'Đỡ hoàn hảo dễ hay khó', file: CONFIG, symbols: ['GUARD.perfectWindow', 'GUARD.perfectRearm'], note: 'Giây. perfectWindow lớn hơn thì dễ hơn.' },
  { group: 'Nhịp chiến đấu', goal: 'Choáng bao lâu khi trúng đòn', file: CONFIG, symbols: ['ANIMATION_TIMING.hit.duration'] },
  { group: 'Nhịp chiến đấu', goal: 'Khựng bao lâu khi đỡ trúng đòn', file: CONFIG, symbols: ['ANIMATION_TIMING.blockImpact.duration'] },
  { group: 'Nhịp chiến đấu', goal: 'Combo giữ được bao lâu', file: CONFIG, symbols: ['ANIMATION_TIMING.comboWindow'] },
  { group: 'Nhịp chiến đấu', goal: 'Bấm sớm vẫn được tính', file: CONFIG, symbols: ['ANIMATION_TIMING.inputBuffer'] },
  { group: 'Nhịp chiến đấu', goal: 'Trạng thái nào ngắt được trạng thái nào', file: CONFIG, symbols: ['STATE_PRIORITY'] },

  { group: 'Bầy quái', goal: 'Máu của quái', file: ENEMY_NUMBERS, symbols: perEnemy('maxHp') },
  { group: 'Bầy quái', goal: 'Quái chạy nhanh hay chậm', file: ENEMY_NUMBERS, symbols: perEnemy('moveSpeed'), note: 'Đơn vị world mỗi giây. Nhanh hơn người chơi thì không chạy thoát được.' },
  { group: 'Bầy quái', goal: 'Quái chạm vào mất bao nhiêu máu', file: ENEMY_NUMBERS, symbols: perEnemy('contactDamage') },
  { group: 'Bầy quái', goal: 'Quái bị đẩy lùi nhiều hay ít', file: ENEMY_NUMBERS, symbols: perEnemy('knockbackResistance'), note: '0 là bị đẩy hết mức, 1 là đứng yên.' },
  { group: 'Bầy quái', goal: 'Cỡ va chạm của quái', file: ENEMY_NUMBERS, symbols: perEnemy('radius'), note: 'Lớn hơn thì bầy giãn rộng hơn. Hình vẽ không tự to theo.' },
  { group: 'Bầy quái', goal: 'Thanh máu trên đầu quái hiện bao lâu, to bao nhiêu', file: ENEMY_DATA, symbols: ['ENEMY_HEALTH_BAR'], note: 'Boss dùng thanh lớn trên HUD.' },
  { group: 'Độ khó', goal: 'Quái trâu và đau hơn nhanh hay chậm', file: DIFFICULTY, symbols: ['POWER_CURVE', 'RANK_GROWTH'], note: 'Đổi xong thì chạy máy chơi thử của skill balance-game.' },
  { group: 'Độ khó', goal: 'Quái nhiều hay ít trong mọi màn', file: DIFFICULTY, symbols: ['WAVE_RULES.quantity'], note: '1 là mức gốc. Số quái tối đa cùng lúc và XP mỗi cấp tự tính theo.' },
  { group: 'Độ khó', goal: 'Chơi 2 người thì quái trâu thêm bao nhiêu', file: DIFFICULTY, symbols: ['COOP_HP'] },
  { group: 'Độ khó', goal: 'Quái thưa hơn ở các đợt muộn', file: DIFFICULTY, symbols: ['WAVE_RULES.late'], note: 'XP mỗi con tự bù, tổng XP không đổi.' },
  { group: 'Độ khó', goal: 'Mỗi đợt đông bao nhiêu, dài bao lâu, ra nhanh hay chậm', file: DIFFICULTY, symbols: ['WAVE_RULES'] },
  { group: 'Độ khó', goal: 'Loại quái nào ra sớm hay muộn, nhiều hay ít', file: ENEMY_NUMBERS, symbols: perEnemy('spawn') },
  { group: 'Độ khó', goal: 'Màn dài bao nhiêu phút, cấp tối đa bao nhiêu', file: STAGE_DATA, symbols: ['STAGES', 'DEFAULT_STAGE', 'STAGE_IDS'], note: 'durationMinutes và maxLevel. Độ khó và XP tự co giãn; đổi xong thì chạy máy chơi thử để xác nhận.' },
  { group: 'Độ khó', goal: 'Tranh nền của từng chương ở bảng Chọn Ải', file: 'src/data/regions.ts', symbols: ['REGIONS', 'REGION_IDS', 'CHAPTER_IDS', 'stagesIn'], note: 'Tranh khổ 16:9 trong public/. Các mục còn lại tự suy từ REGIONS và STAGES.' },
  { group: 'Chương 2', goal: 'Trận trụ đủ giờ: boss mất bao nhiêu máu, khi nào sang giai đoạn', file: STAGE_DATA, symbols: ['SURVIVAL'], note: 'Số giây phải trụ là surviveSeconds của ải trong STAGES. Chưa đo.' },
  { group: 'Chương 2', goal: 'Lửa và khói đen của thôn cháy', file: 'src/data/environment.ts', symbols: ['FIRE'], note: 'Cháy ở đâu: fires trong ARENAS.' },
  { group: 'Chương 2', goal: 'Kháng, điểm yếu, né tránh và độ mạnh từng ải', file: STAGE_DATA, symbols: ['STAGES', 'WEAK_DAMAGE'], note: 'resist, weak, dodge và chapterTwo trong stages.ts. Chưa đo.' },
  { group: 'Chương 2', goal: 'Đòn của Đằng Hoá Nguyên', file: 'src/data/stages.ts', symbols: ['SURVIVAL'], note: 'Mốc giờ hai tuyệt kỹ và máu tối thiểu. Đòn: dang_hoa_nguyen trong enemies.json.' },
  { group: 'Chương 2', goal: 'Bạch phát: mở sau ải nào, đổi hình skin nào', file: 'src/data/whiteHair.ts', symbols: ['WHITE_HAIR', 'hasWhiteHair', 'lookOf'] },
  { group: 'Chương 2', goal: 'Yêu Hạch: boss ải bậc nào rơi, mấy viên, màu', file: 'src/data/alchemy.ts', symbols: ['YAO_CORE'] },
  { group: 'Chương 2', goal: 'Người đi dạo và người bán hàng ở Phường thị: đường đi, tốc độ, cỡ, lúc mời khách', file: 'src/data/market.ts', symbols: ['WALKERS', 'VENDORS', 'PEOPLE'] },
  { group: 'Chương 2', goal: 'Cảnh sống Phường thị: bồ câu, vịt, hạc, cá, thuyền, đèn, cờ, hơi nước, ngự kiếm', file: 'src/data/market.ts', symbols: ['PIGEONS', 'DUCKS', 'CRANES', 'FISH', 'BOATS', 'LANTERN_STRINGS', 'BANNERS', 'STEAM', 'SWORD_FLIGHT'] },
  { group: 'Chương 2', goal: 'Người ở Phường thị: chỗ đứng, câu chào theo tiến độ', file: 'src/data/story.ts', symbols: ['MARKET_NPC_IDS', 'MARKET_NPCS', 'MARKET_GREETINGS', 'MARKET_REWARD_LINE'] },
  { group: 'Chương 2', goal: 'Truy nã: ải nào, khi nào tới, gồm ai, thưởng bao nhiêu', file: 'src/data/wanted.ts', symbols: ['WANTED'], note: 'Thủ lĩnh truy_binh ở champions.json. Chưa đo.' },
  { group: 'Chương 2', goal: 'Đột phá Trúc Cơ chạy nhanh thêm bao nhiêu', file: 'src/data/foundation.ts', symbols: ['FOUNDATION_BASE_SPEED'] },
  { group: 'Chương 2', goal: 'Mỗi bậc Trúc Cơ cộng gì, giá bao nhiêu', file: 'src/data/foundation.ts', symbols: ['FOUNDATION_TRAINING', 'foundationPhase'] },
  { group: 'Chương 2', goal: 'Trang bị bậc Trúc Cơ mạnh hơn bao nhiêu, bốc thêm chỉ số gì', file: 'src/data/gear.ts', symbols: ['GEAR_REALM', 'REALM_STATS', 'slotStats', 'canWear'], note: 'canWear: món Trúc Cơ phải đột phá rồi mới mặc được.' },
  { group: 'Chương 2', goal: 'Đánh lại Chương 1 còn bao nhiêu Linh Thạch và đồ', file: 'src/data/economy.ts', symbols: ['SUPPRESSION'] },
  { group: 'Độ khó', goal: 'Cả màn khó hơn hoặc đông hơn', file: STAGE_DATA, symbols: ['STAGES'], note: 'power và budget.' },
  { group: 'Độ khó', goal: 'Cuối màn khó đến đâu, khó dồn về đầu hay cuối', file: DIFFICULTY, symbols: ['PRESSURE'] },
  { group: 'Bầy quái', goal: 'Số quái tối đa cùng lúc', file: ENEMY_DATA, symbols: ['HORDE.maxAlive', 'ENEMIES', 'ENEMY_IDS', 'MAX_ENEMY_RADIUS'], note: 'ENEMIES, ENEMY_IDS và MAX_ENEMY_RADIUS tự lấy từ enemies.json, không cần sửa.' },
  { group: 'Bầy quái', goal: 'Quái ra dồn dập hay thưa', file: ENEMY_DATA, symbols: ['HORDE.packSize', 'HORDE.breather'], note: 'Nhịp giữa hai tốp tự tính từ WAVE_RULES trong difficulty.ts.' },
  { group: 'Bầy quái', goal: 'Bầy giãn ra hay chen chúc', file: ENEMY_DATA, symbols: ['HORDE.separation', 'HORDE.queueSlowdown'] },
  { group: 'Bầy quái', goal: 'Bị vây thì bao lâu mới mất máu tiếp', file: ENEMY_DATA, symbols: ['HORDE_COMBAT.hitGrace', 'HORDE_COMBAT.blockGrace'] },
  { group: 'Bầy quái', goal: 'Đỡ đòn hất văng quái xa bao nhiêu', file: ENEMY_DATA, symbols: ['HORDE_COMBAT.parry', 'HORDE_COMBAT.perfectParry'] },
  { group: 'Bầy quái', goal: 'Bóng nhân vật hiện xuyên qua quái đậm hay nhạt', file: PARTS, symbols: ['SILHOUETTE'] },
  { group: 'Bầy quái', goal: 'Quái xuất hiện cách màn hình bao xa', file: SPAWN, symbols: ['SEARCH', 'OFFSCREEN'] },
  {
    group: 'Bầy quái', goal: 'Đòn lao của Yêu Lang và cú dậm của Thạch Ma', file: ENEMY_NUMBERS,
    symbols: ['enemies.yeu_lang.specials', 'enemies.thach_ma.specials'], note: 'windup là thời gian cảnh báo. breakStun nhỏ hơn thì dễ bị ngắt hơn.',
  },
  {
    group: 'Bầy quái', goal: 'Đòn mới của bảy loại quái con (thay đòn cũ từ ải 3)', file: ENEMY_NUMBERS,
    symbols: ['enemies.quy_hoa.upgrade', 'enemies.thuy_linh.upgrade', 'enemies.thach_ma.upgrade', 'enemies.khoi_loi.upgrade', 'enemies.de_tu.upgrade', 'enemies.no_khoi.upgrade', 'enemies.phu_de_tu.upgrade'],
    note: 'Ải nào bật thì ở hasUpgradedMoves trong stages.ts.',
  },
  { group: 'Bầy quái', goal: 'Thay đòn cũ của quái con bằng đòn mới, và danh sách hình riêng của đòn', file: ENEMY_DATA, symbols: ['UPGRADED_ENEMIES', 'MOVE_ART_IDS'] },
  { group: 'Bầy quái', goal: 'Hồn Bạo, Vồ Đôi, Vũng Độc: tỉ lệ con tự nổ, số lần vồ, độ lâu và số vũng độc', file: ENEMY_NUMBERS, symbols: ['enemies.am_hon.upgrade', 'enemies.yeu_lang.upgrade', 'enemies.doc_chu.upgrade'] },
  { group: 'Bầy quái', goal: 'Số vũng độc nhiều nhất trên sân', file: ENEMY_DATA, symbols: ['VENOM_POOL'] },
  { group: 'Bầy quái', goal: 'Bao nhiêu con ra đòn riêng cùng lúc', file: ENEMY_DATA, symbols: ['HORDE_COMBAT.maxSpecials', 'HORDE_COMBAT.specialGap'] },
  { group: 'Boss', goal: 'Boss ra lúc nào, trâu hơn ở từng màn', file: STAGE_DATA, symbols: ['STAGES'], note: 'durationMinutes là lúc boss ra, bossHp nhân với máu boss.' },
  { group: 'Boss', goal: 'Máu, sát thương và các đòn của Đằng Lệ (roi xương, xích câu, trận cờ, hút hồn, trời đổ)', file: ENEMY_NUMBERS, symbols: ['enemies.dang_le', 'enemies.dang_le.specials'], note: 'Hồi máu của đòn hút hồn: heal và healCap. Số cờ nhiều nhất trên sân là SOUL_FLAGS trong enemies.ts.' },
  { group: 'Boss', goal: 'Số cờ hồn nhiều nhất trên sân', file: ENEMY_DATA, symbols: ['SOUL_FLAGS'] },
  { group: 'Boss', goal: 'Máu, sát thương và các đòn của Thôn Hồn Thú (hút, vòng hồn, tia phệ hồn, cọc đá, miệng khổng lồ, lặn đất)', file: ENEMY_NUMBERS, symbols: ['enemies.thon_hon_thu', 'enemies.thon_hon_thu.specials'] },
  { group: 'Boss', goal: 'Máu, sát thương và các đòn của Triệu Khôi', file: ENEMY_NUMBERS, symbols: ['enemies.trieu_khoi', 'enemies.trieu_khoi.specials'], note: 'art là sword thì đòn vẽ bằng kiếm. Máu trong trận còn nhân với độ khó của ải và bossHp.' },
  { group: 'Boss', goal: 'Máu, tốc độ và sát thương chạm của Yêu Vương', file: ENEMY_NUMBERS, symbols: ['enemies.cuu_u_yeu_vuong'] },
  { group: 'Boss', goal: 'Cú lao và loạt đạn: cảnh báo, tầm, số viên, sát thương', file: ENEMY_NUMBERS, symbols: ['enemies.cuu_u_yeu_vuong.specials'], note: 'windup là thời gian cảnh báo, cooldown là khoảng nghỉ trước đòn kế.' },
  { group: 'Boss', goal: 'Bộ số chung khi nổi giận: gầm bao lâu, đẩy lùi, đi và ra đòn nhanh hơn, to và đỏ thêm, lửa bốc', file: ENEMY_DATA, symbols: ['PHASE_DEFAULTS', 'MIN_FUSE'], note: 'speed là di chuyển, tempo là thi triển, flight là đạn và cú lao, cooldown nhỏ hơn là hồi nhanh hơn. MIN_FUSE giữ vòng nổ không quá ngắn. Dùng cho mọi boss. Boss nào muốn khác thì ghi đè trong phases của nó.' },
  { group: 'Boss', goal: 'Yêu Vương nổi giận ở mốc máu nào, và Cửu U Huyết Trận', file: ENEMY_NUMBERS, symbols: ['enemies.cuu_u_yeu_vuong.phases'], note: 'Thêm phần tử là thêm giai đoạn, hpRatio giảm dần. Huyết Trận chạy bộ né được khi quãng đi trong fuse giây lớn hơn scatter + radius.' },
  { group: 'Boss', goal: 'Tuyệt kỹ Cửu U Diệt Thế: ở mốc máu nào, bao lâu, nhịp ra đòn, sát thương, kiệt sức', file: ENEMY_NUMBERS, symbols: ['enemies.cuu_u_yeu_vuong.phases'], note: 'Trường frenzy của từng giai đoạn: duration, beat, damage, rest. Hiện có ở mốc 50% và 25%. Quái nào có phases cũng thêm được.' },
  { group: 'Boss', goal: 'Boss rồng: dài, dày, uốn, đường bay', file: SERPENT, symbols: ['SERPENT_DRAGON', 'SERPENT_ART'], note: 'Máu, tốc độ, sát thương và nhịp ra đòn ở thanh_moc_giao_long trong enemies.json.' },
  { group: 'Boss', goal: 'Boss rồng: động tác vào sân, cuộn, quật đuôi, lặn, lao từ mây, Long Châu trên sân, và bề dày khi trúng đòn', file: SERPENT, symbols: ['SERPENT_MOVES'], note: 'Thời gian báo trước và bán kính của đòn ở specials trong enemies.json.' },
  { group: 'Boss', goal: 'Hệ sát thương, kỹ năng nào thuộc hệ nào, hệ nào khắc hệ nào và khắc bao nhiêu', file: 'src/data/elements.ts', symbols: ['DAMAGE_ELEMENTS', 'ELEMENT_OF', 'COUNTERS', 'COUNTER_DAMAGE', 'weaknessesOf', 'isImmuneTo', 'isUsedByPlayer'], note: 'Quái thuộc hệ nào ghi ở elements trong enemies.json. Boss và tinh anh hệ Lôi, Quang, Ám tự miễn nhiễm hệ của mình.' },
  { group: 'Đòn chém và kỹ năng đặc biệt', goal: 'Chiêu Q theo skin: Hồn Phiên của Hắc Bào, Huyền Băng Kiếm của Bạch Bào và bản đủ ngũ hành', file: SKIN_Q_DATA, symbols: ['SKIN_Q', 'qTitle', 'SOUL_BANNER', 'FIVE_BANNERS', 'FROST_SWORD', 'FIVE_SWORD'], note: 'Thử nhanh ở #thu/hon-phien, #thu/ngu-hanh-phien, #thu/bang-kiem, #thu/ngu-hanh-kiem.' },
  { group: 'Kỹ năng', goal: 'Ngũ Hành Đại Trận và Ngũ Hành Quyền: bao lâu một lần, mạnh và rộng bao nhiêu', file: 'src/data/fiveElements.ts', symbols: ['FIVE_FORMATION', 'fiveRank', 'fiveInterval', 'FIVE_FIST_REACH', 'FIVE_ELEMENTS', 'FIVE_ELEMENT_COLORS', 'learnedSkills', 'FIVE_BLASTS', 'FIVE_SOUNDS', 'FIVE_SEAL'], note: 'Thử nhanh ở #thu/ngu-hanh-tran.' },
  { group: 'Kỹ năng', goal: 'Kết hợp hệ: Độc bạo (độc gặp Hỏa) và Vỡ băng (lạnh gặp Thổ), cần mấy tầng, mạnh và rộng bao nhiêu', file: 'src/data/afflictions.ts', symbols: ['REACTIONS'], note: 'Độc bạo gây ngay lượng độc của `seconds` giây. Thử nhanh ở #thu/doc-bao và #thu/vo-bang.' },
  { group: 'Kỹ năng', goal: 'Hiệu ứng của hệ: phá giáp, độc, làm chậm, đóng băng, thiêu đốt, choáng, biểu tượng trên đầu, hình trên thân quái', file: 'src/data/afflictions.ts', symbols: ['AFFLICTIONS', 'AFFLICTION_RESIST', 'WITHOUT_AFFLICTION', 'MAX_DAMAGE_TAKEN', 'AFFLICTION_MARK', 'AFFLICTION_BODY', 'ELEMENT_WORD_GAP'], note: 'Tổng sát thương cháy là ratio nhân sát thương của đòn. freeze hoặc seconds bằng 0 là hạng đó không bị. MAX_DAMAGE_TAKEN là trần chung của Phá giáp và Hoán Vũ. Sửa xong thì chạy máy chơi thử.' },
  { group: 'Điều khiển và giao diện', goal: 'Hình của biểu tượng hiệu ứng trên đầu quái và trên khung thông tin boss', file: 'src/data/afflictionIcons.ts', symbols: ['AFFLICTION_ICONS', 'ICON_INK', 'ICON_SIZE'], note: 'Mỗi biểu tượng là các lớp nét SVG, gốc toạ độ ở giữa ô 64.' },
  { group: 'Kỹ năng', goal: 'Cực Cảnh: thanh sát ý đầy nhanh hay chậm, bật bao lâu, nhanh thêm và làm boss khựng bao lâu, màu sét', file: 'src/data/extreme.ts', symbols: ['EXTREME', 'EXTREME_AURA', 'DEATH_BOLT', 'DEATH_TRAIL'], note: 'Thử nhanh ở #thu/cuc-canh, sét Tử ở #thu/sat-tu.' },
  { group: 'Quái', goal: 'Độc của quái lên người chơi: mạnh, lâu, nhịp', file: 'src/data/afflictions.ts', symbols: ['PLAYER_POISON'], note: 'Đòn nào mang độc thì đặt poisons ở đòn bolt trong enemies.json.' },
  { group: 'Boss', goal: 'Uy áp quanh rồng: khói, sét, mắt, bụi, lá, tia sét nối Long Châu, vệt sét trên sàn, vết nứt lúc nổi giận', file: SERPENT, symbols: ['SERPENT_AURA'], note: 'Không dùng màu đỏ, vì đỏ là màu báo đòn đánh.' },
  { group: 'Boss', goal: 'Rồng gầm: bao lâu một lần, ngẩng đầu, sóng khí, rung màn hình, Long Châu loé', file: SERPENT, symbols: ['SERPENT_ROAR'], note: 'Chỉ là hình và tiếng, không gây sát thương.' },
  { group: 'Boss', goal: 'Trời tối, ám xanh và chớp xa khi rồng có mặt', file: SERPENT, symbols: ['SERPENT_STORM'], note: 'light là nhân vật và quái, scenery là sân. Để light cao hơn cho dễ nhìn.' },
  { group: 'Boss', goal: 'Phản đạn mạnh, nhanh và xuyên bao nhiêu con', file: ENEMY_DATA, symbols: ['HORDE_COMBAT.reflect'], note: 'damage và speed nhân với chỉ số gốc của viên đạn.' },
  { group: 'Boss', goal: 'Chữ cảnh báo bao lâu, rơi cách bao xa, kết thúc chậm bao lâu', file: STAGE_DATA, symbols: ['BOSS_FLOW'] },
  { group: 'Boss', goal: 'Ảnh vẽ của boss: to nhỏ, ô nào là dáng nào, đỏ lên bao nhiêu khi nổi giận', file: 'src/data/enemySprites.ts', symbols: ['ENEMY_SPRITES'], note: 'Xoá mục của một con thì nó về hình pixel.' },
  { group: 'Boss', goal: 'Vòng sáng dưới chân boss: kiểu, cỡ và màu', file: 'src/data/footRings.ts', symbols: ['BOSS_FOOT_RINGS'], note: 'Không dùng đỏ hoặc cam đỏ, vì đó là màu vùng cảnh báo.' },
  { group: 'Boss', goal: 'Giữ dáng đáp đất bao lâu sau cú lao hoặc cú dậm', file: 'src/engine/entities/Enemy.ts', symbols: ['LANDING_TIME'], note: 'Chỉ là hình, không đổi luật chơi.' },
  { group: 'Boss', goal: 'Hình pixel dự phòng của Yêu Vương', file: ENEMY_ART, symbols: ['CUU_U_YEU_VUONG'] },
  { group: 'Bầy quái', goal: 'Hình vẽ của quái', file: ENEMY_ART, symbols: ['AM_HON', 'YEU_LANG', 'THACH_MA'] },
  { group: 'Bầy quái', goal: 'Quái nháy sáng và tan biến bao lâu', file: ENEMY, symbols: ['FLASH_TIME', 'FLASH_GAP', 'HIT_FLASH', 'DEATH_TIME'] },

  {
    group: 'Kỹ năng thường và lên cấp', goal: 'Sức mạnh từng cấp của kỹ năng thường', file: SKILL_NUMBERS,
    symbols: ['skills.ngu_kiem', 'skills.kiem_tran', 'skills.thanh_lien', 'skills.thien_loi', 'skills.phong_luan', 'skills.tich_diet_chi', 'skills.dia_liet', 'skills.hoa_cau', 'skills.pha_diet_cam', 'skills.luyen_hon'],
    note: 'Thêm một dòng vào levels là thêm một cấp. Dạng tối thượng ở trường ultimate.',
  },
  { group: 'Tiền và tu luyện', goal: 'Mỗi con quái cho bao nhiêu Linh Thạch, thắng thưởng thêm bao nhiêu', file: 'src/data/economy.ts', symbols: ['STONES'], note: 'STONES.gain nhân toàn bộ Linh Thạch trong trận. Thua vẫn giữ đủ. Đổi xong thì đo lại bằng máy chơi thử.' },
  { group: 'Tiền và tu luyện', goal: 'Tu luyện tăng bao nhiêu, giá bao nhiêu, mấy tầng mấy kì', file: 'src/data/cultivation.ts', symbols: ['CULTIVATION', 'CULTIVATION_PHASES', 'CULTIVATION_PERK_IDS'], note: 'Cả cảnh giới Ngưng Khí tăng 40%. Ba mốc đổi cách chơi ở CULTIVATION.perks.' },
  { group: 'Đấu trường', goal: 'Bậc Khó và Hiểm mạnh hơn bao nhiêu, thưởng bao nhiêu, thêm mấy tinh anh', file: 'src/data/tiers.ts', symbols: ['STAGE_TIERS', 'HIGHER_TIERS', 'TIERS', 'TIER_CHAMPION_PLAN', 'nextTier', 'minutesOf', 'maxLevelOf'], note: 'Khó, Hiểm còn cho thêm XP (xp) và trần cấp (levels). Ải 5 phút có thời lượng và trần cấp riêng (tierPlan trong stages.ts). Chưa đo bằng máy chơi thử.' },
  { group: 'Tiền và tu luyện', goal: 'Thắng lần đầu mỗi ải được bao nhiêu Linh Thạch, thế nào là 3 sao', file: STAGE_DATA, symbols: ['STAGES', 'MAX_STARS', 'STAR_HP'], note: 'Trường firstClear; mức hiện tại là ước lượng, chưa đo.' },
  { group: 'Tiền và tu luyện', goal: 'Hiệu ứng lên bậc và biển đột phá nhanh chậm, mấy hạt ngọc', file: 'src/data/breakthrough.ts', symbols: ['BREAKTHROUGH'], note: 'Tính bằng giây. praise không được ngắn hơn banner. Tiếng là cultivate và breakthrough trong AudioSFX.play.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Mang được mấy kỹ năng', file: SKILL_DATA, symbols: ['SKILLS', 'SKILL_IDS'], note: 'SKILLS và SKILL_IDS tự lấy từ skills.json.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Có mấy ô kỹ năng thường, hạ gì thì mở thêm', file: 'src/data/unlocks.ts', symbols: ['BASE_SKILL_SLOTS', 'SKILL_SLOT_UNLOCKS', 'MAX_SKILL_SLOTS'], note: 'Cùng một số cho bộ mang vào và số học trong ván. Bảng chọn tự vẽ đủ số ô.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Phải mang mấy kỹ năng mới vào được ải', file: 'src/data/unlocks.ts', symbols: ['MIN_ENTRY_SKILLS'], note: 'Engine chặn ở RunFlow.checkEntry. Phòng thử và Tâm ma không xét.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Kỹ năng và chiêu nào mở bằng việc gì', file: 'src/data/unlocks.ts', symbols: ['SKILL_UNLOCKS', 'LEGACY_UNLOCKS', 'HIDDEN'], note: 'null là có sẵn từ đầu, HIDDEN là cất đi, chỉ còn ở Luyện tập.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Thử thách và thành tựu: điều kiện và phần thưởng', file: 'src/data/challenges.ts', symbols: ['CHALLENGES', 'CHALLENGE_IDS', 'CHALLENGE_GROUPS', 'CHALLENGE_FIRST_STAGE'], note: 'Đạt rồi thì ô lưu giữ mốc challenge:<mã>. Đổi mã thì phải nâng cấp bản lưu.' },
  { group: 'Đấu trường', goal: 'Thắng màn nào thì mở màn nào', file: 'src/data/unlocks.ts', symbols: ['STAGE_UNLOCKS'], note: 'null là mở sẵn. Màn đã từng thắng thì luôn mở.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Có những loại mốc nào để mở kỹ năng và màn', file: 'src/data/unlocks.ts', symbols: ['MILESTONES', 'MILESTONE_IDS'], note: 'Mã mốc nằm trong bản lưu, đổi thì phải thêm bước nâng cấp.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Tối thượng cần tu vi cấp mấy', file: UPGRADE_DATA, symbols: ['ULTIMATE_PASSIVE_LEVEL'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Số lượt đổi thẻ và bỏ qua', file: UPGRADE_DATA, symbols: ['REROLLS', 'SKIPS', 'SKIP_HEAL'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Từ cấp mấy thì gom thẻ, mấy thẻ mở bảng một lần', file: UPGRADE_DATA, symbols: ['CARD_BATCH'], note: 'Phím F mở sớm. Đổi thì chạy lại máy chơi thử.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Số sát thương của kỹ năng thường nhỏ và mờ đến đâu', file: 'src/engine/sandbox/DamageNumbers.ts', symbols: ['MINOR_STYLE'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Lên cấp nhanh hay chậm', file: DIFFICULTY, symbols: ['LEVEL_PACE'], note: 'XP từng cấp tự tính từ lượng quái của màn, rồi nhân với demand.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Mỗi loại quái cho bao nhiêu XP', file: DIFFICULTY, symbols: ['THREAT'], note: 'Tự tính từ máu và sát thương chạm của quái.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Tu vi bị động tăng bao nhiêu mỗi cấp', file: UPGRADE_DATA, symbols: ['PASSIVES', 'PASSIVE_IDS'], note: 'cooldown là số âm vì càng thấp càng nhanh.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Chỉ số chia nhóm thế nào ở bảng Nhân vật', file: STATS, symbols: ['STAT_GROUPS'], note: 'Tên nhóm ở statGroups trong locale.ts.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Những chỉ số tu vi và trang bị thay đổi được', file: STATS, symbols: ['STAT_IDS', 'STAT_BASE', 'STAT_CAPS'], note: 'STAT_CAPS là trần. Thứ tự tính cộng và nhân ghi ở StatModifier.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Thẻ nào hay ra, mỗi lần mấy thẻ', file: UPGRADE_DATA, symbols: ['SKILL_WEIGHT', 'PASSIVES', 'CHOICE_COUNT'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Phần được và phần mất của Thẻ Nghịch Thiên', file: UPGRADE_DATA, symbols: ['PACTS', 'PACT_IDS', 'PACT_LIMIT', 'PACT_REVIVE', 'PACT_NO_HEAL', 'REVIVE_GUARD'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Thẻ Nghịch Thiên ra từ cấp mấy, tỉ lệ bao nhiêu', file: UPGRADE_DATA, symbols: ['PACT_OFFER'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Thiên lôi của Thiên Phạt: nhịp, số tia, sát thương', file: TRIBULATION_DATA, symbols: ['TRIBULATION'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Thẻ Cơ Duyên: lúc nào được chọn, mấy thẻ, mấy lượt đổi', file: BOON_DATA, symbols: ['CO_DUYEN'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Số của từng thẻ Cơ Duyên', file: BOON_DATA, symbols: ['BOONS', 'BOON_IDS'], note: 'Sửa cả câu mô tả ở boons trong locale.ts.' },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Quái mạnh thêm bao nhiêu vì thẻ Cơ Duyên', file: BOON_DATA, symbols: ['BOON_PRESSURE', 'BOON_POINTS'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Cặp thẻ Cơ Duyên mạnh và cặp bị cấm', file: BOON_DATA, symbols: ['BOON_PAIRS', 'BOON_BANS'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Thẻ Cơ Duyên nào tự gây sát thương', file: 'src/data/skills.ts', symbols: ['CARD_SOURCES'], note: 'Hệ của từng thẻ ghi ở ELEMENT_OF trong elements.ts.' },
  { group: 'Trận Tâm ma', goal: 'Bậc tu luyện cần để độ kiếp, và thứ tự các phẩm', file: DUEL_DATA, symbols: ['TRIBULATION_STEP', 'TAM_MA_GRADES', 'bestTamMaGrade'] },
  { group: 'Trận Tâm ma', goal: 'Sân mượn và độ mạnh của bóng Tâm ma', file: DUEL_DATA, symbols: ['TAM_MA'], note: 'Đòn đánh ở mục tam_ma trong enemies.json.' },
  { group: 'Trận Tâm ma', goal: 'Sát thương, cảnh báo, cỡ vùng của chiêu Tâm ma mượn', file: DUEL_DATA, symbols: ['MIMIC'], note: 'Tầm và hình lấy từ chiêu gốc trong spells.ts.' },
  { group: 'Trận Tâm ma', goal: 'Chiêu nào Tâm ma tung lại được', file: 'src/data/enemies.ts', symbols: ['MIMIC_SPELL_IDS'] },
  { group: 'Trận Tâm ma', goal: 'Trúng bao nhiêu đòn thì được phẩm nào', file: DUEL_DATA, symbols: ['tamMaGrade', 'tamMaMaxHits'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Hồi máu khi đã học hết', file: UPGRADE_DATA, symbols: ['MAXED_HEAL'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Tầm hút, tốc độ và đường bay cong của Linh Khí', file: UPGRADE_DATA, symbols: ['XP_ORB'] },
  { group: 'Kỹ năng thường và lên cấp', goal: 'Màu và cỡ Linh Khí', file: UPGRADE_DATA, symbols: ['ORB_TIERS'] },

  { group: 'Tinh anh và rương', goal: 'Tinh anh nào ra, ở phút mấy', file: STAGE_DATA, symbols: ['STAGES'], note: 'Trường champions. at là phần thời gian đã qua của màn, 0..1.' },
  { group: 'Tinh anh và rương', goal: 'Máu, cỡ và đòn riêng của từng tinh anh', file: CHAMPION_NUMBERS, symbols: ['champions.lang_vuong', 'champions.thach_vuong', 'champions.hon_vuong'] },
  { group: 'Tinh anh và rương', goal: 'Hình riêng của một tinh anh', file: ENEMY_ART, symbols: ['CHAMPION_ART'], note: 'Có ảnh vẽ thì khai báo trong ENEMY_SPRITES bằng mã của tinh anh. Không có gì thì dùng hình của con gốc.' },
  { group: 'Tinh anh và rương', goal: 'Tinh anh ghép với con quái gốc thế nào, và khuôn của một đòn riêng', file: 'src/data/champions.ts', symbols: ['CHAMPIONS', 'CHAMPION_IDS'], note: 'Đòn riêng dùng chung khuôn SPECIAL trong enemies.ts.' },
  { group: 'Tinh anh và rương', goal: 'Tinh anh cuối của trận ngắn mạnh thêm bao nhiêu', file: 'src/data/champions.ts', symbols: ['FINALE_BOOST'], note: 'Máu, sát thương, hồi đòn, tốc độ, kháng chí mạng và né gốc. Chỉ con có isFinale.' },
  { group: 'Bầy quái', goal: 'Mỗi kiểu đòn riêng có những trường nào', file: ENEMY_DATA, symbols: ['SPECIAL'], note: 'Dùng chung cho enemies.json và champions.json.' },
  { group: 'Tinh anh và rương', goal: 'Tinh anh và boss mạnh hơn ở mọi thời điểm', file: DIFFICULTY, symbols: ['RANK_BOOST'], note: 'Nhân máu, sát thương và tốc độ chạy. Không đụng nhịp ra đòn.' },
  { group: 'Tinh anh và rương', goal: 'Tinh anh trâu lên nhanh hay chậm theo màn', file: DIFFICULTY, symbols: ['RANK_GROWTH'], note: 'Mục champion.' },
  { group: 'Tinh anh và rương', goal: 'Bậc rương, tỉ lệ và số nâng cấp', file: CHEST_DATA, symbols: ['CHEST_TIERS'], note: 'chance cộng lại phải bằng 1, và được hiện nguyên trên bảng.' },
  { group: 'Tinh anh và rương', goal: 'Mở rương nhanh hay chậm, lại gần bao nhiêu thì mở', file: CHEST_DATA, symbols: ['CHEST_STEP', 'CHEST_REACH'] },
  { group: 'Tinh anh và rương', goal: 'Sự kiện giữa trận: thời hạn, thưởng, lúc ra', file: 'src/data/encounters.ts', symbols: ['ENCOUNTERS', 'ENCOUNTER_IDS', 'ENCOUNTER_PLAN', 'MISSION_IDS'], note: 'ENCOUNTER_IDS tự lấy từ ENCOUNTERS.' },
  { group: 'Tinh anh và rương', goal: 'Vòng quay phần thưởng lâu mau, mấy vòng', file: CHEST_DATA, symbols: ['CHEST_WHEEL'], note: 'Đà chậm dần nằm ở .chest-wheel trong global.css và AudioSFX.playWheel, đổi thì đổi cả hai.' },
  { group: 'Tinh anh và rương', goal: 'Dị tượng: hay gặp không, quái mạnh thêm, thưởng Linh Thạch, sương và trời đỏ', file: 'src/data/anomalies.ts', symbols: ['ANOMALIES', 'ANOMALY_IDS', 'ANOMALY_PLAN', 'MIST', 'BLOOD_MOON', 'THUNDERSTORM', 'SPIRIT_TIDE', 'ANOMALY_BANNER_SECONDS'] },
  { group: 'Vật phẩm', goal: 'Vật phẩm rơi nhiều hay hiếm', file: ITEM_DATA, symbols: ['ITEMS', 'MAX_ITEMS'], note: 'dropCooldown quyết định số lượng về sau, khi diệt quái rất nhanh.' },
  { group: 'Vật phẩm', goal: 'Đan Dược hồi bao nhiêu máu, vật phẩm có tác dụng gì', file: ITEM_DATA, symbols: ['ITEMS', 'ITEM_IDS'], note: 'Trường effect. ratio là tỉ lệ 0..1 của máu tối đa.' },
  { group: 'Vật phẩm', goal: 'Lại gần bao nhiêu thì nhặt được', file: ITEM_DATA, symbols: ['ITEM_REACH'] },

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
    group: 'Camera và cảm giác va chạm', goal: 'Khựng hình bao lâu khi đánh trúng', file: ACTIONS,
    symbols: ['PlayerActions.attack', 'PlayerActions.slam', 'PlayerActions.hit'],
    note: 'Thời gian khựng là số truyền vào freeze trong ba hàm này.',
  },
  { group: 'Camera và cảm giác va chạm', goal: 'Lúc khựng thì game chậm lại đến đâu', file: ENGINE, symbols: ['HIT_STOP_SCALE'] },
  {
    group: 'Camera và cảm giác va chạm', goal: 'Rung màn hình', file: CAMERA_RIG,
    symbols: ['CameraRig.shake', 'CameraRig.update'],
    note: 'Mức rung của từng đòn là số truyền vào shake, ở PlayerActions.ts và trường shake của specials. Biên độ và tốc độ tắt nằm trong update. Hệ số chung là thanh Rung màn hình trong cài đặt.',
  },
  { group: 'Camera và cảm giác va chạm', goal: 'Nhân vật nháy sáng khi trúng đòn', file: CONFIG, symbols: ['ANIMATION_TIMING.hitFlash'] },
  { group: 'Camera và cảm giác va chạm', goal: 'Sương mù bật hay tắt khi mở game', file: CAMERA, symbols: ['DEFAULT_FOG_ENABLED'], note: 'Trong game có công tắc ở panel Camera.' },
  { group: 'Camera và cảm giác va chạm', goal: 'Khoảng sương mù', file: CAMERA_RIG, symbols: ['FOG_RANGE'], note: 'Màu sương, hướng và độ sáng của nắng theo từng sân, ở ARENAS.' },
  { group: 'Camera và cảm giác va chạm', goal: 'Hai mức đồ hoạ khác nhau những gì', file: GRAPHICS_DATA, symbols: ['GRAPHICS', 'GRAPHICS_IDS'], note: 'Cỡ bản đồ bóng, mật độ điểm ảnh, quầng sáng.' },
  { group: 'Camera và cảm giác va chạm', goal: 'Độ sáng và kiểu màu của cảnh vật', file: GRAPHICS_DATA, symbols: ['TONE'], note: 'Không ảnh hưởng nhân vật, quái và chiêu.' },
  { group: 'Camera và cảm giác va chạm', goal: 'Quầng sáng quanh đèn và chiêu', file: GRAPHICS_DATA, symbols: ['BLOOM'], note: 'Đèn sáng bao nhiêu là emitters trong ENVIRONMENT.' },
  { group: 'Đấu trường', goal: 'Đá, gỗ, sàn bóng hay nhám', file: GRAPHICS_DATA, symbols: ['ENVIRONMENT'], note: 'Trường roughness, 0 là bóng như gương.' },
  { group: 'Camera và cảm giác va chạm', goal: 'Ánh sáng nền', file: ENGINE, symbols: ['SandboxEngine.buildScene'] },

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

  { group: 'Hình vẽ và hiệu ứng', goal: 'Hình vẽ nhân vật', file: PARTS, symbols: ['PHAM_NHAN', 'BACH_BAO'], note: 'Chỉ là hình dự phòng khi thiếu sprite sheet.' },
  {
    group: 'Hình vẽ và hiệu ứng', goal: 'Ảnh và cỡ của nhân vật dùng sprite sheet', file: CONFIG,
    symbols: ['CHARACTER_PRESETS.phamNhan.spriteSheet', 'CHARACTER_PRESETS.bachBao.spriteSheet', 'CHARACTER_PRESETS.hacBao.spriteSheet'],
    note: 'scale là chiều cao cả ô, gồm phần trống. Vị trí bàn chân tự đo từ ảnh khi tải.',
  },
  {
    group: 'Hình vẽ và hiệu ứng', goal: 'Trạng thái nào dùng frame nào khi thiếu spritesheet.json', file: CONFIG,
    symbols: ['DEFAULT_SPRITE_SHEET'], note: 'Bình thường thứ tự frame và fps nằm trong spritesheet.json cạnh ảnh.',
  },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Sprite sheet nháy sáng mạnh hay nhẹ khi trúng đòn', file: RIG, symbols: ['SHEET_FLASH'], note: '0..1. Búp bê giấy luôn nháy hết mức.' },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Màu y phục, tóc và dải lụa', file: PARTS, symbols: ['JADE_ROBE', 'HEMP_ROBE'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Dải buộc tóc bay mạnh hay nhẹ', file: RIG, symbols: ['SILK'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Khiên phát sáng mạnh hay nhẹ khi không đỡ', file: RIG, symbols: ['SHIELD_GLOW'] },
  {
    group: 'Hình vẽ và hiệu ứng', goal: 'Kiếm khí bay xa và lâu bao nhiêu', file: VFX, symbols: ['SLASH_TRAVEL', 'SLASH_TIME'],
    note: 'Chỉ là hình ảnh, tầm đánh thật là weapon.reach.',
  },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Sương khinh công', file: VFX, symbols: ['VFXManager.mistPuff', 'VFXManager.mistRing', 'MIST_COLOR'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Lớp nào che lớp nào', file: PARTS, symbols: ['PART_Z'], note: 'Mỗi bộ phận phải có một giá trị riêng.' },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Hiệu ứng Bất Khuất Quyền', file: VFX, symbols: ['VFXManager.fistQuake', 'VFXManager.fistCharge'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Hiệu ứng sprite sheet (pixelfx, nổ Cửu U Trấn Hồn): cỡ, tốc độ, bật sẵn', file: SPRITE_FX, symbols: ['SPRITE_EFFECTS', 'SPRITE_EFFECT_IDS', 'DEFAULT_SPRITE_EFFECTS_ENABLED', 'SPRITE_EFFECT_PREVIEW_DISTANCE'], note: 'Đang thử nghiệm.' },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Yêu khí và trận triệu hồi của boss', file: MIASMA_FILE, symbols: ['MIASMA'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Hiệu ứng trúng đòn', file: VFX, symbols: ['VFXManager.impact', 'VFXManager.sparkBurst'] },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Tia văng ra từ quái khi trúng đòn', file: SPRAY_FILE, symbols: ['SPRAY', 'SHAPE', 'CAPACITY', 'FRAME_BUDGET'], note: 'Màu theo từng loại quái, sửa ở color trong enemies.json.' },
  { group: 'Hình vẽ và hiệu ứng', goal: 'Số sát thương hiện bao lâu', file: NUMBERS, symbols: ['LIFETIME'] },

  { group: 'Âm thanh', goal: 'Âm của từng hiệu ứng', file: AUDIO, symbols: ['AudioSFX.play'] },
  { group: 'Âm thanh', goal: 'Tiếng ngân khi niệm chiêu', file: AUDIO, symbols: ['AudioSFX.startChannel'] },
  { group: 'Âm thanh', goal: 'Giọng nói to nhỏ, tiếng hô cách nhau bao lâu, nhạc nhỏ lại bao nhiêu khi có thoại', file: MUSIC_DATA, symbols: ['VOICE_MIX'] },
  { group: 'Âm thanh', goal: 'Nhạc nền to nhỏ, và chuyển bản nhanh chậm', file: MUSIC_DATA, symbols: ['MUSIC_MIX'] },
  {
    group: 'Âm thanh', goal: 'Bản nhạc nào ở đâu', file: MUSIC_DATA, symbols: ['MUSIC', 'MUSIC_OVERLAP'],
    note: 'Giai điệu nằm trong scripts/music/tracks.ts, sửa xong chạy npm run music.',
  },
  {
    group: 'Âm thanh', goal: 'Độ to tối đa', file: AUDIO, symbols: ['MASTER_GAIN'],
    note: 'Nhân với thanh âm lượng trong cài đặt.',
  },

  { group: 'Cốt truyện', goal: 'Lời thoại, tên và chân dung người nói', file: STORY_DATA, symbols: ['DIALOGUES', 'SPEAKERS'], note: 'Khi nào nói đoạn nào nằm ở StoryFlow.ts. Vai trò cạnh tên là `role`, bỏ trống được.' },
  { group: 'Cốt truyện', goal: 'Chữ trong khung thoại chạy nhanh hay chậm', file: STORY_DATA, symbols: ['DIALOGUE_SPEED'], note: 'Ký tự mỗi giây.' },
  { group: 'Cốt truyện', goal: 'Chỗ xuất hiện trong thôn, cổng thôn, ải sau cổng', file: STORY_DATA, symbols: ['VILLAGE'] },
  { group: 'Cốt truyện', goal: 'Những việc được nhớ trong ô lưu', file: STORY_DATA, symbols: ['STORY_FLAGS'], note: 'Đổi mã thì phải thêm bước nâng cấp bản lưu trong SaveStore.ts.' },
  { group: 'Cốt truyện', goal: 'Người cha đứng đâu, to nhỏ, tầm nói chuyện', file: STORY_DATA, symbols: ['NPCS'] },
  { group: 'Cốt truyện', goal: 'Đài bế quan: chỗ đặt, cỡ, tầm bấm F, màu trận', file: STORY_DATA, symbols: ['SECLUSION'] },
  { group: 'Cốt truyện', goal: 'Gian Thương Các: chỗ đặt, tầm bấm F', file: STORY_DATA, symbols: ['SHOP'] },
  { group: 'Cốt truyện', goal: 'Màu bốn phẩm cấp (linh dược, Trúc Cơ)', file: 'src/data/grades.ts', symbols: ['GRADE_COLORS'] },
  { group: 'Cốt truyện', goal: 'Mảnh công pháp: ải rơi hệ nào, số mảnh, giá tiến hóa chiêu', file: 'src/data/manuals.ts', symbols: ['MANUALS', 'MANUAL_SPELLS', 'MANUAL_ELEMENTS', 'MANUAL_SPELL_IDS', 'noFragments', 'EVOLVED_TITLES', 'isManualSpell'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Bản tiến hóa Trúc Cơ của năm chiêu ngũ hành: tầm, sát thương, nhịp kết', file: 'src/data/spells.ts', symbols: ['SPELL_EVOLUTIONS'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Bảng treo thưởng: số cần và Linh Thạch mỗi việc', file: 'src/data/bounties.ts', symbols: ['BOUNTIES', 'BOUNTY_IDS', 'BOUNTY_REGION', 'BOUNTY_TIERS', 'BOUNTY_MAX_RANK', 'bountyGoal', 'bountyStones', 'bountyTier'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Phường thị: chỗ đứng của sạp, bảng, truyền tống trận; mốc mở đường sang', file: 'src/data/story.ts', symbols: ['HUBS', 'MARKET_MILESTONE', 'BOARD'] },
  { group: 'Cốt truyện', goal: 'Cường hóa đồ và Huyền Tinh: tỉ lệ, phí, chỉ số mỗi cấp, đồ rơi, giá bán', file: 'src/data/enhance.ts', symbols: ['CRYSTAL_LEVELS', 'ENHANCE_MAX', 'CRYSTAL_REALMS', 'noCrystals', 'CRYSTAL_FUSE', 'crystalPoints', 'ENHANCE', 'enhanceScale', 'needOf', 'totalNeed', 'CRYSTAL_SHOP', 'CRYSTAL_DROP', 'rateOf', 'shareFor', 'ACTIVATION_LEVELS', 'ACTIVATIONS', 'ACTIVATION_REALM', 'activationsOf'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Luyện đan: nguyên liệu, phí, tác dụng đan, tỉ lệ thành, đồ rơi, giá đan phương và giá bán', file: 'src/data/alchemy.ts', symbols: ['MATERIAL_IDS', 'MATERIAL_COLORS', 'PILL_IDS', 'noMaterials', 'noElixirs', 'noCarried', 'PILLS', 'ALCHEMY'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Màu mười cấp Huyền Tinh', file: 'src/data/crystalColors.ts', symbols: ['CRYSTAL_COLORS', 'HAS_CRYSTAL_ART'] },
  { group: 'Cốt truyện', goal: 'Linh dược: tỉ lệ boss rơi, luật ghép. Giá Trúc Cơ Đan', file: 'src/data/herbs.ts', symbols: ['HERBS', 'FOUNDATION_PILL_PRICE', 'HERB_GRADES', 'noHerbs'] },
  { group: 'Cốt truyện', goal: 'Sàn chỉ số: hồi chiêu không xuống dưới mức nào', file: 'src/data/stats.ts', symbols: ['STAT_FLOORS'] },
  { group: 'Cốt truyện', goal: 'Trang bị: chỉ số từng ô, sức mạnh và giá mỗi phẩm, trần chỉ số', file: 'src/data/gear.ts', symbols: ['SLOT_STATS', 'GEAR_POINT', 'LINE_POINTS', 'GEAR_PRICE', 'lineValue', 'GEAR_CAPS', 'GEAR_SORTS', 'GEAR_FILTERS', 'GEAR_BAG_WARN', 'GEAR_AUTO_GRADES', 'GEAR_SLOTS', 'GEAR_GRADES'], note: 'Chưa đo bằng máy cân bằng. Sửa xong chạy npm run check:gear.' },
  { group: 'Cốt truyện', goal: 'Trang bị: tỉ lệ rơi, bảo hiểm Địa, sức chứa túi, tên bộ và món', file: 'src/data/gear.ts', symbols: ['GEAR_DROP', 'GEAR_BAG_SIZE', 'GEAR_SETS', 'SET_REALM', 'NO_SETS', 'GEAR_IDS', 'setOf', 'slotOf', 'emptyGearBag'] },
  { group: 'Cốt truyện', goal: 'Trang bị: mốc kích hoạt bộ 2 và 4 món', file: 'src/data/gear.ts', symbols: ['SET_BONUS'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Cây Thể Tu: huyệt, giá và tác dụng', file: 'src/data/bodyTree.ts', symbols: ['BODY_NODES', 'BODY_NODE_IDS', 'BODY_PERKS', 'BODY_NODE_CRIT'], note: 'Số của từng huyệt nằm trong bodyTree.json.' },
  { group: 'Cốt truyện', goal: 'Cây Thể Tu: ngưỡng bốn cấp, hai nút lớn, điểm nhận được', file: 'src/data/bodyTree.ts', symbols: ['BODY_TIERS', 'BODY_TIER_IDS', 'BODY_DECOY', 'BODY_WAVE', 'BODY_REWARDS'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Hào quang kích hoạt bộ: cỡ và màu vòng', file: 'src/data/footRings.ts', symbols: ['GEAR_AURA_RINGS'] },
  { group: 'Cốt truyện', goal: 'Trang bị: ghép phẩm, số món và giá Linh Thạch', file: 'src/data/gear.ts', symbols: ['GEAR_FUSE'] },
  { group: 'Cốt truyện', goal: 'Lực chiến: con số gốc và trọng số chỉ số phụ', file: 'src/data/power.ts', symbols: ['POWER_BASE', 'POWER_UTILITY', 'combatPower'] },
  { group: 'Cốt truyện', goal: 'Lực chiến: điểm kích hoạt bộ và khoảng Dễ / Vừa sức / Khó', file: 'src/data/power.ts', symbols: ['POWER_SET', 'POWER_BANDS', 'powerRating', 'setPower', 'ADVISED_TIER'] },
  { group: 'Cốt truyện', goal: 'Lực chiến đề xuất của từng ải', file: 'src/data/stages.ts', symbols: ['STAGES'], note: 'Trường advisedPower. Bậc Khó, Hiểm suy theo hệ số sát thương, chưa đo.' },
  { group: 'Cốt truyện', goal: 'Thiên Nghịch Châu: quay ngược bao xa, máu có lại, cái giá', file: 'src/data/pearl.ts', symbols: ['PEARL'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Đột phá Trúc Cơ: chỉ số từng phẩm, linh dược cần, màu cảnh', file: 'src/data/foundation.ts', symbols: ['FOUNDATION', 'FOUNDATION_GRADES'], note: 'Chưa đo bằng máy cân bằng.' },
  { group: 'Cốt truyện', goal: 'Icon vẽ của kỹ năng, thẻ và vật phẩm: đường dẫn ảnh', file: 'src/data/icons.ts', symbols: ['iconUrl', 'Q_ICONS'], note: 'Đổi icon thì chép đè ảnh cùng tên trong public/assets/icons/.' },
  { group: 'Cốt truyện', goal: 'Cảnh đột phá dài bao lâu', file: STORY_DATA, symbols: ['BREAKTHROUGH_SECONDS'] },
  { group: 'Cốt truyện', goal: 'Cảnh độ kiếp: dài bao lâu, trời tối nhanh chậm, sét dày thưa', file: STORY_DATA, symbols: ['TRIBULATION_RITE'] },
  { group: 'Cốt truyện', goal: 'Viên châu của Tư Đồ Nam và truyền tống trận: chỗ đặt, cỡ, tầm bấm F', file: STORY_DATA, symbols: ['PEARL', 'PORTAL'] },
  { group: 'Cốt truyện', goal: 'Nhịp của các đoạn phim', file: 'src/data/films.ts', symbols: ['FILM_TIMING', 'FILMS', 'FILM_IDS', 'filmImage', 'filmSound'], note: 'Lời dẫn và giọng đọc nằm trong films.json, đổi lời thì chạy lại scripts/voice/generate_film_voices.py.' },
  { group: 'Cốt truyện', goal: 'Ải nào có phim giới thiệu, và cách nhớ phim đã xem', file: 'src/data/films.ts', symbols: ['STAGE_FILMS', 'FILM_FLAGS', 'PEARL_FILM', 'ENDING_FILM', 'HUB_FILMS'] },
  { group: 'Cốt truyện', goal: 'Đoạn cầu nối từ Chương 1 sang Chương 2: nghe lúc nào, trước ải nào', file: 'src/data/story.ts', symbols: ['CHAPTER_BRIDGE'] },
  { group: 'Cốt truyện', goal: 'Lời thoại của từng ải ngắn', file: 'src/data/story.ts', symbols: ['STAGE_STORY', 'BATTLE_LINES', 'DIALOGUES'], note: 'Thoại trước và sau trận ở DIALOGUES, câu trong trận ở BATTLE_LINES. Mỗi đoạn một lần cho mỗi ô lưu.' },
  { group: 'Cốt truyện', goal: 'Lời nói giữa trận hiện bao lâu', file: 'src/components/BattleLines.tsx', symbols: ['READING'], note: 'Lời nằm ở stageOpenings và lines của bosses trong locale.ts.' },

  { group: 'Đấu trường', goal: 'Kích thước sân', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường halfSize. Phải sửa cả H trong scripts/blender/props.py (rừng là forest.py) rồi xuất lại. Tăng nhiều thì tăng cả khung bóng đổ và sương mù.' },
  { group: 'Đấu trường', goal: 'Vị trí và cỡ các cột', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường pillars. Đây là va chạm. Hình cột nằm ở scripts/blender/props.py (rừng là forest.py), phải sửa kèm.' },
  { group: 'Đấu trường', goal: 'Vị trí và cỡ các toà nhà ngoài tường', file: ARENA_DATA, symbols: ['ARENAS'], note: BUILDER_NOTE },
  { group: 'Đấu trường', goal: 'Màu trời, sương, nắng và ánh sáng chung của từng sân', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường skyColor, sun và ambient.' },
  { group: 'Đấu trường', goal: 'Màn nào đánh ở sân nào, có những quái nào', file: STAGE_DATA, symbols: ['STAGES'], note: 'Trường arena và enemies.' },
  { group: 'Đấu trường', goal: 'Rào trận pháp khi đánh boss: cỡ, màu, khép nhanh chậm', file: 'src/data/stages.ts', symbols: ['BOSS_BARRIER'], note: 'Cỡ này quyết định khoảng né của trận boss, đổi thì chạy lại máy chơi thử.' },
  { group: 'Đấu trường', goal: 'Màu rêu và nét khắc đá của sân dự phòng', file: ARENA, symbols: ['MOSS', 'CARVE_DARK', 'CARVE_LIGHT'] },
  { group: 'Đấu trường', goal: 'Sân Tâm Hải của trận Tâm ma: cỡ đài, màu, bóng soi, sét', file: 'src/data/mindSea.ts', symbols: ['MIND_SEA'] },
  { group: 'Đấu trường', goal: 'Cỡ trận đồ giữa sân', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường medallionRadius. Chỉ để trang trí.' },
  { group: 'Đấu trường', goal: 'Bóng của cây, đá, cột đậm bao nhiêu', file: ARENA_MODEL, symbols: ['SHADOW_OPACITY'], note: 'Bóng bake sẵn. Đổi hướng nắng của sân (sun.from) thì sửa SUN trong script Blender của sân đó rồi chạy lại.' },
  { group: 'Đấu trường', goal: 'Vân đá, gỗ, rơm, đất, cỏ to nhỏ và nổi bao nhiêu', file: SURFACE_DATA, symbols: ['SURFACES', 'SURFACE_IDS'], note: 'Dáng vân sửa ở scripts/build-surface-art.mjs. Sân nào có vân ở mặt sàn: ground trong ARENAS.' },
  { group: 'Đấu trường', goal: 'Màu đường đất trong thôn', file: SURFACE_DATA, symbols: ['PATH'], note: 'Đường chạy ở đâu: road và worn trong scripts/blender/village.py.' },
  { group: 'Đấu trường', goal: 'Màu nước ao, gợn sóng, lấp lánh', file: SURFACE_DATA, symbols: ['WATER'] },
  { group: 'Đấu trường', goal: 'Cỏ, lau và cây lay mạnh nhẹ, nhanh chậm', file: SURFACE_DATA, symbols: ['WIND'] },
  { group: 'Đấu trường', goal: 'Đèn lồng sáng bao nhiêu, nhấp nháy bao nhiêu', file: SURFACE_DATA, symbols: ['LANTERN'], note: 'Chỗ đặt đèn ở scripts/blender/village.py, cột đèn phải có trong pillars của thon_que.' },
  { group: 'Đấu trường', goal: 'Thôn ban đêm: màu trời, trăng, cảnh vật tối bao nhiêu, đèn lồng sáng bao nhiêu', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường night của thon_que. Nhân vật sáng tối theo sun và ambient, cảnh vật tối thêm theo scenery.' },
  { group: 'Đấu trường', goal: 'Mũi tên chỉ đường trong thôn: cỡ, khoảng cách, lúc nào mờ', file: 'src/data/story.ts', symbols: ['GOAL_ARROW'] },
  { group: 'Đấu trường', goal: 'Thôn tối từ đoạn nào của cốt truyện', file: 'src/data/story.ts', symbols: ['NIGHT_FLAG', 'VILLAGE_TIMES'] },
  { group: 'Đấu trường', goal: 'Đom đóm, bụi nắng: màu, số lượng, cỡ', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường motes của từng sân.' },
  { group: 'Đấu trường', goal: 'Chum, sọt bền bao nhiêu, vỡ ra gì, rơi bao nhiêu Linh Khí', file: 'src/data/environment.ts', symbols: ['PROPS', 'PROP_IDS'], note: 'Loại mới phải có hình ở PROP_ART trong propArt.ts.' },
  { group: 'Đấu trường', goal: 'Chum, sọt đặt ở đâu', file: ARENA_DATA, symbols: ['ARENAS'], note: 'Trường props của từng sân. Không chặn đường, tối đa 48.' },
  { group: 'Đấu trường', goal: 'Thùng dầu nổ, cây đổ mạnh và rộng bao nhiêu, chém mấy nhát thì đổ', file: 'src/data/environment.ts', symbols: ['PROPS'], note: 'share là phần máu tối đa của quái thường, majorShare của boss và tinh anh.' },
  { group: 'Đấu trường', goal: 'Nước dẫn điện đau bao nhiêu, linh tuyền hồi bao nhiêu máu', file: 'src/data/environment.ts', symbols: ['HAZARDS'], note: 'Mọi chiêu hệ Lôi đều dẫn điện. Vũng nước có sẵn: pools trong ARENAS. Linh tuyền đặt ở props.' },
  { group: 'Đấu trường', goal: 'Đồ vỡ rơi Linh Khí tối đa mấy lần, bao lâu mọc lại', file: 'src/data/environment.ts', symbols: ['DROPS_PER_RUN', 'PROP_RESPAWN'] },
  { group: 'Đấu trường', goal: 'Bước chân, lướt, chém, nổ làm cỏ rạp mạnh và rộng bao nhiêu', file: 'src/data/environment.ts', symbols: ['IMPULSES'], note: 'Lực từ toughness của vật trở lên thì vật vỡ.' },
  { group: 'Đấu trường', goal: 'Cỏ bị đè ngả bao nhiêu, bật dậy nhanh chậm', file: 'src/data/environment.ts', symbols: ['GRASS_BEND'], note: 'Bụi cỏ cao đặt ở cuối scripts/blender/forest.py.' },
  { group: 'Đấu trường', goal: 'Chiêu nào để lại vết cháy, vết nứt, rộng và lâu bao nhiêu', file: 'src/data/environment.ts', symbols: ['GROUND_MARKS'] },
  { group: 'Đấu trường', goal: 'Lá khô và cỏ vụn bay nhiều ít, nhanh chậm', file: 'src/data/environment.ts', symbols: ['LITTER', 'LEAF_SHAPES'], note: 'Kiểu và màu lá của từng sân: litter trong ARENAS.' },
  { group: 'Đấu trường', goal: 'Gà, chó, mèo nhát hay dạn, chạy nhanh chậm, màu lông', file: 'src/data/environment.ts', symbols: ['CRITTERS', 'CRITTER_IDS'], note: 'Đứng ở đâu: critters trong ARENAS. Loại mới phải có hình ở CRITTER_ART trong critterArt.ts.' },
  { group: 'Đấu trường', goal: 'Gà, chó kêu thưa hay dày', file: 'src/data/environment.ts', symbols: ['CRITTER_SOUND_GAP'] },
  { group: 'Đấu trường', goal: 'Khói bếp dày, cao, nhanh bao nhiêu', file: 'src/data/environment.ts', symbols: ['SMOKE'], note: 'Bay lên từ đâu: smoke trong ARENAS.' },
  { group: 'Đấu trường', goal: 'Đom đóm dạt ra xa bao nhiêu', file: 'src/data/environment.ts', symbols: ['MOTE_SCATTER'] },
  { group: 'Đấu trường', goal: 'Sàn đá loang đậm nhạt', file: ARENA_MODEL, symbols: ['TINT_STRENGTH'], note: '0 là tắt, khi đó dễ thấy ô sàn lặp lại.' },

  { group: 'Điều khiển và giao diện', goal: 'Góc máy lúc vừa vào ván', file: CAMERA, symbols: ['MENU_CAMERA'] },
  { group: 'Điều khiển và giao diện', goal: 'Tranh nền của bảng Nhân vật và chỗ đứng của từng tầng tu luyện', file: 'src/data/characterScreen.ts', symbols: ['CHARACTER_SCREEN'], note: 'route tính bằng phần trăm của tranh, thay tranh thì chấm lại.' },
  { group: 'Điều khiển và giao diện', goal: 'Hình nền của menu và thời gian đổi hình', file: MENU_BG, symbols: ['MENU_BACKGROUNDS', 'MENU_BACKGROUND_SECONDS'] },
  { group: 'Điều khiển và giao diện', goal: 'Mức mặc định và khoảng của các thanh trong cài đặt', file: SETTINGS, symbols: ['SETTING_RANGES', 'DEFAULT_SETTINGS'] },
  { group: 'Điều khiển và giao diện', goal: 'HUD được phóng to tới đâu thì dừng cho vừa màn hình', file: SETTINGS, symbols: ['HUD_WIDTH'], note: 'Là bề ngang của BattleBar ở cỡ gốc. Khoảng của thanh trượt ở SETTING_RANGES.' },
  { group: 'Điều khiển và giao diện', goal: 'Các mức cảnh báo chiêu của boss', file: SETTINGS, symbols: ['BOSS_WARNING_IDS'], note: 'Viền mảnh, độ mờ và lúc sáng lên của mức Tối giản nằm trong shader của Telegraph ở VFXManager.ts.' },
  { group: 'Điều khiển và giao diện', goal: 'Số ô lưu', file: SETTINGS, symbols: ['SAVE_SLOTS'], note: 'Giảm đi thì ô thừa bị ẩn, dữ liệu vẫn còn.' },
  { group: 'Điều khiển và giao diện', goal: 'Mở lại bảng ô lưu và cho chơi không cần đăng nhập', file: SETTINGS, symbols: ['IS_ACCOUNT_REQUIRED'], note: 'Đang là true. Chỉ có tác dụng ở bản build có khoá Supabase.' },
  { group: 'Điều khiển và giao diện', goal: 'Mẹo chơi hiện lúc nào, bao lâu, cách nhau mấy giây', file: 'src/data/tips.ts', symbols: ['TIP_RULES', 'TIP_IDS', 'URGENT_TIP_IDS'], note: 'Lời mẹo ở tips trong locale.ts, điều kiện ở match trong GameTips.tsx.' },
  { group: 'Điều khiển và giao diện', goal: 'Đổi nút tay cầm, vùng chết của cần', file: GAMEPAD, symbols: ['PAD_ACTIONS', 'PAD_UI_BUTTONS', 'STANDARD_LAYOUT', 'FALLBACK_LAYOUT', 'PAD_TUNING'], note: 'Sửa cả padList trong locale.ts.' },
  { group: 'Điều khiển và giao diện', goal: 'Đổi phím', file: INPUT, symbols: ['MOVE_KEYS', 'ATTACK_KEY', 'PRESS_KEYS', 'SLOT_KEYS', 'BLOCK_KEY'], note: 'Sửa cả controlList trong locale.ts và listSlots trong BattleBar.tsx.' },
  { group: 'Điều khiển và giao diện', goal: 'Độ nhạy cần điều khiển cảm ứng', file: JOYSTICK, symbols: ['TRAVEL', 'DEAD_ZONE'] },
  { group: 'Điều khiển và giao diện', goal: 'Câu chữ trong game', file: LOCALE, symbols: ['vi', 'en', 'LOCALES'] },
  { group: 'Điều khiển và giao diện', goal: 'Ngôn ngữ mặc định', file: LOCALE, symbols: ['DEFAULT_LANG'] },
  { group: 'Điều khiển và giao diện', goal: 'Màu giao diện', file: STYLES, symbols: ['--accent', '--panel', '--line', '--text', '--muted'] },
  { group: 'Điều khiển và giao diện', goal: 'Lời hướng dẫn ở trang Cẩm Nang', file: 'src/data/wikiText.ts', symbols: ['WIKI_VI', 'WIKI_EN'], note: 'Tên và số liệu trong game thì trang tự lấy từ dữ liệu.' },

  { group: 'Điều khiển và giao diện', goal: 'Chơi 2 người: nhịp gửi vị trí, độ dài mã phòng, hạn chờ, ải nào được chơi chung', file: 'src/data/coop.ts', symbols: ['COOP', 'isCoopStage'] },

  { group: 'Công cụ thử nghiệm', goal: 'Đòn thử của nút HIT trong Debug', file: CONFIG, symbols: ['DEBUG_HIT'] },
  { group: 'Công cụ thử nghiệm', goal: 'Tình huống có sẵn của Phòng thử, mở bằng địa chỉ #thu/<mã>', file: 'src/dev/testScenes.ts', symbols: ['TEST_SCENES'], note: 'Chỉ có khi chạy trên máy.' },
  { group: 'Công cụ thử nghiệm', goal: 'Khoảng chỉnh tốc độ thời gian', file: CONFIG, symbols: ['TIME_SCALE'] },
];

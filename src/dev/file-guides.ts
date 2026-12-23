export interface FileGuide {
  /** File làm gì. */
  summary: string;
  /** Muốn chỉnh gì thì sửa ở đâu trong file. Bắt buộc với file trong `src/data/`. */
  tweaks?: readonly string[];
  /** Các file thường phải sửa kèm. */
  related?: readonly string[];
}

/** Mô tả từng file, hiện ở trang `#/dev`. Cập nhật theo skill `dev-docs-sync`. */
export const GUIDES: Readonly<Record<string, FileGuide>> = {
  'src/main.tsx': {
    summary: 'Điểm vào của ứng dụng. Mở game, hoặc mở trang dev khi địa chỉ bắt đầu bằng #/dev (chỉ có trong dev server).',
    related: ['src/App.tsx', 'src/dev/DevPage.tsx'],
  },
  'src/App.tsx': {
    summary: 'Lắp ráp giao diện game: tạo EventBus, giữ ngôn ngữ hiện tại và nối InputManager với điều khiển cảm ứng.',
    tweaks: ['Thêm một panel mới lên màn hình: đặt component trong App.'],
    related: ['src/components/GameCanvas.tsx', 'src/data/locale.ts'],
  },

  'src/data/characterConfig.ts': {
    summary: 'Toàn bộ số cân bằng của nhân vật, vũ khí, chiêu, hình nộm và thời lượng đòn đánh.',
    tweaks: [
      'Máu, tốc độ, đỡ đòn, bất tử sau khi trúng đòn: CHARACTER_PRESETS.',
      'Tầm đánh, góc đánh, sát thương, chiêu: trường weapon của từng preset.',
      'Đòn nhanh hay chậm, combo, bộ nhớ phím: ANIMATION_TIMING.',
      'Linh lực, vỡ trận và đỡ hoàn hảo: GUARD. Lướt né: DASH.',
      'Trạng thái nào được ngắt trạng thái nào: STATE_PRIORITY.',
      'Máu, nhịp đánh và sát thương của hình nộm: TRAINING_DUMMY.',
      'Nhân vật dùng sprite sheet: trường spriteSheet của preset. Bố cục dự phòng: DEFAULT_SPRITE_SHEET.',
      'Thêm preset mới: thêm id vào PresetId và làm theo skill add-game-content.',
    ],
    related: [
      'src/data/locale.ts',
      'src/engine/character/CharacterController.ts',
      'src/engine/character/CharacterPartsFactory.ts',
      'src/components/SandboxHUD.tsx',
    ],
  },
  'src/data/cameraConfig.ts': {
    summary: 'Giá trị mặc định và khoảng cho phép của camera: khoảng cách, góc nhìn, ống kính, bám theo và độ rung.',
    tweaks: [
      'Góc nhìn khi mở game và giới hạn thanh trượt: CAMERA_RANGES.',
      'Thử trực tiếp bằng panel Camera trong game, rồi chép số ưng ý vào trường default.',
    ],
    related: ['src/components/CameraPanel.tsx', 'src/engine/sandbox/SandboxEngine.ts', 'src/data/locale.ts'],
  },
  'src/data/enemies.ts': {
    summary: 'Chỉ số của từng loại Yêu Ma, giới hạn của bầy, luật va chạm với người chơi và danh sách đợt quái.',
    tweaks: [
      'Máu, tốc độ, sát thương của từng loại quái: ENEMIES.',
      'Số quái tối đa, nhịp ra quái, độ giãn của bầy: HORDE.',
      'Bao lâu quái mới gây sát thương lại, đỡ đòn hất văng mạnh nhẹ: HORDE_COMBAT.',
      'Đòn lao, đòn dậm đất: trường special của từng loại quái.',
      'Mỗi đợt có bao nhiêu con và kéo dài bao lâu: WAVES. Các đợt sau đợt cuối: WAVE_GROWTH.',
    ],
    related: ['src/engine/entities/enemyArt.ts', 'src/engine/systems/SpawnSystem.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/data/locale.ts': {
    summary: 'Mọi chữ hiển thị trong game, bản tiếng Việt và tiếng Anh.',
    tweaks: [
      'Đổi câu chữ: sửa trong vi và en.',
      'Đổi ngôn ngữ mặc định: DEFAULT_LANG.',
      'Thêm chữ mới: thêm khoá vào Strings rồi điền cả hai ngôn ngữ.',
    ],
    related: ['src/components/SandboxHUD.tsx', 'src/components/AnimationInspector.tsx'],
  },

  'src/components/GameCanvas.tsx': {
    summary: 'Tạo SandboxEngine trên thẻ canvas và huỷ nó khi unmount. Hiện thông báo nếu máy không chạy được WebGL.',
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/components/SandboxHUD.tsx': {
    summary: 'Panel bên trái: trạng thái, combo, máu, linh lực, đợt quái, số quái và số đã diệt, chọn nhân vật, tắt tiếng, ngôn ngữ, số version (đọc từ package.json) và bảng phím.',
    tweaks: ['Thêm nút chọn nhân vật: mảng PRESETS. TypeScript không báo lỗi nếu quên.'],
    related: ['src/data/locale.ts', 'src/engine/core/EventBus.ts', 'src/styles/global.css'],
  },
  'src/components/AnimationInspector.tsx': {
    summary: 'Panel bên phải: chỉnh tốc độ thời gian, kích hoạt từng trạng thái, bật tắt bầy quái, thả thêm quái và bật tắt hình nộm.',
    tweaks: ['Thêm nút kích hoạt trạng thái: mảng ACTIONS.'],
    related: ['src/data/characterConfig.ts', 'src/engine/core/EventBus.ts'],
  },
  'src/components/CameraPanel.tsx': {
    summary: 'Panel Camera bên phải: thanh trượt chỉnh camera khi đang chạy và nút về mặc định. Tải lại trang thì về mặc định.',
    tweaks: ['Thứ tự, số thập phân và đơn vị của thanh trượt: SLIDERS.'],
    related: ['src/data/cameraConfig.ts', 'src/data/locale.ts', 'src/engine/core/EventBus.ts'],
  },
  'src/components/CombatOverlay.tsx': {
    summary: 'Báo hiệu trong trận: chữ báo đợt mới, mũi tên chỉ hướng quái ngoài khung hình và viền đỏ khi máu thấp.',
    tweaks: [
      'Vị trí và cỡ mũi tên: ORBIT, FULL_COUNT.',
      'Màu, thời lượng và chuyển động: .wave-banner, .enemy-arrow, .low-hp trong global.css.',
      'Ngưỡng máu thấp: LOW_HP_RATIO trong characterConfig.ts.',
    ],
    related: ['src/engine/systems/OffscreenTracker.ts', 'src/engine/core/EventBus.ts', 'src/styles/global.css'],
  },
  'src/components/ActionPad.tsx': {
    summary: 'Bốn nút đánh, đỡ, lướt và tung chiêu cho cảm ứng và chuột, kèm vòng đếm hồi chiêu. Ghi thẳng vào InputManager.',
    tweaks: ['Hình trên nút: ICONS.', 'Kích thước, vị trí và màu nút: các class .pad-* trong global.css.'],
    related: ['src/engine/core/InputManager.ts', 'src/styles/global.css'],
  },
  'src/components/VirtualJoystick.tsx': {
    summary: 'Cần điều khiển di chuyển cho cảm ứng và chuột. Ghi thẳng vào InputManager.',
    tweaks: ['Quãng kéo tối đa: TRAVEL.', 'Vùng chết ở giữa: DEAD_ZONE.'],
    related: ['src/engine/core/InputManager.ts', 'src/styles/global.css'],
  },

  'src/engine/character/CharacterAnimator.ts': {
    summary: 'State machine của nhân vật: chọn trạng thái theo ưu tiên, đếm thời gian, phát sự kiện trúng đòn và tạo tư thế từng frame.',
    tweaks: [
      'Dáng của đòn chém, chiêu, trúng đòn: các keyframe trong CLIPS.',
      'Dáng đỡ đòn: BLOCK_POSE.',
      'Dáng đứng yên và chạy: sampleIdle, sampleMove.',
      'Chuyển trạng thái mượt hay gắt: BLEND_TIME.',
      'Chọn frame của sprite sheet theo trạng thái: spriteFrame. Rung khi đỡ trúng đòn: SHEET_BLOCK_SHAKE.',
      'Thời lượng đòn không nằm ở đây mà ở ANIMATION_TIMING.',
    ],
    related: ['src/data/characterConfig.ts', 'src/engine/character/ModularCharacterRig.ts'],
  },
  'src/engine/character/CharacterController.ts': {
    summary: 'Biến ý định (phím, cảm ứng, sau này là AI) thành di chuyển và chiến đấu. receiveHit là cửa nhận sát thương duy nhất của nhân vật.',
    tweaks: [
      'Quy tắc nhận sát thương, đỡ đòn, bất tử: receiveHit. Tiêu hao và hồi linh lực: updateGuard.',
      'Bị đẩy lùi dừng nhanh hay chậm: KNOCKBACK_DAMPING.',
      'Vùng chết khi đổi hướng mặt: FACING_DEADZONE, AIM_DEADZONE.',
      'Trạng thái nào được di chuyển: moveFactor.',
    ],
    related: ['src/data/characterConfig.ts', 'src/engine/character/CharacterAnimator.ts'],
  },
  'src/engine/character/CharacterPartsFactory.ts': {
    summary: 'Vẽ pixel art cho từng bộ phận của nhân vật và hình nộm bằng code, rồi tạo mesh cho chúng.',
    tweaks: [
      'Hình của Kiếm Tu và Pháp Tu: SWORD_CULTIVATOR, SPELL_CULTIVATOR. Hình dự phòng của Phàm Nhân: PHAM_NHAN.',
      'Màu y phục: JADE_ROBE, VIOLET_ROBE, HEMP_ROBE.',
      'Dáng áo, đầu, tay áo, dải lụa dùng chung: robe, cultivatorHead, wideSleeve, silkCape, headbandTails.',
      'Hình nộm: DUMMY_ART.',
      'Cỡ của mọi nhân vật: PIXEL.',
      'Bóng nhân vật hiện xuyên qua quái: SILHOUETTE và createSilhouette.',
      'Thứ tự lớp trước sau: PART_Z, mỗi bộ phận một giá trị riêng.',
    ],
    related: ['src/engine/core/AssetRegistry.ts', 'src/engine/character/ModularCharacterRig.ts'],
  },
  'src/engine/character/ModularCharacterRig.ts': {
    summary: 'Ghép các bộ phận thành nhân vật và áp tư thế lên chúng. Chỉ lo hiển thị, không biết luật chơi.',
    tweaks: [
      'Tư thế nghỉ, làm gốc cho mọi tư thế khác: REST_POSE.',
      'Vị trí khớp (hông, eo, cổ, vai): HIP_Y, WAIST_Y, NECK_Y, SHOULDER, tính bằng pixel.',
      'Độ ngả về phía camera: PITCH_FACTOR.',
      'Dải buộc tóc bay: SILK. Linh quang của khiên: SHIELD_GLOW.',
      'Sprite sheet nháy khi trúng đòn: SHEET_FLASH.',
      'Cú nhún khi quay mặt: TURN_POP.',
    ],
    related: [
      'src/engine/character/CharacterPartsFactory.ts',
      'src/engine/character/SpriteSheetRig.ts',
      'src/engine/character/CharacterAnimator.ts',
    ],
  },
  'src/engine/character/SpriteSheetRig.ts': {
    summary: 'Hiện nhân vật bằng một tấm phẳng lấy frame từ sprite sheet. ModularCharacterRig bật nó thay cho búp bê giấy khi preset có spriteSheet.',
    tweaks: [
      'Độ nghiêng theo động tác: TORSO_LEAN.',
      'Ảnh và cỡ không nằm ở đây mà ở trường spriteSheet của preset trong characterConfig.ts.',
    ],
    related: [
      'src/data/characterConfig.ts',
      'src/engine/character/ModularCharacterRig.ts',
      'src/engine/core/AssetRegistry.ts',
    ],
  },

  'src/engine/core/AssetRegistry.ts': {
    summary: 'Giữ texture của từng bộ phận theo key như "swordCultivator/body". Cho phép thay hình vẽ bằng PNG hoặc sprite sheet khi đang chạy, và tải sprite sheet toàn thân kèm file JSON.',
    tweaks: [
      'Thay một bộ phận bằng ảnh: gọi loadSpriteSheet, xem ví dụ trong JSDoc của class.',
      'Cách lọc ảnh của sprite sheet toàn thân: configureSheetTexture. Cách tìm bàn chân và mũi vũ khí trong ảnh: measureFrames.',
    ],
    related: ['src/engine/character/CharacterPartsFactory.ts'],
  },
  'src/engine/core/ObjectPool.ts': {
    summary: 'Pool có sức chứa cố định, dùng lại object thay vì tạo mới khi đang chơi. Danh sách đang dùng nằm trong active.',
    related: ['src/engine/entities/Enemy.ts', 'src/engine/systems/SpawnSystem.ts'],
  },
  'src/engine/core/SpatialHashGrid.ts': {
    summary: 'Lưới băm trên mặt sàn để tìm nhanh các con quái ở gần một điểm. SpawnSystem dựng lại mỗi frame.',
    tweaks: ['Cạnh ô không nằm ở đây mà ở GRID_CELL trong SandboxEngine.ts.'],
    related: ['src/engine/systems/SpawnSystem.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/core/bagua.ts': {
    summary: 'Vẽ tám quẻ và Thái Cực đồ lên canvas, dùng chung cho trận pháp, sàn đấu và khiên.',
    tweaks: ['Thứ tự các quẻ: TRIGRAMS. Shader hộ thân trong VFXManager chép lại thứ tự này, phải sửa cả hai nơi.'],
    related: [
      'src/engine/sandbox/VFXManager.ts',
      'src/engine/sandbox/ArenaBuilder.ts',
      'src/engine/character/CharacterPartsFactory.ts',
    ],
  },
  'src/engine/core/AudioSFX.ts': {
    summary: 'Âm thanh tổng hợp bằng Web Audio, không dùng file âm thanh.',
    tweaks: [
      'Âm của từng hiệu ứng (cao độ, độ dài, độ to): các case trong AudioSFX.play.',
      'Tiếng ngân khi niệm chiêu: AudioSFX.startChannel.',
      'Âm lượng chung: giá trị gain của master trong unlock và setMuted, phải sửa cả hai nơi.',
      'Thêm hiệu ứng: thêm tên vào SfxName rồi thêm case.',
    ],
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/core/EventBus.ts': {
    summary: 'Kênh thông điệp có kiểu giữa engine và giao diện. cmd:* đi từ giao diện sang engine, còn lại đi ngược lại.',
    tweaks: ['Thêm thông điệp: khai báo trong EngineEvents rồi làm theo skill engine-command.'],
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/components/SandboxHUD.tsx'],
  },
  'src/engine/core/InputManager.ts': {
    summary: 'Gộp bàn phím, chuột và cảm ứng thành một ý định điều khiển nhân vật.',
    tweaks: [
      'Đổi phím di chuyển: MOVE_KEYS.',
      'Đổi phím đánh, chiêu, lướt, thử trúng đòn: PRESS_KEYS.',
      'Đổi phím đỡ: BLOCK_KEY.',
      'Đổi phím thì sửa cả controlList trong locale.ts.',
    ],
    related: ['src/data/locale.ts', 'src/components/ActionPad.tsx', 'src/components/VirtualJoystick.tsx'],
  },

  'src/engine/entities/Enemy.ts': {
    summary: 'Một con quái: đuổi theo người chơi, nhận đòn, choáng, bị đẩy lùi và tan biến. Không giữ mesh.',
    tweaks: [
      'Máu, tốc độ, sát thương không nằm ở đây mà ở ENEMIES trong enemies.ts.',
      'Nháy sáng, tan biến, chồm tới bao lâu: FLASH_TIME, DEATH_TIME, LUNGE_TIME.',
      'Độ nghiêng, ép dẹt, bay lơ lửng: Enemy.updateVisuals.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/entities/EnemyRenderer.ts', 'src/engine/systems/SpawnSystem.ts'],
  },
  'src/engine/entities/EnemyRenderer.ts': {
    summary: 'Vẽ cả bầy quái, mỗi loại một InstancedMesh, kèm bóng đổ đúng dáng và bóng tiếp xúc.',
    tweaks: ['Độ đậm bóng dưới chân: BLOB_OPACITY.', 'Kiểu tan biến khi chết: FRAGMENT_DISSOLVE.'],
    related: ['src/engine/entities/Enemy.ts', 'src/engine/entities/enemyArt.ts'],
  },
  'src/engine/entities/enemyArt.ts': {
    summary: 'Vẽ pixel art bốn frame di chuyển cho từng loại quái rồi đưa vào AssetRegistry với key enemy/<id>.',
    tweaks: ['Hình của từng loại: AM_HON, YEU_LANG, THACH_MA.', 'Thay bằng ảnh PNG: AssetRegistry.loadSpriteSheet, ảnh một hàng và quay mặt sang phải.'],
    related: ['src/data/enemies.ts', 'src/engine/core/AssetRegistry.ts', 'src/engine/character/CharacterPartsFactory.ts'],
  },
  'src/engine/systems/SpawnSystem.ts': {
    summary: 'Sinh các đợt quái ngoài tầm nhìn, lái cả bầy về phía người chơi, tách các con chồng nhau và xử lý cột, tường.',
    tweaks: [
      'Số quái và nhịp ra quái không nằm ở đây mà ở HORDE và WAVES trong enemies.ts.',
      'Dò điểm xuất hiện gần hay xa: SEARCH. Phần dư ngoài mép màn hình: OFFSCREEN.',
      'Lún bao nhiêu thì coi như bị con trước chắn: QUEUE_OVERLAP.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/core/SpatialHashGrid.ts', 'src/engine/sandbox/ArenaBuilder.ts'],
  },
  'src/engine/systems/EnemyAttackSystem.ts': {
    summary: 'Đòn riêng của quái: chọn con ra đòn, hiện cảnh báo đỏ trên sàn, rồi cho Yêu Lang lao tới hoặc Thạch Ma dậm đất.',
    tweaks: [
      'Tầm, sát thương, thời gian cảnh báo không nằm ở đây mà ở trường special trong enemies.ts.',
      'Số đòn cùng lúc: HORDE_COMBAT.maxSpecials và specialGap.',
      'Lao sượt qua bao xa vẫn trúng: POUNCE_MARGIN.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/entities/Enemy.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/OffscreenTracker.ts': {
    summary: 'Gom quái ngoài khung hình theo tám hướng, để CombatOverlay vẽ mũi tên.',
    tweaks: ['Số hướng: INDICATOR_SECTORS. Đổi thì sửa cả ARROWS trong CombatOverlay.tsx.'],
    related: ['src/components/CombatOverlay.tsx', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/systems/CombatSystem.ts': {
    summary: 'Kiểm tra trúng đòn: đòn của người chơi lên quái và hình nộm, quái chạm vào người chơi, và cú dội khi đỡ đòn.',
    tweaks: [
      'Luật va chạm và cú dội khi đỡ: HORDE_COMBAT trong enemies.ts.',
      'Số hiệu ứng mỗi đòn khi trúng nhiều quái: FULL_IMPACTS, DEATH_SPARKS.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/character/CharacterController.ts', 'src/engine/sandbox/VFXManager.ts'],
  },

  'src/engine/sandbox/SandboxEngine.ts': {
    summary: 'Nơi lắp ráp phía game: renderer, camera, ánh sáng, vòng lặp, phản hồi khi trúng đòn và dọn dẹp khi đóng.',
    tweaks: [
      'Góc và khoảng cách camera không nằm ở đây mà ở CAMERA_RANGES trong cameraConfig.ts.',
      'Khựng khi đánh trúng: HIT_STOP_SCALE, và thời gian khựng trong onAttack, onSkill, onPlayerHit.',
      'Rung màn hình: các lời gọi shake.',
      'Ánh sáng, sương mù, bóng đổ: buildScene. Màu sương: FOG_COLOR, khoảng sương: FOG_RANGE.',
      'Chỗ đứng của hình nộm: DUMMY_SPAWN.',
    ],
    related: ['src/data/cameraConfig.ts', 'src/engine/core/EventBus.ts', 'src/engine/sandbox/VFXManager.ts', 'src/engine/core/AudioSFX.ts'],
  },
  'src/engine/sandbox/ArenaBuilder.ts': {
    summary: 'Dựng sân đá Đạo gia phủ rêu: sàn, trận đồ, tường, cột, nền đất ngoài sân và xử lý va chạm với chúng.',
    tweaks: ['Kích thước sân: ARENA_HALF_SIZE.', 'Vị trí và cỡ cột: PILLARS.', 'Hoạ tiết sàn: paintFloor. Trận đồ giữa sân: paintMedallion. Đá của tường và cột: paintMossyStone.', 'Nền đất ngoài sân: GROUND_SIZE, paintGround. Quái nhảy qua tường cao bao nhiêu: WALL_HOP_HEIGHT.'],
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/TrainingDummy.ts': {
    summary: 'Hình nộm tập luyện, mặc định được cất, bật trong panel Kiểm tra animation: nhận đòn, cảnh báo rồi phản công, gục và đứng dậy.',
    tweaks: [
      'Máu, sát thương, nhịp đánh không nằm ở đây mà ở TRAINING_DUMMY trong characterConfig.ts.',
      'Màu cảnh báo và màu đòn: WARNING_COLOR, STRIKE_COLOR.',
      'Tốc độ ngã và đứng dậy: FALL_TIME, RISE_TIME.',
    ],
    related: ['src/data/characterConfig.ts', 'src/engine/sandbox/VFXManager.ts'],
  },
  'src/engine/sandbox/VFXManager.ts': {
    summary: 'Mọi hiệu ứng hình ảnh: kiếm khí, tia lửa, sương khinh công, sóng xung kích, trận bát quái hộ thân, kim liên và vùng cảnh báo.',
    tweaks: [
      'Hiệu ứng tung chiêu: VFXManager.skillRelease.',
      'Hoạ tiết trận pháp và hoa sen: paintBaguaSeal, paintLotus.',
      'Kiếm khí bay xa, lâu: SLASH_TRAVEL, SLASH_TIME.',
      'Hiệu ứng trúng đòn: VFXManager.impact.',
      'Vùng cảnh báo trên sàn: Telegraph.',
      'Số hiệu ứng cùng lúc: SLASH_POOL, SHOCKWAVE_POOL, FLASH_POOL.',
      'Màu lấy từ preset trong characterConfig.ts, không đặt ở đây.',
    ],
    related: ['src/data/characterConfig.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/DamageNumbers.ts': {
    summary: 'Số sát thương bay lên, vẽ chung một draw call từ một ảnh chứa các chữ số.',
    tweaks: [
      'Thời gian hiện: LIFETIME.',
      'Số lượng cùng lúc: MAX_NUMBERS.',
      'Font và viền chữ: paintDigits.',
      'Màu và cỡ do CombatSystem và SandboxEngine truyền vào khi gọi spawn.',
    ],
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },

  'src/styles/global.css': {
    summary: 'Kiểu dáng của toàn bộ giao diện game.',
    tweaks: ['Màu và khoảng cách chung: các biến ở :root.', 'Màu từng trạng thái: các quy tắc [data-state].'],
    related: ['src/components/SandboxHUD.tsx', 'src/components/ActionPad.tsx'],
  },

  'src/dev/DevPage.tsx': {
    summary: 'Trang dev này: bảng tra thông số, danh sách file và trình xem code.',
    related: ['src/dev/dev.css', 'src/dev/file-guides.ts', 'src/dev/tuning-index.ts'],
  },
  'src/dev/dev.css': {
    summary: 'Kiểu dáng của trang dev. Chỉ được nạp cùng trang dev.',
    related: ['src/dev/DevPage.tsx'],
  },
  'src/dev/file-guides.ts': {
    summary: 'Mô tả từng file mà bạn đang đọc. Viết tay, cập nhật mỗi khi thêm, đổi tên hoặc xoá file.',
    related: ['src/dev/tuning-index.ts'],
  },
  'src/dev/tuning-index.ts': {
    summary: 'Danh sách "muốn chỉnh gì thì sửa hằng số nào". Viết tay; giá trị và số dòng tự đọc từ code.',
    related: ['src/dev/file-guides.ts'],
  },
  'src/dev/source-index.ts': {
    summary: 'Đọc mã nguồn để tìm số dòng, giá trị và JSDoc của một hằng số.',
    related: ['src/dev/check-docs.ts'],
  },
  'src/dev/check-docs.ts': {
    summary: 'So mô tả và chỉ mục với code để tìm chỗ thiếu hoặc trỏ sai.',
    related: ['scripts/check-dev-docs.mjs', 'src/dev/source-index.ts'],
  },
  'src/dev/sources.ts': {
    summary: 'Nạp mã nguồn của dự án dưới dạng chuỗi cho trang dev.',
    related: ['scripts/check-dev-docs.mjs'],
  },
  'scripts/check-dev-docs.mjs': {
    summary: 'Lệnh npm run check:docs: báo lỗi nếu tài liệu trang dev không khớp với code, hoặc version trong package.json không khớp mục đầu của CHANGELOG.md.',
    related: ['src/dev/check-docs.ts', 'src/dev/sources.ts'],
  },
};

/**
 * @file Mô tả từng file trong dự án cho trang dev #/dev: file làm gì, chỉnh được gì, liên quan tới file nào.
 * `npm run check:docs` kiểm tra danh sách này có khớp với các file thật không.
 */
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
    summary: 'Điểm vào của ứng dụng. Mở game, hoặc mở trang dev khi địa chỉ bắt đầu bằng #/dev, cả trên host. Nạp font tự host (Noto Serif, Be Vietnam Pro).',
    tweaks: ['Thêm hoặc bớt độ đậm, subset của font: các dòng import @fontsource ở đầu file, theo skill ui-fonts.'],
    related: ['src/App.tsx', 'src/dev/DevPage.tsx', 'src/styles/global.css'],
  },
  'src/browserGuards.ts': {
    summary: 'Chặn menu chuột phải, bôi đen chữ, kéo thả trên toàn game, và trên bản build chặn F12, Ctrl+Shift+I/J/C, Ctrl+U. main.tsx gọi một lần.',
    tweaks: ['Chặn thêm hoặc bớt phím: INSPECT_CODES và isDevToolsShortcut.'],
    related: ['src/main.tsx', 'src/engine/core/InputManager.ts'],
  },
  'src/styles/cursors.css': {
    summary: 'Con trỏ chuột của game: phi kiếm (cả trên sân trong trận) và phi kiếm phát sáng ở chỗ bấm được.',
    tweaks: ['Đổi hình: các file svg trong src/styles/cursors/ (32x32, sửa cả hotspot nếu dời đầu mũi).', 'Chỗ nào hiện con trỏ nào: các quy tắc trong file này.'],
    related: ['src/main.tsx', 'src/styles/global.css'],
  },
  'src/App.tsx': {
    summary: 'Lắp ráp giao diện game: tạo EventBus, giữ giai đoạn của ván (menu, đang chơi, kết quả), và nối InputManager với điều khiển cảm ứng.',
    tweaks: ['Thêm một panel mới lên màn hình: đặt component trong App. HUD của trận nằm trong nhóm isPlaying để tự ẩn khi thắng, thua hoặc ở menu.'],
    related: ['src/components/GameCanvas.tsx', 'src/data/locale.ts'],
  },

  'src/data/wikiText.ts': {
    summary: 'Chữ của trang Cẩm Nang cho người mới, tiếng Việt và tiếng Anh. Tên và số liệu trong game thì trang lấy thẳng từ dữ liệu.',
    tweaks: ['Sửa lời hướng dẫn: WIKI_VI và WIKI_EN. Thêm mục mới thì thêm mã vào WikiSectionId.'],
    related: ['src/data/locale.ts', 'src/components/wiki/WikiDialog.tsx'],
  },
  'src/components/wiki/WikiDialog.tsx': {
    summary: 'Trang Cẩm Nang kín màn hình mở từ menu: mục lục, ảnh đầu trang và thứ tự các mục.',
    tweaks: ['Thứ tự mục: SECTIONS. Số hạt linh khí ở đầu trang: MOTES.'],
    related: ['src/components/MenuScreens.tsx', 'src/data/wikiText.ts'],
  },
  'src/components/wiki/WikiParts.tsx': {
    summary: 'Mảnh dùng chung của Cẩm Nang: khung mục hiện dần khi cuộn, lớp che tiết lộ nội dung, hàng thẻ chữ.',
    related: ['src/components/wiki/WikiDialog.tsx'],
  },
  'src/components/wiki/WikiBasics.tsx': {
    summary: 'Mục Nhập môn, Điều khiển và Trong trận của Cẩm Nang.',
    related: ['src/components/KeyGuide.tsx', 'src/data/wikiText.ts'],
  },
  'src/components/wiki/WikiSkills.tsx': {
    summary: 'Mục Công pháp của Cẩm Nang: chiêu, kỹ năng thường và tu vi.',
    related: ['src/data/skills.json', 'src/components/specialInfo.ts'],
  },
  'src/components/wiki/WikiWorld.tsx': {
    summary: 'Mục Ngũ hành, Tu luyện và Bí quyết của Cẩm Nang.',
    related: ['src/data/elements.ts', 'src/engine/systems/Cultivation.ts'],
  },
  'src/components/wiki/WikiFoes.tsx': {
    summary: 'Mục Ải và yêu ma của Cẩm Nang: chọn bậc, thông số từng ải, và thẻ quái, tinh anh, boss kèm máu, sát thương, khắc chế.',
    tweaks: ['Thêm một dòng thông tin của ải: stageFacts. Số của quái không sửa ở đây.'],
    related: ['src/components/wiki/foeStats.ts', 'src/components/stageInfo.ts', 'src/data/stages.ts'],
  },
  'src/components/wiki/foeStats.ts': {
    summary: 'Tính máu, sát thương và hệ số theo hệ của từng con trong một ải ở một bậc, bằng chính DifficultySystem của trận.',
    related: ['src/engine/systems/DifficultySystem.ts', 'src/data/elements.ts'],
  },
  'src/components/wiki/WikiVillage.tsx': {
    summary: 'Mục Thôn và chế tạo của Cẩm Nang: trang bị, cường hóa, luyện đan, tiến hóa chiêu, Thể Tu, treo thưởng, xếp hạng.',
    tweaks: ['Thêm một hệ thống mới: một khối Reveal ở đây và một câu trong mục village của wikiText.ts.'],
    related: ['src/data/wikiText.ts', 'src/data/gear.ts', 'src/data/alchemy.ts'],
  },
  'src/components/wiki/wiki.css': {
    summary: 'Dáng và chuyển động của trang Cẩm Nang.',
    related: ['src/components/wiki/WikiDialog.tsx', 'src/styles/global.css'],
  },
  'src/data/characterConfig.ts': {
    summary: 'Toàn bộ số cân bằng của nhân vật, đòn chém, chiêu Q, hình nộm và thời lượng đòn đánh.',
    tweaks: [
      'Máu, tốc độ, đỡ đòn, bất tử sau khi trúng đòn: CHARACTER_PRESETS.',
      'Tầm đánh, góc đánh, sát thương, chiêu: trường weapon của từng preset.',
      'Đòn nhanh hay chậm, combo, bộ nhớ phím: ANIMATION_TIMING.',
      'Linh lực, vỡ trận và đỡ hoàn hảo: GUARD. Lướt né: DASH.',
      'Trạng thái nào được ngắt trạng thái nào: STATE_PRIORITY.',
      'Máu, nhịp đánh và sát thương của hình nộm: TRAINING_DUMMY.',
      'Nhân vật dùng sprite sheet: trường spriteSheet của preset. Bố cục dự phòng: DEFAULT_SPRITE_SHEET.',
      'Skin nào khoá và nội tại của từng skin: skins.ts. Skin khi mở game: DEFAULT_PRESET.',
      'Thêm preset mới: thêm id vào PresetId và làm theo skill add-game-content.',
    ],
    related: [
      'src/data/locale.ts',
      'src/engine/character/CharacterController.ts',
      'src/engine/character/CharacterPartsFactory.ts',
      'src/components/GameHUD.tsx',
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
  'src/schema/changelog.ts': {
    summary: 'Đọc CHANGELOG.md thành từng phiên bản và thẻ phân loại, báo dòng sai mẫu, và lọc bỏ những dòng không dành cho người chơi.',
    tweaks: ['Thêm hoặc đổi thẻ: CHANGE_TAGS, rồi thêm màu trong ReleaseList.tsx, global.css và tên trong locale.ts.', 'Loại nào không hiện trong game: INTERNAL_TAGS.'],
    related: ['src/components/ChangelogDialog.tsx', 'src/dev/ChangelogView.tsx', 'src/dev/check-docs.ts'],
  },
  'src/schema/dataSchema.ts': {
    summary: 'Khuôn kiểm tra cho file JSON trong src/data/: đủ trường, đúng kiểu, đúng khoảng, đúng phiên bản. Sai thì liệt kê mọi chỗ sai rồi dừng.',
    tweaks: ['Thêm loại giá trị mới: viết một Field.', 'Đổi tên, xoá hoặc đổi nghĩa một trường: tăng version ở lời gọi loadData và trong file JSON.'],
    related: ['src/data/skills.ts', 'src/data/enemies.ts'],
  },
  'src/data/enemies.json': {
    summary: 'Chỉ số gốc của từng loại Yêu Ma và boss, gồm cả các đòn riêng.',
    tweaks: [
      'Máu, tốc độ, sát thương của từng loại quái: maxHp, moveSpeed, contactDamage.',
      'Ra từ đợt nào, nhiều hay ít: trường spawn. Tăng sức nhanh hay chậm: trường rank.',
      'Giai đoạn nổi giận: mảng phases, trường nào vắng thì lấy từ PHASE_DEFAULTS trong enemies.ts.',
      'Đòn phủ rộng không được chồng lên nhau: isExclusive.',
      'Đòn lao, đòn dậm đất, đòn xả đạn, vòng nổ quanh người chơi: mảng specials. Nhiều đòn thì dùng luân phiên.',
      'Boss: mục có rank boss, không có spawn.',
      'Ý nghĩa và đơn vị của từng trường: EnemyDefinition và EnemySpecial trong enemies.ts.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/entities/enemyArt.ts', 'src/data/difficulty.ts'],
  },
  'src/data/enemies.ts': {
    summary: 'Ý nghĩa từng trường và khuôn kiểm tra của enemies.json, giới hạn của bầy và luật va chạm với người chơi.',
    tweaks: [
      'Máu, tốc độ, sát thương không nằm ở đây mà ở enemies.json.',
      'Số quái tối đa, cỡ mỗi tốp, độ giãn của bầy: HORDE.',
      'Bao lâu quái mới gây sát thương lại, đỡ đòn hất văng mạnh nhẹ: HORDE_COMBAT.',
      'Thêm trường mới: khai báo trong interface, rồi thêm vào khuôn ENEMY hoặc SPECIAL.',
    ],
    related: ['src/data/enemies.json', 'src/schema/dataSchema.ts', 'src/engine/entities/enemyArt.ts', 'src/engine/systems/SpawnSystem.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/data/enemySprites.ts': {
    summary: 'Ảnh vẽ thay cho hình pixel của quái và boss: ảnh nào, to bao nhiêu, ô nào là dáng nào.',
    tweaks: ['To nhỏ: size.', 'Ô của từng dáng: poses, và enraged từ lúc nổi giận.', 'Đỏ lên khi lấy đà: redGlow. Nghiêng người: sway.', 'Thêm ảnh cho con khác: chạy npm run sprites:enemy rồi thêm một mục.', 'Ảnh riêng cho một tinh anh: thêm một mục bằng mã của nó trong champions.json.'],
    related: ['src/engine/entities/enemyPose.ts', 'src/engine/entities/enemyArt.ts', 'scripts/build-enemy-sheet.mjs'],
  },
  'src/data/skins.ts': {
    summary: 'Skin nào đang khoá, nội tại chỉ số và phần cộng sát thương theo hệ của từng skin.',
    tweaks: ['Khoá hay mở, nội tại, cộng theo hệ: SKINS.', 'Thứ tự trong bảng Nhân vật: SKIN_IDS.', 'Mở tạm để thử: bảng Trainer (F8), mục Skin.'],
    related: ['src/data/characterConfig.ts', 'src/components/SkinWardrobe.tsx', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/data/footRings.ts': {
    summary: 'Vòng sáng dưới chân: các kiểu vòng, và nhân vật, boss, người trong thôn nào dùng vòng nào.',
    tweaks: [
      'Sáng hay mờ, nhịp sáng tối, có xoay không: FOOT_RING_STYLES.',
      'Vòng của người chơi, mỗi skin một kiểu và màu: PRESET_FOOT_RINGS. Vòng của boss: BOSS_FOOT_RINGS. Người trong thôn: NPC_FOOT_RINGS.',
      'Thêm kiểu vòng: theo mục Vòng sáng dưới chân trong skill add-game-content.',
    ],
    related: ['src/engine/entities/FootRing.ts', 'src/data/characterConfig.ts', 'src/data/enemies.ts', 'src/data/story.ts'],
  },
  'src/data/champions.json': {
    summary: 'Chỉ số của từng tinh anh: mượn chỉ số và hình của con quái nào, to gấp mấy lần, máu và đòn riêng thêm vào.',
    tweaks: ['Trâu hay yếu: maxHp, là máu lúc mở màn.', 'Trường nào không ghi thì lấy của con gốc trong enemies.json.', 'Chân bước nhanh hay chậm: animationFps.', 'Đòn riêng: specials, cùng khuôn với enemies.json.'],
    related: ['src/data/champions.ts', 'src/data/enemies.json', 'src/data/stages.ts'],
  },
  'src/data/champions.ts': {
    summary: 'Khuôn của champions.json và chỗ ghép số liệu tinh anh với con quái gốc.',
    tweaks: ['Tinh anh nặng và đứng vững tới đâu: hàm build.', 'Tinh anh cuối mạnh thêm bao nhiêu: FINALE_BOOST.'],
    related: ['src/data/champions.json', 'src/data/enemies.ts', 'src/engine/systems/ChampionSystem.ts', 'src/engine/entities/Enemy.ts'],
  },
  'src/data/chests.ts': {
    summary: 'Các bậc rương, tỉ lệ ra, số nâng cấp mỗi bậc, nhịp mở và tầm chạm.',
    tweaks: ['Tỉ lệ và phần thưởng: CHEST_TIERS, các chance cộng lại bằng 1.', 'Mở nhanh hay chậm: CHEST_STEP.', 'Vòng quay lâu mau, mấy vòng: CHEST_WHEEL.', 'Lại gần bao nhiêu thì mở: CHEST_REACH.'],
    related: ['src/engine/systems/ChestSystem.ts', 'src/engine/sandbox/RunFlow.ts', 'src/components/ChestModal.tsx'],
  },
  'src/data/tribulation.ts': {
    summary: 'Thiên Phạt: sức mạnh một tia thiên lôi và nhịp đánh theo từng bậc.',
    tweaks: ['Báo trước bao lâu, vòng rộng, sát thương: TRIBULATION.strike.', 'Bao lâu một loạt, mấy tia: TRIBULATION.ranks.'],
    related: ['src/engine/systems/TribulationSystem.ts', 'src/engine/systems/SkyStrikes.ts', 'src/data/upgrades.ts'],
  },
  'scripts/check-gear.mjs': {
    summary: 'Cộng món tốt nhất của sáu ô theo từng chỉ số và báo lỗi nếu vượt trần. Chạy bằng npm run check:gear.',
    related: ['src/data/gear.ts'],
  },
  'src/engine/systems/Gear.ts': {
    summary: 'Tạo món, bốc món rơi và bảo hiểm, chỉ số món đang mặc, các giao dịch mặc, tháo, khoá, bán, đổi món.',
    related: ['src/data/gear.ts'],
  },
  'src/data/gear.ts': {
    summary: 'Sáu ô, bốn phẩm, hai bộ, chỉ số mỗi ô, trần, tỉ lệ rơi, sức chứa túi và kiểu dữ liệu lưu.',
    tweaks: ['Sửa chỉ số, sức mạnh phẩm hoặc trần thì chạy npm run check:gear.', 'Thêm món: thêm bộ vào GEAR_SETS rồi viết tên trong locale.ts.'],
    related: ['src/engine/systems/Gear.ts'],
  },
  'src/components/GearBag.tsx': {
    summary: 'Sáu ô đang mặc, lưới món trong túi, chế độ Bán nhiều và các nút mặc, tháo, khoá, bán.',
    related: ['src/components/InventoryDialog.tsx'],
  },
  'src/components/GearSell.tsx': {
    summary: 'Khung tính tiền và xác nhận khi bán nhiều trang bị một lượt.',
    related: ['src/components/InventoryDialog.tsx', 'src/components/GearBag.tsx'],
  },
  'src/components/GearDetail.tsx': {
    summary: 'Tên, phẩm, ô, bộ, các dòng chỉ số và chênh lệch so với món đang mặc.',
    related: ['src/components/InventoryDialog.tsx'],
  },
  'src/engine/systems/SetBonusSystem.ts': {
    summary: 'Hiệu ứng mốc 4 món: quái cháy chết thì nổ lan, đỡ hoàn hảo đóng băng quái quanh người.',
    related: ['src/data/gear.ts'],
  },
  'src/engine/entities/GearAura.ts': {
    summary: 'Hào quang kích hoạt bộ quanh người chơi: vòng dưới chân và linh khí bay.',
    related: ['src/data/footRings.ts'],
  },
  'src/data/bodyTree.ts': {
    summary: 'Cây Thể Tu: bốn cấp thân thể, nút lớn phân thân và điểm nhận được.',
    tweaks: ['Ngưỡng cấp: BODY_TIERS. Nút lớn: BODY_DECOY, BODY_WAVE. Điểm nhận được: BODY_REWARDS.'],
    related: ['src/engine/systems/BodyTree.ts'],
  },
  'src/data/bodyTree.json': {
    summary: 'Các huyệt của Vương Thể và Thần Thể: cấp, giá, huyệt cần trước, chỗ vẽ và tác dụng.',
    tweaks: ['Thêm huyệt: thêm một mục, ghi requires, rồi thêm tên vào locale.ts.'],
    related: ['src/data/bodyTree.ts'],
  },
  'src/engine/systems/BodyTree.ts': {
    summary: 'Luật cây Thể Tu: điểm, khai mở, tẩy điểm và tác dụng gộp lại.',
    related: ['src/data/bodyTree.ts'],
  },
  'src/engine/systems/BodySystem.ts': {
    summary: 'Nút lớn của cây Thể Tu: phân thân của Vương Thể và lướt chấn sóng của Thần Thể.',
    related: ['src/data/bodyTree.ts'],
  },
  'src/engine/entities/BodyPlate.ts': {
    summary: 'Danh hiệu Vương Thể, Thần Thể rực lửa trên đầu nhân vật, nằm trên dòng cảnh giới.',
    tweaks: ['Màu và độ dữ: STYLES. Độ cao: HEAD. Cỡ chữ: FONT, WORLD_WIDTH.'],
    related: ['src/engine/entities/RealmPlate.ts'],
  },
  'src/engine/entities/BodyAura.ts': {
    summary: 'Hào quang của cây Thể Tu: đốm kim quang của Vương Thể, cột khí và tia điện của Thần Thể.',
    related: ['src/engine/character/ModularCharacterRig.ts'],
  },
  'src/components/BodyTreePanel.tsx': {
    summary: 'Trang Thể Tu của bảng Nhân vật: thân người, kinh mạch phát sáng và khung huyệt.',
    related: ['src/components/CharacterDialog.tsx'],
  },
  'src/components/CultivationAssets.tsx': {
    summary: 'Hình SVG của trang Thể Tu: đế trận pháp, dấu sao bảng tổng hiệu quả, dấu tích đã khai mở.',
    related: ['src/components/BodyTreePanel.tsx'],
  },
  'src/data/power.ts': {
    summary: 'Công thức lực chiến và mức đề xuất theo ải.',
    tweaks: ['Đổi trọng số chỉ số phụ ở POWER_UTILITY.', 'Mức đề xuất của từng ải: advisedPower trong stages.ts.'],
    related: ['src/components/GearSheet.tsx', 'src/components/StageDialog.tsx'],
  },
  'src/components/GearFilter.tsx': {
    summary: 'Lọc theo phẩm và sắp xếp trang bị, kèm lực chiến khi mặc thử.',
    tweaks: ['Thêm cách sắp ở GEAR_SORTS (src/data/gear.ts) và chữ ở locale.ts.'],
    related: ['src/components/GearBag.tsx', 'src/components/GearSheet.tsx'],
  },
  'src/components/GearSetProgress.tsx': {
    summary: 'Tiến độ kích hoạt một bộ trang bị: số món, kim cương và hai mốc.',
    tweaks: ['Dáng ở .gear-sets trong global.css.'],
    related: ['src/components/GearSheet.tsx', 'src/components/GearDetail.tsx'],
  },
  'src/components/StageGear.tsx': {
    summary: 'Trang bị có thể rơi và tỉ lệ ở bảng Chọn Ải.',
    related: ['src/data/gear.ts'],
  },
  'src/components/GearSheet.tsx': {
    summary: 'Trang Trang bị của bảng Nhân vật: sáu ô quanh nhân vật, tổng chỉ số so với trần, tiến độ bộ và khung so sánh món.',
    related: ['src/components/CharacterDialog.tsx'],
  },
  'src/components/GearStat.tsx': {
    summary: 'Tên chỉ số kèm icon và màu riêng, dùng chung cho mọi chỗ hiện trang bị.',
    related: ['src/styles/global.css'],
  },
  'src/components/GearIcon.tsx': {
    summary: 'Hình tạm của sáu loại ô và khung theo phẩm.',
    related: ['src/styles/global.css'],
  },
  'src/components/GearLoot.tsx': {
    summary: 'Món nhận được và phần đổi món khi túi đầy.',
    related: ['src/components/SummaryRewards.tsx'],
  },
  'src/components/GearNotice.tsx': {
    summary: 'Báo ngắn khi nhặt được món hoặc khi túi đầy phải tự bán.',
    related: ['src/App.tsx'],
  },
  'src/data/items.ts': {
    summary: 'Vật phẩm hiếm rơi từ quái: Đan Dược hồi máu và Tụ Linh Phù hút hết Linh Khí.',
    tweaks: ['Tỉ lệ rơi và thời gian chờ giữa hai lần rơi: ITEMS.', 'Tác dụng và lượng máu hồi: trường effect trong ITEMS.', 'Tầm nhặt: ITEM_REACH.'],
    related: ['src/engine/systems/ItemSystem.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/data/difficulty.ts': {
    summary: 'Luật cân bằng chung: quái mạnh lên theo thời gian của màn, cách tạo ra mỗi đợt, nhịp lên cấp, và độ khó của từng hạng quái.',
    tweaks: [
      'Độ khó dồn về đầu hay cuối màn: PRESSURE.',
      'Lên cấp nhanh hay chậm: LEVEL_PACE, chỉnh demand trước.',
      'Máu và sát thương tăng dần: POWER_CURVE, RANK_GROWTH.',
      'Đợt đông hay thưa, dài hay ngắn: WAVE_RULES.',
      'Cách tính độ nguy hiểm và XP: THREAT.',
    ],
    related: ['src/engine/systems/DifficultySystem.ts', 'src/data/stages.ts', 'src/data/enemies.ts', 'src/data/upgrades.ts'],
  },
  'src/data/story.ts': {
    summary: 'Cốt truyện đi lại được: thôn, người trong thôn, và mọi đoạn thoại bằng tiếng Việt và tiếng Anh.',
    tweaks: [
      'Lời thoại: DIALOGUES. Tên, vai trò và chân dung người nói: SPEAKERS. Tốc độ chữ chạy: DIALOGUE_SPEED.',
      'Chỗ xuất hiện, cổng thôn, ải sau cổng: VILLAGE.',
      'Người cha đứng đâu, to nhỏ, nhịp cử động, đứng xa bao nhiêu thì nói chuyện được: NPCS.',
      'Viên châu của Tư Đồ Nam và truyền tống trận: PEARL, PORTAL.',
      'Khi nào nói đoạn nào không nằm ở đây mà ở StoryFlow.ts. Đổi mã trong STORY_FLAGS thì phải nâng cấp bản lưu.',
    ],
    related: ['src/engine/sandbox/StoryFlow.ts', 'src/engine/sandbox/VillageScene.ts', 'src/components/DialogueBox.tsx', 'src/engine/core/SaveStore.ts'],
  },
  'src/data/films.json': {
    summary: 'Các cảnh của mọi đoạn phim (phim mở đầu, phim giới thiệu ải): hình, lời dẫn hai thứ tiếng, giọng đọc và hướng trôi của hình.',
    tweaks: ['Đổi lời dẫn tiếng Việt, rate hoặc pitch: chạy lại scripts/voice/generate_film_voices.py kèm mã phim. seconds do script tự ghi.', 'Hình phóng vào hay thu ra, quanh điểm nào: zoom, focusX, focusY. Trượt dọc để phụ đề không che nhân vật: lift.'],
    related: ['src/data/films.ts', 'src/components/FilmPlayer.tsx'],
  },
  'src/data/films.ts': {
    summary: 'Khuôn kiểm tra của films.json, phim nào chiếu trước ải nào, đường dẫn hình và tiếng của từng cảnh, và nhịp chung của phim.',
    tweaks: ['Lặng bao lâu trước và sau giọng đọc, tối lại và sáng lên nhanh chậm: FILM_TIMING.', 'Gắn phim cho ải: STAGE_FILMS, và một mục trong FILM_FLAGS, films.json, films của locale.ts.', 'Phim nhặt Thiên Nghịch Châu chiếu trong thôn: PEARL_FILM.'],
    related: ['src/data/films.json', 'src/components/FilmPlayer.tsx', 'src/engine/sandbox/StoryFlow.ts'],
  },
  'src/data/arenas.ts': {
    summary: 'Các sân đấu và thôn: cỡ sân, cột và nhà cản đường, màu trời và ánh sáng, thư mục hình.',
    tweaks: [
      'Cỡ sân, vật cản: halfSize, pillars, buildings. Sân dựng bằng Blender thì phải sửa kèm script rồi xuất lại.',
      'Màu trời và sương, nắng, ánh sáng chung: skyColor, sun, ambient. Đổi hướng nắng (sun.from) thì sửa cả SUN trong script Blender rồi xuất lại bóng.',
      'Sân mới: thêm mã vào ArenaId và mục trong ARENAS, rồi trỏ tới từ arena của một màn trong stages.ts.',
    ],
    related: ['src/data/stages.ts', 'src/engine/sandbox/ArenaBuilder.ts', 'src/engine/sandbox/arenaModel.ts'],
  },
  'src/data/mindSea.ts': {
    summary: 'Số liệu của sân Tâm Hải (trận Tâm ma): cỡ đài tròn, màu nước và trận đồ, độ soi bóng, mảnh trôi và sét xa.',
    tweaks: ['Đài rộng bao nhiêu lúc đầu và lúc cuối: radius, rageRadius, rageTime.', 'Màu: water, glow. Bóng soi đậm nhạt: reflection.'],
    related: ['src/engine/sandbox/mindSeaModel.ts', 'src/engine/systems/MindSeaSystem.ts', 'src/data/tamMa.ts'],
  },
  'src/data/surfaces.ts': {
    summary: 'Vân nổi của đá, gỗ, rơm, đất, cỏ; màu đường đất, mặt nước, gió, đèn lồng và hạt bay.',
    tweaks: ['Vân to nhỏ, nổi, đậm: SURFACES.', 'Màu đường đất: PATH.', 'Màu nước, gợn, lấp lánh: WATER.', 'Cỏ và cây lay mạnh nhẹ: WIND.', 'Đèn lồng sáng, nhấp nháy: LANTERN. Hạt bay của từng sân: motes trong arenas.ts.'],
    related: ['src/engine/sandbox/surfaceMaterial.ts', 'src/engine/sandbox/ArenaAmbience.ts', 'scripts/build-surface-art.mjs'],
  },
  'src/data/environment.ts': {
    summary: 'Các loại vật vỡ được trên sân và phản ứng của chúng, lực của từng hành động, cỏ rạp, dấu vết của chiêu, lá bay, đom đóm tản ra, gà chó trong thôn và khói bếp.',
    tweaks: ['Chiêu nào để lại vết cháy, vết nứt: GROUND_MARKS.', 'Lá và cỏ vụn: LITTER. Đom đóm dạt ra: MOTE_SCATTER.', 'Chum, sọt bền bao nhiêu, vỡ ra gì, rơi gì: PROPS.', 'Bước chân, lướt, chém mạnh bao nhiêu: IMPULSES.', 'Cỏ ngả, đung đưa: GRASS_BEND.', 'Trần số lần rơi Linh Khí: DROPS_PER_RUN. Mọc lại: PROP_RESPAWN.', 'Đặt vật ở đâu: props trong arenas.ts.'],
    related: ['src/engine/systems/EnvironmentSystem.ts', 'src/engine/systems/environmentReactions.ts', 'src/engine/entities/propArt.ts', 'src/data/arenas.ts'],
  },
  'src/data/stages.ts': {
    summary: 'Các màn chơi: đánh ở sân nào, có những quái nào, dài bao lâu, boss nào ở cuối, và nhịp của trận boss.',
    tweaks: [
      'Sân, vùng trên bản đồ và các loại quái của màn: arena, region và enemies trong STAGES.',
      'Cảnh boss xuất hiện dài bao lâu, camera tiến gần bao nhiêu: intro, introReturn, introZoom trong BOSS_FLOW.',
      'Bao lâu thì boss ra, cấp tối đa: durationMinutes và maxLevel trong STAGES.',
      'Cả màn khó hơn, đông hơn, hoặc boss trâu hơn: power, budget, bossHp.', 'Chỉ sát thương của cả màn hoặc của tinh anh: damage, championDamage.',
      'Màn chọn sẵn: DEFAULT_STAGE.',
      'Cảnh báo bao lâu, chạy chậm bao lâu khi kết thúc: BOSS_FLOW.',
      'Rào trận pháp rộng bao nhiêu, màu gì: BOSS_BARRIER.',
    ],
    related: ['src/data/arenas.ts', 'src/data/difficulty.ts', 'src/engine/systems/BossSystem.ts', 'src/data/locale.ts', 'src/data/regions.ts', 'src/components/StageDialog.tsx'],
  },
  'src/data/tiers.ts': {
    summary: 'Ba bậc độ khó của ải (Thường, Khó, Hiểm): hệ số máu, sát thương, tốc độ chạy, Linh Thạch, XP, trần cấp, số tinh anh thêm và luật mở bậc.',
    tweaks: ['Bậc khó hơn hay dễ hơn, thưởng nhiều hay ít: TIERS.', 'Tinh anh thêm ra lúc nào: TIER_CHAMPION_PLAN.', 'Điều kiện mở bậc: isTierOpen. Chữ hiển thị: tiers trong locale.ts.'],
    related: ['src/engine/systems/DifficultySystem.ts', 'src/engine/sandbox/RunFlow.ts', 'src/components/TierPicker.tsx', 'src/data/stages.ts'],
  },
  'src/data/challenges.ts': {
    summary: 'Thử thách và thành tựu: danh sách, điều kiện và phần thưởng (Linh Thạch một lần, skin hoặc chiêu).',
    tweaks: ['Đổi mức thưởng hay điều kiện: CHALLENGES.', 'Ba thử thách trong trận tính từ ải nào: CHALLENGE_FIRST_STAGE.', 'Tên và mô tả: challenges trong locale.ts. Chiêu thưởng còn phải gắn mốc ở SKILL_UNLOCKS.'],
    related: ['src/engine/systems/Challenges.ts', 'src/data/unlocks.ts', 'src/components/ChallengeBoard.tsx'],
  },
  'src/engine/systems/Challenges.ts': {
    summary: 'Xét thử thách nào đã đạt (từ ô lưu hoặc từ trận vừa thắng) và trao thưởng đúng một lần.',
    tweaks: ['Số liệu nằm ở challenges.ts. Loại điều kiện mới thì thêm vào ChallengeGoal và isMet.'],
    related: ['src/data/challenges.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/core/SaveStore.ts'],
  },
  'src/components/ChallengeBoard.tsx': {
    summary: 'Trang Thử thách của bảng Nhân vật: lưới thử thách, khung điều kiện, tiến độ và phần thưởng.',
    tweaks: ['Dáng: .challenge-* trong global.css. Chữ: challenges trong locale.ts.'],
    related: ['src/components/CharacterDialog.tsx', 'src/data/challenges.ts'],
  },
  'src/components/ChallengeNotice.tsx': {
    summary: 'Dòng báo thử thách vừa đạt ở bảng tổng kết và bảng chúc mừng Trúc Cơ.',
    tweaks: ['Dáng: .challenge-earned trong global.css.'],
    related: ['src/components/SummaryRewards.tsx', 'src/components/BreakthroughDone.tsx', 'src/components/DuelHUD.tsx'],
  },
  'src/components/ChallengeClaimed.tsx': {
    summary: 'Bảng "Đã nhận" ở thôn cho những thưởng thử thách được trao lúc mở ô lưu.',
    tweaks: ['Câu chữ: claimedTitle, claimedText, claimedConfirm trong challenges của locale.ts.'],
    related: ['src/App.tsx', 'src/components/ChallengeNotice.tsx'],
  },
  'src/components/challengeText.ts': {
    summary: 'Viết phần thưởng của một thử thách thành lời.',
    tweaks: ['Câu chữ: stones, skin, art trong challenges của locale.ts.'],
    related: ['src/data/challenges.ts'],
  },
  'src/components/formatNumber.ts': {
    summary: 'Viết số Linh Thạch có dấu phân cách hàng nghìn theo ngôn ngữ đang chọn.',
    tweaks: ['Mã vùng của từng ngôn ngữ: numberLocale trong locale.ts.'],
    related: ['src/data/locale.ts'],
  },
  'src/data/regions.ts': {
    summary: 'Bản đồ thiên hạ: năm chương và khu Luyện tập, mỗi vùng một tranh nền.',
    tweaks: ['Đổi tranh của một chương: art trong REGIONS.', 'Vùng mới: thêm mã vào RegionId và mục trong REGIONS, rồi viết tên và câu dẫn ở regions trong locale.ts.'],
    related: ['src/data/stages.ts', 'src/components/StageDialog.tsx', 'src/data/locale.ts'],
  },
  'src/data/characterScreen.ts': {
    summary: 'Tranh nền của bảng Nhân vật và chỗ đứng của từng tầng trên đường leo núi.',
    tweaks: ['Đổi tranh: CHARACTER_SCREEN.art, rồi chấm lại route theo sườn núi.', 'Số điểm trong route phải bằng số tầng cộng một, điểm cuối là cảnh giới kế.'],
    related: ['src/components/CharacterDialog.tsx', 'src/components/RealmRoute.tsx', 'src/data/cultivation.ts'],
  },
  'src/data/menuBackgrounds.ts': {
    summary: 'Các hình nền của màn hình bắt đầu và thời gian đứng lại của mỗi hình.',
    tweaks: ['Thêm, bớt hoặc đổi thứ tự hình: MENU_BACKGROUNDS. File đặt trong public/assets/menu/.', 'Đổi hình nhanh hay chậm: MENU_BACKGROUND_SECONDS.'],
    related: ['src/components/MenuBackdrop.tsx'],
  },
  'src/data/music.ts': {
    summary: 'Các bản nhạc nền: file nào, dài bao lâu, độ to của nhạc trong game, và mức của giọng nói.',
    tweaks: ['Giọng nói to nhỏ, tiếng hô cách nhau bao lâu, nhạc nhỏ lại bao nhiêu khi có thoại: VOICE_MIX.', 'Nhạc to nhỏ, mức khi tạm dừng, chuyển bản nhanh chậm: MUSIC_MIX.', 'Thay bằng file khác: đổi file và seconds trong MUSIC. File phải có thêm MUSIC_OVERLAP giây đầu bản ở cuối.'],
    related: ['src/engine/core/MusicPlayer.ts', 'scripts/music/tracks.ts', 'scripts/render-music.mjs'],
  },
  'src/data/tamMa.ts': {
    summary: 'Độ kiếp và trận Tâm ma: cần bậc nào, boss nào, sân nào, hệ số sức mạnh, và số đòn trúng cho từng phẩm.',
    tweaks: ['Máu, sát thương, tốc độ nhân thêm: scale trong TAM_MA. Đổi sân: arena.', 'Trúng tối đa bao nhiêu đòn thì được phẩm nào: GRADES, hàm tamMaGrade đọc bảng đó.', 'Đòn của bóng (cả lôi kiếp ở giai đoạn 2): mục tam_ma trong enemies.json.'],
    related: ['src/data/enemies.json', 'src/engine/systems/DuelSystem.ts', 'src/components/DuelHUD.tsx'],
  },
  'src/data/tips.ts': {
    summary: 'Danh sách mẹo chơi trong trận, thứ tự ưu tiên, nhịp hiện và các ngưỡng để hiện.',
    tweaks: ['Hiện bao lâu, cách nhau bao lâu, từ lúc nào: TIP_RULES.', 'Thêm mẹo: thêm vào TIP_IDS, viết lời ở tips trong locale.ts, rồi thêm điều kiện ở match trong GameTips.tsx.'],
    related: ['src/components/GameTips.tsx', 'src/data/locale.ts'],
  },
  'src/data/graphics.ts': {
    summary: 'Hai mức đồ hoạ Cao và Cân bằng, tone mapping, quầng sáng và phản chiếu môi trường.',
    tweaks: ['Mỗi mức có gì: GRAPHICS.', 'Độ sáng và kiểu màu của cảnh: TONE.', 'Quầng sáng mạnh, rộng bao nhiêu: BLOOM.', 'Đá, gỗ bóng hay nhám, đèn sáng bao nhiêu: ENVIRONMENT.'],
    related: ['src/engine/sandbox/GraphicsPipeline.ts', 'src/engine/sandbox/arenaModel.ts', 'src/components/SettingsDialog.tsx'],
  },
  'src/data/settings.ts': {
    summary: 'Cài đặt của người chơi: ngôn ngữ, âm lượng, mức đồ hoạ, cảnh báo chiêu của boss, rung màn hình, cỡ HUD, mẹo chơi, mô tả kỹ năng, và số ô lưu.',
    tweaks: ['Mức mặc định và khoảng của thanh trượt: SETTING_RANGES.', 'Số ô lưu: SAVE_SLOTS.', 'Đổi bề ngang của BattleBar thì sửa HUD_WIDTH theo.', 'Thêm một cài đặt: thêm vào Settings, DEFAULT_SETTINGS, rồi sanitizeSettings trong SaveStore.ts.'],
    related: ['src/engine/core/SaveStore.ts', 'src/components/SettingsDialog.tsx', 'src/data/locale.ts'],
  },
  'src/data/swordStrike.ts': {
    summary: 'Chỉ số của Nhất Kiếm Trảm, chiêu có sẵn ở phím E: đường kiếm khí bay thẳng, xuyên qua quái.',
    tweaks: ['Hồi chiêu: cooldown.', 'Sát thương và đẩy lùi: damage, knockback.', 'Bay xa, nhanh, rộng: distance, speed, radius.', 'Màu: color.'],
    related: ['src/engine/systems/SwordStrikeSystem.ts', 'src/components/specialInfo.ts'],
  },
  'src/data/spells.ts': {
    summary: 'Số liệu của các chiêu đặc biệt chạy theo khung chung: Hoả Xà Thuật, Băng Trùy Thuật, Thanh Đằng Thuật, Trấn Sơn Ấn và Cửu U Trấn Hồn.',
    tweaks: ['Hồi chiêu, sát thương mỗi nhịp, số nhịp, quãng giữa hai nhịp: cooldown, damage, pulses, interval.', 'Hoả Xà Thuật xa và rộng: reach, halfAngle (radian). Các chiêu còn lại rộng: radius.', 'Thanh Đằng Thuật giữ chân bao lâu: root. Trấn Sơn Ấn rơi nhanh hay chậm: delay.', 'Hoả Xà Thuật bớt bao nhiêu sát thương nhận vào lúc phun: guard.', 'Cửu U Trấn Hồn kéo mạnh hay nhẹ: pull. Cú nổ cuối: blast.', 'Ngắm xa bao nhiêu: range. Không dùng chuột thì đánh cách người bao xa: SPOT_FORWARD. Cách mép sân: SPOT_MARGIN.', 'Đẩy lùi, màu, tiếng, độ rung: knockback, color, sound, shake.', 'Thêm chiêu: thêm mã vào SPELL_IDS và một mục trong SPELLS, rồi điền các chỗ TypeScript báo thiếu và màu biểu tượng trong global.css.'],
    related: ['src/engine/systems/SpellSystem.ts', 'src/data/skills.ts', 'src/data/unlocks.ts', 'src/data/elements.ts', 'src/components/specialInfo.ts'],
  },
  'src/data/unyieldingFist.ts': {
    summary: 'Bất Khuất Quyền mạnh thêm bao nhiêu khi mất máu, và mức trần.',
    tweaks: ['Trần của phần cộng thêm: maxBonus. Còn bao nhiêu máu thì được cộng hết: fullAt.', 'Từ mức nào thì ô chiêu ghi số và tay phát sáng: showFrom.', 'Sát thương gốc, bán kính, hồi chiêu: weapon.slam trong characterConfig.ts.'],
    related: ['src/data/characterConfig.ts', 'src/engine/sandbox/PlayerActions.ts', 'src/components/BattleBar.tsx', 'src/components/specialInfo.ts'],
  },
  'src/data/dragonPalm.ts': {
    summary: 'Chỉ số của Giáng Long Chưởng, chiêu rồng dùng chung cho mọi nhân vật, là một trong năm chiêu chọn được cho phím E và R.',
    tweaks: ['Số vòng xoay quanh nhân vật, bán kính, tốc độ và sát thương lúc xoay: orbit. Thử nhanh bằng thanh kéo trong bảng Debug, khoảng kéo ở DRAGON_TURNS.', 'Bay xa, nhanh, uốn rộng: distance, speed, sway, wavelength.', 'Sát thương khi xuyên và khi nổ: pierce, blast.', 'Hồi chiêu: cooldown.'],
    related: ['src/engine/systems/DragonSystem.ts', 'src/engine/entities/dragonArt.ts'],
  },
  'src/data/elements.ts': {
    summary: 'Các hệ sát thương, kỹ năng và chiêu nào thuộc hệ nào, hệ nào khắc hệ nào, và ai miễn nhiễm hệ của chính mình.',
    tweaks: ['Cho một kỹ năng mang hệ: thêm dòng vào ELEMENT_OF.', 'Thêm hệ mới: DAMAGE_ELEMENTS, rồi chữ elements và immunities trong locale.ts, màu trong global.css, biểu tượng trong ElementBadge.tsx.', 'Vòng khắc chế và phần trăm: COUNTERS, COUNTER_DAMAGE.', 'Quái thuộc hệ nào: elements trong enemies.json. Miễn nhiễm tự suy ra ở isImmuneTo.'],
    related: ['src/data/afflictions.ts', 'src/engine/systems/CombatSystem.ts', 'src/data/enemies.ts', 'src/data/skills.ts'],
  },
  'src/data/afflictionIcons.ts': {
    summary: 'Hình của từng biểu tượng hiệu ứng bất lợi, dùng chung cho biểu tượng trên đầu quái và trên khung thông tin boss.',
    tweaks: ['Đổi hình hoặc màu một biểu tượng: AFFLICTION_ICONS.'],
    related: ['src/data/afflictions.ts', 'src/engine/entities/AfflictionMarks.ts', 'src/components/BossAfflictions.tsx'],
  },
  'src/data/afflictions.ts': {
    summary: 'Hiệu ứng bất lợi mà mỗi hệ để lại trên quái: Kim phá giáp, Mộc độc, Thủy làm chậm rồi đóng băng, Hỏa thiêu đốt, Thổ choáng. Kèm độc của quái lên người chơi, cỡ và chỗ đặt biểu tượng cùng hình trên thân.',
    tweaks: ['Cháy mạnh hay lâu: ratio, seconds của fire trong AFFLICTIONS.', 'Chậm bao nhiêu, mấy lần trúng thì đóng băng, nghỉ bao lâu: slow, stacks, rest của water.', 'Hạng nào bị đóng băng, chậm tối đa bao nhiêu: freeze, maxSlow. Hạng nào bị choáng: seconds của earth. Hiệu ứng trên quái ngắn đi bao nhiêu: AFFLICTION_RESIST.', 'Phá giáp và độc: metal, wood trong AFFLICTIONS. Trần của mọi thứ làm quái đau hơn: MAX_DAMAGE_TAKEN.', 'Độc của Độc Chu lên người chơi: PLAYER_POISON.', 'Biểu tượng to hay cao: AFFLICTION_MARK.', 'Hình trên thân to, đậm: AFFLICTION_BODY.', 'Chữ "Đóng băng!" dày hay thưa: FROZEN_WORD_GAP.'],
    related: ['src/data/elements.ts', 'src/engine/entities/Afflictions.ts', 'src/engine/systems/AfflictionSystem.ts', 'src/engine/entities/AfflictionMarks.ts'],
  },
  'src/data/serpentDragon.ts': {
    summary: 'Số liệu của boss Thanh Mộc Giao Long: cỡ rồng, độ uốn, đường bay, động tác ra đòn, hiệu ứng uy áp, tiếng gầm, trời giông, và số đo các phần hình.',
    tweaks: ['Dài và dày: length, thickness.', 'Uốn nhiều hay ít: weave. Vào cua gắt hay mềm: turnRate, turnEase. Nhấp nhô: bob, hover.', 'Đường bay: orbitRadius, orbitTime, sweepAngles. Tốc độ thật là moveSpeed trong enemies.json.', 'Động tác vào sân và từng đòn trong SERPENT_MOVES: arrival, coil, whip, dive. Thân dày bao nhiêu khi trúng đòn: hit.', 'Uy áp trong SERPENT_AURA: khói storm, mây cloud, đợt sét lớn lightning, sét thường trực arcs, mắt eyes, bụi dust, lá leaves, màu thân bodyTint.', 'Tiếng gầm trong SERPENT_ROAR: bao lâu một lần rest, ngẩng cao lift, sóng khí waves và rings, rung shake, Long Châu orb.', 'Trời giông trong SERPENT_STORM: tối bao nhiêu light và scenery, màu tint và sky, chớp xa flash.'],
    related: ['src/engine/entities/SerpentAura.ts', 'src/engine/entities/SerpentDragon.ts', 'src/engine/systems/SerpentBossSystem.ts', 'src/engine/sandbox/SerpentStorm.ts', 'scripts/build-dragon-art.mjs'],
  },
  'src/data/baguaStrike.ts': {
    summary: 'Chỉ số của Bát Hoang Lục Hợp, Duy Ngã Độc Tôn, chiêu dịch chuyển tám góc. Mở bằng thử thách thắng Cửu U Yêu Vương bậc Hiểm (SKILL_UNLOCKS trong unlocks.ts).',
    tweaks: ['Trận to nhỏ: radius.', 'Nhịp dịch chuyển, nối trận và tan: blinkInterval, linkTime, fadeTime.', 'Sát thương và tầm nổ: blast.', 'Hồi chiêu: cooldown.'],
    related: ['src/engine/systems/BaguaSystem.ts', 'src/engine/character/CharacterController.ts'],
  },
  'src/data/freezeSpell.ts': {
    summary: 'Chỉ số của Định Thân Thuật: vòng khí giữ yên quái rồi trừ máu theo phần trăm.',
    tweaks: ['Vòng khí lan nhanh chậm: speed. Tầm luôn là cả sân đang đi được.', 'Đứng yên bao lâu, mất bao nhiêu máu, theo từng hạng quái: effects.', 'Hồi chiêu: cooldown.'],
    related: ['src/engine/systems/FreezeSystem.ts', 'src/engine/entities/Enemy.ts', 'src/components/specialInfo.ts'],
  },
  'src/data/rainSpell.ts': {
    summary: 'Chỉ số của Hoán Vũ: mưa bao lâu, nhân vật nhanh hơn, quái chậm và chịu thêm sát thương bao nhiêu.',
    tweaks: ['Mưa bao lâu: duration.', 'Hồi chiêu, tính từ lúc tạnh: cooldown.', 'Tốc độ nhân vật và quái: moveSpeed, enemyPace.', 'Quái nhận thêm sát thương: damageTaken.'],
    related: ['src/engine/systems/RainSystem.ts', 'src/engine/systems/HordeCondition.ts', 'src/components/specialInfo.ts'],
  },
  'src/data/spriteEffects.ts': {
    summary: 'Bảng khai báo các hiệu ứng sprite sheet (pixelfx, và cú nổ Cửu U Trấn Hồn dựng bằng Blender): ảnh, lưới frame, tốc độ, cỡ. Đang thử nghiệm.',
    tweaks: ['To nhỏ, nhanh chậm: pixelSize, fps trong SPRITE_EFFECTS.', 'Bật sẵn hay không: DEFAULT_SPRITE_EFFECTS_ENABLED.', 'Xuất lại ảnh: public/assets/effects/pixelfx/README.md, còn cú nổ Cửu U Trấn Hồn là scripts/blender/soul_blast.py.'],
    related: ['src/engine/sandbox/SpriteEffects.ts', 'src/engine/sandbox/VFXManager.ts'],
  },
  'src/data/economy.ts': {
    summary: 'Tiền Linh Thạch: mỗi hạng quái cho bao nhiêu, thắng được thưởng thêm bao nhiêu.',
    tweaks: ['Tiền theo hạng quái: STONES.perKill.', 'Thưởng khi thắng: STONES.victory.', 'Nhiều hay ít tiền ở mọi ải: STONES.gain.', 'Đổi xong thì chạy máy chơi thử của skill balance-game, dòng stones là số nhặt được mỗi ván.'],
    related: ['src/data/cultivation.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/core/deal.ts'],
  },
  'src/data/cultivation.ts': {
    summary: 'Cảnh giới Ngưng Khí: 9 tầng, mỗi tầng ba kì, mỗi bậc tăng bao nhiêu, giá bao nhiêu Linh Thạch, và ba mốc đổi cách chơi.',
    tweaks: ['Mỗi bậc tăng bao nhiêu sát thương và máu: CULTIVATION.gain, tổng đang là 40%.', 'Giá: CULTIVATION.cost.', 'Mốc tầng 3, 6, 9 cho gì: CULTIVATION.perks.', 'Bản lưu chỉ nhớ số bậc, nên đổi giá hoặc mức tăng không cần nâng cấp bản lưu.'],
    related: ['src/engine/systems/Cultivation.ts', 'src/components/CultivationPanel.tsx', 'src/data/economy.ts'],
  },
  'src/data/breakthrough.ts': {
    summary: 'Nhịp của hiệu ứng lúc lên bậc ở trang Tu luyện: hạt ngọc bay, số chạy, chữ nổi, đường sáng dần, biển ngang và lời khen của Tư Đồ Nam.',
    tweaks: ['Mọi khoảng thời gian và số hạt: BREAKTHROUGH.', 'Hình dáng nằm ở các class .realm-raise, .realm-fresh, .stone-flight, .breakthrough trong global.css.'],
    related: ['src/components/useBreakthrough.ts', 'src/components/BreakthroughBanner.tsx', 'src/components/StoneFlight.tsx', 'src/data/cultivation.ts'],
  },
  'src/data/stats.ts': {
    summary: 'Danh sách chỉ số mà tu vi, và sau này là trang bị, thay đổi được, cùng cách khai báo một dòng cộng hoặc nhân.',
    tweaks: ['Thêm chỉ số: thêm vào StatId, STAT_IDS, STAT_GROUPS, giá trị gốc ở STAT_BASE.', 'Trần của chỉ số: STAT_CAPS.'],
    related: ['src/engine/systems/StatSheet.ts', 'src/data/upgrades.ts'],
  },
  'src/data/skills.json': {
    summary: 'Chỉ số từng cấp và dạng tối thượng của các kỹ năng thường.',
    tweaks: ['Sát thương, hồi chiêu, số kiếm, bán kính: levels.', 'Tối thượng cần tu vi nào, mạnh ra sao: ultimate.', 'Ý nghĩa và đơn vị của từng trường: các interface trong skills.ts.'],
    related: ['src/data/skills.ts', 'src/data/locale.ts', 'src/components/upgradeIcons.tsx'],
  },
  'src/data/skills.ts': {
    summary: 'Ý nghĩa từng trường và khuôn kiểm tra của skills.json, và số ô kỹ năng.',
    tweaks: ['Chỉ số không nằm ở đây mà ở skills.json.', 'Thêm trường mới: khai báo trong interface, rồi thêm vào khuôn SKILL.', 'Số ô kỹ năng thường (mang vào và học trong ván) ở BASE_SKILL_SLOTS và SKILL_SLOT_UNLOCKS trong unlocks.ts.', 'Ô E và R mở ở cấp mấy: SPECIAL_SLOT_LEVELS. Hai chiêu mặc định: DEFAULT_LOADOUT.'],
    related: ['src/data/skills.json', 'src/schema/dataSchema.ts', 'src/engine/systems/SkillSystem.ts', 'src/engine/systems/UpgradeSystem.ts', 'src/data/locale.ts'],
  },
  'src/data/fiveElements.ts': {
    summary: 'Kích hoạt ngũ hành: luật đủ năm hệ, số liệu Ngũ Hành Đại Trận và tầm của Ngũ Hành Quyền.',
    tweaks: ['Trận bao lâu một lần, mạnh và rộng bao nhiêu: FIVE_FORMATION.', 'Ngũ Hành Quyền rộng gấp mấy: FIVE_FIST_REACH.', 'Màu từng hệ trong trận: FIVE_ELEMENT_COLORS.'],
    related: ['src/data/elements.ts', 'src/engine/systems/FiveElementsSystem.ts', 'src/engine/sandbox/PlayerActions.ts'],
  },
  'src/data/skinSkills.ts': {
    summary: 'Chiêu Q riêng của từng skin: kiểu chiêu, tên, số liệu Hồn Phiên và Huyền Băng Kiếm cùng bản đủ ngũ hành.',
    tweaks: ['Hồn Phiên: SOUL_BANNER và FIVE_BANNERS.', 'Huyền Băng Kiếm: FROST_SWORD và FIVE_SWORD.', 'Tổng sát thương, bán kính, hồi chiêu: weapon.slam trong characterConfig.ts.'],
    related: ['src/data/characterConfig.ts', 'src/data/unyieldingFist.ts', 'src/engine/systems/SkinSkillSystem.ts', 'src/engine/sandbox/PlayerActions.ts'],
  },
  'src/data/unlocks.ts': {
    summary: 'Các mốc người chơi đạt được, và kỹ năng nào, màn nào mở ở mốc nào.',
    tweaks: ['Đổi thứ tự mở màn: STAGE_UNLOCKS, null là mở sẵn.', 'Đổi cách mở một kỹ năng: SKILL_UNLOCKS, null là có sẵn từ đầu, HIDDEN là cất đi.', 'Thêm loại mốc: MILESTONES, rồi gọi RunFlow.reach lúc đạt và thêm câu chữ trong milestoneText.ts, locale.ts.'],
    related: ['src/engine/systems/SkillCollection.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/core/SaveStore.ts', 'src/components/LoadoutDialog.tsx'],
  },
  'src/data/upgrades.ts': {
    summary: 'Tu vi bị động, Thẻ Nghịch Thiên, trọng số bốc thẻ, lượt đổi thẻ và bỏ qua, và Linh Khí.',
    tweaks: [
      'Số của Thẻ Nghịch Thiên: PACTS; thẻ sống lại: PACT_REVIVE, REVIVE_GUARD; số thẻ nhiều nhất mỗi trận: PACT_LIMIT.',
      'Mỗi cấp tu vi tăng bao nhiêu: PASSIVES.',
      'Gom thẻ từ cấp mấy, mấy thẻ mở bảng một lần: CARD_BATCH.',
      'Số lượt đổi thẻ, bỏ qua và máu hồi khi bỏ qua: REROLLS, SKIPS, SKIP_HEAL.',
      'Thẻ nào hay ra: weight trong PASSIVES và SKILL_WEIGHT.',
      'Tầm hút Linh Khí: XP_ORB.magnetRadius.',
    ],
    related: ['src/engine/systems/UpgradeSystem.ts', 'src/engine/systems/PickupSystem.ts', 'src/components/LevelUpModal.tsx'],
  },
  'src/data/locale.ts': {
    summary: 'Mọi chữ hiển thị trong game, bản tiếng Việt và tiếng Anh.',
    tweaks: [
      'Đổi câu chữ: sửa trong vi và en.',
      'Đổi ngôn ngữ mặc định: DEFAULT_LANG.',
      'Thêm chữ mới: thêm khoá vào Strings rồi điền cả hai ngôn ngữ.',
    ],
    related: ['src/components/GameHUD.tsx', 'src/components/AnimationInspector.tsx'],
  },

  'src/components/GameCanvas.tsx': {
    summary: 'Tạo SandboxEngine trên thẻ canvas và huỷ nó khi unmount. Hiện thông báo nếu máy không chạy được WebGL.',
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/components/GameHUD.tsx': {
    summary: 'Góc trên bên trái: nút nhỏ có số version (đọc từ package.json), bấm vào mới mở tắt tiếng, ngôn ngữ và bảng phím. Kèm chữ combo. Trên cảm ứng luôn mở, có thêm máu, linh lực và số liệu của ván.',
    tweaks: ['Mở sẵn hay thu gọn: giá trị đầu của isOpen.', 'Hình dáng nút: .hud-toggle trong global.css.'],
    related: ['src/data/locale.ts', 'src/engine/core/EventBus.ts', 'src/styles/global.css'],
  },
  'src/components/BossAfflictions.tsx': {
    summary: 'Các hiệu ứng bất lợi boss đang dính, kèm số tầng, ở góc phải ngay dưới thanh máu của boss.',
    tweaks: ['Hiện hiệu ứng nào, thứ tự: SHOWN.', 'Cỡ, chỗ đặt: .boss-afflictions trong global.css.', 'Hình: AFFLICTION_ICONS trong afflictionIcons.ts.'],
    related: ['src/components/BossHUD.tsx', 'src/data/afflictionIcons.ts', 'src/engine/entities/Afflictions.ts'],
  },
  'src/components/BossHUD.tsx': {
    summary: 'Chữ báo boss giáng lâm và nổi giận, và thanh máu của boss có vạch đổi giai đoạn.',
    tweaks: ['Chữ nổi giận hiện bao lâu: PHASE_NOTICE.', 'Vị trí, màu, nhịp nháy: .boss-warning, .boss-bar, .boss-meter, .boss-mark trong global.css.', 'Tên boss và câu cảnh báo: bosses trong locale.ts.'],
    related: ['src/engine/systems/BossSystem.ts', 'src/engine/core/EventBus.ts', 'src/data/locale.ts', 'src/styles/global.css'],
  },
  'src/components/DuelHUD.tsx': {
    summary: 'HUD và bảng kết quả của trận Tâm ma: số đòn trúng, phẩm đang giữ, thắng thua, nút thử lại, về thôn, về menu.',
    tweaks: ['Chữ: duel trong locale.ts.', 'Hình dáng: .duel-bar trong global.css.'],
    related: ['src/data/tamMa.ts', 'src/engine/systems/DuelSystem.ts', 'src/components/MenuScreens.tsx'],
  },
  'src/components/BossIntro.tsx': {
    summary: 'Phần chữ của cảnh boss xuất hiện: hai dải tối, danh hiệu, tên boss và lời nhắc bỏ qua.',
    tweaks: ['Bao lâu mới nhận phím bỏ qua: SKIP_DELAY.', 'Danh hiệu và câu thoại: title, quote của bosses trong locale.ts.', 'Hình dáng: .boss-intro trong global.css.'],
    related: ['src/engine/sandbox/BossIntro.ts', 'src/data/locale.ts', 'src/styles/global.css'],
  },
  'src/components/StageDialog.tsx': {
    summary: 'Bảng Chọn Ải kín màn hình: hai tầng toàn cảnh và chương, phím mũi tên, khung thông tin bên phải (hình boss, quái, độ khó, phần thưởng, nút Bộ kỹ năng kèm hai chiêu và số kỹ năng đang mang, nút Vào Ải).',
    tweaks: ['Bề ngang khung thông tin: --panel ở .stage-body trong global.css.', 'Hình lớn và ô hình quái: .stage-hero, .foe-list trong global.css. Dấu hạng tinh anh, boss: .foe-tier.', 'Vệt sáng trên nút Vào Ải: .stage-sheen trong global.css.', 'Câu dẫn ngắn: stageLines trong locale.ts.'],
    related: ['src/components/WorldMap.tsx', 'src/components/StageRoute.tsx', 'src/data/regions.ts', 'src/components/stageInfo.ts', 'src/data/locale.ts', 'src/components/MenuScreens.tsx'],
  },
  'src/components/WorldMap.tsx': {
    summary: 'Nền của bảng Chọn Ải: toàn cảnh năm lát tranh nghiêng, tranh một chương kín màn hình (hai cảnh mờ chồng sang nhau), và dải chương ở đáy (chương chưa có ải thì tối đi kèm ổ khoá).',
    tweaks: ['Tranh lệch theo chuột bao nhiêu: REACH trong parallax.ts.', 'Độ nghiêng của đường chia: SLANT.', 'Tốc độ mờ chồng: .world-scene và .world-slices trong global.css. Độ tối của chương chưa có ải: lớp ::after của [data-soon].'],
    related: ['src/components/regionArt.ts', 'src/data/regions.ts', 'src/components/StageDialog.tsx', 'src/styles/global.css'],
  },
  'src/components/regionArt.ts': {
    summary: 'Tải và giải mã sẵn tranh các chương từ lúc ở menu, để bảng Chọn Ải không khựng khi mở.',
    tweaks: ['Tranh nào được tải: REGIONS trong regions.ts.'],
    related: ['src/components/WorldMap.tsx', 'src/components/MenuScreens.tsx', 'src/data/regions.ts'],
  },
  'src/components/PerkNotice.tsx': {
    summary: 'Bảng báo giữa màn hình khi tu luyện mở mốc đổi cách chơi, phải bấm mới đóng.',
    tweaks: ['Chờ bao lâu sau khi nâng bậc mới hiện: RAISE_DELAY.', 'Chữ: perks trong locale.ts.'],
    related: ['src/components/PerkList.tsx', 'src/data/cultivation.ts', 'src/App.tsx'],
  },
  'src/components/PerkList.tsx': {
    summary: 'Danh sách mốc tu luyện, dùng ở trang Tu luyện và bảng báo mở mốc.',
    tweaks: ['Hình dáng: .perk-list trong global.css.'],
    related: ['src/components/PerkNotice.tsx', 'src/components/CultivationPanel.tsx'],
  },
  'src/components/TierPicker.tsx': {
    summary: 'Ba nút chọn bậc độ khó trên bảng Chọn Ải, kèm dòng hệ số và điều kiện mở bậc còn khoá.',
    tweaks: ['Câu chữ: tiers trong locale.ts.', 'Hình dáng: .tier-picker và .tier-badge trong global.css.'],
    related: ['src/data/tiers.ts', 'src/components/StageDialog.tsx', 'src/styles/global.css'],
  },
  'src/components/StageStars.tsx': {
    summary: 'Hàng ba ngôi sao đánh giá một ải.',
    tweaks: ['Luật chấm sao ở RunFlow.closeRun, ngưỡng máu ở STAR_HP và trường starHp của ải trong stages.ts, chữ điều kiện ở starRules.', 'Màu và cỡ: .stars trong global.css.'],
    related: ['src/data/stages.ts', 'src/engine/sandbox/RunFlow.ts', 'src/components/StageRoute.tsx'],
  },
  'src/components/NextGoal.tsx': {
    summary: 'Mục tiêu tu luyện gần nhất trên bảng tổng kết.',
    tweaks: ['Câu chữ: goals trong locale.ts.'],
    related: ['src/components/SummaryRewards.tsx', 'src/engine/systems/Cultivation.ts'],
  },
  'src/components/StageRoute.tsx': {
    summary: 'Đường đi qua các ải của một chương trong bảng Chọn Ải: hình thoi từng ải, dấu đã thắng, ổ khoá, huy hiệu "Tiếp theo" ở ải nên đánh tiếp khi đang xem ải khác.',
    tweaks: ['Đường đi dốc và lượn bao nhiêu: ROUTE.', 'Màu và cỡ hình thoi: .stage-node trong global.css (bảng Nhân vật dùng chung).', 'Huy hiệu Tiếp theo: .stage-next trong global.css, chữ ở nextUp trong locale.ts.'],
    related: ['src/components/StageDialog.tsx', 'src/components/stageInfo.ts', 'src/styles/global.css'],
  },
  'src/components/StoryDialogue.tsx': {
    summary: 'Khung thoại ngoài thôn: đoạn trước khi vào ải và đoạn sau khi thắng.',
    tweaks: ['Ải nào nói gì: STAGE_STORY và DIALOGUES trong story.ts.'],
    related: ['src/components/DialogueBox.tsx', 'src/data/story.ts', 'src/engine/sandbox/StoryFlow.ts', 'src/App.tsx'],
  },
  'src/components/stageInfo.ts': {
    summary: 'Suy ra thông tin của một map từ dữ liệu: danh sách quái, phần thưởng, đã thắng chưa, ải kế tiếp.',
    related: ['src/data/stages.ts', 'src/data/unlocks.ts', 'src/components/StageDialog.tsx'],
  },
  'src/components/BattleLines.tsx': {
    summary: 'Lời nói giữa trận, không dừng trận: câu của Vương Lâm lúc vào ải, lời boss lúc nổi giận, tung tuyệt kỹ và khi trận ngã ngũ.',
    tweaks: ['Mỗi câu hiện bao lâu: READING.', 'Lời: stageOpenings, và lines của bosses trong locale.ts. Kiểu dáng: .battle-line trong global.css.'],
    related: ['src/data/locale.ts', 'src/components/BossHUD.tsx', 'src/App.tsx'],
  },
  'src/components/FilmPlayer.tsx': {
    summary: 'Trình chiếu dùng chung cho mọi đoạn phim: tranh trôi chậm, phụ đề, sang cảnh, bỏ qua, rồi tối lại và sáng dần khi vào thôn hoặc vào trận.',
    tweaks: ['Nhịp phim nằm ở FILM_TIMING trong films.ts. Kiểu dáng: các class prologue trong global.css.'],
    related: ['src/data/films.ts', 'src/App.tsx', 'src/styles/global.css'],
  },
  'src/components/VillageHUD.tsx': {
    summary: 'Giao diện ở thôn: dòng nhắc việc cần làm, nút tương tác (phím F), nút Nhân vật (phím C), khung thoại, và mở bảng nhân vật hoặc bảng Chọn Ải.',
    related: ['src/engine/sandbox/StoryFlow.ts', 'src/components/DialogueBox.tsx', 'src/data/locale.ts'],
  },
  'src/components/DialogueBox.tsx': {
    summary: 'Khung thoại: chân dung, tên, vai trò, chữ chạy dần. F, Space, Enter hoặc chuột: hiện hết câu, rồi sang câu. Esc bỏ qua cả đoạn.',
    related: ['src/data/story.ts', 'src/components/VillageHUD.tsx', 'src/styles/global.css'],
  },
  'src/components/LoadingScreen.tsx': {
    summary: 'Màn hình loading lúc mở game và lúc vào map: thanh tiến độ, mẹo hoặc câu dẫn, nút thử lại khi tải hỏng.',
    tweaks: ['Câu dẫn của map: stageTexts trong locale.ts. Mẹo: tips.', 'Hình dáng: .loading-screen, .loading-bar trong global.css.'],
    related: ['src/engine/sandbox/LoadingFlow.ts', 'src/data/locale.ts', 'src/styles/global.css'],
  },
  'src/data/coop.ts': {
    summary: 'Số liệu của chơi chung 2 người: mã phòng, nhịp gửi vị trí, hạn chờ nối máy, máy chủ STUN dự phòng.',
    tweaks: ['Gửi thưa hay dày: sendInterval. Bạn chơi bám vị trí gắt hay mượt: followRate.'],
    related: ['src/engine/sandbox/CoopFlow.ts', 'src/engine/net/CoopLink.ts'],
  },
  'src/engine/net/protocol.ts': {
    summary: 'Các gói tin giữa hai máy chơi chung.',
    tweaks: ['Thêm loại tin: thêm vào PeerMessage rồi xử lý ở receive của CoopFlow.'],
    related: ['src/engine/net/CoopLink.ts'],
  },
  'src/engine/net/signaling.ts': {
    summary: 'Kênh để hai máy tìm thấy nhau: Supabase Realtime, hoặc qua dev server khi chạy trên máy chưa khai Supabase.',
    tweaks: ['Đổi dịch vụ tìm phòng: viết một hàm trả về SignalChannel.'],
    related: ['src/engine/net/CoopLink.ts'],
  },
  'src/engine/net/iceServers.ts': {
    summary: 'Lấy máy chủ STUN/TURN từ hàm /api/turn trên Vercel, không được thì chỉ dùng STUN.',
    tweaks: ['Khoá của Open Relay khai ở biến môi trường của Vercel, xem .env.example.'],
    related: ['src/engine/net/CoopLink.ts'],
  },
  'src/engine/net/CoopLink.ts': {
    summary: 'Đường nối WebRTC giữa hai máy: tạo phòng, vào phòng, bắt tay, hai kênh dữ liệu và báo lỗi.',
    tweaks: ['Hạn chờ: knockTimeout và connectTimeout trong COOP.'],
    related: ['src/engine/sandbox/CoopFlow.ts', 'src/engine/net/signaling.ts'],
  },
  'src/engine/sandbox/CoopFlow.ts': {
    summary: 'Trận chơi chung: giữ đường nối, đặt bạn chơi vào sân, gửi vị trí theo nhịp và báo tình trạng cho UI.',
    tweaks: ['Hệ thống nào chạy trong trận chung: SandboxEngine.stepCoop.'],
  },
  'src/engine/sandbox/CoopPartner.ts': {
    summary: 'Bạn chơi trong trận chung: nhân vật, kỹ năng, chiêu và phản hồi đòn đánh.',
    tweaks: ['Chiêu mới của người chơi cũng phải thêm ở đây để bạn chơi dùng được.'],
    related: ['src/engine/sandbox/PlayerActions.ts', 'src/engine/sandbox/CoopFlow.ts'],
  },
  'src/engine/sandbox/CoopRevive.ts': {
    summary: 'Cứu người gục trong trận chung: đứng cạnh đủ lâu thì đứng dậy.',
    tweaks: ['Bán kính, số giây, máu và bất tử lúc đứng dậy ở COOP trong coop.ts.'],
    related: ['src/data/coop.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/CoopCards.ts': {
    summary: 'Lên cấp, chọn thẻ, mở rương, Cơ Duyên và kỹ năng thường của trận chơi chung, mỗi người một bộ.',
    tweaks: ['Số giây chọn thẻ ở COOP.chooseSeconds.'],
    related: ['src/engine/sandbox/CoopFlow.ts', 'src/engine/systems/UpgradeSystem.ts'],
  },
  'src/engine/sandbox/CoopMatch.ts': {
    summary: 'Đồng bộ trận chơi chung theo nhịp cố định: hai máy cùng tính, chỉ gửi nút bấm, đối chiếu mã băm để phát hiện lệch.',
    tweaks: ['Độ trễ nút, nhịp đối chiếu: COOP trong src/data/coop.ts.'],
    related: ['src/engine/sandbox/CoopFlow.ts', 'src/engine/core/TickIntent.ts'],
  },
  'src/engine/core/TickIntent.ts': {
    summary: 'Gói nút bấm của một nhịp chơi chung và hai kiểu CharacterIntent đọc gói đó.',
    tweaks: ['Thêm nút mới cho chơi chung: thêm vào InputFrame, sampleInput và TickIntent.'],
    related: ['src/engine/core/InputManager.ts', 'src/engine/sandbox/CoopMatch.ts'],
  },
  'src/engine/core/Party.ts': {
    summary: 'Những người chơi mà phía quái nhắm tới; focus là người mà đòn đang xử lý nhắm vào.',
    tweaks: ['Hệ thống phía quái mới: xét mọi party.members, hoặc đọc player qua party.focus.'],
    related: ['src/engine/systems/AttackSlot.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/core/gameRandom.ts': {
    summary: 'Nguồn ngẫu nhiên của lối chơi, có hạt giống khi chơi chung.',
    tweaks: ['Code lối chơi mới gọi gameRandom thay cho Math.random để hai máy không lệch.'],
    related: ['src/engine/sandbox/CoopMatch.ts'],
  },
  'src/components/CoopDialog.tsx': {
    summary: 'Hộp thoại tạo phòng và vào phòng chơi 2 người, mở từ bảng Chọn Ải.',
    tweaks: ['Câu chữ ở coop trong locale.ts.'],
    related: ['src/components/StageDialog.tsx', 'src/engine/sandbox/CoopFlow.ts'],
  },
  'src/components/CoopHUD.tsx': {
    summary: 'Nhãn trong trận chơi chung và nút về thôn khi bạn chơi đã rời.',
    tweaks: ['Vị trí nhãn: .coop-badge trong global.css.'],
    related: ['src/engine/sandbox/CoopFlow.ts'],
  },
  'src/components/MenuBackdrop.tsx': {
    summary: 'Hình nền luân phiên sau menu, hình mới hiện dần đè lên hình cũ.',
    tweaks: ['Chuyển cảnh nhanh chậm: menu-fade trong global.css. Độ phóng chậm của hình: menu-drift.'],
    related: ['src/data/menuBackgrounds.ts', 'src/components/MenuScreens.tsx'],
  },
  'src/components/TitleAssets.tsx': {
    summary: 'Hình vẽ nhỏ của menu và hộp thoại: loa, cúp kỷ lục, ổ khoá, bản đồ, rương, sao tinh anh, mặt nạ boss, bốn góc mây của khung ngọc (JadeCorners) và hạt linh khí.',
    tweaks: ['Số hạt, cỡ, tốc độ và chỗ bay lên: MOTES. Đường bay: spirit-mote trong global.css.'],
    related: ['src/components/MenuScreens.tsx', 'src/components/MenuBackdrop.tsx', 'src/components/Dialog.tsx', 'src/components/StageDialog.tsx', 'src/components/StageBar.tsx', 'src/styles/global.css'],
  },
  'src/components/TitleMark.tsx': {
    summary: 'Tên game trên menu, vẽ bằng những nhát kiếm thay cho font chữ.',
    tweaks: ['Độ đậm của nét: WEIGHT.', 'Dáng từng chữ: GLYPHS và MARKS. Đổi tên game trong titleLines thì thêm chữ còn thiếu vào đây.'],
    related: ['src/components/MenuScreens.tsx', 'src/data/locale.ts'],
  },
  'src/components/MenuScreens.tsx': {
    summary: 'Màn hình bắt đầu (chọn nhân vật và bộ kỹ năng, mở bảng Chọn Ải, xem kỷ lục, mở Cẩm Nang, ô lưu, cài đặt và nhật ký thay đổi), và bảng tổng kết khi thắng hoặc thua.',
    tweaks: [
      'Chờ bao lâu bảng tổng kết mới nhận bấm: INPUT_DELAY.',
      'Bố cục hai cột của bảng tổng kết: .summary-run trong global.css.',
      'Tên game và câu chữ: title, tagline, victory, gameOver trong locale.ts.',
      'Góc máy sau menu: MENU_CAMERA trong cameraConfig.ts.',
    ],
    related: ['src/data/stages.ts', 'src/data/characterConfig.ts', 'src/data/locale.ts', 'src/engine/core/EventBus.ts', 'src/styles/global.css'],
  },
  'src/components/Dialog.tsx': {
    summary: 'Khung hộp thoại dùng chung: có bốn góc mây, chặn phía sau, đóng bằng nút, Esc, phím riêng của bảng (closeKey) hoặc bấm ra ngoài, và không để phím lọt xuống game.',
    related: ['src/components/SettingsDialog.tsx', 'src/components/SaveSlotsDialog.tsx', 'src/styles/global.css'],
  },
  'src/components/SettingsDialog.tsx': {
    summary: 'Màn hình cài đặt, mở từ màn hình bắt đầu và bảng tạm dừng: âm lượng, cảnh báo chiêu của boss, rung màn hình, cỡ HUD, tắt tiếng, mẹo chơi, mô tả kỹ năng và ngôn ngữ.',
    related: ['src/data/settings.ts', 'src/components/useSettings.ts', 'src/components/useHudScale.ts', 'src/components/Dialog.tsx'],
  },
  'src/components/ChangelogDialog.tsx': {
    summary: 'Hộp thoại "Có gì mới" mở từ số version ở menu: nhật ký thay đổi, bỏ các dòng Công cụ dev và Tài liệu. CHANGELOG.md chỉ tải khi mở.',
    tweaks: ['Số phiên bản hiện mỗi lượt: PAGE_SIZE.', 'Ẩn loại nào: INTERNAL_TAGS trong src/schema/changelog.ts.'],
    related: ['src/schema/changelog.ts', 'src/components/ReleaseList.tsx', 'src/components/Dialog.tsx', 'src/components/MenuScreens.tsx'],
  },
  'src/components/ReleaseList.tsx': {
    summary: 'Danh sách phiên bản và thay đổi kèm thẻ màu, dùng chung cho hộp thoại "Có gì mới" và trang Nhật ký của trang dev.',
    tweaks: ['Màu từng thẻ: TAG_CLASSES và .tag-* trong global.css.'],
    related: ['src/components/ChangelogDialog.tsx', 'src/dev/ChangelogView.tsx', 'src/styles/global.css'],
  },
  'src/components/milestoneText.ts': {
    summary: 'Viết một mốc mở kỹ năng thành lời, ví dụ "Hạ Huyết Lang Vương để mở".',
    tweaks: ['Câu chữ: milestones trong locale.ts.', 'Loại mốc mới: thêm nơi lấy tên vào NAMES.'],
    related: ['src/data/unlocks.ts', 'src/components/LoadoutDialog.tsx', 'src/data/locale.ts'],
  },
  'src/components/LoadoutDialog.tsx': {
    summary: 'Bảng chọn bộ kỹ năng trước màn, mở từ bảng Chọn Ải (hoặc tự mở ở cổng thôn khi bộ còn thiếu): hai chiêu cho phím E và R, và bộ kỹ năng thường. Kỹ năng còn khoá thì hiện cách mở.',
    tweaks: ['Hình dáng và hiệu ứng: các class .loadout-*, .skill-grid và .skill-card trong global.css.', 'Mô tả từng chiêu: specialTexts trong locale.ts.', 'Số ô kỹ năng thường: BASE_SKILL_SLOTS và SKILL_SLOT_UNLOCKS trong unlocks.ts.', 'Số kỹ năng tối thiểu để vào ải: MIN_ENTRY_SKILLS trong unlocks.ts.', 'Kỹ năng nào mở bằng gì: SKILL_UNLOCKS trong unlocks.ts.'],
    related: ['src/data/unlocks.ts', 'src/components/SkillInspector.tsx', 'src/components/Tabs.tsx', 'src/components/MenuScreens.tsx', 'src/data/skills.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/components/SkillInspector.tsx': {
    summary: 'Khung chi tiết bên phải bảng chọn bộ kỹ năng: hồi chiêu, mô tả, công thức tối thượng, cách mở và nút trang bị.',
    tweaks: ['Hình dáng: các class .skill-inspector*, .skill-synergy và .skill-equip trong global.css.', 'Câu chữ: upgrades, ultimates và specialTexts trong locale.ts.'],
    related: ['src/components/LoadoutDialog.tsx', 'src/components/milestoneText.ts', 'src/components/specialInfo.ts', 'src/data/skills.ts'],
  },
  'src/components/Tabs.tsx': {
    summary: 'Hàng tab dùng chung cho các bảng, có vạch vàng trượt dưới tab đang mở và đổi được bằng phím mũi tên.',
    tweaks: ['Hình dáng: .tabs trong global.css.'],
    related: ['src/components/LoadoutDialog.tsx', 'src/styles/global.css'],
  },
  'src/components/specialInfo.ts': {
    summary: 'Hồi chiêu, sát thương và lời mô tả của các chiêu tự chọn, lấy số thẳng từ file dữ liệu. Dùng cho bảng chọn chiêu và bảng chỉ số.',
    tweaks: ['Chiêu mới: thêm vào SPECIAL_NUMBERS và VALUES.'],
    related: ['src/components/LoadoutDialog.tsx', 'src/components/StatsDialog.tsx', 'src/data/locale.ts'],
  },
  'src/components/SaveSlotsDialog.tsx': {
    summary: 'Đổi hoặc xoá ô lưu, có hỏi lại trước khi xoá.',
    related: ['src/engine/core/SaveStore.ts', 'src/components/Dialog.tsx', 'src/components/MenuScreens.tsx'],
  },
  'src/components/DamageTable.tsx': {
    summary: 'Bảng sát thương theo nguồn trong bảng tổng kết: tổng, tỉ lệ và mỗi giây, kèm thanh nền dài bằng tỉ lệ.',
    tweaks: ['Hình dáng bảng và màu thanh tỉ lệ: .damage-table trong global.css.'],
    related: ['src/engine/systems/DamageLedger.ts', 'src/components/MenuScreens.tsx', 'src/data/locale.ts'],
  },
  'src/components/useSettings.ts': {
    summary: 'Hook đọc cài đặt đang dùng từ engine.',
    related: ['src/data/settings.ts', 'src/engine/core/EventBus.ts'],
  },
  'src/components/useHudScale.ts': {
    summary: 'Hook tính cỡ HUD đang dùng: cỡ chọn trong Cài đặt, nhưng không quá mức vừa bề ngang màn hình. App ghi ra biến CSS --hud-scale.',
    tweaks: ['Bề ngang dùng để tính giới hạn: HUD_WIDTH trong settings.ts.', 'Phần nào phóng theo: nhóm có zoom trong global.css.'],
    related: ['src/App.tsx', 'src/components/SettingsDialog.tsx', 'src/data/settings.ts', 'src/styles/global.css'],
  },
  'src/components/DebugPanel.tsx': {
    summary: 'Nút Debug ở góc trên bên phải, mở ra công cụ thử: trạng thái, FPS, gọi boss, bất tử, đổi nhân vật, tốc độ thời gian và camera.',
    related: ['src/components/AnimationInspector.tsx', 'src/components/CameraPanel.tsx', 'src/engine/core/EventBus.ts'],
  },
  'src/components/formatTime.ts': {
    summary: 'Đổi số giây thành chữ phút:giây cho đồng hồ của màn và bảng tổng kết.',
    related: ['src/components/ProgressHUD.tsx', 'src/components/MenuScreens.tsx'],
  },
  'src/components/AnimationInspector.tsx': {
    summary: 'Nằm trong nút Debug: chỉnh tốc độ thời gian và số vòng rồng xoay, kích hoạt từng trạng thái, bật tắt bầy quái, thả thêm quái và bật tắt hình nộm.',
    tweaks: ['Thêm nút kích hoạt trạng thái: mảng ACTIONS.'],
    related: ['src/data/characterConfig.ts', 'src/engine/core/EventBus.ts'],
  },
  'src/components/CameraPanel.tsx': {
    summary: 'Panel Camera trong nút Debug: thanh trượt chỉnh camera khi đang chạy, công tắc sương mù và nút về mặc định. Tải lại trang thì về mặc định.',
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
  'src/components/StageBar.tsx': {
    summary: 'Thanh tiến trình của màn ở giữa mép trên: đợt, số yêu ma, đồng hồ, số đã diệt, Linh Thạch nhặt được và mốc boss giáng lâm. Chỉ hiện trên máy có chuột.',
    tweaks: ['Kích thước và màu: .stage-bar, .stage-clock, .stage-line, .stage-wave, .stage-boss trong global.css.', 'Độ dài của màn: durationMinutes trong stages.ts.'],
    related: ['src/data/stages.ts', 'src/engine/core/EventBus.ts', 'src/styles/global.css'],
  },
  'src/components/ProgressHUD.tsx': {
    summary: 'Bản cảm ứng của cấp độ, thanh XP, đồng hồ và các ô kỹ năng thường. Trên máy tính thì ẩn.',
    tweaks: ['Vị trí, màu và cỡ: .progress-hud, .xp-meter, .stage-timer, .skill-slot trong global.css.'],
    related: ['src/components/upgradeIcons.tsx', 'src/engine/core/EventBus.ts', 'src/styles/global.css'],
  },
  'src/components/ChestModal.tsx': {
    summary: 'Bảng mở rương: rương đóng đổi màu qua từng bậc, vòng quay dừng ở từng phần thưởng, rồi rương bật nắp và hiện thẻ. Game đứng yên trong lúc mở.',
    tweaks: ['Nhịp nhảy bậc: CHEST_STEP trong chests.ts.', 'Vòng quay: CHEST_WHEEL trong chests.ts.', 'Tiếng: playChest trong AudioSFX.ts.', 'Hình dáng: các class .chest-* trong global.css.', 'Chờ bao lâu mới nhận phím: INPUT_DELAY.'],
    related: ['src/data/chests.ts', 'src/components/UpgradeCardBody.tsx', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/data/boons.ts': {
    summary: 'Thẻ Cơ Duyên: các mốc được chọn, số thẻ, lượt đổi, điểm, mức quái bù và tác dụng của từng thẻ.',
    tweaks: ['Lúc nào được chọn: CO_DUYEN.at.', 'Quái bù mạnh hay nhẹ: BOON_PRESSURE.', 'Số của một thẻ: BOONS. Sửa số thì sửa cả câu mô tả ở boons trong locale.ts.'],
    related: ['src/engine/systems/BoonSystem.ts', 'src/engine/systems/DifficultySystem.ts', 'src/components/BoonModal.tsx'],
  },
  'src/engine/systems/BoonAttacks.ts': {
    summary: 'Phần đánh và hình của thẻ Cơ Duyên: vệt sét, kiếm khí, dư chấn, tàn hồn, nổ Linh Khí, hồi máu, gió đẩy quái, quầng Tụ Khí, nổ dây chuyền, cú húc, định thân, phân thân và mưa kiếm.',
    tweaks: ['Số của từng thẻ: BOONS trong boons.ts.', 'Màu: COLORS. Độ dày của vệt sét: TRAIL_GAP.'],
    related: ['src/engine/systems/BoonSystem.ts', 'src/engine/sandbox/PlayerActions.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/BoonSystem.ts': {
    summary: 'Thẻ Cơ Duyên trong một ván: tới mốc thì được chọn, bốc và đổi thẻ, chạy tác dụng của thẻ đã lấy.',
    tweaks: ['Thêm kiểu tác dụng mới: thêm vào BoonEffect ở boons.ts rồi thêm một nhánh trong apply.'],
    related: ['src/data/boons.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/character/CharacterController.ts'],
  },
  'src/components/DraftParts.tsx': {
    summary: 'Phần dùng chung của bảng Cơ Duyên và bảng lên cấp: tô nổi con số và tên phím, huy hiệu trận đồ, hình của nút đổi thẻ và bỏ qua.',
    tweaks: ['Chữ nào được tô: HIGHLIGHT. Hình dáng thẻ: các class .draft-* trong global.css.'],
    related: ['src/components/BoonModal.tsx', 'src/components/LevelUpModal.tsx', 'src/styles/global.css'],
  },
  'src/components/BoonModal.tsx': {
    summary: 'Bảng chọn thẻ Cơ Duyên, bằng chuột hoặc phím số, đổi thẻ bằng C. Hình nhỏ của từng thẻ cũng ở đây.',
    tweaks: ['Hình của một thẻ: PATHS.'],
    related: ['src/data/boons.ts', 'src/components/LevelUpModal.tsx', 'src/components/BoonBadge.tsx'],
  },
  'src/dev/TrainerBoons.tsx': {
    summary: 'Trainer thẻ Cơ Duyên và Thẻ Nghịch Thiên: trong trận bấm F8 để thêm hoặc bỏ từng thẻ và xem mức quái bù. Chỉ có khi chạy trên máy.',
    tweaks: ['Phím mở: F8 trong onKeyDown.', 'Hình dáng: .trainer-boons trong trainer-panel.css.'],
    related: ['src/dev/TrainerPanel.tsx', 'src/engine/systems/BoonSystem.ts'],
  },
  'src/components/BoonBadge.tsx': {
    summary: 'Nhãn HUD cho biết quái đang mạnh thêm bao nhiêu vì thẻ Cơ Duyên.',
    tweaks: ['Câu chữ: boonPressure trong locale.ts. Màu và chỗ đứng: .boon-badge trong global.css.'],
    related: ['src/data/boons.ts', 'src/components/StageBar.tsx', 'src/components/ProgressHUD.tsx'],
  },
  'src/components/TribulationBadge.tsx': {
    summary: 'Nhãn bậc Thiên Phạt trên HUD, chỉ hiện khi đã lấy Thẻ Nghịch Thiên.',
    tweaks: ['Màu và vị trí: .tribulation trong global.css.', 'Chữ: tribulation, tribulationHint trong locale.ts.'],
    related: ['src/components/StageBar.tsx', 'src/components/ProgressHUD.tsx'],
  },
  'src/components/UpgradeCardBody.tsx': {
    summary: 'Phần ruột của một thẻ nâng cấp, dùng chung cho bảng lên cấp và bảng mở rương.',
    tweaks: ['Tên và mô tả: upgrades và ultimates trong locale.ts.', 'Nhãn chỉ số: skillStats, passiveStats trong locale.ts.'],
    related: ['src/components/LevelUpModal.tsx', 'src/components/ChestModal.tsx'],
  },
  'src/components/LevelUpModal.tsx': {
    summary: 'Bảng chọn 1 trong 3 công pháp khi lên cấp, bằng chuột hoặc phím 1, 2, 3. Có hàng kỹ năng và tu vi đang có. Game đứng yên trong lúc chọn.',
    tweaks: [
      'Chờ bao lâu mới nhận lựa chọn, để không bấm nhầm: INPUT_DELAY.',
      'Hình dáng thẻ và hàng đang có: .levelup-card, .levelup-owned trong global.css.',
      'Tên và mô tả thẻ: upgrades trong locale.ts. Nhãn chỉ số: skillStats, passiveStats.',
    ],
    related: ['src/data/upgrades.ts', 'src/components/upgradeIcons.tsx', 'src/data/locale.ts'],
  },
  'src/components/CharacterDialog.tsx': {
    summary: 'Bảng Nhân vật kín màn hình, mở bằng phím C hoặc viên châu của Tư Đồ Nam, chỉ ở thôn: trang Chỉ số, trang Skin, trang Tu luyện, phím mũi tên và Enter.',
    tweaks: ['Hình dáng: .character-panel, .realm-world trong global.css.', 'Tranh nền: CHARACTER_SCREEN trong characterScreen.ts.', 'Thêm trang: thêm vào CharacterTab, một tab ở đây và chữ trong locale.ts.'],
    related: ['src/data/characterScreen.ts', 'src/components/CharacterSheet.tsx', 'src/components/RealmRoute.tsx', 'src/components/CultivationPanel.tsx', 'src/components/VillageHUD.tsx'],
  },
  'src/components/FoundationDais.tsx': {
    summary: 'Tranh của trang Tu luyện sau khi đột phá Trúc Cơ: đạo đài chín tầng, mỗi bậc tu đắp thêm một tầng, kèm nhân vật, trận văn và linh khí.',
    tweaks: ['Hình dáng và nhịp chuyển động: các class .dao- trong global.css.', 'Tranh nền: assets/story/dao_dai/bg.webp (ảnh vẽ, nạp bằng build-story-art.mjs scene). Tầng đài: scripts/blender/dao_dai.py.'],
    related: ['src/components/CharacterDialog.tsx', 'src/components/FoundationPanel.tsx', 'src/data/foundation.ts'],
  },
  'scripts/erase-mark.mjs': {
    summary: 'Xoá dấu sao mờ của công cụ tạo ảnh khỏi một ảnh vẽ trước khi đưa vào game.',
    tweaks: ['Cỡ mảng vá: radius trong erase.'],
    related: ['scripts/build-ground-art.mjs', 'scripts/build-story-art.mjs'],
  },
  'src/components/FoundationPanel.tsx': {
    summary: 'Khung bên phải của trang Tu luyện khi đã Trúc Cơ: phẩm, kì và tầng, chỉ số bậc tu cộng, chín bậc kèm giá và nút Tu luyện.',
    tweaks: ['Mức tăng và giá: FOUNDATION_TRAINING trong foundation.ts.', 'Chữ: foundation trong locale.ts.'],
    related: ['src/data/foundation.ts', 'src/engine/systems/Foundation.ts', 'src/components/CharacterDialog.tsx'],
  },
  'src/components/CultivationPanel.tsx': {
    summary: 'Khung bên phải của trang Tu luyện: cảnh giới đang có, ba kì của tầng đang xem tăng gì, giá bao nhiêu, điều kiện lên Trúc Cơ và nút Tu luyện. Vừa nâng bậc thì số chạy và Tư Đồ Nam khen một câu.',
    tweaks: ['Hình dáng: .cultivation, .realm-steps, .realm-bar trong global.css.', 'Giá và mức tăng không nằm ở đây mà ở cultivation.ts.', 'Lời khen: pearlPraise trong locale.ts.'],
    related: ['src/data/cultivation.ts', 'src/engine/systems/Cultivation.ts', 'src/components/CharacterDialog.tsx'],
  },
  'src/components/RealmRoute.tsx': {
    summary: 'Đường leo núi của trang Tu luyện: hình thoi từng tầng, ba kì, nhân vật ở tầng hiện tại, và phần hiệu ứng lên bậc nằm trên tranh: chữ nổi, đường sáng dần, vòng sáng, cột sáng, đỉnh núi sáng lên.',
    tweaks: ['Chỗ đứng của từng tầng: CHARACTER_SCREEN.route.', 'Hiệu ứng lên bậc: .realm-raise, .realm-fresh, realm-burst, realm-beam trong global.css, nhịp ở BREAKTHROUGH.'],
    related: ['src/data/characterScreen.ts', 'src/components/CharacterDialog.tsx', 'src/components/IdleSprite.tsx'],
  },
  'src/components/useBreakthrough.ts': {
    summary: 'Nhận ra lần nâng bậc vừa xong lúc bảng đang mở và chia thành ba mức: lên kì, sang tầng, viên mãn. Tự gỡ hiệu ứng bằng hẹn giờ.',
    tweaks: ['Bậc nào thuộc mức nào: levelOf.', 'Hiệu ứng ở lại bao lâu: BREAKTHROUGH.praise.'],
    related: ['src/data/breakthrough.ts', 'src/components/CharacterDialog.tsx', 'src/components/RealmRoute.tsx', 'src/components/CultivationPanel.tsx'],
  },
  'src/components/BreakthroughBanner.tsx': {
    summary: 'Biển ngang báo đột phá khi sang tầng mới hoặc viên mãn. Bấm hoặc nhấn phím thì tắt sớm, và không chặn cú bấm đó.',
    tweaks: ['Hiện bao lâu: BREAKTHROUGH.banner.', 'Từ độ cao nào thì biển lùi xuống dưới để không che nhân vật: LOW_ABOVE.', 'Hình dáng: .breakthrough-plate, breakthrough-show trong global.css. Bát Quái mờ: bagua.svg trong src/styles/.', 'Chữ: breakthroughTitle, breakthroughComplete trong locale.ts.'],
    related: ['src/data/breakthrough.ts', 'src/components/useBreakthrough.ts', 'src/components/CharacterDialog.tsx'],
  },
  'src/components/StoneFlight.tsx': {
    summary: 'Hạt ngọc bay từ ô Linh Thạch lên viên châu của Tư Đồ Nam mỗi lần nâng bậc.',
    tweaks: ['Số hạt, tốc độ, tối đa bao nhiêu hạt cùng lúc: BREAKTHROUGH.motes.', 'Đường bay: stone-fly trong global.css.'],
    related: ['src/data/breakthrough.ts', 'src/components/CultivationPanel.tsx'],
  },
  'src/components/SkinWardrobe.tsx': {
    summary: 'Trang Skin của bảng Nhân vật: ba skin đứng cạnh nhau, skin khoá tối đi, khung bên phải ghi nội tại, chiêu Q và chiêu đủ ngũ hành.',
    tweaks: ['Hình dáng: .skin-rack, .skin-card trong global.css.', 'Chữ: skin trong locale.ts.', 'Số nội tại và skin nào khoá: skins.ts.'],
    related: ['src/data/skins.ts', 'src/components/CharacterDialog.tsx', 'src/components/IdleSprite.tsx'],
  },
  'src/components/CharacterSheet.tsx': {
    summary: 'Trang Chỉ số ở thôn: nhân vật đứng giữa, chỉ số chia nhóm hai bên, khung bên phải ghi gốc, hiện tại và nguồn.',
    tweaks: ['Nhóm chỉ số: STAT_GROUPS trong stats.ts.', 'Hình lớn của nhân vật: figure trong characterConfig.ts.', 'Lời giải thích: statLines trong locale.ts.', 'Hình dáng: các class .sheet-* trong global.css.'],
    related: ['src/data/stats.ts', 'src/data/characterConfig.ts', 'src/components/StatsDialog.tsx', 'src/components/IdleSprite.tsx'],
  },
  'src/components/IdleSprite.tsx': {
    summary: 'Hình nhân vật đứng thở lấy từ sprite sheet, dùng trên giao diện.',
    related: ['src/data/characterConfig.ts', 'src/components/RealmRoute.tsx', 'src/components/CharacterSheet.tsx'],
  },
  'src/components/parallax.ts': {
    summary: 'Tranh nền của màn hình lớn lệch nhẹ theo chuột.',
    tweaks: ['Lệch bao nhiêu pixel: REACH.'],
    related: ['src/components/WorldMap.tsx', 'src/components/CharacterDialog.tsx'],
  },
  'src/components/StatsDialog.tsx': {
    summary: 'Bảng mở bằng phím Tab hoặc nút trong bảng tạm dừng, ba trang: Trận này, Chỉ số (ba cột) và Tất cả kỹ năng.',
    tweaks: ['Hình dáng: các class .stats-* trong global.css.', 'Chữ: các khoá stats* và tribulationPace trong locale.ts.', 'Nguồn chỉ số mới: thêm mã vào StatOrigin trong stats.ts.'],
    related: ['src/components/PauseOverlay.tsx', 'src/components/BattleLoadout.tsx', 'src/data/stats.ts'],
  },
  'src/components/BattleLoadout.tsx': {
    summary: 'Trang Trận này của bảng Tab: chiêu, kỹ năng thường, Ngũ Hành Đại Trận, tu vi, thẻ, dòng kích hoạt bộ trang bị, mỗi thứ một thẻ chỉ có số liệu.',
    tweaks: ['Hình dáng: .stats-run, .stats-cards trong global.css.'],
    related: ['src/components/StatsDialog.tsx', 'src/components/SkillCards.tsx', 'src/components/skillNumbers.ts'],
  },
  'src/components/SkillCards.tsx': {
    summary: 'Thẻ chiêu, kỹ năng ở bảng Tab: thông số hiện sẵn, hiệu ứng của hệ nổi lên khi rê chuột vào huy hiệu hệ.',
    tweaks: ['Hình dáng: .stats-card, .stats-numbers, .stats-more trong global.css.'],
    related: ['src/components/BattleLoadout.tsx', 'src/components/skillNumbers.ts'],
  },
  'src/components/skillNumbers.ts': {
    summary: 'Mọi thông số của chiêu và kỹ năng ở cấp đang có, số gốc và số sau buff.',
    tweaks: ['Thêm một thông số: LEVEL_FIELDS, SHARED_FIELDS hoặc specialEntries, kèm nhãn ở skillColumns trong locale.ts.', 'Buff nào tính vào sát thương: damageScale.'],
    related: ['src/components/BattleLoadout.tsx', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/components/PauseOverlay.tsx': {
    summary: 'Nút và bảng tạm dừng. Dừng bằng phím Esc, nút ở mép trên, hoặc tự động khi rời cửa sổ hay đổi tab. Từ đây chơi lại, về thôn (hỏi lại, giữ Linh Thạch như khi thua) hoặc về màn hình chính được.',
    tweaks: ['Vị trí nút và hình dáng bảng: .pause-button, .pause-overlay, .pause-card trong global.css.'],
    related: ['src/engine/core/EventBus.ts', 'src/engine/sandbox/SandboxEngine.ts', 'src/data/locale.ts'],
  },
  'src/components/upgradeIcons.tsx': {
    summary: 'Icon vẽ của kỹ năng, tu vi và Thẻ Nghịch Thiên, và hình SVG nhỏ của các chỉ số.',
    tweaks: ['Đổi icon: chép đè ảnh cùng mã trong public/assets/icons/.', 'Hình chỉ số: PATHS.'],
    related: ['src/components/BattleBar.tsx', 'src/components/ProgressHUD.tsx', 'src/components/LevelUpModal.tsx'],
  },
  'src/components/ArtIcon.tsx': {
    summary: 'Một icon vẽ bọc trong thẻ SVG, để dùng lại quy tắc cỡ sẵn có của các hình SVG.',
    tweaks: ['Cỡ icon ở từng chỗ: các dòng .art-icon ở cuối global.css.'],
    related: ['src/data/icons.ts', 'src/components/upgradeIcons.tsx', 'src/components/actionIcons.tsx', 'src/styles/global.css'],
  },
  'src/data/icons.ts': {
    summary: 'Đường dẫn ảnh icon vẽ trong public/assets/icons/, tên file trùng mã trong code.',
    tweaks: ['Thư mục và đuôi ảnh: iconUrl.', 'Đổi một icon: chép đè ảnh cùng tên trong public/assets/icons/.'],
    related: ['src/components/ArtIcon.tsx', 'src/engine/systems/ItemSystem.ts'],
  },
  'src/components/ActionPad.tsx': {
    summary: 'Các nút đánh, đỡ, lướt, chiêu riêng và hai chiêu mang theo cho cảm ứng, kèm vòng đếm hồi chiêu. Ghi thẳng vào InputManager. Trên máy tính thì ẩn.',
    tweaks: ['Kích thước, vị trí và màu nút: các class .pad-* trong global.css.'],
    related: ['src/components/actionIcons.tsx', 'src/engine/core/InputManager.ts', 'src/styles/global.css'],
  },
  'src/components/SkillInfo.tsx': {
    summary: 'Khung mô tả một chiêu, kỹ năng thường hoặc ô thẻ chờ: tên, phím, sát thương và hồi chiêu thật, tác dụng. Hiện khi rê chuột vào ô và khi chiêu vừa mở.',
    tweaks: ['Kích thước và màu: .skill-info, .slot-info trong global.css.', 'Lời mô tả: slamText, dashText, specialTexts trong locale.ts.'],
    related: ['src/components/BattleBar.tsx', 'src/components/GameTips.tsx', 'src/components/StatsDialog.tsx', 'src/components/specialInfo.ts'],
  },
  'src/components/GameTips.tsx': {
    summary: 'Lời nhắc dưới thanh tiến trình: mẹo chơi hiện đúng lúc, và thẻ giới thiệu khi ô E hoặc R vừa mở. Không hiện mẹo khi máu thấp hoặc đang đánh boss. Chỉ hiện trên máy có chuột.',
    tweaks: ['Điều kiện của từng mẹo: match.', 'Nhịp: TIP_RULES trong tips.ts.', 'Kiểu dáng: .game-tip, .skill-unlock trong global.css.'],
    related: ['src/data/tips.ts', 'src/data/locale.ts', 'src/components/SkillInfo.tsx', 'src/components/SettingsDialog.tsx'],
  },
  'src/components/BattleBar.tsx': {
    summary: 'HUD ở giữa mép dưới, theo bố cục Grim Dawn: cầu máu, cầu linh lực, cấp độ, thanh XP, ô kỹ năng đặc biệt, ô kỹ năng thường có vòng quét hồi chiêu và ô thẻ chờ (phím F). Rê chuột vào ô thì hiện mô tả, nếu bật trong Cài đặt. Chỉ hiện trên máy có chuột.',
    tweaks: [
      'Thứ tự ô và chữ in trên ô: listSlots.', 'Quầng đỏ của cầu máu khi máu thấp: .orb-hp[data-low] trong global.css.',
      'Kích thước và màu: .orb, .battle-deck, .battle-xp, .battle-slot trong global.css.',
      'Vòng quét và loé sáng khi hồi xong: .slot-sweep, slot-ready trong global.css.',
    ],
    related: ['src/engine/core/InputManager.ts', 'src/components/actionIcons.tsx', 'src/components/upgradeIcons.tsx', 'src/styles/global.css'],
  },
  'src/components/actionIcons.tsx': {
    summary: 'Icon vẽ của đòn đánh, đỡ, lướt và các chiêu, dùng chung cho HUD mép dưới và cụm nút cảm ứng.',
    tweaks: ['Đổi icon: chép đè ảnh cùng mã trong public/assets/icons/.', 'Chiêu Q theo skin và bản ngũ hành: Q_ICONS.'],
    related: ['src/components/BattleBar.tsx', 'src/components/ActionPad.tsx'],
  },
  'src/components/ElementBadge.tsx': {
    summary: 'Huy hiệu hệ của kỹ năng và quái, dòng mô tả hiệu ứng, và dòng khắc chế, dùng ở thẻ, bảng chọn kỹ năng, bảng chỉ số, bảng Chọn Ải, thanh boss và HUD.',
    tweaks: ['Kỹ năng thuộc hệ nào: ELEMENT_OF trong elements.ts.', 'Tên hệ và câu mô tả: elements, afflictions trong locale.ts.', 'Màu từng hệ: [data-element] trong global.css.', 'Biểu tượng: PATHS.'],
    related: ['src/data/elements.ts', 'src/data/afflictions.ts', 'src/components/UpgradeCardBody.tsx', 'src/components/SkillInspector.tsx'],
  },
  'src/components/ElementWords.tsx': {
    summary: 'Chữ "Đóng băng!", "Độc bạo!", "Vỡ băng!" trên đầu quái.',
    tweaks: ['Nhiều nhất mấy chữ: MAX_WORDS.', 'Màu, cỡ, thời gian hiện: .element-word trong global.css.', 'Hiện dày hay thưa: ELEMENT_WORD_GAP trong afflictions.ts.'],
    related: ['src/engine/systems/CombatSystem.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/components/SkillTitles.tsx': {
    summary: 'Tên chiêu lúc thi triển: chiêu thường hiện trên đầu nhân vật, Bát Hoang Lục Hợp hiện chữ lớn.',
    tweaks: ['Tên chiêu: slam, sword, dragon, baguaVerses trong locale.ts.', 'Màu, cỡ chữ, vị trí và thời gian hiện: .skill-title, .skill-verse trong global.css.', 'Độ cao so với nhân vật: TITLE_HEIGHT trong SandboxEngine.ts.'],
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/data/locale.ts', 'src/styles/global.css'],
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
      'Hình dự phòng khi thiếu sprite sheet: PHAM_NHAN (Hắc Bào dùng chung), BACH_BAO.',
      'Màu y phục: JADE_ROBE, HEMP_ROBE.',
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

  'src/engine/core/LoadTracker.ts': {
    summary: 'Đếm tiến độ của một nhóm việc tải và tải lại đúng những việc hỏng hoặc bị treo.',
    tweaks: ['Bao lâu không có gì tải xong thì coi là treo: STALL_SECONDS.'],
    related: ['src/engine/sandbox/LoadingFlow.ts', 'src/engine/core/AssetRegistry.ts'],
  },
  'src/engine/core/AssetRegistry.ts': {
    summary: 'Giữ texture của từng bộ phận theo key như "phamNhan/body". Cho phép thay hình vẽ bằng PNG hoặc sprite sheet khi đang chạy, và tải sprite sheet toàn thân kèm file JSON.',
    tweaks: [
      'Thay một bộ phận bằng ảnh: gọi loadSpriteSheet, xem ví dụ trong JSDoc của class.',
      'Cách lọc ảnh của sprite sheet toàn thân: configureSheetTexture. Cách tìm bàn chân và mũi vũ khí trong ảnh: measureFrames.',
    ],
    related: ['src/engine/character/CharacterPartsFactory.ts'],
  },
  'src/engine/core/deal.ts': {
    summary: 'Một lần giao dịch trên bản lưu: trừ giá, cộng thưởng, thiếu tiền thì không đổi gì. Chỉ SaveStore.transact gọi.',
    related: ['src/engine/core/SaveStore.ts', 'src/engine/systems/Cultivation.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/core/disposeObject.ts': {
    summary: 'Giải phóng geometry, material và texture của cả một nhánh scene.',
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/engine/sandbox/ArenaBuilder.ts'],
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
    summary: 'Hiệu ứng âm thanh tổng hợp bằng Web Audio, không dùng file. Cũng là cửa vào của nhạc nền, và dừng mọi âm thanh khi tab bị ẩn.',
    tweaks: [
      'Âm của từng hiệu ứng (cao độ, độ dài, độ to): các case trong AudioSFX.play.',
      'Tiếng ngân khi niệm chiêu: AudioSFX.startChannel.',
      'Độ to tối đa: MASTER_GAIN. Mức người chơi chọn nằm trong cài đặt.',
      'Thêm hiệu ứng: thêm tên vào SfxName rồi thêm case.',
    ],
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/core/VoicePlayer.ts': {
    summary: 'Phát giọng nói từ file, mỗi lúc một giọng: thoại cốt truyện ngắt giọng khác, tiếng hô thì nhường.',
    tweaks: ['Các con số nằm ở VOICE_MIX trong music.ts.'],
    related: ['src/data/music.ts', 'src/engine/core/AudioSFX.ts', 'src/engine/core/MusicPlayer.ts'],
  },
  'src/engine/core/MusicPlayer.ts': {
    summary: 'Tải và phát nhạc nền: lặp liền mạch, mờ dần khi chuyển bản, nhỏ lại khi tạm dừng.',
    tweaks: ['Độ to và thời gian mờ dần nằm ở MUSIC_MIX trong music.ts.', 'Lúc nào phát bản nào: các lời gọi playMusic trong SandboxEngine.'],
    related: ['src/data/music.ts', 'src/engine/core/AudioSFX.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/core/saveFile.ts': {
    summary: 'Đóng và mở file lưu đã mã hoá (AES-GCM) của một ô.',
    tweaks: ['Đuôi file: SAVE_EXTENSION. Đổi khoá hoặc đầu file thì file cũ không mở được nữa.'],
    related: ['src/engine/core/SaveStore.ts', 'src/components/SaveSlotsDialog.tsx'],
  },
  'src/engine/core/cloudApi.ts': {
    summary: 'Gọi Supabase: đăng ký, đăng nhập bằng tên, làm mới phiên, đọc ghi ô lưu online. Khoá lấy từ biến môi trường lúc build; thiếu thì game không hiện phần tài khoản.',
    tweaks: ['EMAIL_DOMAIN ghép với tên đăng nhập. Đổi nó thì tài khoản cũ không đăng nhập được nữa.', 'Bảng và phân quyền ở docs/supabase/saves.sql.'],
    related: ['src/engine/sandbox/CloudSync.ts', 'src/components/AccountDialog.tsx'],
  },
  'src/data/leaderboard.ts': {
    summary: 'Số liệu của bảng xếp hạng: hai bảng, số người hiện và phím mở ở thôn.',
    tweaks: ['Số người đứng đầu được hiện và phím mở: LEADERBOARD.'],
    related: ['src/components/LeaderboardDialog.tsx', 'src/engine/core/cloudApi.ts'],
  },
  'src/engine/systems/Ranking.ts': {
    summary: 'Suy cảnh giới và lực chiến cao nhất từ các ô lưu để đưa lên bảng xếp hạng.',
    tweaks: ['Thứ tự xếp cảnh giới: realmScore. Nguồn chỉ số tính vào lực chiến: powerOf.'],
    related: ['src/data/power.ts', 'src/engine/sandbox/CloudSync.ts'],
  },
  'src/components/LeaderboardDialog.tsx': {
    summary: 'Bảng xếp hạng Cảnh giới và Lực chiến, mở từ menu, thôn và bảng tạm dừng.',
    tweaks: ['Cột và cách ghi tên cảnh giới: Row, realmName. Dáng ở .leaderboard trong global.css.'],
    related: ['src/engine/sandbox/CloudSync.ts', 'src/data/leaderboard.ts', 'src/styles/global.css'],
  },
  'src/engine/core/cloudPlan.ts': {
    summary: 'Luật đồng bộ một ô lưu: giữ nguyên, đẩy lên, tải về hay hỏi người chơi.',
    related: ['src/engine/sandbox/CloudSync.ts'],
  },
  'src/engine/sandbox/CloudSync.ts': {
    summary: 'Tài khoản và đồng bộ ba ô lưu với Supabase: lúc mở game, khi đăng nhập, sau khi ô lưu đổi, khi về menu và khi ẩn tab.',
    tweaks: ['Gom lần đẩy: PUSH_DELAY_MS.'],
    related: ['src/engine/core/cloudApi.ts', 'src/engine/core/cloudPlan.ts', 'src/engine/core/SaveStore.ts', 'src/components/AccountDialog.tsx'],
  },
  'src/components/AccountDialog.tsx': {
    summary: 'Hộp thoại tài khoản: đăng ký, đăng nhập, tình trạng đồng bộ, và màn chọn bản lưu khi máy với tài khoản khác nhau.',
    related: ['src/engine/sandbox/CloudSync.ts', 'src/components/MenuScreens.tsx', 'src/components/Dialog.tsx'],
  },
  'src/engine/core/saveCipher.ts': {
    summary: 'Mã hoá và ký chuỗi của ô lưu trong localStorage, chạy đồng bộ. Sửa một ký tự là bị nhận ra.',
    tweaks: ['Đổi SECRET hoặc MAGIC thì ô lưu đã mã hoá không đọc được nữa: phải giữ cách mở cũ song song.'],
    related: ['src/engine/core/SaveStore.ts', 'src/engine/core/saveFile.ts'],
  },
  'src/engine/core/SaveStore.ts': {
    summary: 'Nơi duy nhất đọc ghi localStorage: cài đặt, các ô lưu, kỷ lục, Linh Thạch, bậc tu luyện, bộ kỹ năng và các mốc đã đạt. Có số phiên bản, và giữ bản sao khi gặp dữ liệu hỏng.',
    tweaks: [
      'Đổi cấu trúc hoặc đổi mã đã lưu: thêm một bước nâng cấp vào cuối SLOT_MIGRATIONS hoặc SETTINGS_MIGRATIONS.',
      'Thêm dữ liệu vào ô lưu: thêm vào SaveData và readSave, có giá trị mặc định cho bản lưu cũ.',
      'Đổi nơi lưu khi đóng gói app: viết lớp khác theo KeyValueStorage.',
    ],
    related: ['src/data/settings.ts', 'src/engine/sandbox/SandboxEngine.ts', 'src/components/SaveSlotsDialog.tsx', 'scripts/playtest.mjs'],
  },
  'src/engine/core/EventBus.ts': {
    summary: 'Kênh thông điệp có kiểu giữa engine và giao diện. cmd:* đi từ giao diện sang engine, còn lại đi ngược lại.',
    tweaks: ['Thêm thông điệp: khai báo trong EngineEvents rồi làm theo skill engine-command.'],
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/components/GameHUD.tsx'],
  },
  'src/engine/core/RunEvents.ts': {
    summary: 'Kênh sự kiện nội bộ của engine trong một ván: quái chết, boss, nhặt đồ, lên cấp, kết thúc ván. Nhiều nơi cùng nghe được.',
    tweaks: ['Thêm sự kiện: khai báo trong RunEventMap rồi emit ở hệ thống phát ra nó.'],
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/engine/sandbox/runFeedback.ts', 'src/engine/core/EventBus.ts'],
  },
  'src/engine/core/records.ts': {
    summary: 'Tạo bảng có đủ mọi mã với cùng một giá trị ban đầu.',
    related: ['src/engine/systems/UpgradeSystem.ts'],
  },
  'src/engine/core/GamepadInput.ts': {
    summary: 'Đọc tay cầm qua Gamepad API mỗi frame: cần trái di chuyển, cần phải ngắm, nút thành đòn, chiêu và tạm dừng.',
    tweaks: ['Đổi nút, vùng chết của cần: src/data/gamepad.ts.'],
    related: ['src/data/gamepad.ts', 'src/engine/core/InputManager.ts', 'src/components/PauseOverlay.tsx'],
  },
  'src/data/gamepad.ts': {
    summary: 'Bố cục nút tay cầm (chuẩn và không chuẩn) và vùng chết của hai cần.',
    tweaks: ['Nút nào làm việc gì: STANDARD_LAYOUT, FALLBACK_LAYOUT. Vùng chết, độ sâu nút bóp: PAD_TUNING.', 'Đổi nút thì sửa cả padList trong locale.ts.'],
    related: ['src/engine/core/GamepadInput.ts', 'src/data/locale.ts'],
  },
  'src/components/GamepadNavigator.tsx': {
    summary: 'Đi menu và các bảng bằng tay cầm: chọn mục theo vị trí, A xác nhận, B lui, X nút chính, LB và RB đổi tab.',
    tweaks: ['Lớp nào nhận điều khiển: LAYERS. Bảng không tự chọn sẵn: CAREFUL. Thời gian bỏ qua khi bảng vừa mở: SETTLE.', 'Gợi ý nút: padHints trong locale.ts. Khung chọn: [data-pad-focus] trong global.css.'],
    related: ['src/engine/core/GamepadInput.ts', 'src/data/gamepad.ts', 'src/styles/global.css'],
  },
  'src/components/GamepadNotice.tsx': {
    summary: 'Biển nhỏ báo tay cầm vừa cắm hoặc rút, tự tắt sau vài giây.',
    tweaks: ['Thời gian hiện: SHOW_MS. Dáng: .pad-notice trong global.css.', 'Chữ: padNotice trong locale.ts.'],
    related: ['src/engine/core/GamepadInput.ts', 'src/styles/global.css'],
  },
  'src/engine/core/InputManager.ts': {
    summary: 'Gộp bàn phím, chuột, cảm ứng và tay cầm thành một ý định điều khiển nhân vật.',
    tweaks: [
      'Đổi phím di chuyển: MOVE_KEYS.',
      'Đổi phím đánh, chiêu riêng, lướt, thử trúng đòn: PRESS_KEYS. Phím của hai chiêu mang theo: SLOT_KEYS.',
      'Đổi phím đỡ: BLOCK_KEY.',
      'Phím nào tung chiêu theo con trỏ chuột: AIMED_KEYS.',
      'Đổi phím thì sửa cả controlList trong locale.ts và listSlots trong BattleBar.tsx.',
    ],
    related: ['src/data/locale.ts', 'src/components/ActionPad.tsx', 'src/components/VirtualJoystick.tsx'],
  },

  'src/engine/entities/Enemy.ts': {
    summary: 'Một con quái: đuổi theo người chơi, nhận đòn, choáng, bị đẩy lùi và tan biến. Không giữ mesh.',
    tweaks: [
      'Máu, tốc độ, sát thương không nằm ở đây mà ở enemies.json.',
      'Nháy sáng, tan biến, chồm tới bao lâu: FLASH_TIME, DEATH_TIME, LUNGE_TIME. Nghỉ giữa hai lần nháy: FLASH_GAP.',
      'Boss rơi từ độ cao nào, trong bao lâu: DROP. Quái và boss nháy sáng mạnh hay nhẹ: HIT_FLASH.',
      'Độ nghiêng, ép dẹt, bay lơ lửng: Enemy.updateVisuals.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/entities/EnemyRenderer.ts', 'src/engine/systems/SpawnSystem.ts'],
  },
  'src/engine/entities/enemyPose.ts': {
    summary: 'Chọn ô trong ảnh vẽ theo việc con quái đang làm: đi, đứng, lấy đà, lao, dậm đất, đáp đất, vận chiêu, choáng, gầm.',
    tweaks: ['Thứ tự ưu tiên giữa các dáng: hàm poseFrame.', 'Lúc dậm đất thì vươn lên sớm hay muộn: REAR_FROM.'],
    related: ['src/data/enemySprites.ts', 'src/engine/entities/EnemyRenderer.ts', 'src/engine/entities/Enemy.ts'],
  },
  'src/engine/entities/RealmPlate.ts': {
    summary: 'Dòng cảnh giới lấp lánh trên đầu nhân vật.',
    tweaks: ['Độ cao trên đầu: HEAD. Cỡ chữ: WORLD_WIDTH và FONT. Màu hai phía do SandboxEngine.refreshRealm chọn.'],
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/entities/FootRing.ts': {
    summary: 'Vẽ một vòng sáng trên sàn dưới chân, lo nhịp sáng, xoay và hiện dần. Dùng chung cho người chơi, boss và người trong thôn.',
    tweaks: ['Hình của từng kiểu vòng: PAINTERS.', 'Nằm cao hơn sàn bao nhiêu: HEIGHT. Hiện và tắt nhanh hay chậm: FADE_TIME.'],
    related: ['src/data/footRings.ts', 'src/engine/character/ModularCharacterRig.ts', 'src/engine/entities/EnemyRenderer.ts', 'src/engine/sandbox/VillageScene.ts'],
  },
  'src/engine/entities/EnemyRenderer.ts': {
    summary: 'Vẽ cả bầy quái, mỗi loại (và mỗi tinh anh có hình riêng) một InstancedMesh, kèm bóng đổ đúng dáng, bóng tiếp xúc và vòng sáng dưới chân boss.',
    tweaks: ['Độ đậm bóng dưới chân: BLOB_OPACITY.', 'Kiểu tan biến khi chết: FRAGMENT_DISSOLVE.', 'Viền sáng của tinh anh dày hay mỏng trên ảnh vẽ: RIM_SHARE.', 'Màu ám khi bị giữ, đóng băng, cháy, lạnh: TINTS.'],
    related: ['src/engine/entities/Enemy.ts', 'src/engine/entities/enemyArt.ts'],
  },
  'src/engine/entities/EnemyHealthBars.ts': {
    summary: 'Thanh máu nhỏ trên đầu quái vừa trúng đòn, cả bầy vẽ bằng một InstancedMesh. EnemyRenderer sở hữu và cập nhật nó.',
    tweaks: ['Hiện bao lâu, to bao nhiêu: ENEMY_HEALTH_BAR trong enemies.ts.', 'Màu thanh: COLORS. Cách đỉnh đầu bao xa: GAP.'],
    related: ['src/engine/entities/EnemyRenderer.ts', 'src/engine/entities/Enemy.ts', 'src/data/enemies.ts'],
  },
  'src/engine/entities/Afflictions.ts': {
    summary: 'Hiệu ứng bất lợi đang có trên một con quái: cháy, độc và lạnh mấy tầng, choáng, phá giáp, còn bao lâu. Enemy sở hữu.',
    tweaks: ['Số liệu ở AFFLICTIONS trong afflictions.ts.', 'Thêm kiểu hiệu ứng: thêm một nhánh trong apply và advance.', 'Dính nhiều thứ thì hiện cái nào: visible.'],
    related: ['src/data/afflictions.ts', 'src/engine/systems/AfflictionSystem.ts', 'src/engine/entities/Enemy.ts'],
  },
  'src/engine/systems/ElementReactions.ts': {
    summary: 'Kết hợp hệ: độc gặp Hỏa thì nổ lan, lạnh gặp Thổ thì vỡ băng.',
    tweaks: ['Cần mấy tầng, mạnh bao nhiêu, nổ rộng bao nhiêu: REACTIONS trong afflictions.ts.', 'Thêm phản ứng: thêm một mã vào ReactionId rồi một nhánh trong trigger.'],
    related: ['src/data/afflictions.ts', 'src/engine/systems/CombatSystem.ts', 'src/engine/entities/Afflictions.ts'],
  },
  'src/engine/entities/DamageOverTime.ts': {
    summary: 'Một mẻ sát thương chia đều theo nhịp, dùng chung cho cháy, độc trên quái và độc trên người chơi.',
    tweaks: ['Thời gian và nhịp truyền vào lúc start, số liệu ở afflictions.ts.'],
    related: ['src/engine/entities/Afflictions.ts', 'src/engine/character/CharacterController.ts', 'src/data/afflictions.ts'],
  },
  'src/engine/entities/AfflictionMarks.ts': {
    summary: 'Biểu tượng lửa, sao choáng, và bông tuyết, giọt độc, khiên nứt kèm số tầng trên đầu quái thường và tinh anh đang dính hiệu ứng, cả bầy vẽ bằng một InstancedMesh.',
    tweaks: ['Hình từng biểu tượng: AFFLICTION_ICONS trong afflictionIcons.ts.', 'Cỡ và chỗ đặt: AFFLICTION_MARK trong afflictions.ts.'],
    related: ['src/engine/entities/EnemyRenderer.ts', 'src/data/afflictionIcons.ts', 'src/components/BossAfflictions.tsx'],
  },
  'src/engine/entities/AfflictionBodies.ts': {
    summary: 'Hình trên thân quái: khối băng, bọt độc, vết nứt giáp, cả bầy vẽ bằng một InstancedMesh.',
    tweaks: ['Cỡ và độ đậm: AFFLICTION_BODY trong afflictions.ts.', 'Bọt độc: hàm venom trong shader. Khối băng và vết nứt: drawIce, drawCracks.'],
    related: ['src/engine/entities/EnemyRenderer.ts', 'src/data/afflictions.ts'],
  },
  'src/engine/entities/enemyPortraits.ts': {
    summary: 'Cắt hình nhỏ của từng loại quái và tinh anh có hình riêng từ hình dùng trong trận, để bảng chọn map hiện.',
    tweaks: ['Độ nét của hình: SIZE.'],
    related: ['src/engine/entities/enemyArt.ts', 'src/components/StageDialog.tsx'],
  },
  'src/engine/entities/enemyArt.ts': {
    summary: 'Vẽ pixel art bốn frame di chuyển cho từng loại quái rồi đưa vào AssetRegistry với key enemy/<id>.',
    tweaks: ['Hình của từng loại: AM_HON, DOC_CHU, THACH_MA, CUU_U_YEU_VUONG. Yêu Lang và Yêu Lang Vương chung hàm drawWolf, khác bảng màu và scale.', 'Hình riêng của tinh anh: CHAMPION_ART. Không có thì dùng hình của con gốc.', 'Thay bằng ảnh PNG: AssetRegistry.loadSpriteSheet, ảnh một hàng và quay mặt sang phải.'],
    related: ['src/data/enemies.ts', 'src/engine/core/AssetRegistry.ts', 'src/engine/character/CharacterPartsFactory.ts'],
  },
  'src/engine/entities/dragonArt.ts': {
    summary: 'Vẽ pixel art con rồng của Giáng Long Chưởng: đầu, một đốt thân lặp lại, chân và đuôi.',
    tweaks: ['Màu rồng: các hằng số màu ở đầu file.', 'Hình từng bộ phận: paintDragonHead, paintDragonBody, paintDragonLeg, paintDragonTail.'],
    related: ['src/engine/systems/DragonSystem.ts'],
  },
  'src/engine/entities/SerpentFlight.ts': {
    summary: 'Đường bay của boss rồng: bay lượn, từ mây sà xuống, động tác của từng đòn, và chỗ của cả thân để tính trúng đòn.',
    tweaks: ['Số liệu nằm ở SERPENT_DRAGON và SERPENT_MOVES trong serpentDragon.ts.', 'Vòng bay dẹt và lệch lên trên: ORBIT_DEPTH, ORBIT_SHIFT.', 'Tránh cột: AVOID_RADIUS, AVOID_STRENGTH.', 'Dáng thon của thân: bodyWidthAt.'],
    related: ['src/engine/entities/SerpentTrail.ts', 'src/engine/entities/SerpentDragon.ts', 'src/engine/systems/SerpentBossSystem.ts', 'src/engine/systems/CombatSystem.ts', 'src/data/serpentDragon.ts'],
  },
  'src/engine/entities/SerpentScars.ts': {
    summary: 'Vệt sét còn đọng trên sàn sau mỗi lượt lao của Cửu Thiên Giáng Long: chỗ, thời gian còn lại và ai đang giẫm vào. Không có hình.',
    tweaks: ['Rộng, sát thương, bao lâu trúng một lần: trailWidth, trailDamage, trailGap của skyFall trong enemies.json.', 'Hình: SERPENT_AURA.scar trong serpentDragon.ts.', 'Số vệt cùng lúc: SCAR_COUNT. Tắt nhanh hay chậm khi hết đòn: SERPENT_AURA.scar.fade.'],
  },
  'src/engine/entities/SerpentOrb.ts': {
    summary: 'Long Châu của boss rồng: trước miệng rồng, nhả xuống sân, có máu riêng, vỡ rồi mọc lại. Chỉ giữ trạng thái, không có hình.',
    tweaks: ['Cỡ, độ cao, thời gian bay về và mọc lại: SERPENT_MOVES.orb trong serpentDragon.ts.', 'Máu và thời gian choáng: orbHp, stun của orbLink trong enemies.json.'],
    related: ['src/engine/systems/serpentSpecials.ts', 'src/engine/systems/SerpentBossSystem.ts', 'src/engine/entities/SerpentDragon.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/entities/SerpentDragon.ts': {
    summary: 'Vẽ Thanh Mộc Giao Long: thân là nửa ống uốn theo vết của đầu và lăn quanh trục khi đổi hướng, kèm vây, đầu, chân, mây, Long Châu và bóng. Nổi giận thì da nứt sáng đỏ cam.',
    tweaks: ['Vị trí chân và mây: LEGS, CLOUDS.', 'Thân lăn gắt hay từ từ khi đổi hướng: ROLL_RANGE.', 'Đầu xoay: headTurnTime trong serpentDragon.ts, độ phồng HEAD_DEPTH, ngưỡng đổi bên FLIP_DEADZONE.', 'Long Châu to nhỏ, xa gần: ORB_SCALE, ORB_REACH.', 'Bóng đậm và rộng: BLOB_OPACITY, BLOB_SPREAD.', 'Vết nứt lúc nổi giận: SERPENT_AURA.rage, hình vết nứt ở CRACK_FUNCTIONS và FRAGMENT_CRACKS.'],
    related: ['src/engine/entities/SerpentAura.ts', 'src/engine/entities/SerpentTrail.ts', 'src/data/serpentDragon.ts', 'src/engine/systems/SerpentBossSystem.ts'],
  },
  'src/engine/entities/SerpentAura.ts': {
    summary: 'Uy áp quanh rồng: khói giông, tia sét luôn quấn quanh thân, đợt sét lớn chạy từ đuôi lên đầu, mắt rực lửa kéo vệt sáng, bụi và lá cuốn theo đường bay, sóng khí và Long Châu loé lúc gầm.',
    tweaks: ['Số liệu nằm ở SERPENT_AURA và SERPENT_ROAR trong serpentDragon.ts.', 'Tia sét mịn hay thô: BOLT_POINTS, số nhánh BRANCHES.'],
    related: ['src/data/serpentDragon.ts', 'src/engine/entities/SerpentDragon.ts', 'src/engine/entities/PuffBatch.ts', 'src/engine/entities/GlowStrip.ts'],
  },
  'src/engine/entities/PuffBatch.ts': {
    summary: 'Vẽ nhiều cụm khói mềm trong một lần vẽ, mỗi cụm có màu và độ đục riêng.',
    tweaks: ['Hình cụm khói: lumps trong paintPuff.'],
    related: ['src/engine/entities/SerpentAura.ts', 'src/engine/entities/GlowBatch.ts'],
  },
  'src/engine/entities/GlowStrip.ts': {
    summary: 'Vẽ các đường phát sáng gấp khúc hoặc cong, như tia sét và vệt mắt rồng, trong một lần vẽ.',
    tweaks: [],
    related: ['src/engine/entities/SerpentAura.ts', 'src/engine/entities/GlowBatch.ts'],
  },
  'src/engine/entities/SerpentTrail.ts': {
    summary: 'Vết đường đi của đầu rồng, lưu theo độ dài đường đi để thân bám theo đúng đường đó.',
    tweaks: [],
    related: ['src/engine/entities/SerpentDragon.ts'],
  },
  'src/engine/entities/Projectile.ts': {
    summary: 'Trạng thái của một thanh phi kiếm, bánh xe lửa hoặc viên đạn của quái đang bay, nằm trong ObjectPool.',
    tweaks: ['Tốc độ, tầm bay và sức xuyên không nằm ở đây mà ở skills.json.'],
    related: ['src/engine/systems/skills/FlyingBehaviors.ts', 'src/engine/systems/EnemyBulletSystem.ts', 'src/data/skills.ts'],
  },
  'src/engine/entities/moveArt.ts': {
    summary: 'Pixel art của đòn quái con: đạn riêng (giọt nước, kiếm khí, mũi tên) và đồ vẽ kèm đòn (cầu lửa, lá bùa, chuỳ, đá, mảnh gỗ, tàn lửa).',
    tweaks: ['Hình và màu: BULLET_ART, MOVE_SPRITES.', 'Đòn nào dùng hình nào: trường art trong enemies.json.'],
    related: ['src/engine/entities/MoveEffects.ts', 'src/engine/systems/EnemyBulletSystem.ts'],
  },
  'src/engine/entities/MoveEffects.ts': {
    summary: 'Vẽ hình kèm đòn của quái con: cầu lửa rơi, lá bùa bay xuống, chuỳ quay, mũi tên giương sẵn, đá và mảnh gỗ văng. Chỉ để nhìn.',
    tweaks: ['Độ cao và độ lắc của lá bùa: DROP.', 'Mảnh văng nhanh, lâu, to nhỏ: DEBRIS.'],
    related: ['src/engine/entities/moveArt.ts', 'src/engine/systems/enemySpecials.ts'],
  },
  'src/engine/systems/VenomPools.ts': {
    summary: 'Vũng độc đọng trên sàn của Độc Chu: đứng trong vũng thì mất máu và dính độc.',
    tweaks: ['Bán kính, độ lâu, sát thương ở đòn pool của doc_chu trong enemies.json; số vũng ở VENOM_POOL.', 'Hình vũng: POOL, màu COLOR, loang và tan: FADE.'],
    related: ['src/engine/systems/enemySpecials.ts', 'src/data/enemies.ts'],
  },
  'src/engine/entities/XPOrb.ts': {
    summary: 'Một viên Linh Khí: văng ra từ quái, nằm lấp lánh, lượn cong về người chơi và gộp XP.',
    tweaks: ['Văng ra bao lâu, cao bao nhiêu: POP_TIME, FIRST_HOP_HEIGHT, SECOND_HOP_HEIGHT.', 'Nhấp nhô khi nằm: BOB_HEIGHT, BOB_SPEED.', 'Ánh sao lóe bao lâu một lần: TWINKLE_GAP, TWINKLE_TIME.', 'Đường cong và tốc độ khi bay: XP_ORB trong upgrades.ts.', 'Màu và cỡ theo bậc: ORB_TIERS trong upgrades.ts.'],
    related: ['src/engine/systems/PickupSystem.ts', 'src/data/upgrades.ts'],
  },
  'src/engine/entities/GlowBatch.ts': {
    summary: 'Vẽ nhiều quầng sáng cùng hình bằng một InstancedMesh: ánh sao, vệt bay và quầng chớp của Linh Khí, tia văng khi quái trúng đòn.',
    tweaks: ['Hình vẽ: paintStreak, paintStar, paintHalo.', 'Cỡ và độ sáng không nằm ở đây mà ở STAR, STREAK, FLASH trong PickupSystem.ts.'],
    related: ['src/engine/systems/PickupSystem.ts', 'src/engine/sandbox/HitSpray.ts', 'src/engine/entities/SpriteBatch.ts'],
  },
  'src/engine/entities/SpriteBatch.ts': {
    summary: 'Vẽ nhiều tấm pixel art giống nhau bằng một InstancedMesh, dùng cho phi kiếm, bánh xe lửa và Linh Khí.',
    tweaks: ['Hình vẽ không nằm ở đây mà ở SWORD, WHEEL và SOUL trong SkillSprites.ts và GEM trong PickupSystem.ts.'],
    related: ['src/engine/systems/SkillSystem.ts', 'src/engine/systems/PickupSystem.ts'],
  },
  'src/engine/systems/DifficultySystem.ts': {
    summary: 'Biến thời gian đã qua của màn thành độ khó: hệ số máu và sát thương, thành phần và nhịp của mỗi đợt, XP cho từng cấp.',
    tweaks: ['Mọi con số nằm trong difficulty.ts. Kiểm tra kết quả bằng skill balance-game.'],
    related: ['src/data/difficulty.ts', 'src/engine/systems/SpawnSystem.ts', 'src/engine/entities/Enemy.ts'],
  },
  'src/engine/systems/BossSystem.ts': {
    summary: 'Vòng đời của boss: cảnh báo, giáng lâm cạnh người chơi, rồi giao chiến. Boss dùng chung pool với bầy quái.',
    tweaks: ['Thời gian cảnh báo và chỗ rơi: BOSS_FLOW trong stages.ts.', 'Máu, đòn đánh: enemies.json.'],
    related: ['src/data/stages.ts', 'src/data/enemies.ts', 'src/engine/systems/SpawnSystem.ts', 'src/engine/systems/EnemyAttackSystem.ts'],
  },
  'src/engine/systems/BossBarrierSystem.ts': {
    summary: 'Rào trận pháp của trận boss: phù văn hiện trên sàn lúc cảnh báo, boss chạm đất thì khép lại và thu hẹp sân, boss chết thì tan.',
    tweaks: ['Cỡ, màu, chiều cao, thời gian: BOSS_BARRIER trong stages.ts.', 'Dải phù văn trên sàn rộng bao nhiêu: BAND_WIDTH. Tám quẻ thưa hay dày: RUNE_SPAN.'],
    related: ['src/data/stages.ts', 'src/engine/sandbox/ArenaBuilder.ts', 'src/engine/systems/BossSystem.ts'],
  },
  'src/engine/systems/DuelSystem.ts': {
    summary: 'Trận Tâm ma: gọi bóng đen ra khi vào trận và đếm số đòn người chơi trúng (né hay đỡ được thì không tính).',
    tweaks: ['Số liệu và phẩm: tamMa.ts.'],
    related: ['src/data/tamMa.ts', 'src/engine/systems/BossSystem.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/systems/MindSeaSystem.ts': {
    summary: 'Diễn biến của sân Tâm Hải: Tâm ma sang giai đoạn cuối thì trời đỏ, đài nứt, vành ngoài chìm và vùng đi lại co lại.',
    tweaks: ['Số liệu nằm ở MIND_SEA trong mindSea.ts.'],
    related: ['src/engine/sandbox/mindSeaModel.ts', 'src/engine/sandbox/ArenaBuilder.ts', 'src/engine/sandbox/SkyMood.ts'],
  },
  'src/engine/systems/ChampionSystem.ts': {
    summary: 'Thả tinh anh theo lịch của màn, ngoài tầm nhìn.',
    tweaks: ['Ra lúc nào, con nào: champions trong STAGES.', 'Máu và đòn đánh: champions.json.'],
    related: ['src/data/stages.ts', 'src/data/champions.ts', 'src/engine/systems/SpawnSystem.ts', 'src/engine/systems/ChestSystem.ts'],
  },
  'src/data/anomalies.ts': {
    summary: 'Dị tượng mỗi trận (Trăng máu, Sương mù, Mưa Sét, Linh Triều): khả năng gặp, hệ số quái và Linh Thạch, màu trời và màn sương.',
    tweaks: ['Quái hung hơn và thưởng Linh Thạch: ANOMALIES.', 'Khả năng gặp: ANOMALY_PLAN.', 'Trời đỏ: BLOOD_MOON. Độ rộng vòng nhìn và độ đặc của sương: MIST.', 'Sét: THUNDERSTORM. Đốm linh khí: SPIRIT_TIDE.'],
    related: ['src/engine/sandbox/RunFlow.ts', 'src/engine/sandbox/AnomalyMist.ts', 'src/data/locale.ts'],
  },
  'src/engine/sandbox/AnomalyMist.ts': {
    summary: 'Màn sương của dị tượng Sương mù, chừa rõ một vòng quanh nhân vật, vẽ dưới cảnh báo đòn và hiệu ứng.',
    tweaks: ['Độ rộng, độ đặc, màu và tốc độ trôi: MIST trong anomalies.ts.', 'Thứ tự vẽ: MIST_ORDER.'],
    related: ['src/data/anomalies.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/components/AnomalyBadge.tsx': {
    summary: 'Huy hiệu dị tượng trên HUD, trỏ vào để xem lại luật.',
    tweaks: ['Biểu tượng: AnomalyIcon.', 'Kiểu dáng: .anomaly-badge trong global.css.'],
    related: ['src/components/AnomalyBanner.tsx', 'src/components/StageBar.tsx'],
  },
  'src/components/AnomalyBanner.tsx': {
    summary: 'Bảng báo tên và luật dị tượng lúc vào trận, và quầng đỏ quanh mép màn hình lúc trăng máu.',
    tweaks: ['Ở lại bao lâu: ANOMALY_BANNER_SECONDS (đổi thì đổi cả animation anomaly-show trong global.css).'],
    related: ['src/components/AnomalyBadge.tsx', 'src/data/anomalies.ts'],
  },
  'src/data/encounters.ts': {
    summary: 'Sự kiện giữa trận và nhiệm vụ nhỏ: thời hạn, phần thưởng, giá phải trả, lịch ra.',
    tweaks: ['Máu, tốc độ, thời hạn, phần thưởng từng sự kiện: ENCOUNTERS.', 'Lúc ra và khoảng cách: ENCOUNTER_PLAN.'],
    related: ['src/engine/systems/EncounterSystem.ts', 'src/data/locale.ts'],
  },
  'src/engine/systems/EncounterSystem.ts': {
    summary: 'Xếp lịch sự kiện và nhiệm vụ giữa trận (linh thú, rương, tế đàn, hạ quái, giữ mình), chạy và xét xong hay lỡ.',
    tweaks: ['Cách linh thú né tường khi chạy: DODGE_ANGLES, PROBE.', 'Số liệu ở encounters.ts.'],
    related: ['src/data/encounters.ts', 'src/engine/entities/TreasureBeast.ts', 'src/engine/entities/SealedRing.ts', 'src/components/EncounterBanner.tsx'],
  },
  'src/engine/entities/TreasureBeast.ts': {
    summary: 'Linh thú ôm bảo vật: hình pixel và máu của nó.',
    tweaks: ['Hình: BODY, FEET, PALETTE, SIZE.', 'Nhịp chân: STEP_RATE.'],
    related: ['src/engine/systems/EncounterSystem.ts'],
  },
  'src/engine/entities/SealedRing.ts': {
    summary: 'Hình rương phong ấn, vòng trận đồ và cung tiến độ.',
    tweaks: ['Hình rương: ART, PALETTE, SIZE.', 'Màu vòng: các lời gọi flat.'],
    related: ['src/engine/systems/EncounterSystem.ts'],
  },
  'src/components/EncounterBanner.tsx': {
    summary: 'Bảng nhỏ báo sự kiện giữa trận: tên, luật, đồng hồ, thanh tiến độ và kết quả.',
    tweaks: ['Dòng kết quả ở lại bao lâu: RESULT_TIME.', 'Màu và cỡ: các class .encounter* trong global.css.'],
    related: ['src/engine/systems/EncounterSystem.ts', 'src/data/locale.ts', 'src/styles/global.css'],
  },
  'src/data/pearl.ts': {
    summary: 'Thiên Nghịch Châu: số liệu quay ngược thời gian lúc ngã xuống và cái giá phải trả.',
    tweaks: ['Quay về bao xa, máu có lại, bất tử, đẩy lùi: PEARL.rewind, hpRatio, guard, push.', 'Phạt Linh Thạch và tỉ lệ rơi đồ: PEARL.price.'],
    related: ['src/engine/systems/PearlSystem.ts', 'src/engine/sandbox/RunFlow.ts', 'src/components/PearlModal.tsx'],
  },
  'src/engine/systems/PearlSystem.ts': {
    summary: 'Ghi chỗ đứng gần đây của người chơi và quay ngược về đó khi dùng Thiên Nghịch Châu.',
    tweaks: ['Hiệu ứng lúc quay ngược: rewind.', 'Số liệu ở pearl.ts.'],
    related: ['src/data/pearl.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/character/CharacterController.ts'],
  },
  'src/components/PearlModal.tsx': {
    summary: 'Bảng hỏi có dùng Thiên Nghịch Châu không, hiện lúc ngã xuống.',
    tweaks: ['Bao lâu nút mới nhận: INPUT_DELAY.', 'Màu và cỡ: các class .pearl-* trong global.css.'],
    related: ['src/data/pearl.ts', 'src/components/PearlOrb.tsx', 'src/styles/global.css'],
  },
  'src/components/PearlOrb.tsx': {
    summary: 'Hình Thiên Nghịch Châu vẽ bằng SVG.',
    tweaks: ['Hoa văn và vệt xoáy: các path trong SVG; màu ở .pearl-* trong global.css.'],
    related: ['src/components/PearlModal.tsx', 'src/components/BattleBar.tsx'],
  },
  'src/engine/systems/ChestSystem.ts': {
    summary: 'Rương trên sân: tinh anh chết thì rơi, nằm chờ tới khi người chơi chạm vào.',
    tweaks: ['Hình rương trên sân: ART, PALETTE.', 'Bậc và tỉ lệ không nằm ở đây mà ở chests.ts.'],
    related: ['src/data/chests.ts', 'src/engine/sandbox/RunFlow.ts', 'src/components/ChestModal.tsx'],
  },
  'src/engine/systems/CloneArts.ts': {
    summary: 'Chiêu của phân thân (thẻ Thân Ngoại Hoá Thân): tung theo chiêu Q, E, R của người chơi, ghi công riêng và không kích hoạt thẻ khác.',
    tweaks: ['Phần lực của phân thân: than_ngoai trong boons.ts.', 'Chiêu không nhân đôi: Hoán Vũ, Định Thân Thuật, Bát Hoang Lục Hợp (không có nhánh ở đây).'],
    related: ['src/engine/systems/BoonAttacks.ts', 'src/engine/systems/CombatSystem.ts', 'src/data/boons.ts'],
  },
  'src/engine/systems/MimicArts.ts': {
    summary: 'Hình và tiếng của những chiêu Tâm ma mượn của người chơi.',
    tweaks: ['Cỡ vùng và số của bản Tâm ma: MIMIC trong tamMa.ts.', 'Hình của chiêu gốc: thư mục spells/.'],
    related: ['src/engine/systems/mimicSpecials.ts', 'src/engine/systems/SwordStrikeSystem.ts', 'src/data/tamMa.ts'],
  },
  'src/engine/systems/mimicSpecials.ts': {
    summary: 'Đòn mimic của Tâm ma: tung chiêu của người chơi vào chính người chơi, luật đi theo kiểu chiêu.',
    tweaks: ['Sát thương, thời gian lấy đà, cỡ vùng, giữ chân, lực kéo: MIMIC trong tamMa.ts.', 'Chiêu mới cùng kiểu: thêm hình ở ART_OF.'],
    related: ['src/engine/systems/MimicArts.ts', 'src/engine/systems/DuelSystem.ts', 'src/data/spells.ts'],
  },
  'src/engine/systems/AnomalySystem.ts': {
    summary: 'Sét của dị tượng Mưa Sét (đánh cả người lẫn quái), hồi chiêu và đốm linh khí của Linh Triều.',
    tweaks: ['Nhịp sét, sát thương, màu trời: THUNDERSTORM trong anomalies.ts.', 'Đốm linh khí: SPIRIT_TIDE.', 'XP và hồi chiêu của Linh Triều: ANOMALIES.tide.'],
    related: ['src/data/anomalies.ts', 'src/engine/systems/SkyStrikes.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/systems/SkyStrikes.ts': {
    summary: 'Thiên lôi đánh xuống sàn: vòng cảnh báo rồi sét. Trận nào cần sét cũng gọi được.',
    tweaks: ['Màu vòng cảnh báo: WARNING_COLOR.', 'Sức mạnh và nhịp nằm ở tribulation.ts.'],
    related: ['src/engine/systems/TribulationSystem.ts', 'src/engine/systems/CombatSystem.ts', 'src/engine/sandbox/VFXManager.ts'],
  },
  'src/engine/systems/TribulationSystem.ts': {
    summary: 'Gọi từng loạt thiên lôi xuống chỗ người chơi theo bậc Thiên Phạt, và chờ khi quái đang ra đòn phủ rộng.',
    tweaks: ['Nhịp và số tia: TRIBULATION trong tribulation.ts.'],
    related: ['src/data/tribulation.ts', 'src/engine/systems/SkyStrikes.ts', 'src/engine/systems/UpgradeSystem.ts'],
  },
  'src/data/extreme.ts': {
    summary: 'Số liệu Cực Cảnh: cách nạp thanh sát ý, thời gian bật, mạnh thêm bao nhiêu và màu sét quanh người.',
    tweaks: ['Thanh đầy nhanh hay chậm, Cực Cảnh lâu và mạnh bao nhiêu: EXTREME.', 'Hình tia sét: EXTREME_AURA.'],
    related: ['src/engine/systems/ExtremeSystem.ts'],
  },
  'src/engine/systems/ExtremeSystem.ts': {
    summary: 'Luật Cực Cảnh: nạp thanh, bật, tăng tốc, làm boss khựng và tắt.',
    related: ['src/data/extreme.ts', 'src/components/Extreme.tsx'],
  },
  'src/data/whiteHair.ts': {
    summary: 'Bạch phát: mốc mở tóc bạc và hình thay cho skin Phàm Nhân.',
    tweaks: ['Mốc mở và đường dẫn hình: WHITE_HAIR.'],
    related: ['src/engine/character/ModularCharacterRig.ts'],
  },
  'src/data/wanted.ts': {
    summary: 'Số liệu Truy nã: ải nào có, thanh đầy nhanh chậm, toán truy sát gồm ai và thưởng bao nhiêu.',
    tweaks: ['Nhịp, toán quái và thưởng: WANTED.'],
    related: ['src/engine/systems/WantedSystem.ts'],
  },
  'src/engine/systems/WantedSystem.ts': {
    summary: 'Luật Truy nã: nạp thanh, báo trước, thả thủ lĩnh truy sát cùng gia tướng, và báo khi thủ lĩnh bị hạ.',
    tweaks: ['Số liệu ở WANTED (src/data/wanted.ts).'],
    related: ['src/data/wanted.ts', 'src/components/WantedBar.tsx'],
  },
  'src/components/WantedBar.tsx': {
    summary: 'Thanh Truy nã dưới thanh tiến trình: độ đầy, cảnh báo và phần thưởng.',
    tweaks: ['Màu và chuyển động: .wanted-* trong global.css.'],
    related: ['src/engine/systems/WantedSystem.ts', 'src/styles/global.css'],
  },
  'src/components/Extreme.tsx': {
    summary: 'Ấn sát ý trên HUD và lớp phủ viền màn hình lúc đang Cực Cảnh.',
    tweaks: ['Lưỡi lửa quanh ấn: FLAMES. Tia sét ở mép màn hình: EDGE_BOLTS. Màu và chuyển động ở .extreme-* trong global.css.'],
    related: ['src/styles/global.css', 'src/engine/systems/ExtremeSystem.ts'],
  },
  'src/engine/entities/DeathBolts.ts': {
    summary: 'Tia sét "Tử" của Cực Cảnh: đường gãy đỏ đen nối hai điểm rồi tan, và đuôi uốn lượn lúc mới phóng.',
    tweaks: ['Hình tia: DEATH_BOLT, DEATH_TRAIL; đường bay: death trong EXTREME (src/data/extreme.ts).'],
    related: ['src/engine/systems/ExtremeSystem.ts'],
  },
  'src/engine/entities/ExtremeAura.ts': {
    summary: 'Tia sét đỏ đen, cột sát khí và bóng mờ quanh người lúc đang Cực Cảnh.',
    related: ['src/data/extreme.ts'],
  },
  'src/engine/systems/EnemyAuraSystem.ts': {
    summary: 'Lửa bốc quanh những con quái và boss đang ở giai đoạn nổi giận.',
    tweaks: ['Dày hay thưa: embers trong PHASE_DEFAULTS hoặc trong phases của từng con.', 'Bốc cao tới đâu: FLAME.'],
    related: ['src/data/enemies.ts', 'src/engine/entities/Enemy.ts', 'src/engine/sandbox/VFXManager.ts'],
  },
  'src/engine/systems/BossSwordArt.ts': {
    summary: 'Hình đòn kiếm của boss Triệu Khôi: kiếm xoay sau lưng, mưa kiếm cắm đất kèm vết nứt, vệt kiếm và bóng mờ khi đâm lao, bảy sao Thất Tinh Kiếm Trận, cự kiếm, trấn phù, tàn ảnh khi dịch chuyển.',
    tweaks: [
      'Vòng kiếm sau lưng: HALO. Kiếm rơi: FALL. Số và chỗ kiếm trong một vòng: CLUSTER. Cắm đất bao lâu: STUCK.',
      'Cự kiếm: GREAT. Trấn phù: TALISMAN_TIME. Đất nứt lúc nhập thể: FISSURES, POSSESSED_CRACK. Quầng và độ tối: miasma, gloom trong phases ở enemies.json.',
      'Thất Tinh Kiếm Trận: VEIL (độ tối), paintStar; chỗ bảy sao ở DIPPER, nhịp ở STEPS trong enemySpecials.ts; sát thương, hồi đòn ở đòn sevenStar trong enemies.json.',
      'Vết nứt: CRACK. Bóng mờ: GHOST. Vệt kiếm: STREAK_LIFE, paintStreak.',
      'Đòn nào dùng bộ hình này: art là sword trong enemies.json. Sát thương, vùng trúng và cảnh báo cũng ở đó.',
    ],
    related: ['src/engine/entities/SwordBatch.ts', 'src/engine/systems/enemySpecials.ts', 'src/data/enemies.ts'],
  },
  'src/engine/systems/BossShroud.ts': {
    summary: 'Âm khí quanh boss có shroud: khói đen, lửa hồn, đầu hồn bay quanh, xích ở giai đoạn hai, đầu lâu khổng lồ lúc tung tuyệt kỹ, và trời tối đi.',
    tweaks: ['Số đầu hồn và độ tối: shroud trong enemies.json.', 'Cỡ, độ cao, độ đậm: ORBIT, GIANT, PLUMES.', 'Vẽ lại đầu lâu: scripts/blender/soul_skull.py.'],
    related: ['src/engine/systems/SoulChainArt.ts', 'src/engine/sandbox/SkyMood.ts'],
  },
  'src/engine/systems/DevourArt.ts': {
    summary: 'Hình các đòn của Thôn Hồn Thú: cầu năng lượng, Tia Phệ Hồn, xoáy hút, cọc đá, đá rơi và miệng khổng lồ.',
    tweaks: ['Màu và độ dày tia, cầu: LAYERS.', 'Số đo từng đòn: soulBeam, stoneSpikes, worldMaw trong enemies.json.', 'Vẽ lại đá và miệng: scripts/blender/stone_art.py.'],
    related: ['src/engine/systems/enemySpecials.ts', 'src/engine/systems/BossShroud.ts'],
  },
  'src/engine/systems/SoulBannerArt.ts': {
    summary: 'Hình tuyệt kỹ Vạn Hồn Phiên của Đằng Lệ: hồn phiên, cầu hồn, quỷ thủ và trụ hồn.',
    tweaks: ['Cỡ từng hình: SIZE. Màu cầu hồn: ORB.', 'Số đo đòn: soulBanner trong enemies.json; chỗ cờ, xích, vòng an toàn: BANNER trong enemySpecials.ts.', 'Vẽ lại: scripts/blender/soul_banner.py.'],
    related: ['src/engine/systems/enemySpecials.ts', 'src/engine/systems/SoulRiteSystem.ts'],
  },
  'src/engine/systems/ElderArt.ts': {
    summary: 'Hình đòn của Đằng Hoá Nguyên: bàn tay khổng lồ (Cửu U Chưởng, Che Trời) và lá hồn phiên quét sát đất.',
    tweaks: ['Số đo đòn: dang_hoa_nguyen trong enemies.json; độ cao và nhịp rơi của tay: HAND, nhịp quét: SWEEP trong enemySpecials.ts.', 'Đổi ảnh: chép vào raw_sprites/ rồi chạy node scripts/build-elder-art.mjs.'],
    related: ['src/engine/systems/enemySpecials.ts', 'scripts/build-elder-art.mjs'],
  },
  'src/engine/systems/SoulChainArt.ts': {
    summary: 'Hình xích hồn nối hai điểm, dùng cho trận cờ, xích câu hồn và xích sau lưng boss.',
    tweaks: ['Cỡ và khoảng cách mắt xích: LINK.'],
    related: ['src/engine/systems/SoulRiteSystem.ts', 'src/engine/systems/BossShroud.ts'],
  },
  'src/engine/systems/BoneWhipArt.ts': {
    summary: 'Hình roi xương của đòn boneWhip: chuỗi đốt xương và lưỡi vuốt ở ngọn, cong theo chiều quét.',
    tweaks: ['Số đốt: SEGMENTS. Cỡ đốt và lưỡi: SIZE. Độ cao: HEIGHT.', 'Tầm, góc và tốc độ quét: đòn boneWhip trong enemies.json. Ngọn roi trễ bao nhiêu: WHIP_LAG trong enemySpecials.ts.'],
    related: ['src/engine/systems/enemySpecials.ts'],
  },
  'src/engine/systems/SoulRiteSystem.ts': {
    summary: 'Cờ hồn đánh vỡ được, phun hồn theo nhịp, và đám hồn nô bị hút về để boss hồi máu.',
    tweaks: ['Hình lá cờ: paintBanner, BANNER. Vòng máu của cờ: RING.', 'Máu cờ, nhịp bắn, số hồn nô, phần hồi máu: đòn soulFlags và soulDrain trong enemies.json.'],
    related: ['src/engine/systems/enemySpecials.ts', 'src/engine/systems/EnemyBulletSystem.ts'],
  },
  'src/engine/systems/SwordTrenches.ts': {
    summary: 'Khe lửa tím Cự Kiếm để lại trên sàn: vẽ khe và làm đau người đứng trong đó.',
    tweaks: ['Nhịp trúng lại: HIT_GAP. Số khe: COUNT. Hình: paintTrench.', 'Lâu bao nhiêu và đau bao nhiêu: trail, trailDamage của đòn greatSword trong enemies.json.'],
    related: ['src/engine/systems/enemySpecials.ts', 'src/engine/systems/BossSwordArt.ts'],
  },
  'scripts/build-boss-props.mjs': {
    summary: 'Tách nền ảnh phi kiếm, cự kiếm và trấn phù của Triệu Khôi, xuất webp vào public/assets/effects/trieu_khoi/.',
    tweaks: ['Cỡ ảnh xuất ra: PROPS.'],
    related: ['scripts/figure-art.mjs', 'src/engine/entities/SwordBatch.ts', 'src/engine/systems/BossSwordArt.ts'],
  },
  'src/engine/entities/SwordBatch.ts': {
    summary: 'Vẽ nhiều thanh phi kiếm bằng một InstancedMesh, hình vẽ bằng canvas, cho đạn kiếm và mưa kiếm của boss.',
    tweaks: ['Hình thanh kiếm: paintSword. Màu: JADE_SWORD, PALE_SWORD, SWORD_COLOR. Chiều dài: SWORD_LENGTH.', 'Cỡ kiếm bay so với vùng trúng: SWORD_SCALE trong EnemyBulletSystem.ts.'],
    related: ['src/engine/systems/BossSwordArt.ts', 'src/engine/systems/EnemyBulletSystem.ts'],
  },
  'src/engine/systems/EnemyBulletSystem.ts': {
    summary: 'Đạn của quái và boss: bay thẳng, bị cột chặn, đỡ được và lướt xuyên qua được. Đỡ hoàn hảo thì đạn bay ngược về con đã bắn.',
    tweaks: [
      'Số viên, tốc độ, sát thương không nằm ở đây mà ở đòn nova và bolt trong enemies.json.',
      'Hình và màu viên đạn: BULLET, BULLET_COLORS, VISUAL_SCALE. Đạn phản lại nhuộm theo guardColor của nhân vật.',
      'Sức mạnh của đạn phản lại: HORDE_COMBAT.reflect trong enemies.ts.',
      'Số đạn tối đa cùng lúc: MAX_BULLETS.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/systems/EnemyAttackSystem.ts', 'src/engine/entities/Projectile.ts', 'src/engine/entities/SpriteBatch.ts'],
  },
  'src/engine/systems/FiveSealArt.ts': {
    summary: 'Trận đồ năm cánh trên sàn của Ngũ Hành Đại Trận, sáng lần lượt theo từng cánh nổ.',
    tweaks: ['Đậm nhạt, nét dày, thời gian mờ: FIVE_SEAL trong fiveElements.ts.'],
    related: ['src/data/fiveElements.ts', 'src/engine/systems/FiveElementsSystem.ts'],
  },
  'src/engine/systems/FiveElementsSystem.ts': {
    summary: 'Ngũ Hành Đại Trận: bày trận năm cánh theo vòng tương sinh khi đủ năm hệ, và vòng năm màu dưới chân.',
    tweaks: ['Mọi con số nằm trong fiveElements.ts.'],
    related: ['src/data/fiveElements.ts', 'src/engine/systems/CombatSystem.ts', 'src/engine/entities/FootRing.ts'],
  },
  'src/engine/systems/SkinSkillSystem.ts': {
    summary: 'Chạy chiêu Q riêng theo skin: phiên cắm của Hắc Bào, quạt kiếm băng của Bạch Bào và bản đủ ngũ hành.',
    tweaks: ['Mọi con số nằm trong skinSkills.ts.'],
    related: ['src/data/skinSkills.ts', 'src/engine/systems/SkinSkillArt.ts', 'src/engine/sandbox/PlayerActions.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/SkinSkillArt.ts': {
    summary: 'Hình cây phiên và thanh kiếm băng của chiêu Q theo skin.',
    tweaks: ['Màu và tầm lấy từ skinSkills.ts; dáng phiên và lưỡi kiếm dựng ngay trong file.'],
    related: ['src/engine/systems/SkinSkillSystem.ts'],
  },
  'src/engine/systems/SkillSystem.ts': {
    summary: 'Giữ danh sách kỹ năng thường và chạy từng cái theo kiểu hoạt động khai báo trong skills.json.',
    tweaks: [
      'Chỉ số không nằm ở đây mà ở skills.json.',
      'Cách hoạt động của từng kiểu nằm trong thư mục skills/.',
    ],
    related: ['src/data/skills.ts', 'src/engine/systems/skills/SkillBehavior.ts', 'src/engine/systems/skills/SkillSprites.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/skills/SkillBehavior.ts': {
    summary: 'Lớp gốc của mọi kiểu kỹ năng: hồi chiêu, chỉ số và màu theo cấp.',
    tweaks: ['Độ cao của kiếm và tia sét: FLY_HEIGHT.', 'Thêm kiểu mới: viết một lớp con, thêm kiểu vào skills.ts và một nhánh trong createBehavior của SkillSystem.ts.'],
    related: ['src/engine/systems/SkillSystem.ts', 'src/data/skills.ts'],
  },
  'src/engine/systems/skills/FlyingBehaviors.ts': {
    summary: 'Hai kiểu kỹ năng bắn ra: bay thẳng (phi kiếm) và bay ra rồi quay về (bánh xe lửa).',
    tweaks: ['Số viên bay cùng lúc: MAX_FLYING.', 'Độ dày vệt sáng: TRAIL_INTERVAL.'],
    related: ['src/engine/systems/skills/SkillBehavior.ts', 'src/engine/systems/skills/HomingBehavior.ts', 'src/engine/entities/Projectile.ts'],
  },
  'src/engine/systems/skills/OrbitBehavior.ts': {
    summary: 'Kiểu kỹ năng bay vòng quanh người chơi và đánh liên tục (kiếm trận).',
    tweaks: ['Vòng trong nhỏ hơn vòng ngoài bao nhiêu: INNER_RING.'],
    related: ['src/engine/systems/skills/SkillBehavior.ts'],
  },
  'src/engine/systems/skills/PulseBehavior.ts': {
    summary: 'Kiểu kỹ năng nổ quanh người chơi theo nhịp (sóng sen).',
    related: ['src/engine/systems/skills/SkillBehavior.ts'],
  },
  'src/engine/systems/skills/LightningBehavior.ts': {
    summary: 'Kiểu kỹ năng đánh thẳng xuống mục tiêu ngẫu nhiên và truyền sang con gần đó (sét giáng).',
    related: ['src/engine/systems/skills/SkillBehavior.ts'],
  },
  'src/engine/systems/skills/BeamBehavior.ts': {
    summary: 'Kiểu kỹ năng tia thẳng xuyên cả hàng (Huyễn Âm Chỉ), dạng tối thượng là dòng sông quét ngang.',
    tweaks: ['Tia bắt đầu cách người bao xa: MUZZLE.', 'Tầm, bề rộng, góc quét nằm ở skills.json.'],
    related: ['src/engine/systems/skills/SkillBehavior.ts', 'src/engine/systems/skills/BeamArt.ts'],
  },
  'src/engine/systems/skills/BeamArt.ts': {
    summary: 'Hình chỉ kình xám có đầu ngón tay, và dòng sông vàng của Thái Huyễn Âm Chỉ, vẽ bằng shader.',
    tweaks: ['Tia lao và tan nhanh chậm: SHOOT_TIME, SHOOT_FADE.', 'Khói quanh tia rộng bao nhiêu: SMOKE_MARGIN.', 'Sông cao thấp, vươn ra và tan: RIVER_Y, FLOW_REACH, FLOW_FADE.', 'Hình tia và sông: hai đoạn GLSL FINGER, RIVER.'],
    related: ['src/engine/systems/skills/BeamBehavior.ts'],
  },
  'src/engine/systems/skills/FissureBehavior.ts': {
    summary: 'Kiểu kỹ năng vết nứt chạy trên đất, đá nhọn trồi lần lượt (Địa Liệt), dạng tối thượng có đá tảng rơi ở cuối.',
    tweaks: ['Số vết nứt cùng lúc: MAX_CRACKS.', 'Gai đầu cách người, gai lệch hai bên: FIRST_SPIKE, STAGGER.', 'Đá tảng rơi từ đâu, bao lâu: FALL_HEIGHT, FALL_TIME.'],
    related: ['src/engine/systems/skills/SkillBehavior.ts', 'src/engine/systems/skills/RockArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/skills/RockArt.ts': {
    summary: 'Hình đá nhọn, đường nứt trên sàn và đá tảng rơi, vẽ bằng ba InstancedMesh.',
    tweaks: ['Gai trồi, đứng và lún: RISE_END, SINK_START, LIFE.', 'Gai cao thấp, to nhỏ: SPIKE_HEIGHT, SIZES.', 'Màu đá: ROCK_DARK, ROCK_LIGHT, ROCK_TINT. Hình đường nứt: CRACK.'],
    related: ['src/engine/systems/skills/FissureBehavior.ts'],
  },
  'src/engine/systems/skills/MeteorBehavior.ts': {
    summary: 'Kiểu kỹ năng cầu lửa rơi vào chỗ quái đông nhất, để lại vùng cháy (Hoả Cầu Thuật).',
    tweaks: ['Nhắm lệch về phía người: LEAD.', 'Các quả cùng lượt cách nhau: SPACING, SCATTER.', 'Thời gian rơi, thời gian cháy và nhịp đốt nằm ở skills.json.'],
    related: ['src/engine/systems/skills/SkillBehavior.ts', 'src/engine/systems/skills/FireArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/skills/FireArt.ts': {
    summary: 'Hình cầu lửa kéo đuôi, chớp nổ, đất cháy sém và các ngọn lửa pixel.',
    tweaks: ['Rơi từ hướng nào, cao bao nhiêu: FROM_X, FROM_Y, FROM_Z.', 'Số ngọn lửa và nhịp cháy: FLAMES, FLAME_FPS.', 'Hình và màu: BALL, FLAME_A, FLAME_B, FIRE_COLORS. Đất cháy: SCORCH.'],
    related: ['src/engine/systems/skills/MeteorBehavior.ts', 'src/engine/systems/skills/GroundDiscs.ts'],
  },
  'src/engine/systems/skills/SealBehavior.ts': {
    summary: 'Kiểu kỹ năng đặt ấn quanh người, luôn trong sân, quái giẫm vào thì nổ (Phá Diệt Cấm), dạng tối thượng nổ dây chuyền.',
    tweaks: ['Quái vào sâu bao nhiêu thì nổ: TRIGGER.', 'Số ấn, thời gian nằm lại và khoảng cách đặt nằm ở skills.json.'],
    related: ['src/engine/systems/skills/SkillBehavior.ts', 'src/engine/systems/skills/SealArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/skills/SealArt.ts': {
    summary: 'Hình ấn xoay trên sàn, lá bùa lơ lửng, xích nối các ấn và cột sáng lúc nổ.',
    tweaks: ['Hình lá bùa: TALISMAN, TALISMAN_COLORS.', 'Cột sáng bao lâu: BURST_TIME.', 'Nét khắc của ấn: đoạn GLSL SEAL.'],
    related: ['src/engine/systems/skills/SealBehavior.ts', 'src/engine/systems/skills/GroundDiscs.ts'],
  },
  'src/engine/systems/skills/GroundDiscs.ts': {
    summary: 'Vẽ nhiều hình tròn trên sàn bằng một InstancedMesh, dùng chung cho vùng cháy và ấn cấm chế.',
    tweaks: ['Cao hơn mặt sàn bao nhiêu: GROUND_Y.'],
    related: ['src/engine/systems/skills/FireArt.ts', 'src/engine/systems/skills/SealArt.ts'],
  },
  'src/engine/systems/skills/HomingBehavior.ts': {
    summary: 'Kiểu kỹ năng hồn phách tự lượn đuổi theo quái (Luyện Hồn), dạng tối thượng trói quái lại rồi nổ.',
    tweaks: ['Bao lâu tìm con gần nhất một lần: LOOK_INTERVAL.', 'Tránh dồn vào một con: CLAIMED_PENALTY.', 'Hồn xoay quanh con bị trói: BIND_SPIN, BIND_SOULS.', 'Tốc độ bay và rẽ nằm ở skills.json.'],
    related: ['src/engine/systems/skills/FlyingBehaviors.ts', 'src/engine/systems/skills/SoulArt.ts', 'src/engine/systems/skills/SkillSprites.ts'],
  },
  'src/engine/systems/skills/SoulArt.ts': {
    summary: 'Hình xích, quầng sáng quanh con bị trói và chớp sáng lúc hồn nổ.',
    tweaks: ['Chớp sáng bao lâu: BURST_TIME.', 'Xích dày và cao bao nhiêu: CHAIN_WIDTH, HEIGHT.'],
    related: ['src/engine/systems/skills/HomingBehavior.ts', 'src/engine/entities/GlowBatch.ts'],
  },
  'src/engine/systems/skills/SkillSprites.ts': {
    summary: 'Hình thanh kiếm, bánh xe và hồn phách của kỹ năng thường, mỗi loại hình vẽ bằng một batch dùng chung.',
    tweaks: ['Hình và màu gốc: SWORD, SWORD_COLORS, WHEEL, WHEEL_COLORS, SOUL, SOUL_COLORS.', 'Bánh xe quay nhanh chậm: WHEEL_SPIN.', 'Thêm loại hình: thêm tên vào SkillSprite trong skills.ts rồi thêm mục vào ART.'],
    related: ['src/engine/entities/SpriteBatch.ts', 'src/data/skills.ts'],
  },
  'src/engine/systems/SwordStrikeSystem.ts': {
    summary: 'Nhất Kiếm Trảm: đường kiếm khí hình trăng khuyết bay thẳng, xuyên qua quái, để lại vệt sáng rồi tan.',
    tweaks: ['Chỉ số nằm ở SWORD_STRIKE trong swordStrike.ts.', 'Độ cao, thời gian tan: FLY_HEIGHT, FADE_TIME. Vệt chỉ hướng đậm hay mờ: AIM_LANE_STRENGTH.', 'Hình lưỡi kiếm khí và vệt sáng: blade, wake.'],
    related: ['src/data/swordStrike.ts', 'src/engine/systems/CombatSystem.ts', 'src/engine/sandbox/PlayerActions.ts'],
  },
  'src/engine/systems/SpellSystem.ts': {
    summary: 'Chạy các chiêu đặc biệt khai báo trong spells.ts: chọn lớp theo kiểu, hiện vùng ngắm lúc vận, cập nhật và cất chiêu.',
    tweaks: ['Chỉ số nằm ở SPELLS trong spells.ts.', 'Thêm kiểu chiêu mới: một lớp con của SpellBehavior và một nhánh trong createBehavior.'],
    related: ['src/data/spells.ts', 'src/engine/systems/spells/SpellBehavior.ts', 'src/engine/sandbox/PlayerActions.ts'],
  },
  'src/engine/systems/spells/SpellBehavior.ts': {
    summary: 'Lớp gốc của mọi kiểu chiêu theo khung chung: vùng ngắm, đếm nhịp gây sát thương, thời gian tan của hình.',
    tweaks: ['Vùng ngắm đậm hay mờ: AIM_STRENGTH.'],
    related: ['src/engine/systems/SpellSystem.ts', 'src/data/spells.ts'],
  },
  'src/engine/systems/spells/ConeBehavior.ts': {
    summary: 'Kiểu chiêu hình quạt đi theo người (Hoả Xà Thuật).',
    tweaks: ['Hình còn lại bao lâu sau nhịp cuối: AFTERGLOW.', 'Tàn lửa và ánh sáng mỗi nhịp: EMBERS, LIGHT.'],
    related: ['src/engine/systems/spells/SpellBehavior.ts', 'src/engine/systems/spells/FireSnakeArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/spells/FireSnakeArt.ts': {
    summary: 'Hình rắn lửa uốn mình và luồng lửa hình quạt trên sàn, vẽ bằng shader.',
    tweaks: ['Số rắn mỗi nhịp, tốc độ lao, thời gian tan: SNAKES, RUSH_TIME, SNAKE_LIFE.', 'Luồng lửa lan và tắt: FAN_SPREAD, FAN_FADE.', 'Màu và hình đầu rắn: đoạn GLSL trong snakeMaterial.'],
    related: ['src/engine/systems/spells/ConeBehavior.ts'],
  },
  'src/engine/systems/spells/EruptionBehavior.ts': {
    summary: 'Kiểu chiêu gai trồi quanh chỗ tung chiêu (Băng Trùy Thuật).',
    tweaks: ['Gai còn đứng bao lâu sau nhịp cuối: AFTERGLOW.', 'Ánh sáng mỗi nhịp: LIGHT.'],
    related: ['src/engine/systems/spells/SpellBehavior.ts', 'src/engine/systems/spells/IceSpikeArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/spells/IceSpikeArt.ts': {
    summary: 'Hình các cụm gai băng trồi rồi rút, và lớp sương giá có hoa băng trên sàn.',
    tweaks: ['Số vòng gai và số cụm mỗi vòng: RINGS.', 'Cỡ gai: WIDTH, HEIGHT, GROWTH, LEAN.', 'Trồi, đứng, rút: RISE_END, SINK_START, LIFE, RIPPLE.', 'Sương giá: FROST_SPREAD, FROST_LIFE.'],
    related: ['src/engine/systems/spells/EruptionBehavior.ts'],
  },
  'src/engine/systems/spells/PointBehavior.ts': {
    summary: 'Lớp gốc của các kiểu chiêu đánh vào một chỗ trên sàn: hiện dấu chỉ chỗ lúc vận, chốt chỗ đánh lúc tung.',
    tweaks: ['Tầm ngắm: range của từng chiêu trong SPELLS.'],
    related: ['src/engine/systems/spells/SpellBehavior.ts', 'src/engine/systems/spells/SpotMarker.ts', 'src/engine/character/CharacterController.ts'],
  },
  'src/engine/systems/spells/SpotMarker.ts': {
    summary: 'Dấu chỉ chỗ sẽ trúng: vòng nét đứt và bốn mũi nhọn, không tô nền để không lẫn với vùng cảnh báo của quái.',
    tweaks: ['Nét, số vạch đứt, mũi nhọn: đoạn GLSL trong markerMaterial.'],
    related: ['src/engine/systems/spells/PointBehavior.ts'],
  },
  'src/engine/systems/spells/SnareBehavior.ts': {
    summary: 'Kiểu chiêu giữ chân (Thanh Đằng Thuật): mỗi nhịp siết gây sát thương rồi giữ chân con chưa bị giữ.',
    tweaks: ['Dây còn lại bao lâu sau nhịp cuối: AFTERGLOW.', 'Hạng nào bị giữ, nghỉ bao lâu: ROOT trong afflictions.ts.'],
    related: ['src/engine/systems/spells/PointBehavior.ts', 'src/engine/systems/spells/VineArt.ts', 'src/engine/entities/Enemy.ts', 'src/data/afflictions.ts'],
  },
  'src/engine/systems/spells/GatherBehavior.ts': {
    summary: 'Kiểu chiêu gom quái (Cửu U Trấn Hồn): mỗi nhịp một ấn sáng, gây sát thương và kéo quái vào giữa, đủ ấn thì nổ. Quái chết trong trận làm cú nổ mạnh thêm (Thu Hồn).',
    tweaks: ['Hình còn lại bao lâu sau cú nổ: AFTERGLOW.', 'Ánh sáng và tia lửa: LIGHT, BLAST_SPARKS.', 'Hạng nào bị kéo: PULL_RANKS trong afflictions.ts.', 'Trời tối bao nhiêu: DUSK ở đây và trong SkyMood.ts.', 'Thu Hồn: harvest trong spells.ts.'],
    related: ['src/engine/systems/spells/PointBehavior.ts', 'src/engine/systems/spells/SoulArrayArt.ts', 'src/engine/systems/spells/SoulSealArt.ts', 'src/engine/entities/Enemy.ts', 'src/data/afflictions.ts'],
  },
  'src/engine/systems/spells/SoulSealArt.ts': {
    summary: 'Hình dự phòng của trận chín ấn, vẽ bằng shader khi ảnh của SoulArrayArt chưa tải xong: nét tím trên sàn, cột máu ở từng ấn và cột lớn lúc nổ.',
    tweaks: ['Cột ở từng ấn: PILLAR.', 'Cột lớn lúc nổ: COLUMN.', 'Màu và nét: đoạn GLSL trong floorMaterial và bloodMaterial.'],
    related: ['src/engine/systems/spells/GatherBehavior.ts'],
  },
  'src/engine/systems/spells/SoulArrayArt.ts': {
    summary: 'Hình vẽ sẵn của Cửu U Trấn Hồn: trận đồ chữ phù, vũng mực, hồn phan, xích, hồn bay vào tâm và hồn cầu lớn dần theo số hồn thu được.',
    tweaks: ['Cỡ hồn phan, xích, làn hồn: BANNER, CHAIN, STREAM.', 'Hồn bay vào tâm và hồn cầu: HARVEST, ORB.', 'Trận đồ tan nhanh chậm: FLOOR_FADE.', 'Vẽ lại ảnh: scripts/blender/soul_array.py.'],
    related: ['src/engine/systems/spells/GatherBehavior.ts'],
  },
  'src/engine/systems/spells/VineArt.ts': {
    summary: 'Hình dây leo có gai mọc lên, siết theo nhịp rồi héo, và mảng rễ trên sàn.',
    tweaks: ['Số vòng và số dây: RINGS.', 'Cỡ dây: HEIGHT, WIDTH.', 'Mọc, siết, héo: GROW_TIME, RIPPLE, SQUEEZE, SQUEEZE_TIME, WILT_TIME.'],
    related: ['src/engine/systems/spells/SnareBehavior.ts'],
  },
  'src/engine/systems/spells/DropBehavior.ts': {
    summary: 'Kiểu chiêu giáng vật nặng (Trấn Sơn Ấn): rơi xuống chỗ ngắm rồi đánh cả vùng một lần.',
    tweaks: ['Ấn còn lại bao lâu: AFTERGLOW.', 'Vụn đá và ánh sáng: CHIPS, LIGHT.'],
    related: ['src/engine/systems/spells/PointBehavior.ts', 'src/engine/systems/spells/SealArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/spells/SealArt.ts': {
    summary: 'Hình khối ấn đá rơi xuống và dấu ấn vuông in trên sàn.',
    tweaks: ['Cỡ ấn: SIZE. Rơi từ độ cao nào: DROP_HEIGHT.', 'Lún và chìm: SETTLE_TIME, SINK_TIME.', 'Hình khối và màu: sealGeometry.'],
    related: ['src/engine/systems/spells/DropBehavior.ts'],
  },
  'src/engine/systems/DragonSystem.ts': {
    summary: 'Giáng Long Chưởng: cho rồng xoắn từ thân người ra, xoay quanh nhân vật rồi bay uốn lượn, gây sát thương khi xuyên qua quái và nổ ở cuối đường.',
    tweaks: ['Chỉ số nằm ở DRAGON_PALM trong dragonPalm.ts.', 'Cỡ rồng: PIXEL, HALF_WIDTH. Quầng sáng: GLOW_WIDTH. Vị trí chân: LEGS.', 'Vệt chỉ hướng đậm hay mờ: AIM_LANE_STRENGTH.', 'Đoạn xoắn ra và đoạn nhập vào đường ngắm: SPIRAL_ANGLE, MERGE_DISTANCE.', 'Hiệu ứng nổ: VFXManager.dragonBlast.'],
    related: ['src/data/dragonPalm.ts', 'src/engine/entities/dragonArt.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/EnvironmentSystem.ts': {
    summary: 'Nhận mọi lực trên sân (bước chân, lướt, chém, nổ, đạn xuyên) qua impulse, làm cỏ rạp, cho chum, sọt phản ứng, hất lá, và để lại dấu vết của chiêu.',
    tweaks: ['Số liệu không nằm ở đây mà ở environment.ts.', 'Nhịp lắc: WOBBLE. Mọc lại nhanh chậm: GROW_TIME. Cây ngã nhanh chậm: TOPPLE. Thùng dầu rung lúc cháy ngòi: FUSE.'],
    related: ['src/data/environment.ts', 'src/engine/systems/environmentReactions.ts', 'src/engine/sandbox/InfluenceField.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/HazardSystem.ts': {
    summary: 'Những thứ trên sân ảnh hưởng tới trận đánh: thùng dầu nổ, vũng nước dẫn điện, linh tuyền hồi máu, cây đổ đè quái.',
    tweaks: ['Hồi máu, điện giật: HAZARDS trong environment.ts. Sức nổ, cây đổ: PROPS.', 'Hình mặt nước và linh tuyền: WATER, SPRING. Đốm sáng: SPARKLE.'],
    related: ['src/data/environment.ts', 'src/engine/systems/EnvironmentSystem.ts', 'src/engine/entities/ExplosionArt.ts', 'src/data/arenas.ts'],
  },
  'src/engine/entities/ExplosionArt.ts': {
    summary: 'Vẽ quầng lửa và khói của vụ nổ thùng dầu.',
    tweaks: ['Số cụm lửa: PUFFS. Màu lửa: createMaterial.'],
    related: ['src/engine/systems/HazardSystem.ts'],
  },
  'src/engine/entities/debrisArt.ts': {
    summary: 'Hình của từng loại mảnh vỡ: mảnh sành, vành, nan tre, miếng đan, ván, đai, cành khô.',
    tweaks: ['Vật nào vỡ ra mảnh gì, mấy mảnh, cỡ và màu: phản ứng debris của PROPS trong environment.ts.'],
    related: ['src/data/environment.ts', 'src/engine/entities/PropRenderer.ts'],
  },
  'src/engine/entities/leafArt.ts': {
    summary: 'Vẽ các kiểu lá và cỏ vụn có gân lên một ảnh chung.',
    tweaks: ['Đường viền từng kiểu lá: OUTLINES. Số gân: VEINS.'],
    related: ['src/data/environment.ts', 'src/engine/entities/Litter.ts'],
  },
  'src/engine/systems/environmentReactions.ts': {
    summary: 'Từng phản ứng ghép được của vật trên sân: lắc lư, văng mảnh, phát tiếng, rơi Linh Khí, tung lá, nổ, đổ nước. Phản ứng mới thêm ở đây.',
    related: ['src/data/environment.ts', 'src/engine/systems/EnvironmentSystem.ts'],
  },
  'src/engine/entities/PropRenderer.ts': {
    summary: 'Vẽ chum, sọt, bóng dưới chân và mảnh vỡ, mỗi loại một lần vẽ.',
    tweaks: ['Số vật và số mảnh nhiều nhất: MAX_PROPS, MAX_PIECES.', 'Mảnh vỡ bay bao lâu, rơi nhanh chậm: PIECE_LIFE, GRAVITY.', 'Bóng đậm nhạt: SHADOW_OPACITY.'],
    related: ['src/engine/entities/propArt.ts', 'src/engine/systems/EnvironmentSystem.ts'],
  },
  'src/engine/entities/GroundMarks.ts': {
    summary: 'Vết cháy và vết nứt chiêu để lại trên mặt sân, mờ dần rồi mất.',
    tweaks: ['Chiêu nào để lại gì, rộng và lâu bao nhiêu: GROUND_MARKS trong environment.ts.', 'Số vết nhiều nhất: CAPACITY. Khi nào làm mới vết cũ thay vì vẽ thêm: MERGE.', 'Hình của vết: createMaterial.'],
    related: ['src/data/environment.ts', 'src/engine/systems/EnvironmentSystem.ts'],
  },
  'src/engine/entities/Litter.ts': {
    summary: 'Lá khô và cỏ vụn bị hất tung rồi chao xuống đất.',
    tweaks: ['Số lượng, cỡ, bay nhanh chậm: LITTER trong environment.ts. Kiểu và màu lá của từng sân: litter trong arenas.ts.', 'Số mảnh nhiều nhất: CAPACITY. Hình lá: leafArt.ts.'],
    related: ['src/data/environment.ts', 'src/engine/systems/EnvironmentSystem.ts'],
  },
  'src/engine/entities/critterArt.ts': {
    summary: 'Hình 3D của gà, chó và mèo, ghép từ khối nhỏ, mỗi phần cử động được là một mảnh.',
    tweaks: ['Dáng, cỡ từng phần, màu mỏ và mào: hàm chicken, dog, cat. Màu lông nằm ở coats trong CRITTERS.', 'Loại mới: thêm vào CRITTER_ART.'],
    related: ['src/data/environment.ts', 'src/engine/systems/CritterHerd.ts'],
  },
  'src/engine/entities/CritterRenderer.ts': {
    summary: 'Vẽ gà, chó và mèo: bước chân, mổ thóc, vẫy đuôi và bóng dưới chân.',
    tweaks: ['Chân bước rộng, đầu cúi sâu, đuôi vẫy mạnh: hàm pose.', 'Số con nhiều nhất mỗi loại: MAX_CRITTERS.'],
    related: ['src/data/environment.ts', 'src/engine/systems/CritterHerd.ts'],
  },
  'src/engine/systems/CritterHerd.ts': {
    summary: 'Hành vi của gà và chó: đi quanh chỗ của mình, nhìn theo người, bỏ chạy.',
    tweaks: ['Nhát hay dạn, nhanh hay chậm: CRITTERS trong environment.ts.', 'Quay người và tránh vật cản: TURN, DETOUR.'],
    related: ['src/data/environment.ts', 'src/data/arenas.ts', 'src/engine/entities/CritterRenderer.ts', 'src/engine/systems/EnvironmentSystem.ts'],
  },
  'src/engine/entities/propArt.ts': {
    summary: 'Hình 3D của các vật trên sân (chum, sọt, thùng dầu, vại, cây khô, linh tuyền), dựng bằng code.',
    tweaks: ['Dáng và màu của từng loại: PROP_ART.'],
    related: ['src/data/environment.ts', 'src/engine/entities/PropRenderer.ts'],
  },
  'src/engine/sandbox/InfluenceField.ts': {
    summary: 'Bản đồ lực của cả sân: cỏ ở từng ô đang ngả về đâu, và bật dậy như lò xo.',
    tweaks: ['Cỏ ngả và đung đưa: GRASS_BEND trong environment.ts.', 'Độ mịn của bản đồ: CELLS.'],
    related: ['src/data/environment.ts', 'src/engine/sandbox/surfaceMaterial.ts', 'src/engine/sandbox/ArenaBuilder.ts'],
  },
  'src/engine/systems/FreezeSystem.ts': {
    summary: 'Định Thân Thuật: vòng khí lan ra, danh sách quái đang bị giữ, trừ máu khi hết giờ, và vòng ấn đếm ngược dưới chân chúng.',
    tweaks: ['Chỉ số nằm ở FREEZE_SPELL trong freezeSpell.ts.', 'Bức màn khí cao bao nhiêu: WALL_HEIGHT.', 'Vòng ấn to nhỏ: SEAL_SCALE, SEAL_MIN.', 'Màu của quái đang đứng yên: FROZEN_COLOR trong EnemyRenderer.ts.'],
    related: ['src/data/freezeSpell.ts', 'src/engine/entities/Enemy.ts', 'src/engine/systems/CombatSystem.ts', 'src/engine/sandbox/PlayerActions.ts'],
  },
  'src/engine/systems/RainSystem.ts': {
    summary: 'Hoán Vũ: giữ cơn mưa, ghi chỉ số cho nhân vật và cả bầy, vẽ hạt mưa, gợn nước và làm tối sân.',
    tweaks: ['Chỉ số nằm ở RAIN_SPELL trong rainSpell.ts.', 'Mưa dày hay thưa: DROPS, RIPPLES. Cỡ hạt: DROP.', 'Trời tối bao nhiêu: RAIN_DIM, RAIN_COLOR trong SkyMood.ts.', 'Tiếng mưa: RAIN_GAIN trong AudioSFX.ts.'],
    related: ['src/data/rainSpell.ts', 'src/engine/sandbox/SkyMood.ts', 'src/engine/systems/HordeCondition.ts', 'src/engine/systems/StatSheet.ts', 'src/engine/core/AudioSFX.ts'],
  },
  'src/engine/sandbox/TestRoom.ts': {
    summary: 'Phòng thử: dựng tình huống có sẵn kỹ năng và quái, đổi chúng ngay trong trận, không ghi vào ô lưu. Chỉ có khi chạy trên máy.',
    tweaks: ['Quái thả ra đứng xa hay gần: RING.', 'Thêm luật thử: thêm trường vào TestRules, rồi áp dụng trong update hoặc change.'],
    related: ['src/dev/TestPanel.tsx', 'src/dev/testScenes.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/sandbox/Trainer.ts': {
    summary: 'Trainer: bật thì mọi ô lưu đọc ghi ở bản tạm trong bộ nhớ, tắt thì về menu với bản lưu thật, hỏi lại nếu bản tạm có tiến trình mới. Áp dụng các món của bảng. Chỉ có khi chạy trên máy.',
    tweaks: ['Bật tắt được ở đâu: canChange.', 'Thay đổi nào thì phải hỏi trước khi tắt: readProgress.', 'Thêm món thì không sửa ở đây mà ở trainerItems.ts.'],
    related: ['src/dev/TrainerPanel.tsx', 'src/dev/trainerItems.ts', 'src/engine/core/SaveStore.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/dev/trainerItems.ts': {
    summary: 'Các món của Trainer, chia ba trang: tu vi (gồm phẩm và từng cấp Trúc Cơ), tài sản, tiến trình.',
    tweaks: ['Thêm món, thêm nút hoặc đổi lượng: TRAINER_ITEMS.'],
    related: ['src/dev/TrainerPanel.tsx', 'src/engine/sandbox/Trainer.ts', 'src/engine/core/deal.ts'],
  },
  'src/dev/TrainerPanel.tsx': {
    summary: 'Bảng Trainer ở góc dưới trái, mở bằng F8 ở menu và ở thôn, dùng được cả khi đang mở hộp thoại. Lúc bật thì có nhãn TRAINER.',
    tweaks: ['Phím mở: F8 trong onKeyDown.', 'Hình dáng: trainer-panel.css.'],
    related: ['src/dev/trainerItems.ts', 'src/engine/sandbox/Trainer.ts', 'src/App.tsx'],
  },
  'src/dev/trainer-panel.css': {
    summary: 'Kiểu dáng của bảng Trainer.',
    related: ['src/dev/TrainerPanel.tsx'],
  },
  'src/dev/testScenes.ts': {
    summary: 'Các tình huống có sẵn của Phòng thử và địa chỉ của chúng.',
    tweaks: ['Thêm tình huống: thêm một mục vào TEST_SCENES, mở bằng #thu/<mã>.'],
    related: ['src/dev/TestPanel.tsx', 'src/engine/sandbox/TestRoom.ts'],
  },
  'src/dev/TestPanel.tsx': {
    summary: 'Bảng điều khiển Phòng thử ở mép trái: kỹ năng, chiêu, thả quái, luật, tốc độ, làm lại.',
    tweaks: ['Các mức tốc độ và số quái mỗi lần thả: SPEEDS, COUNTS.', 'Bật kỹ năng thì được cấp mấy: DEFAULT_LEVEL.'],
    related: ['src/dev/testScenes.ts', 'src/engine/sandbox/TestRoom.ts', 'src/App.tsx'],
  },
  'src/dev/test-panel.css': {
    summary: 'Kiểu dáng của bảng Phòng thử.',
    related: ['src/dev/TestPanel.tsx'],
  },
  'src/engine/systems/AfflictionSystem.ts': {
    summary: 'Chạy đồng hồ hiệu ứng bất lợi của cả bầy: trừ máu theo nhịp cháy và nhịp độc, tan lạnh, hết choáng và phá giáp.',
    tweaks: ['Số liệu ở AFFLICTIONS trong afflictions.ts.'],
    related: ['src/data/afflictions.ts', 'src/engine/entities/Afflictions.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/HordeCondition.ts': {
    summary: 'Trạng thái tạm thời phủ lên cả bầy: đi chậm lại và nhận thêm sát thương. Một nơi ghi, SpawnSystem và CombatSystem đọc.',
    tweaks: ['Không có số nào ở đây, mức cụ thể do chiêu ghi vào, như RAIN_SPELL.'],
    related: ['src/engine/systems/RainSystem.ts', 'src/engine/systems/SpawnSystem.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/BaguaSystem.ts': {
    summary: 'Bát Hoang Lục Hợp: dời nhân vật qua tám góc, vẽ cột sáng và trận bát quái, rồi gây sát thương lúc nổ.',
    tweaks: ['Chỉ số nằm ở BAGUA_STRIKE trong baguaStrike.ts.', 'Cỡ cột sáng: COLUMN. Bức màn nối các cột: WALL_HEIGHT.', 'Hình trận trên sàn: createSealTexture.', 'Hiệu ứng nổ: VFXManager.baguaBlast.'],
    related: ['src/data/baguaStrike.ts', 'src/engine/character/CharacterController.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/PickupSystem.ts': {
    summary: 'Linh Khí trên sân: rơi ra khi quái chết, hút về và báo XP cho engine. Vẽ cả ánh sao, vệt bay và quầng chớp khi nhặt.',
    tweaks: ['Hình viên đá: GEM, GEM_COLORS.', 'Ánh sao, vệt bay, quầng chớp quanh người: STAR, STREAK, FLASH.', 'Lực hút và tầm hút: XP_ORB trong upgrades.ts.'],
    related: ['src/engine/entities/XPOrb.ts', 'src/engine/entities/GlowBatch.ts', 'src/data/upgrades.ts'],
  },
  'src/engine/systems/ItemSystem.ts': {
    summary: 'Vật phẩm hiếm trên sân: rơi khi quái chết, nằm chờ và biến mất khi người chơi đi tới nhặt.',
    tweaks: [
      'Hình từng vật phẩm: ART.',
      'Nảy, độ cao và nhịp lấp lánh: POP_TIME, REST_HEIGHT, SPARKLE_INTERVAL.',
      'Tác dụng khi nhặt không nằm ở đây mà ở ItemEffects.ts.',
    ],
    related: ['src/data/items.ts', 'src/engine/entities/SpriteBatch.ts', 'src/engine/systems/ItemEffects.ts'],
  },
  'src/engine/systems/ItemEffects.ts': {
    summary: 'Tác dụng của vật phẩm khi nhặt, mỗi kiểu một bộ xử lý: hồi máu, hút Linh Khí.',
    tweaks: ['Lượng hồi không nằm ở đây mà ở trường effect của ITEMS trong items.ts.', 'Thêm kiểu tác dụng: thêm vào ItemEffect trong items.ts rồi thêm mục vào HANDLERS.'],
    related: ['src/data/items.ts', 'src/engine/systems/ItemSystem.ts'],
  },
  'src/components/forecastRows.ts': {
    summary: 'Tính các dòng "hiện tại, sau khi nhận" cho bảng xem trước của thẻ lên cấp, thẻ rương và thẻ Cơ Duyên.',
    tweaks: ['Thẻ Cơ Duyên nào có bảng: boonRows.', 'Nhãn cột và ghi chú: forecast trong locale.ts.'],
    related: ['src/components/CardForecast.tsx', 'src/engine/systems/statTotals.ts'],
  },
  'src/components/CardForecast.tsx': {
    summary: 'Bảng chỉ số nổi trên thẻ trong trận khi rê chuột hoặc focus.',
    tweaks: ['Khoảng cách tới thẻ: GAP.', 'Hình dáng: .card-forecast trong global.css.'],
    related: ['src/components/forecastRows.ts', 'src/components/LevelUpModal.tsx', 'src/components/BoonModal.tsx', 'src/components/ChestModal.tsx'],
  },
  'src/engine/systems/statTotals.ts': {
    summary: 'Phép gộp các dòng cộng, nhân thành chỉ số cuối cùng, có cắt trần và sàn.',
    tweaks: ['Trần và sàn: STAT_CAPS, STAT_FLOORS trong stats.ts.'],
    related: ['src/engine/systems/StatSheet.ts', 'src/components/forecastRows.ts'],
  },
  'src/engine/systems/boonModifiers.ts': {
    summary: 'Các dòng chỉ số mà một thẻ Cơ Duyên cộng vào StatSheet, dùng chung cho game và bảng xem trước.',
    tweaks: ['Số liệu nằm ở effect của BOONS trong boons.ts.'],
    related: ['src/engine/systems/BoonSystem.ts', 'src/data/boons.ts'],
  },
  'src/engine/systems/StatSheet.ts': {
    summary: 'Chỉ số cuối cùng của người chơi, gộp từ nhiều nguồn: hiện có tu vi, sau này là trang bị và cảnh giới.',
    tweaks: ['Thứ tự tính cộng và nhân: xem StatModifier trong stats.ts.'],
    related: ['src/data/stats.ts', 'src/engine/systems/UpgradeSystem.ts'],
  },
  'src/engine/systems/GameSystem.ts': {
    summary: 'Giao diện chung của mọi hệ thống gameplay: update, reset và dispose.',
    related: ['src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/systems/Cultivation.ts': {
    summary: 'Luật tu luyện: từ số bậc đã lên suy ra tầng, kì, phần chỉ số cộng thêm và giá của bậc kế.',
    tweaks: ['Mọi con số nằm trong cultivation.ts.'],
    related: ['src/data/cultivation.ts', 'src/engine/systems/StatSheet.ts', 'src/engine/core/deal.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/systems/SkillCollection.ts': {
    summary: 'Luật của kho kỹ năng: từ các mốc đã đạt suy ra kỹ năng và số ô đã mở, và chỉnh bộ mang vào ván cho hợp lệ.',
    tweaks: ['Cách mở từng kỹ năng và từng ô nằm ở unlocks.ts, bộ mặc định nằm ở skills.ts.'],
    related: ['src/data/unlocks.ts', 'src/data/skills.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/systems/UpgradeSystem.ts': {
    summary: 'Luật lên cấp: cộng XP, bốc thẻ theo trọng số, đổi thẻ, bỏ qua, mở thẻ tối thượng, giữ cấp của kỹ năng và tu vi, mở kỹ năng đặc biệt theo cấp.',
    tweaks: ['Mọi con số nằm trong upgrades.ts và skills.ts.'],
    related: ['src/data/upgrades.ts', 'src/data/skills.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/systems/SpawnSystem.ts': {
    summary: 'Sinh các đợt quái ngoài tầm nhìn, báo tới giờ boss, lái cả bầy về phía người chơi, tách các con chồng nhau và xử lý cột, tường.',
    tweaks: [
      'Số quái và nhịp ra quái không nằm ở đây mà ở HORDE trong enemies.ts và WAVE_RULES trong difficulty.ts.',
      'Dò điểm xuất hiện gần hay xa: SEARCH. Phần dư ngoài mép màn hình: OFFSCREEN.',
      'Lún bao nhiêu thì coi như bị con trước chắn: QUEUE_OVERLAP.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/core/SpatialHashGrid.ts', 'src/engine/sandbox/ArenaBuilder.ts'],
  },
  'src/engine/systems/AttackSlot.ts': {
    summary: 'Một chỗ ra đòn của quái: lấy đà, vùng cảnh báo đỏ, tung đòn, kết thúc. Đòn thường và tuyệt kỹ dùng chung.',
    tweaks: ['Màu vùng cảnh báo: WARNING_COLOR.'],
    related: ['src/engine/systems/EnemyAttackSystem.ts', 'src/engine/systems/FrenzySystem.ts', 'src/engine/systems/enemySpecials.ts'],
  },
  'src/engine/systems/FrenzySystem.ts': {
    summary: 'Tuyệt kỹ tối thượng của boss: sau tiếng gầm thì tung liên tục các đòn ngẫu nhiên chồng lên nhau, rồi kiệt sức.',
    tweaks: ['Bao lâu, nhịp ra đòn, sát thương, kiệt sức: frenzy trong phases của enemies.json.', 'Số đòn chồng nhau tối đa: MAX_CASTS. Số cú lao mỗi lượt: MAX_CHARGES.'],
    related: ['src/data/enemies.json', 'src/engine/systems/AttackSlot.ts', 'src/engine/entities/Enemy.ts'],
  },
  'src/engine/systems/EnemyAttackSystem.ts': {
    summary: 'Đòn riêng của quái: chọn con ra đòn, hiện cảnh báo đỏ trên sàn, rồi chuyển cho bộ xử lý của từng kiểu đòn. Đòn lớn được ưu tiên.',
    tweaks: [
      'Tầm, sát thương, thời gian cảnh báo không nằm ở đây mà ở mảng specials trong enemies.json.',
      'Số đòn cùng lúc: HORDE_COMBAT.maxSpecials và specialGap.',
      'Cách hoạt động và dáng của từng kiểu đòn nằm ở enemySpecials.ts.',
    ],
    related: ['src/data/enemies.ts', 'src/engine/systems/enemySpecials.ts', 'src/engine/entities/Enemy.ts', 'src/engine/systems/CombatSystem.ts'],
  },
  'src/engine/systems/enemySpecials.ts': {
    summary: 'Từng kiểu đòn riêng của quái: vùng cảnh báo, lúc tung đòn, dáng của quái. Hiện có lao tới, dậm đất, xả đạn, bắn thẳng và các vòng nổ quanh người chơi.',
    tweaks: ['Lao sượt qua bao xa vẫn trúng: POUNCE_MARGIN.', 'Con dậm đất nhảy lên lúc nào: SLAM_JUMP.', 'Thêm kiểu đòn: thêm vào EnemySpecial trong enemies.ts rồi thêm mục vào BEHAVIORS.'],
    related: ['src/data/enemies.ts', 'src/engine/systems/EnemyAttackSystem.ts', 'src/engine/entities/Enemy.ts'],
  },
  'src/engine/systems/OffscreenTracker.ts': {
    summary: 'Gom quái ngoài khung hình theo tám hướng, để CombatOverlay vẽ mũi tên.',
    tweaks: ['Số hướng: INDICATOR_SECTORS. Đổi thì sửa cả ARROWS trong CombatOverlay.tsx.'],
    related: ['src/components/CombatOverlay.tsx', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/systems/SerpentBossSystem.ts': {
    summary: 'Đưa boss Thanh Mộc Giao Long vào trận: tải hình khi vào ải có nó, gắn đường bay, vẽ, gầm, trời giông, thân siết thành tường và cảnh tan biến.',
    tweaks: ['Số liệu nằm ở SERPENT_MOVES và SERPENT_ROAR trong serpentDragon.ts, máu và sát thương ở enemies.json.', 'Đặt boss ở ải nào: boss trong STAGES của stages.ts.', 'Chỉ gầm khi bay ngang màn hình: ROAR_FACING. Bụi dọc đường bóng dưới sàn: BURROW_GAP.'],
    related: ['src/engine/entities/SerpentFlight.ts', 'src/engine/entities/SerpentDragon.ts', 'src/engine/systems/serpentSpecials.ts', 'src/engine/sandbox/SerpentStorm.ts', 'src/data/serpentDragon.ts'],
  },
  'src/engine/systems/serpentSpecials.ts': {
    summary: 'Sáu đòn của boss rồng: Bàn Long Tỏa (cuộn siết rồi nổ hai nhịp), Thần Long Bãi Vĩ (áp sát rồi quật đuôi đi và về), Tiềm Uyên (lặn, rình, vọt lên hai lần), Long Uy Chấn Thiên (sóng gầm chỉ đỡ được), Long Châu Dẫn Lôi (hai tia sét ngược chiều quét khắp sân, đánh vỡ ngọc thì rồng choáng), Cửu Thiên Giáng Long (tuyệt kỹ lao cắt qua sân).',
    tweaks: ['Thời gian, bán kính, sát thương: specials của thanh_moc_giao_long trong enemies.json.', 'Chỗ cắm xuống của cú vọt: LEAP_EDGE, LEAP_MIN.', 'Chỗ Long Châu rơi: ORB_DISTANCE, ORB_EDGE.', 'Các lượt lao của tuyệt kỹ: RUN_SPEEDUP, RUN_TURN. Làn đỏ khoá sớm hay muộn: lock, lastLock của skyFall trong enemies.json, loé sáng LOCK_FLASH.'],
    related: ['src/engine/systems/enemySpecials.ts', 'src/engine/entities/SerpentFlight.ts', 'src/data/enemies.ts'],
  },
  'src/engine/systems/DamageLedger.ts': {
    summary: 'Cộng dồn sát thương thật của ván theo nguồn, cho bảng tổng kết.',
    related: ['src/engine/systems/CombatSystem.ts', 'src/data/skills.ts', 'src/components/DamageTable.tsx'],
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
    summary: 'Nơi lắp ráp phía game: renderer, danh sách hệ thống, vòng lặp, các lệnh từ giao diện và dọn dẹp khi đóng.',
    tweaks: [
      'Góc và khoảng cách camera không nằm ở đây mà ở CAMERA_RANGES trong cameraConfig.ts.',
      'Khựng khi đánh trúng chậm đến đâu: HIT_STOP_SCALE. Khựng bao lâu nằm ở PlayerActions.ts.',
      'Ánh sáng nền: buildScene. Sân đứng yên thì vẽ lại bao lâu một lần: FROZEN_RENDER_INTERVAL.',
      'Chỗ đứng của hình nộm: DUMMY_SPAWN.',
      'Thêm hệ thống mới: viết theo GameSystem rồi thêm vào danh sách systems, đúng thứ tự cần chạy.',
    ],
    related: ['src/engine/systems/GameSystem.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/sandbox/CameraRig.ts', 'src/engine/sandbox/PlayerActions.ts', 'src/engine/core/EventBus.ts'],
  },
  'src/engine/sandbox/RunFlow.ts': {
    summary: 'Luồng của một ván: menu, chơi, tạm dừng, chọn thẻ, thắng, thua, kỷ lục, Linh Thạch, tu luyện, mốc mở kỹ năng và chơi lại. Ải Luyện tập không ghi gì vào bản lưu.',
    tweaks: ['Lúc nào thì đạt một mốc: các chỗ gọi reach.', 'Hiện bảng tổng kết sau bao lâu: BOSS_FLOW trong stages.ts.', 'Hồi máu khi bỏ qua hoặc hết thẻ: SKIP_HEAL, MAXED_HEAL trong upgrades.ts.'],
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/engine/core/SaveStore.ts', 'src/engine/systems/UpgradeSystem.ts'],
  },
  'src/engine/sandbox/CameraRig.ts': {
    summary: 'Camera bám theo nhân vật, góc máy của menu, sương mù, mặt trời đổ bóng và rung màn hình.',
    tweaks: ['Khoảng cách và góc nhìn không nằm ở đây mà ở CAMERA_RANGES trong cameraConfig.ts.', 'Khoảng sương: FOG_RANGE. Màu sương theo từng sân: skyColor trong arenas.ts.', 'Hướng nắng không nằm ở đây mà ở sun.from trong arenas.ts.'],
    related: ['src/data/cameraConfig.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/GraphicsPipeline.ts': {
    summary: 'Đường vẽ của cả game: vẽ cảnh vào ảnh đệm khử răng cưa, thêm quầng sáng, đưa ra màn hình. Giữ mức đồ hoạ và ảnh phản chiếu.',
    tweaks: ['Số liệu không nằm ở đây mà ở graphics.ts.', 'Số mẫu khử răng cưa: SAMPLES.', 'Nâng phiên bản Three.js thì kiểm tra lại cờ isXRRenderTarget, lý do ghi trong file.'],
    related: ['src/data/graphics.ts', 'src/engine/sandbox/SandboxEngine.ts', 'src/engine/sandbox/CameraRig.ts'],
  },
  'src/engine/sandbox/PlayerActions.ts': {
    summary: 'Biến đòn chém, chiêu, lướt, đỡ và trúng đòn của người chơi thành sát thương, hình ảnh, âm thanh, rung và khựng.',
    tweaks: ['Khựng bao lâu: các lời gọi freeze. Rung mạnh bao nhiêu: các lời gọi shake.', 'Tên chiêu hiện cao bao nhiêu: TITLE_HEIGHT.'],
    related: ['src/engine/character/CharacterController.ts', 'src/engine/sandbox/VFXManager.ts', 'src/engine/core/AudioSFX.ts'],
  },
  'src/engine/sandbox/runFeedback.ts': {
    summary: 'Âm thanh, hình ảnh và rung cho những việc chung của ván: diệt quái, nhặt đồ, đợt mới, boss.',
    tweaks: ['Tiếng diệt quái và nhặt Linh Khí dày đến đâu: SOUND_GAP.'],
    related: ['src/engine/core/RunEvents.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/ArenaBuilder.ts': {
    summary: 'Dựng sân từ arenas.ts và đổi sân: xử lý va chạm với tường, cột, nhà và rào trận pháp, nạp hình của sân, và vẽ sân đá bằng code để dùng lúc chưa tải xong hoặc thiếu file.',
    tweaks: ['Cỡ sân, cột, nhà, cỡ trận đồ không nằm ở đây mà ở arenas.ts.', 'Hoạ tiết của sân dự phòng. Sàn: paintFloor. Trận đồ giữa sân: paintMedallion. Đá của tường và cột: paintMossyStone.', 'Nền đất ngoài sân: GROUND_SIZE, paintGround. Quái nhảy qua tường cao bao nhiêu: WALL_HOP_HEIGHT.', 'Mạng đứng bao lâu thì coi như tải hỏng: LOAD_TIMEOUT.'],
    related: ['src/data/arenas.ts', 'src/engine/sandbox/arenaModel.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/SerpentStorm.ts': {
    summary: 'Nhịp của trời giông khi rồng có mặt: tối dần, chớp xa nháy hai nhịp, rồi tiếng sấm tới sau.',
    tweaks: ['Số liệu nằm ở SERPENT_STORM trong serpentDragon.ts.', 'Kiểu nháy của chớp: PULSES, DECAY.'],
    related: ['src/engine/sandbox/SkyMood.ts', 'src/engine/systems/SerpentBossSystem.ts', 'src/data/serpentDragon.ts'],
  },
  'src/engine/sandbox/SkyMood.ts': {
    summary: 'Nơi duy nhất làm trời tối giữa ván: gộp mưa của Hoán Vũ và giông của rồng rồi chỉnh đèn, màu trời, sương, độ sáng của sân.',
    tweaks: ['Trời tối bao nhiêu lúc mưa: RAIN_DIM, RAIN_COLOR.', 'Lúc rồng tới: SERPENT_STORM trong serpentDragon.ts.'],
    related: ['src/engine/systems/RainSystem.ts', 'src/engine/sandbox/SerpentStorm.ts', 'src/engine/sandbox/GraphicsPipeline.ts', 'src/engine/sandbox/SandboxEngine.ts'],
  },
  'src/engine/sandbox/StoryFlow.ts': {
    summary: 'Luật của phần cốt truyện: cha nói đoạn nào, đoạn nào đã nghe, khi nào bước qua cổng thôn, cổng khoá từ lúc nào, và phim nhặt Thiên Nghịch Châu lúc về thôn.',
    tweaks: ['Thứ tự chọn đoạn thoại: news và talk.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/VillageScene.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/core/SaveStore.ts'],
  },
  'src/engine/entities/SpiritPearl.ts': {
    summary: 'Viên châu của Tư Đồ Nam lơ lửng trong thôn: viên châu, quầng sáng và các đốm bay quanh.',
    tweaks: ['Chỗ đặt, cỡ, quầng sáng: PEARL trong story.ts.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/VillageScene.ts', 'src/data/footRings.ts'],
  },
  'src/engine/entities/SeclusionAltar.ts': {
    summary: 'Phần động của động phủ bế quan: trận tụ linh, phù ấn trên cửa động, hai thác nước, vân nước và bọt. Tới gần bấm F thì mở bảng Độ kiếp.',
    tweaks: ['Chỗ đặt, tầm bấm F, màu, thác và hồ: SECLUSION trong story.ts.', 'Vách đá, cửa động, hồ, bệ: scripts/blender/village.py, va chạm ở pillars và buildings của thon_que.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/VillageScene.ts', 'src/components/SeclusionDialog.tsx'],
  },
  'src/engine/sandbox/TribulationRite.ts': {
    summary: 'Cảnh độ kiếp ở đài bế quan: kiểm điều kiện, trời tối, camera kéo gần, sét quanh người, rồi sang trận Tâm ma.',
    tweaks: ['Dài bao lâu, sét dày thưa, tối nhanh chậm: TRIBULATION_RITE trong story.ts.', 'Cần bậc nào: TRIBULATION_STEP trong tamMa.ts.'],
    related: ['src/data/story.ts', 'src/data/tamMa.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/components/SeclusionDialog.tsx': {
    summary: 'Bế quan ở đài đá, kín màn hình: tab Độ kiếp và tab Đột phá (so sánh bốn phẩm, điều kiện, hỏi lại trước khi trừ đồ).',
    tweaks: ['Chữ: foundation và rite trong locale.ts. Hình dáng: các class .foundation trong global.css.'],
    related: ['src/components/VillageHUD.tsx', 'src/engine/systems/Foundation.ts', 'src/data/foundation.ts'],
  },
  'src/components/BreakthroughDone.tsx': {
    summary: 'Bảng chúc mừng Trúc Cơ: phẩm vừa đạt, danh hiệu, chỉ số và lời Tư Đồ Nam.',
    tweaks: ['Chữ: foundation trong locale.ts.'],
    related: ['src/components/VillageHUD.tsx', 'src/data/foundation.ts'],
  },
  'src/components/FoundationStats.tsx': {
    summary: 'Tên phẩm Trúc Cơ kèm danh hiệu và danh sách chỉ số của một phẩm, dùng chung cho các bảng.',
    related: ['src/components/SeclusionDialog.tsx', 'src/data/foundation.ts'],
  },
  'src/data/grades.ts': {
    summary: 'Bốn màu phẩm cấp dùng chung cho linh dược và Trúc Cơ.',
    tweaks: ['Màu: GRADE_COLORS. Độ toả sáng từng phẩm: [data-rank] trong global.css.'],
    related: ['src/components/gradeProps.ts', 'src/data/herbs.ts', 'src/data/foundation.ts'],
  },
  'src/components/gradeProps.ts': {
    summary: 'Gắn màu và hạng phẩm cấp lên phần tử UI.',
    related: ['src/data/grades.ts', 'src/components/GoodsScreen.tsx'],
  },
  'src/components/SummaryRewards.tsx': {
    summary: 'Hai khối Chiến lợi phẩm và Thành tựu & Mở khóa của bảng tổng kết.',
    tweaks: ['Chữ: loot, achievements, stonesHow trong locale.ts. Dáng: .rewards, .loot trong global.css.'],
    related: ['src/components/MenuScreens.tsx', 'src/components/gradeProps.ts'],
  },
  'src/components/RiteTrack.tsx': {
    summary: 'Thanh tiến trình chín tầng tới độ kiếp ở đài bế quan.',
    tweaks: ['Dáng: .rite-track trong global.css.'],
    related: ['src/components/SeclusionDialog.tsx', 'src/data/cultivation.ts'],
  },
  'src/data/foundation.ts': {
    summary: 'Bốn phẩm Trúc Cơ: linh dược cần, chỉ số được cộng và màu cảnh đột phá.',
    tweaks: ['Chỉ số từng phẩm: FOUNDATION. Cảnh dài bao lâu: BREAKTHROUGH_SECONDS trong story.ts.'],
    related: ['src/engine/systems/Foundation.ts', 'src/data/tamMa.ts'],
  },
  'src/components/wiki/WikiFoundation.tsx': {
    summary: 'Phần Trúc Cơ trong mục Tu luyện của Cẩm Nang: linh dược, Thương Các, độ kiếp, đột phá bốn phẩm.',
    tweaks: ['Lời viết: foundationCards trong wikiText.ts. Số liệu lấy thẳng từ herbs.ts, foundation.ts, tamMa.ts.'],
    related: ['src/data/wikiText.ts', 'src/data/foundation.ts'],
  },
  'src/engine/entities/FoundationAura.ts': {
    summary: 'Hào quang Trúc Cơ quanh người chơi, vẽ bằng code: quầng trên sàn, vòng tia và đốm bay lên.',
    tweaks: ['Đậm nhạt, số đốm: LEVELS. Màu và phẩm nào có: FOUNDATION trong foundation.ts.'],
    related: ['src/data/foundation.ts', 'src/engine/character/ModularCharacterRig.ts'],
  },
  'src/engine/systems/Foundation.ts': {
    summary: 'Luật đột phá: phẩm đạt được bây giờ, giao dịch trừ linh dược và đan, dòng chỉ số của phẩm.',
    related: ['src/data/foundation.ts', 'src/engine/core/deal.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/data/enhance.ts': {
    summary: 'Huyền Tinh và cường hóa: điểm mỗi cấp, điểm cần để lên cấp, phí, tỉ lệ, phần chỉ số mỗi cấp, đồ rơi và giá ở Thương Các.',
    tweaks: ['Khó hay dễ đập: ENHANCE.needRate (từng cấp thì ENHANCE.need). Sức mạnh mỗi cấp: ENHANCE.bonus. Rơi nhiều hay ít: CRYSTAL_DROP.'],
    related: ['src/engine/systems/Enhance.ts', 'src/components/CraftDialog.tsx'],
  },
  'src/engine/systems/Enhance.ts': {
    summary: 'Luật đập, ghép viên, chuyển cấp, tách, mua và bốc Huyền Tinh rơi, đều là hàm thuần trả về giao dịch.',
    related: ['src/data/enhance.ts'],
  },
  'src/data/crystalColors.ts': {
    summary: 'Màu của mười cấp Huyền Tinh.',
    tweaks: ['Đổi màu từng cấp: CRYSTAL_COLORS.', 'Có ảnh vẽ rồi thì bật HAS_CRYSTAL_ART.'],
    related: ['src/components/CrystalIcon.tsx'],
  },
  'src/components/GearStars.tsx': {
    summary: 'Mười sao cường hóa dưới tên trang bị, màu theo mốc.',
    related: ['src/components/GearDetail.tsx'],
  },
  'src/components/GearActivations.tsx': {
    summary: 'Ba dòng kích hoạt của một món ở +4, +8, +10.',
    related: ['src/data/enhance.ts'],
  },
  'src/data/alchemy.ts': {
    summary: 'Linh dược, đan, đan phương, tỉ lệ rơi, giá và tác dụng đan trong trận.',
    tweaks: ['Tác dụng, nguyên liệu, phí, giá phương: PILLS. Tỉ lệ thành, đồ rơi, giá bán: ALCHEMY.'],
    related: ['src/engine/systems/Alchemy.ts', 'src/engine/systems/ElixirSystem.ts'],
  },
  'src/engine/systems/Alchemy.ts': {
    summary: 'Luật luyện đan, mang theo, mua phương, bán dược, bốc và cất đồ rơi, đều là hàm thuần trả về giao dịch.',
    related: ['src/data/alchemy.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/engine/systems/ElixirSystem.ts': {
    summary: 'Ba ô đan trong trận: uống, buff có giờ, gỡ khi hết giờ hoặc hết trận.',
    related: ['src/data/alchemy.ts', 'src/components/ElixirSlots.tsx'],
  },
  'src/components/ElixirStatus.tsx': {
    summary: 'Thẻ đan đang có tác dụng ở góc trên bên trái trong trận.',
    related: ['src/engine/systems/ElixirSystem.ts', 'src/components/ElixirSlots.tsx'],
  },
  'src/components/ElixirPicker.tsx': {
    summary: 'Ba ô đan mang vào trận ở bảng Nhân vật, tab Trang bị.',
    related: ['src/components/GearSheet.tsx', 'src/engine/systems/Alchemy.ts'],
  },
  'src/components/AlchemyForge.tsx': {
    summary: 'Trang Luyện đan: danh sách đan phương có bộ lọc, lò luyện với cây công thức và hiệu ứng thành bại.',
    related: ['src/components/CraftDialog.tsx'],
  },
  'src/components/AlchemyIcons.tsx': {
    summary: 'Hình tạm của linh dược và đan vẽ bằng SVG.',
    related: ['src/data/alchemy.ts'],
  },
  'src/components/ShopAlchemy.tsx': {
    summary: 'Trang đan phương và thu mua linh dược của Thương Các.',
    related: ['src/components/ShopDialog.tsx'],
  },
  'src/components/ElixirSlots.tsx': {
    summary: 'Ba ô đan trên thanh đáy trong trận, phím 1 tới 3.',
    related: ['src/components/BattleBar.tsx', 'src/engine/systems/ElixirSystem.ts'],
  },
  'src/components/KeyGuide.tsx': {
    summary: 'Bàn phím, chuột minh hoạ và danh sách phím, dùng ở Cẩm Nang và tab Phím bấm trong Cài đặt.',
    tweaks: ['Bàn phím minh hoạ và dòng điều khiển của mỗi phím: KEY_ROWS, khớp với controlList trong locale.ts.'],
    related: ['src/components/SettingsDialog.tsx', 'src/components/wiki/WikiBasics.tsx'],
  },
  'src/components/keys.css': {
    summary: 'Dáng của bàn phím, chuột minh hoạ và danh sách phím.',
    related: ['src/components/KeyGuide.tsx'],
  },
  'src/components/PreviewBox.tsx': {
    summary: 'Khung xem trước viền vàng ở đầu khung chi tiết.',
    related: ['src/components/InventoryDialog.tsx', 'src/components/CrystalForge.tsx'],
  },
  'src/components/CrystalForge.tsx': {
    summary: 'Lưới viên Huyền Tinh, Tụ Tinh Trận và nút ghép, tách; Túi đồ dùng lại lưới và phần mô tả.',
    related: ['src/engine/systems/Enhance.ts'],
  },
  'src/components/CraftDialog.tsx': {
    summary: 'Màn Chế tạo (phím H): cường hóa, chuyển, tách, ghép Huyền Tinh; luyện đan; pháp bảo còn khoá.',
    related: ['src/components/VillageHUD.tsx', 'src/engine/systems/Enhance.ts'],
  },
  'src/components/CrystalIcon.tsx': {
    summary: 'Hình một viên Huyền Tinh theo cấp và bậc.',
    related: ['src/data/crystalColors.ts'],
  },
  'src/data/herbs.ts': {
    summary: 'Linh dược bốn cấp và Trúc Cơ Đan: tỉ lệ boss rơi, số gốc để ghép, màu và giá đan.',
    tweaks: ['Tỉ lệ rơi, luật ghép, màu: HERBS. Giá đan: FOUNDATION_PILL_PRICE.'],
    related: ['src/engine/systems/Inventory.ts', 'src/components/InventoryDialog.tsx'],
  },
  'src/engine/systems/Inventory.ts': {
    summary: 'Luật túi đồ: bốc cấp linh dược, giao dịch ghép và mua đan.',
    related: ['src/data/herbs.ts', 'src/engine/core/deal.ts', 'src/engine/sandbox/RunFlow.ts'],
  },
  'src/components/InventoryDialog.tsx': {
    summary: 'Túi đồ ở thôn, mở bằng phím B, kín màn hình: tab lọc, lưới ô, chi tiết món và nút ghép linh dược.',
    tweaks: ['Số ô: SLOTS. Tab nào chứa món gì: ITEMS. Chữ: herbs trong locale.ts.'],
    related: ['src/components/GoodsScreen.tsx', 'src/components/VillageHUD.tsx', 'src/data/herbs.ts'],
  },
  'src/components/GoodsScreen.tsx': {
    summary: 'Khung kín màn hình và ô chọn món dùng chung cho túi đồ và Thương Các.',
    tweaks: ['Hình dáng: các class .goods trong global.css. Tranh nền: CHARACTER_SCREEN.art.'],
    related: ['src/components/InventoryDialog.tsx', 'src/components/ShopDialog.tsx', 'src/components/Dialog.tsx'],
  },
  'src/components/BountyIcons.tsx': {
    // Tranh trên bia: public/assets/bounties/, tạo bằng build-story-art.mjs bounty.
    summary: 'Hình vẽ của bảng treo thưởng: ba icon việc săn.',
    tweaks: ['Đổi nét vẽ của icon.'],
    related: ['src/components/BountyDialog.tsx'],
  },
  'src/components/BountyDialog.tsx': {
    summary: 'Bảng treo thưởng ở Phường thị: ba việc săn, tiến độ, phần thưởng và nút lĩnh.',
    tweaks: ['Đổi cách bày bảng.', 'Số cần và tiền thưởng ở src/data/bounties.ts.'],
    related: ['src/data/bounties.ts', 'src/components/GoodsScreen.tsx', 'src/components/VillageHUD.tsx'],
  },
  'src/data/manuals.ts': {
    summary: 'Số liệu Mảnh công pháp: ải nào rơi hệ nào, số mảnh mỗi trận, chiêu tiến hóa được và giá.',
    tweaks: ['Đổi số mảnh rơi, giá tiến hóa hoặc hệ của từng ải.'],
    related: ['src/engine/systems/Manuals.ts', 'src/components/SkillsScreen.tsx', 'src/data/spells.ts'],
  },
  'src/engine/systems/Manuals.ts': {
    summary: 'Luật Mảnh công pháp: cất mảnh sau ván và giao dịch tiến hóa chiêu.',
    tweaks: ['Đổi điều kiện tiến hóa.'],
    related: ['src/data/manuals.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/core/deal.ts'],
  },
  'src/components/evolvedIcons.ts': {
    summary: 'Chiêu nào đang tiến hóa, để ô icon đổi sang ảnh _evolved.',
    tweaks: ['Ảnh icon: public/assets/icons/<mã>_evolved.webp.'],
    related: ['src/components/actionIcons.tsx', 'src/App.tsx', 'src/engine/sandbox/RunFlow.ts'],
  },
  'scripts/build-evolved-icons.mjs': {
    summary: 'Cắt tấm icon vẽ của năm chiêu tiến hóa (raw_sprites/evolved_icons.png) thành từng ảnh.',
    tweaks: ['Thứ tự ô trên tấm: ORDER.'],
    related: ['src/components/actionIcons.tsx'],
  },
  'src/components/SkillsScreen.tsx': {
    summary: 'Trang Kỹ năng ở thôn và Phường thị (phím G): tab Bộ kỹ năng, Tiến hóa và Yếu quyết.',
    tweaks: ['Thêm tab: TABS trong file này và skillsPage trong locale.ts.'],
    related: ['src/components/LoadoutDialog.tsx', 'src/components/ManualParts.tsx', 'src/components/VillageHUD.tsx'],
  },
  'src/components/ManualParts.tsx': {
    summary: 'Ruột tab Tiến hóa: năm chiêu ngũ hành, mảnh đang có và nút tiến hóa.',
    tweaks: ['Đổi cách bày. Số liệu ở src/data/manuals.ts.'],
    related: ['src/data/manuals.ts', 'src/components/SkillsScreen.tsx'],
  },
  'src/data/bounties.ts': {
    summary: 'Số liệu bảng treo thưởng: ba việc săn, số cần và Linh Thạch mỗi lần lĩnh.',
    tweaks: ['Đổi số cần hoặc tiền thưởng.'],
    related: ['src/engine/systems/Bounties.ts', 'src/components/BountyDialog.tsx'],
  },
  'src/engine/systems/Bounties.ts': {
    summary: 'Luật bảng treo thưởng: cộng tiến độ sau ván và giao dịch lĩnh thưởng.',
    tweaks: ['Đổi cách đếm hoặc điều kiện lĩnh.'],
    related: ['src/data/bounties.ts', 'src/engine/sandbox/RunFlow.ts', 'src/engine/core/deal.ts'],
  },
  'src/components/ShopDialog.tsx': {
    summary: 'Thương Các kín màn hình: kệ hàng, chi tiết và nút mua Trúc Cơ Đan bằng Linh Thạch.',
    tweaks: ['Giá: FOUNDATION_PILL_PRICE trong herbs.ts. Số kệ chờ: COMING_SHELVES.'],
    related: ['src/components/VillageHUD.tsx', 'src/engine/entities/MarketStall.ts'],
  },
  'src/components/HerbIcon.tsx': {
    summary: 'Hình nhỏ của linh dược theo cấp và của Trúc Cơ Đan.',
    related: ['src/data/herbs.ts', 'src/components/InventoryDialog.tsx'],
  },
  'src/data/market.ts': {
    summary: 'Số liệu cảnh sống của Phường thị: bồ câu, vịt, hạc, cá, thuyền, dây đèn, cờ phướn, hơi nước, tu sĩ ngự kiếm.',
    tweaks: ['Số con và chỗ đậu: PIGEONS, DUCKS, CRANES, FISH.', 'Đồ cử động: BOATS, LANTERN_STRINGS, BANNERS, STEAM.', 'Bao lâu một lần có người ngự kiếm bay qua: SWORD_FLIGHT. Chó và mèo nằm ở critters của phuong_thi trong arenas.ts.'],
    related: ['src/engine/entities/MarketLife.ts', 'src/data/arenas.ts'],
  },
  'src/engine/entities/MarketLife.ts': {
    summary: 'Cảnh sống của Phường thị, gom sinh vật và đồ cử động vào một nhóm.',
    related: ['src/engine/sandbox/VillageScene.ts', 'src/engine/entities/marketFauna.ts', 'src/engine/entities/marketDecor.ts'],
  },
  'src/engine/entities/MarketPeople.ts': {
    summary: 'Người qua lại và người bán hàng của Phường thị: đi theo vòng đường, dừng chờ khi bị chắn, mời khách.',
    tweaks: ['Đường đi, tốc độ, cỡ, chỗ đứng: WALKERS, VENDORS, PEOPLE trong src/data/market.ts.', 'Đổi hình: chạy scripts/build-market-people.py.'],
    related: ['src/data/market.ts', 'src/engine/sandbox/VillageScene.ts'],
  },
  'src/engine/entities/marketFauna.ts': {
    summary: 'Hình và hành vi của bồ câu, vịt, hạc, cá nhảy ở Phường thị.',
    tweaks: ['Dáng và màu từng con: các danh sách khối trong constructor.', 'Số liệu ở src/data/market.ts.'],
    related: ['src/data/market.ts', 'src/engine/entities/MarketLife.ts'],
  },
  'src/engine/entities/marketDecor.ts': {
    summary: 'Thuyền bập bềnh, dây đèn lồng, cờ phướn, hơi nước và tu sĩ ngự kiếm ở Phường thị.',
    tweaks: ['Dáng thuyền: hàm boat. Chữ và nền cờ: paintBanner.', 'Số liệu ở src/data/market.ts.'],
    related: ['src/data/market.ts', 'src/engine/entities/MarketLife.ts'],
  },
  'src/engine/entities/MarketFolk.ts': {
    summary: 'Ba người ở Phường thị: chưởng quầy, người giao việc, lão thuyết thư.',
    tweaks: ['Chỗ đứng, tầm nói chuyện: MARKET_NPCS trong story.ts.', 'Đổi hình: chạy build-story-art.mjs npc.'],
    related: ['src/engine/sandbox/VillageScene.ts', 'src/data/story.ts'],
  },
  'src/components/MemoryDialog.tsx': {
    summary: 'Sổ ký ức: xem lại phim và lời thoại đã qua.',
    tweaks: ['Chữ: locale.memory.'],
    related: ['src/components/VillageHUD.tsx', 'src/data/films.ts'],
  },
  'src/engine/entities/MarketStall.ts': {
    summary: 'Gian Thương Các vẽ bằng code ở mép sân giữa thôn: quầy, cột, mái vải và biển hiệu.',
    tweaks: ['Chỗ đặt và tầm bấm F: SHOP trong story.ts.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/VillageScene.ts', 'src/components/ShopDialog.tsx'],
  },
  'src/engine/entities/TeleportArray.ts': {
    summary: 'Phần động của truyền tống trận giữa thôn: trận đồ xoay, cột sáng, tinh thể lơ lửng và đốm sáng bay lên. Tới gần bấm F thì mở bảng Chọn Ải.',
    tweaks: ['Chỗ đặt, bán kính, cột sáng, tinh thể và đốm sáng: PORTAL trong story.ts.', 'Đài đá và tám trụ: scripts/blender/village.py, va chạm ở pillars của thon_que.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/VillageScene.ts', 'src/engine/sandbox/StoryFlow.ts'],
  },
  'src/engine/sandbox/VillageScene.ts': {
    summary: 'Vẽ người cha bằng bảng dáng, viên châu của Tư Đồ Nam, truyền tống trận, dấu vàng trên đầu khi có chuyện mới, và không cho người chơi đứng chồng lên.',
    tweaks: ['Dấu vàng to nhỏ, cao thấp, nhấp nhô: MARK. Vị trí và nhịp cử động nằm ở NPCS trong story.ts.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/StoryFlow.ts', 'src/engine/character/CharacterPartsFactory.ts'],
  },
  'src/engine/sandbox/LoadingFlow.ts': {
    summary: 'Luồng tải lúc mở game và vào map: chờ ảnh chung và sân, compile shader rồi mới vào ván, báo tiến độ thật, tải lại hoặc chơi luôn khi hỏng.',
    tweaks: ['Phần thanh tiến độ dành cho việc tải file: FILE_SHARE.'],
    related: ['src/engine/core/LoadTracker.ts', 'src/engine/sandbox/ArenaBuilder.ts', 'src/components/LoadingScreen.tsx'],
  },
  'src/engine/sandbox/BossIntro.ts': {
    summary: 'Cảnh boss xuất hiện: camera sang boss, trận đứng yên nên người chơi không mất máu, bỏ qua được.',
    tweaks: ['Thời gian và độ tiến gần: BOSS_FLOW trong stages.ts.'],
    related: ['src/data/stages.ts', 'src/engine/sandbox/CameraRig.ts', 'src/engine/systems/BossSystem.ts', 'src/components/BossIntro.tsx'],
  },
  'src/engine/sandbox/mindSeaModel.ts': {
    summary: 'Hình của sân Tâm Hải, vẽ hoàn toàn bằng code: đài tròn khắc trận đồ, mặt nước đen, mảnh đá và mảnh ký ức trôi, vết nứt và sét xa.',
    tweaks: ['Hình trận đồ, vết nứt, nhà và núi ký ức: các hàm paint…. Màu và cỡ ở mindSea.ts.'],
    related: ['src/data/mindSea.ts', 'src/engine/sandbox/mirrorFloor.ts', 'src/engine/sandbox/ArenaBuilder.ts'],
  },
  'src/engine/sandbox/mirrorFloor.ts': {
    summary: 'Bóng soi nhân vật trên sàn của sân Tâm Hải, chỉ bật ở mức đồ hoạ Cao.',
    tweaks: ['Độ nét: PIXELS. Đậm nhạt: reflection trong mindSea.ts.'],
    related: ['src/engine/sandbox/mindSeaModel.ts', 'src/data/graphics.ts'],
  },
  'src/engine/sandbox/arenaModel.ts': {
    summary: 'Phần nhìn của một sân dựng bằng Blender, như hậu sơn và rừng gần thôn: mọi vật đứng yên, ô sàn lặp lại, nền giữa sân, bóng bake sẵn và nền đất ngoài sân.',
    tweaks: [
      'Bóng của cây, đá, cột đậm bao nhiêu: SHADOW_OPACITY. Đổi hướng nắng thì phải bake lại shadow.jpg.',
      'Sàn loang đậm nhạt bao nhiêu: TINT_STRENGTH. Hoạ tiết đất ngoài sân: paintSoil, SOIL_SIZE.',
      'Hậu sơn: cột, trúc, đá sửa trong scripts/blender/props.py, nhà cửa trong buildings.py; ô sàn và trận đồ trong scripts/blender/floor.py, rồi xuất lại bằng Blender.',
      'Rừng gần thôn: scripts/blender/forest.py. Sơn môn: gate.py. Ngoại thành Đằng gia: dang_gia.py. Quyết Minh Cốc: quyet_minh.py. Thôn: village.py. Linh Mạch Cổ Đàm: spring.py. Cây và đá dùng chung cho cả ba: nature.py.',
      'Đứng sau thứ gì thì vẫn thấy bóng nhân vật: COVER_PARTS.',
    ],
    related: ['src/engine/sandbox/ArenaBuilder.ts'],
  },
  'src/engine/sandbox/surfaceMaterial.ts': {
    summary: 'Shader vật liệu của sân: vân nổi chiếu theo toạ độ world, đường đất trộn vào cỏ, cây lay gió, và mặt nước.',
    tweaks: ['Số liệu không nằm ở đây mà ở surfaces.ts.', 'Hướng lấp lánh trên nước: GLINT trong createWaterMaterial.'],
    related: ['src/data/surfaces.ts', 'src/engine/sandbox/arenaModel.ts'],
  },
  'src/engine/sandbox/GoalArrow.ts': {
    summary: 'Mũi tên vàng quanh chân người chơi trong thôn, chỉ tới cha hoặc cổng thôn.',
    tweaks: ['Cỡ, khoảng cách, nhấp nhô, lúc nào mờ: GOAL_ARROW trong story.ts.', 'Hình mũi tên: paintArrow.'],
    related: ['src/data/story.ts', 'src/engine/sandbox/VillageScene.ts'],
  },
  'src/engine/sandbox/ArenaAmbience.ts': {
    summary: 'Đèn lồng (quầng sáng và vài đèn thật dời theo người chơi), đom đóm và bụi nắng của sân.',
    tweaks: ['Màu và độ sáng của đèn: LANTERN trong surfaces.ts. Số đèn thật: lamps trong graphics.ts.', 'Vùng hạt bay quanh người chơi: FIELD.'],
    related: ['src/data/surfaces.ts', 'src/engine/sandbox/arenaModel.ts', 'src/engine/sandbox/ArenaBuilder.ts'],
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
  'src/engine/sandbox/SealStrikes.ts': {
    summary: 'Ba hình đòn đánh thường của dạng Bạch phát: điểm chỉ, chưởng ảnh và đại ấn.',
    tweaks: ['Thời lượng từng đòn: FINGER_TIME, PALM_TIME, SEAL_TIME; độ cao tay: HAND_HEIGHT.', 'Hình vẽ: paintBeam, paintPalm, paintSeal.'],
    related: ['src/engine/sandbox/VFXManager.ts', 'src/engine/sandbox/PlayerActions.ts', 'src/data/whiteHair.ts'],
  },
  'src/engine/sandbox/SpriteEffects.ts': {
    summary: 'Phát hiệu ứng từ sprite sheet bằng pool cố định, quay về phía camera hoặc nằm phẳng trên sàn. Ảnh chưa tải xong thì VFXManager dùng hiệu ứng shader.',
    tweaks: ['Mọi thông số nằm ở SPRITE_EFFECTS trong spriteEffects.ts.'],
    related: ['src/data/spriteEffects.ts', 'src/engine/sandbox/VFXManager.ts'],
  },
  'src/engine/sandbox/HitSpray.ts': {
    summary: 'Tia và giọt văng ra sau lưng quái khi trúng đòn, theo hướng đòn đánh. Pool cố định, vẽ bằng một GlowBatch.',
    tweaks: [
      'Số tia và độ mạnh theo loại đòn: SPRAY.',
      'Hình nón, tốc độ, trọng lực, thời gian sống, cỡ: SHAPE.',
      'Giới hạn để không rối mắt: CAPACITY, FRAME_BUDGET.',
      'Màu theo loại quái: color trong enemies.json.',
    ],
    related: ['src/engine/sandbox/VFXManager.ts', 'src/engine/systems/CombatSystem.ts', 'src/engine/entities/GlowBatch.ts'],
  },
  'src/engine/sandbox/MiasmaBurst.ts': {
    summary: 'Yêu khí bùng lên khi boss giáng lâm, gầm, chết hoặc tinh anh chết: trận triệu hồi trên sàn, khói phía sau và làn khói mỏng phía trước.',
    tweaks: ['Lâu mau, to nhỏ, đậm nhạt, số cụm khói: MIASMA.', 'Hình trận: sealMaterial. Màu và đường bay của khói: puffMaterial.'],
    related: ['src/engine/sandbox/VFXManager.ts', 'src/engine/sandbox/runFeedback.ts', 'src/data/stages.ts'],
  },
  'src/engine/sandbox/VFXManager.ts': {
    summary: 'Mọi hiệu ứng hình ảnh: kiếm khí, tia lửa, sương khinh công, sóng xung kích, trận bát quái hộ thân và vùng cảnh báo.',
    tweaks: [
      'Bất Khuất Quyền: VFXManager.fistQuake, lúc vận chiêu khi máu thấp: fistCharge.',
      'Hoạ tiết trận pháp và hoa sen: paintBaguaSeal, paintLotus.',
      'Kiếm khí bay xa, lâu: SLASH_TRAVEL, SLASH_TIME.',
      'Hiệu ứng trúng đòn: VFXManager.impact.',
      'Vùng cảnh báo trên sàn: Telegraph. Kiểu Tối giản và Tắt của boss nằm trong shader của nó.',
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
    tweaks: ['Màu và khoảng cách chung: các biến ở :root.', 'Font: --font-display, --font-body ở :root và khối "Kiểu chữ theo vai trò" cuối file.', 'Màu từng trạng thái: các quy tắc [data-state].'],
    related: ['src/components/GameHUD.tsx', 'src/components/ActionPad.tsx'],
  },

  'src/dev/DevPage.tsx': {
    summary: 'Khung của trang dev này: thanh đầu trang có ô tìm kiếm, cây file và danh sách tài liệu.',
    related: ['src/dev/HomeView.tsx', 'src/dev/FileView.tsx', 'src/dev/dev.css'],
  },
  'src/dev/HomeView.tsx': {
    summary: 'Trang đầu của trang dev: bảng tra thông số theo nhóm, và kết quả tìm kiếm trong toàn dự án.',
    tweaks: ['Số kết quả tối đa của mỗi loại: RESULT_LIMIT.'],
    related: ['src/dev/tuning-index.ts', 'src/dev/links.ts'],
  },
  'src/dev/FileView.tsx': {
    summary: 'Xem một file: mô tả, bảng khai báo, mã nguồn, nút chép đường dẫn, và mở trong editor khi chạy trên máy. File .md thì hiện như tài liệu.',
    related: ['src/dev/file-guides.ts', 'src/dev/source-index.ts', 'src/dev/Markdown.tsx'],
  },
  'src/dev/Markdown.tsx': {
    summary: 'Vẽ kế hoạch và nhật ký từ Markdown. Chỉ hiểu những cú pháp mà tài liệu của dự án đang dùng, chưa có khối code, ảnh và danh sách nhiều cấp.',
    related: ['src/dev/FileView.tsx'],
  },
  'src/dev/Value.tsx': {
    summary: 'Hiện một giá trị đọc từ code, kèm ô màu nếu là mã màu.',
    related: ['src/dev/HomeView.tsx', 'src/dev/FileView.tsx'],
  },
  'src/dev/highlight.tsx': {
    summary: 'Tô màu comment, chuỗi, từ khoá và số trong mã nguồn hiện ở trang dev.',
    related: ['src/dev/FileView.tsx', 'src/dev/dev.css'],
  },
  'src/dev/names.ts': {
    summary: 'Đổi id như phamNhan hay yeu_lang thành tên tiếng Việt để bảng thông số dễ đọc.',
    tweaks: ['Tên nhân vật, boss và kỹ năng tự lấy từ locale.ts. Quái thường thêm tay vào NAMES.'],
    related: ['src/data/locale.ts', 'src/data/enemies.ts', 'src/dev/HomeView.tsx'],
  },
  'src/dev/ChangelogView.tsx': {
    summary: 'Trang Nhật ký: mỗi phiên bản một thẻ có ngày giờ, tiêu đề, thẻ phân loại và nút lọc.',
    related: ['src/schema/changelog.ts', 'src/components/ReleaseList.tsx', 'src/dev/dev.css'],
  },
  'src/dev/useScrollMemory.ts': {
    summary: 'Cuộn trang dev: giữ chỗ đang đọc khi bấm Back, và tới đúng dòng khi mở link.',
    related: ['src/dev/DevPage.tsx'],
  },
  'src/dev/links.ts': {
    summary: 'Địa chỉ của từng trang trong #/dev và cách khớp từ khoá khi tìm kiếm, kể cả gõ không dấu.',
    related: ['src/dev/DevPage.tsx', 'src/dev/HomeView.tsx'],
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
    summary: 'Đọc mã nguồn để tìm số dòng, giá trị, JSDoc và các khoá bên trong của một hằng số.',
    related: ['src/dev/check-docs.ts'],
  },
  'src/dev/check-docs.ts': {
    summary: 'So mô tả và chỉ mục với code để tìm chỗ thiếu hoặc trỏ sai.',
    related: ['scripts/check-dev-docs.mjs', 'src/dev/source-index.ts'],
  },
  'src/dev/sources.ts': {
    summary: 'Nạp mã nguồn, kế hoạch trong docs/ và CHANGELOG.md dưới dạng chuỗi cho trang dev.',
    related: ['scripts/check-dev-docs.mjs'],
  },
  'scripts/playtest.mjs': {
    summary: 'Lệnh npm run playtest: tự mở game bằng Edge hoặc Chrome có sẵn và thử menu, tạm dừng, boss, thắng, thua, chơi lại, đạn và bản lưu.',
    tweaks: ['Thêm một bài: gọi test với tên và hàm nhận page.', 'Số bài chạy cùng lúc: WORKERS.'],
    related: ['src/engine/sandbox/SandboxEngine.ts', 'src/engine/core/SaveStore.ts', 'scripts/browser.mjs'],
  },
  'scripts/battle-trace.mjs': {
    summary: 'Lệnh npm run trace: chơi bốn trận có seed cố định và so vết với mốc đã lưu, để biết một lần refactor có làm lệch trận đấu không.',
    tweaks: ['Lưu mốc mới: npm run trace -- --save. Chỉ lưu khi đã biết vì sao vết thay đổi.'],
    related: ['scripts/playtest.mjs', 'scripts/browser.mjs'],
  },
  'scripts/browser.mjs': {
    summary: 'Mở dev server tạm và Edge hoặc Chrome có sẵn, dùng chung cho playtest và music.',
    related: ['scripts/playtest.mjs', 'scripts/battle-trace.mjs', 'scripts/render-music.mjs'],
  },
  'scripts/build-dragon-art.mjs': {
    summary: 'Cắt ảnh Thanh Mộc Giao Long nền trắng thành thân và vây lặp lại được, đầu, chân, mây, Long Châu.',
    tweaks: ['Độ nét của ảnh xuất ra: SCALE, đổi thì sửa bodyPixels trong serpentDragon.ts.', 'Chỗ cắt từng phần: LAYOUT, đo tay trên đúng ảnh gốc.'],
    related: ['src/data/serpentDragon.ts', 'src/engine/entities/SerpentDragon.ts', 'scripts/browser.mjs'],
  },
  'scripts/build-enemy-sheet.mjs': {
    summary: 'Xoá nền xanh lá của bảng 4x4 vẽ quái và xuất ảnh vào public/assets/enemies/.',
    tweaks: ['Độ nét của ảnh xuất ra: CELL.', 'Bỏ một ô hỏng: thêm --skip và số ô, đếm từ 0.'],
    related: ['src/data/enemySprites.ts', 'scripts/browser.mjs'],
  },
  'scripts/build-action-sheet.mjs': {
    summary: 'Lệnh npm run sprites:actions: xoá nền xanh lá của các ảnh động tác vẽ riêng (chạy, đứng, chém, đỡ, trúng đòn, tung chiêu), tạo nhịp thở cho dáng đứng và đỡ, rồi ghép thành sprite sheet của một nhân vật.',
    tweaks: ['Người to hay nhỏ hơn: --run-height, --stand-height và --guard-height.', 'Chân bước nhanh hay chậm: FPS.MOVE, chỉnh theo moveSpeed của preset để chân không trượt.', 'Nhịp thở và độ lay của dải băng đầu: IDLE, GUARD.'],
    related: ['src/engine/character/SpriteSheetRig.ts', 'src/data/characterConfig.ts', 'scripts/browser.mjs'],
  },
  'scripts/figure-art.mjs': {
    summary: 'Phần xử lý ảnh dùng chung khi ghép sprite: xoá nền xanh lá, tách từng người trong bảng, uốn nhịp thở và ghép thân trên của ô này lên chân của ô kia.',
    related: ['scripts/build-action-sheet.mjs', 'scripts/build-pose-sheet.mjs'],
  },
  'scripts/build-pose-sheet.mjs': {
    summary: 'Lệnh npm run sprites:poses: ghép ảnh dáng nền xanh lá của người cha, bầy sói (Yêu Lang, Huyết Lang Vương, Yêu Lang Vương), Cửu U Yêu Vương và Đằng Hoá Nguyên thành bảng dáng webp.',
    tweaks: ['Lấy ô nào, to bao nhiêu, thở mạnh hay nhẹ của từng con: RECIPES.', 'Màu lông Yêu Lang đậm hay nhạt: tham số tone của hàm wolf.', 'Nhịp vung tay lúc đi của Cửu U Yêu Vương: cuuUWalk.'],
    related: ['scripts/figure-art.mjs', 'src/data/enemySprites.ts', 'src/data/story.ts'],
  },
  'scripts/build-elder-art.mjs': {
    summary: 'Tách nền xanh bàn tay và hồn phiên của Đằng Hoá Nguyên thành webp trong public/assets/effects/elder/.',
    related: ['src/engine/systems/ElderArt.ts', 'scripts/browser.mjs'],
  },
  'scripts/build-story-art.mjs': {
    summary: 'Xử lý ảnh truyện: cảnh phim, chân dung, bảng dáng NPC, và hình đứng lớn của nhân vật (figure), thành webp trong public/assets/.',
    related: ['src/data/story.ts', 'src/data/films.ts', 'scripts/browser.mjs'],
  },
  'scripts/build-surface-art.mjs': {
    summary: 'Tạo các vân bề mặt lặp được thành public/assets/surfaces.webp.',
    tweaks: ['Dáng của từng vân: HEIGHTS.'],
    related: ['src/data/surfaces.ts', 'src/engine/sandbox/surfaceMaterial.ts', 'scripts/browser.mjs'],
  },
  'scripts/build-ground-art.mjs': {
    summary: 'Đưa ảnh mặt đất vẽ tay vào sân: cắt vuông, làm liền mép, hoà vành nền đá cổ vào nền cỏ.',
    tweaks: ['Bán kính nền đá cổ của sân: MEDALLION_RADIUS.'],
    related: ['src/engine/sandbox/arenaModel.ts', 'src/data/arenas.ts', 'scripts/browser.mjs'],
  },
  'scripts/render-music.mjs': {
    summary: 'Lệnh npm run music: tạo lại các file nhạc trong public/assets/music/.',
    related: ['scripts/music/render.ts', 'scripts/browser.mjs'],
  },
  'scripts/music/tracks.ts': {
    summary: 'Ba bản nhạc nền viết bằng nốt: menu, trong màn và boss. Sửa xong thì chạy npm run music.',
    tweaks: ['Nhanh chậm, dài ngắn: bpm và bars trong MUSIC_TRACKS. Đổi thì sửa cả seconds trong music.ts.', 'Giai điệu: MENU_ASK, MENU_REPLY, STAGE_THEME, STAGE_RISE, BOSS_THEME.', 'Nhịp trống: WAR_BEAT, BOSS_BEAT.'],
    related: ['scripts/music/synth.ts', 'src/data/music.ts'],
  },
  'scripts/music/synth.ts': {
    summary: 'Các nhạc cụ tổng hợp: đàn tranh, sáo trúc, kèn đồng, dàn dây, hợp xướng, trống trận, chũm choẹ.',
    related: ['scripts/music/tracks.ts', 'scripts/music/render.ts'],
  },
  'scripts/music/render.ts': {
    summary: 'Chạy trong trình duyệt để tính bản nhạc theo từng đoạn, trộn, chỉnh độ to và nén thành AAC.',
    related: ['scripts/render-music.mjs', 'scripts/music/synth.ts'],
  },
  'scripts/check-icons.mjs': {
    summary: 'Lệnh npm run check:icons: so kỹ năng, chiêu, thẻ và vật phẩm với ảnh trong public/assets/icons/, ghi bảng docs/icons.md và báo cái còn thiếu.',
    tweaks: ['Thêm loại nội dung có icon: GROUPS.', 'Ảnh vẽ sẵn chưa dùng: STORED.'],
    related: ['src/data/icons.ts'],
  },
  'scripts/check-dev-docs.mjs': {
    summary: 'Lệnh npm run check:docs: báo lỗi nếu tài liệu trang dev không khớp với code, hoặc version trong package.json không khớp mục đầu của CHANGELOG.md.',
    related: ['src/dev/check-docs.ts', 'src/dev/sources.ts'],
  },
};

---
name: add-game-content
description: Checklist từng bước để thêm nội dung game vào dự án - kỹ năng (skill), quái (enemy), boss, hoặc preset nhân vật/trang bị (equipment preset) - dưới dạng dữ liệu có kiểu trong src/data/, nối hình vẽ và chữ UI, rồi kiểm tra kiểu TypeScript. Dùng khi người dùng muốn thêm hoặc cân bằng lại kỹ năng, quái, boss, nhân vật, skin hay bộ trang bị.
---

# Thêm nội dung game

Nội dung là dữ liệu có kiểu trong `src/data/`. Engine đọc dữ liệu này và không bao giờ hard-code cân bằng game. Xem `CLAUDE.md` để biết quy tắc ngôn ngữ, kiến trúc và render.

## 1. Xác định cần thêm gì

| Nội dung | Nơi đặt | Đã có chưa? |
| --- | --- | --- |
| Preset trang bị hoặc nhân vật | `CHARACTER_PRESETS` trong `src/data/characterConfig.ts`, cùng hình vẽ | Có |
| Chỉ số vũ khí cầm tay và chiêu riêng của một preset | trường `weapon` của preset (`WeaponPreset`) | Có |
| Quái | `src/data/enemies.json`, cùng hình vẽ | Có |
| Đợt quái, độ khó | `WAVE_RULES`, `POWER_CURVE` trong `src/data/difficulty.ts` | Có, xem skill `balance-game` |
| Sân | `ARENAS` trong `src/data/arenas.ts`, hình dựng bằng Blender (mẫu gọn nhất: `scripts/blender/forest.py`) xuất vào `public/assets/arenas/<id>/` | Có |
| Màn | `STAGES` trong `src/data/stages.ts` (gồm sân, vùng trên bản đồ và danh sách quái), mở khi nào ở `STAGE_UNLOCKS` trong `unlocks.ts`, tên và câu dẫn trong `stages`, `stageTexts` của `locale.ts`. Vùng mới trên bản đồ: `REGIONS` trong `regions.ts` | Có |
| Boss | `src/data/enemies.json` và `BossId` trong `enemies.ts`, gắn vào màn ở `STAGES[id].boss` | Có |
| Kỹ năng thường | `src/data/skills.json` | Có |
| Kỹ năng đặc biệt (phím E, R) | `SPELLS` trong `src/data/spells.ts` | Có |
| Tu vi bị động | `PASSIVES` trong `src/data/upgrades.ts` | Có |
| Vật phẩm rơi | `ITEMS` trong `src/data/items.ts`, hình trong `ItemSystem.ts`. Tác dụng là trường `effect`; kiểu tác dụng mới cần một bộ xử lý trong `ItemEffects.ts` | Có |

Kiểm tra file trước, vì bảng này có thể đã cũ. Nếu engine chưa có hệ thống dùng nội dung đó (ví dụ chưa có bộ spawn quái), hãy báo cho người dùng: chỉ thêm dữ liệu thì nội dung chưa xuất hiện trong game. Không tự ý xây hệ thống còn thiếu, và tôn trọng mốc duyệt phase trong `CLAUDE.md`.

Nếu người dùng không cho chỉ số, chọn giá trị dựa theo các mục đã có và liệt kê chúng trong báo cáo.

## 2. Thêm dữ liệu

Quy tắc chung:

- [ ] Id viết lower camelCase (riêng `EnemyId` và `SkillId` dùng snake_case theo yêu cầu của người dùng, ví dụ `am_hon`) và thuộc một union các string literal. Hai kiểu này tự lấy từ key trong JSON.
- [ ] Bảng có kiểu `Readonly<Record<Id, Definition>>`, để mục bị thiếu hoặc sai tên không biên dịch được.
- [ ] Ghi rõ đơn vị trong comment tiếng Việt: giây, đơn vị world, radian, tỉ lệ 0..1. Màu là số `0xrrggbb`, trong JSON là chuỗi `"#rrggbb"`.
- [ ] JSON không có comment: ý nghĩa của trường ghi ở interface trong file `.ts` cùng tên. Trường mới thêm vào cả interface và khuôn (`SKILL`, `ENEMY`, `SPECIAL`).
- [ ] File dữ liệu không import Three.js, không chứa hàm hay tên hiển thị.
- [ ] Không dùng `any`, ép kiểu `as` hay `@ts-ignore` để nhét dữ liệu cho vừa. Hãy sửa kiểu.

### Preset trang bị hoặc nhân vật

- [ ] Thêm id vào `PresetId` trong `src/data/characterConfig.ts`.
- [ ] Thêm mục đầy đủ vào `CHARACTER_PRESETS`, gồm cả `weapon` và `weapon.slam`. `id` của mục phải trùng với key.
- [ ] Muốn nhân vật hiện ở màn hình bắt đầu thì thêm id vào `SELECTABLE_PRESETS`. Không thêm thì chỉ chọn được trong Debug.
- [ ] Thêm tên vào `presets` ở cả `vi` và `en` trong `src/data/locale.ts`.
- [ ] Thêm hình vẽ cho mọi `PartId` vào `ART` trong `src/engine/character/CharacterPartsFactory.ts`: quay mặt sang phải, chừa viền trống 1 px cho nét viền, pivot đặt ở khớp. Part không đổi có thể dùng lại hình của preset khác.
- [ ] Nhân vật dùng sprite sheet toàn thân: làm theo skill `add-sprite-character`. Vẫn cần mục trong `ART` làm hình dự phòng khi thiếu ảnh.
- [ ] Khai báo vòng sáng trong `PRESET_FOOT_RINGS`, xem mục "Vòng sáng dưới chân".

### Chỉ số vũ khí cầm tay

- [ ] `reach` đo từ tâm nhân vật. Chỉnh cho khớp với chiều dài vũ khí được vẽ.
- [ ] `halfArc` là nửa góc hình quạt quanh hướng chém, tính bằng radian; `Math.PI` là đánh trúng cả vòng quanh.
- [ ] Nếu vũ khí cần trường mới, thêm vào `WeaponPreset`, điền cho mọi preset và dùng nó trong engine.
- [ ] Mọi vũ khí dùng chung timing trong `ANIMATION_TIMING`. Nếu vũ khí này cần timing riêng, hỏi người dùng trước khi đổi giá trị chung.

### Quái hoặc boss

Boss thì làm thêm theo skill `boss-upgrade` (âm khí, đòn nhiều nhịp, tuyệt kỹ, hình Blender).

- [ ] **Hình đòn đánh của quái (bắt buộc, người dùng chốt ngày 2026-12-29).** Mỗi con có đạn hoặc hiệu ứng ra đòn riêng, hợp với hình con quái và hệ của nó, và vẽ đẹp (ví dụ: cầu lửa có đuôi lửa, giọt nước bắn toé, mũi tên gỗ, lá bùa xoay, tơ độc). Không dùng kiểu quăng một cục màu đỏ chung cho mọi con. Vùng cảnh báo trên sàn vẫn giữ quy ước màu cũ, quy tắc này nói về thứ bay ra và hiệu ứng lúc ra đòn, lúc trúng. Chưa có hình riêng thì con đó chưa xong.
- [ ] Mọi đòn trong `specials` có `windup` đủ để người chơi kịp phản ứng (boss: 1 giây). Kiểu đòn có sẵn (`pounce`, `slam`, `nova`, `bolt`, `barrage`) chỉ cần dữ liệu; kiểu mới thêm vào `EnemySpecial`, khuôn `SPECIAL` và một mục trong `BEHAVIORS` của `enemySpecials.ts`. Đòn phủ rộng thì bật `isExclusive`. Muốn nổi giận thì khai báo `phases`: mỗi phần tử chỉ cần `hpRatio` và đòn mới, còn lại lấy từ `PHASE_DEFAULTS`. Muốn có tuyệt kỹ tối thượng thì thêm `frenzy` vào một phần tử, và tên chiêu vào `bosses.<id>.ultimate` trong `locale.ts`.
- [ ] Quái thường: thêm một mục vào `enemies.json`, gồm `rank` và `spawn`, rồi thêm mã vào `enemies` của những màn có nó trong `STAGES`. Số con mỗi đợt, XP và độ khó theo màn tự tính. Con đánh từ xa thì thêm `keepDistance`. Thêm hình vào `ART` trong `src/engine/entities/enemyArt.ts` (một hàng frame, quay mặt sang phải, trục giữa là trục lật). `EnemyRenderer` tự tạo batch. Có ảnh vẽ 4x4 nền xanh lá thì chạy `npm run sprites:enemy` rồi khai báo trong `src/data/enemySprites.ts`; hình trong `ART` vẫn cần, làm dự phòng.
- [ ] Boss: thêm một mục vào `enemies.json` và id vào `BossId`, với `rank: 'boss'`, không có `spawn`, `knockbackResistance: 1`, `isSteadfast: true`, và hình trong `ART`. Thêm tên và câu cảnh báo vào `bosses` ở cả `vi` và `en`. `BossSystem` lấy boss từ pool chung và nhân `DifficultySystem.scaleFor('boss')`, không dùng `addTarget`.
- [ ] Tinh anh: mặc định mượn hình của con gốc. Muốn có hình riêng thì thêm mục vào `CHAMPION_ART` trong `enemyArt.ts` (hình pixel), hoặc vào `ENEMY_SPRITES` bằng mã của tinh anh (ảnh vẽ, `size` là cỡ trước khi nhân với `size` trong `champions.json`). `EnemyRenderer` và bảng Chọn Ải tự dùng.
- [ ] Ải có boss: làm phim giới thiệu có lồng tiếng theo skill `boss-cutscene`. Thiếu phim thì ải chưa xong.
- [ ] Boss: khai báo vòng sáng trong `BOSS_FOOT_RINGS`, xem mục "Vòng sáng dưới chân".
- [ ] Chạy máy chơi thử theo skill `balance-game`.

### Vòng sáng dưới chân

Bắt buộc với mọi nhân vật chơi được, boss và NPC. Quái thường và tinh anh không có. Dữ liệu ở `src/data/footRings.ts`, hình ở `src/engine/entities/FootRing.ts`.

- [ ] Thêm một mục vào `PRESET_FOOT_RINGS`, `BOSS_FOOT_RINGS` hoặc `NPC_FOOT_RINGS`. Thiếu thì `npx tsc --noEmit` báo lỗi. Người dùng không nói gì thêm thì dùng kiểu `plain`.
- [ ] `radius` vừa ôm hai bàn chân: người khoảng 0.6, boss khoảng 1.2-1.5. Không to bằng vùng cảnh báo của đòn đánh.
- [ ] `color` hợp với màu của con đó và khác màu nền sân. Không dùng đỏ hoặc cam đỏ, vì đó là màu vùng cảnh báo. Người chơi lấy màu từ `guardColor`.
- [ ] NPC mới: chỗ vẽ NPC tạo một `FootRing` từ `NPC_FOOT_RINGS` và gọi `update` mỗi frame, như `VillageScene`.
- [ ] Kiểu vòng mới (skin): thêm mã vào `FootRingStyleId`, một mục trong `FOOT_RING_STYLES` và cách vẽ trong `PAINTERS`. Vẽ bằng màu trắng, nét chính nằm ở `LINE_AT` để `radius` vẫn đúng.
- [ ] Mở game xem vòng ở sân sáng và sân tối: thấy rõ, không lẫn với vùng cảnh báo, mất đi khi boss chết, và không hiện trước khi boss chạm đất.

### Kỹ năng thường và tu vi

- [ ] Kỹ năng: thêm một mục vào `skills.json`. Khai báo cách mở trong `SKILL_UNLOCKS` của `src/data/unlocks.ts` (null là có sẵn). Tu vi: thêm id vào `PassiveId` và mục trong `PASSIVES`. Trình biên dịch chỉ ra các bảng còn thiếu: chữ trong `locale.ts` (`upgrades` và `ultimates`). Icon không được trình biên dịch kiểm tra: chép ảnh 256x256 `<mã>.webp` (và `<mã>_ultimate.webp`) vào `public/assets/icons/`. Chiêu đặc biệt, thẻ Cơ Duyên và vật phẩm mới cũng vậy. Chạy `npm run check:icons` để biết còn thiếu ảnh nào (bảng `docs/icons.md`); loại nội dung mới có icon thì thêm nhóm vào `scripts/check-icons.mjs`.
- [ ] Kỹ năng phải có `ultimate` gắn với một tu vi. Nhiều kỹ năng dùng chung một tu vi được (thẻ tu vi nhắc kỹ năng đang có, chưa có cái nào thì nhắc hết), nhưng hãy chia đều cho các tu vi. Chỉ số mới muốn hiện trên thẻ thì thêm vào `SkillStat`.
- [ ] Kỹ năng thuộc kiểu có sẵn (`type`: `projectile`, `orbit`, `pulse`, `lightning`, `boomerang`, `beam`, `fissure`, `meteor`, `seal`, `homing`) không cần sửa `src/engine/`. Kiểu mới cần khai báo trong `skills.ts` (interface và khuôn), một lớp con của `SkillBehavior` trong `systems/skills/` và một nhánh trong `createBehavior`; kiểu có hình riêng thì đưa hình vào `object` của lớp đó (hình phẳng trên sàn dùng `GroundDiscs`). Đừng tô kỹ năng của người chơi màu đỏ, vì đó là màu vùng báo đòn của quái.
- [ ] Thêm màu `[data-skill='...']` trong `global.css`. **Trình biên dịch không phát hiện nếu bạn quên bước này.**
- [ ] Tu vi chọn chỉ số bằng trường `stat`. Chỉ số mới thêm vào `src/data/stats.ts`.

### Kỹ năng đặc biệt (phím E, R)

- [ ] Thêm mã vào `SPELL_IDS` và một mục vào `SPELLS`. Kiểu có sẵn (`kind`: `cone`, `eruption`, `snare`, `drop`, `gather`) chạy ngay; muốn hình khác hoặc kiểu mới thì thêm lớp trong `systems/spells/` và một nhánh trong `createBehavior` của `SpellSystem.ts`.
- [ ] TypeScript chỉ ra các bảng còn thiếu: `SKILL_UNLOCKS`, `CAST_KINDS`, `specialInfo.ts`, tên và `specialTexts` ở cả `vi` và `en`, tiếng trong `AudioSFX`.
- [ ] **Trình biên dịch không phát hiện hai chỗ này:** hệ trong `ELEMENT_OF`, và màu `[data-action='...']` trong `global.css`.
- [ ] Thêm tình huống vào `TEST_SCENES` và một bài vào `scripts/playtest.mjs`.

## 3. Kiểm tra

- [ ] Tìm những nơi liệt kê id bằng tay: `grep -rn "hacBao" src`. Cập nhật từng chỗ cần có nội dung mới.
- [ ] `npx tsc --noEmit` đạt.
- [ ] `npm run build` đạt.
- [ ] Cập nhật trang dev theo skill `dev-docs-sync`; `npm run check:docs` đạt.
- [ ] Chứng minh kiểu dữ liệu bảo vệ được mục mới: tạm xoá một trường bắt buộc, xác nhận `npx tsc --noEmit` báo lỗi (với JSON là `npm run build`), rồi khôi phục và chạy lại.
- [ ] Nếu nội dung nhìn thấy được, chạy `npm run dev` và kiểm tra mọi trạng thái ở 0.1x trong inspector, quay mặt cả hai hướng. Kiểm tra bóng đổ theo đúng dáng và tên hiện đúng ở cả VI và EN.

## 4. Báo cáo

Báo cáo bằng tiếng Việt: các file đã đổi, chỉ số đã chọn và những gì chưa kiểm tra được. Không commit khi người dùng chưa yêu cầu.

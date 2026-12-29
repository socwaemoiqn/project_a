# project_a: sandbox nhân vật và chiến đấu 2.5D

React + TypeScript + Vite + Three.js. Đây là nền móng cho một game Survivors-like.

## Ngôn ngữ

- Trao đổi với người dùng bằng tiếng Việt.
- Viết tiếng Việt cho mọi tài liệu, JSDoc và comment trong code. Giữ nguyên tên API, thuật ngữ kỹ thuật và tên trạng thái bằng tiếng Anh.
- Tên biến, hàm, kiểu, file và thông báo lỗi dành cho lập trình viên viết bằng tiếng Anh.
- Chữ hiển thị trên UI nằm trong `src/data/locale.ts` (mặc định `vi`, đổi được sang `en`). Ngoại lệ: trang dev trong `src/dev/` chỉ có tiếng Việt và viết chữ tại chỗ.

## Cách gọi kỹ năng và vũ khí

Người dùng chốt ngày 2026-12-24. Dùng đúng các từ này trong code, UI và tài liệu.

| Từ | Nghĩa | Trong code |
| --- | --- | --- |
| Kỹ năng thường | Tự đánh, học và nâng khi lên cấp | `SkillId`, `SKILLS`, `skills.json` |
| Kỹ năng tối thượng | Bản cuối của một kỹ năng thường đã đạt cấp tối đa | trường `ultimate` |
| Kỹ năng đặc biệt, gọi tắt là chiêu | Bấm phím để tung: chiêu Q theo skin (Bất Khuất Quyền của Phàm Nhân, Hồn Phiên của Hắc Bào, Huyền Băng Kiếm của Bạch Bào), và hai chiêu mang theo (E, R) chọn từ Nhất Kiếm Trảm, Hoả Xà Thuật, Băng Trùy Thuật, Thanh Đằng Thuật, Trấn Sơn Ấn, Cửu U Trấn Hồn, Giáng Long Chưởng, Bát Hoang Lục Hợp (thưởng thử thách), Định Thân Thuật (đang cất đi), Hoán Vũ | `slam` (mọi chiêu Q), `sword`, `fireSnake`, `iceSpikes`, `vines`, `mountainSeal`, `soulSeal`, `dragon`, `bagua`, `freeze`, `rain` |
| Ải | Một màn chơi, chữ người chơi thấy. Không viết "map" trên UI | `StageId`, `STAGES` |
| Linh Thạch | Tiền, nhặt từ quái, dùng để tu luyện | `stones`, `STONES` |
| Linh Khí | Viên XP rơi từ quái | `XPOrb`, `PickupSystem` |
| Vũ khí | Thứ nhân vật cầm và trang bị (Phase 9B), không bao giờ chỉ kỹ năng | `WeaponPreset`, `weaponArm` |

## Quy tắc làm việc

- Không commit hoặc push khi người dùng chưa yêu cầu.
- **Chỉ đo cân bằng khi người dùng xác nhận.** Không tự chạy máy cân bằng (skill `balance-game`, `simulate.js`), kể cả chỉ để báo số hay đo mốc; cần thì hỏi trước và chờ đồng ý. Quy tắc này thắng các skill và file phase. Bài `npm run playtest` kiểm tra tính năng thì vẫn chạy như thường.
- Đã làm: nhân vật, animation, mười một chiêu và tên chiêu, chọn hai chiêu mang theo cho E và R, kho kỹ năng mở dần và bộ kỹ năng thường chọn trước màn (4 ô, mở tới 6 khi hạ Thạch Ma Vương và Thanh Mộc Giao Long), `TrainingDummy`, VFX, điều khiển cảm ứng, bầy quái và các đợt quái, linh lực và lướt né, kỹ năng thường và dạng tối thượng, Linh Khí và lên cấp, vật phẩm rơi, tạm dừng, boss Cửu U Yêu Vương, boss rồng Thanh Mộc Giao Long (sáu đòn, nổi giận từ nửa máu, miễn nhiễm lôi hệ), màn hình bắt đầu, thắng và thua, ô lưu, cài đặt, kỷ lục, bảng sát thương, nhạc nền, boss giai đoạn 2, Phản đạn, tinh anh và rương thưởng, Thẻ Nghịch Thiên và Thiên Phạt, bảng chỉ số (Tab), gom thẻ và phím F, mẹo chơi, ba ải của Chương 1 (Rừng gần thôn, Hậu sơn, Linh Mạch Cổ Đàm) và bản đồ chọn map, màn hình loading, cảnh boss xuất hiện, bản nhỏ của Chương 1 (thôn, thoại với cha, phim mở đầu có lồng tiếng), đại tu đồ hoạ (ánh sáng, hai mức đồ hoạ, chất liệu của các sân, nước, đèn lồng, thôn ban đêm, mũi tên chỉ đường), tương tác môi trường đợt 1 tới 3 (cỏ rạp, đồ vỡ được, vết cháy và vết nứt, lá bay, đom đóm tản ra, gà chó và khói bếp trong thôn), ngũ hành ba đợt (năm hệ, mỗi hệ một hiệu ứng, khắc chế, miễn nhiễm, độc lên người chơi, kết hợp hệ), đợt 1 của Phase 9A (Linh Thạch, tu luyện Ngưng Khí, phím C, truyền tống trận, nút Về thôn, Luyện tập chỉ để thử), bản thử trận Tâm ma (đang mượn sân Hậu sơn), ô kỹ năng thường thứ năm, Ngũ Hành Đại Trận và Ngũ Hành Quyền, đài bế quan và độ kiếp (đợt A của Phase 9A mục 4B), linh dược, túi đồ (phím B) và Thương Các (đợt B), đột phá Trúc Cơ (đợt C1 và C2: chí mạng, né tránh, khuếch đại và thu nhỏ sát thương cuối, hào quang theo phẩm), đợt 1 và 2 của Phase 6C (sự kiện giữa trận: linh thú ôm bảo vật, rương phong ấn, tế đàn; nhiệm vụ nhỏ hạ quái và giữ mình), đợt 1 các ải ngắn của Chương 1 (Đường núi trong đêm, Lối vào hậu sơn, Khe Linh Mạch), đợt 4 của Phase 6C (thử thách và thành tựu), hai đợt ải ngắn 5 phút của Chương 1 (Đường núi, Khảo hạch sơn môn, Ngoại môn dậy sóng với boss Triệu Khôi, Lối vào hậu sơn, Khe Linh Mạch). Chỉ bắt đầu phần tiếp theo khi người dùng yêu cầu.
- **Mỗi lần sửa code hoặc asset đều phải tăng version**, vì số này hiện trên HUD để người dùng biết đang chạy bản nào. Chạy `npm version patch --no-git-tag-version` khi sửa lỗi hoặc tinh chỉnh, `minor` khi thêm tính năng hoặc nhân vật, rồi thêm mục cùng số lên đầu `CHANGELOG.md` theo mẫu `## <version> - <ngày> <giờ> - <tiêu đề>` (giờ Việt Nam), mỗi gạch đầu dòng mở bằng một thẻ như `[Tính năng]` hoặc `[Sửa lỗi]` (danh sách ở `src/schema/changelog.ts`; `[Công cụ dev]` và `[Tài liệu]` không hiện cho người chơi). Mỗi yêu cầu tăng một lần, và nêu số version trong báo cáo.
- **Làm cho web trên máy tính trước.** Chưa thiết kế, tinh chỉnh hay kiểm tra riêng cho điện thoại (màn hình dọc, cảm ứng) cho tới khi người dùng yêu cầu; việc đó để tối ưu sau. Giữ nguyên phần mobile đã có, không xoá. Quy tắc này thắng các mục về điện thoại trong skill và trong file phase.
- **Phong cách UI phải đồng nhất trong cả game.** Trước khi thêm hoặc sửa bất kỳ phần UI nào, đọc skill `ui-style` và dùng lại màu, khung, nút ở đó. UI mới phải đạt "Chuẩn chuyên nghiệp" trong skill đó (người dùng yêu cầu ngày 2026-12-28), và tự chụp màn hình kiểm tra trước khi báo xong.
- **Lần đầu vào một ải có boss phải có cutscene kèm lồng tiếng giới thiệu kịch bản.** Làm ải hoặc boss thì đọc skill `boss-cutscene`; thiếu phim thì ải chưa xong.
- Hỏi trước khi xoá file không phải do bạn tạo.
- Kế hoạch các phase nằm ở `docs/plan/README.md`. Làm phase nào thì đọc file phase đó trước, và đánh dấu checklist khi xong.

## Lệnh

| Lệnh | Mục đích |
| --- | --- |
| `npm run dev` | Dev server |
| `npx tsc --noEmit` | Kiểm tra kiểu |
| `npm run build` | Kiểm tra kiểu và build production |
| `npm run check:docs` | Kiểm tra trang dev `#/dev` có khớp với code và version có khớp `CHANGELOG.md` không |
| `npm run check:icons` | Đánh dấu icon đã có và còn thiếu vào `docs/icons.md`. Chạy sau khi thêm kỹ năng, thẻ, vật phẩm hoặc ảnh icon mới |
| `npm run playtest` | Tự chơi thử các tình huống chính bằng Edge hoặc Chrome có sẵn, khoảng một phút. Thêm `-- <tên bài>` để chạy riêng |
| `npm run trace` | Chơi bốn trận có seed cố định và so vết với mốc trên máy. Trước khi refactor engine thì lưu mốc bằng `-- --save`, sửa xong chạy lại: phải trùng khớp, hoặc giải thích được vì sao lệch |
| `npm run music` | Tạo lại nhạc nền trong `public/assets/music/` sau khi sửa `scripts/music/` |
| `npm run sprites:enemy -- <ảnh>` | Xoá nền xanh lá của bảng 4x4 vẽ quái hoặc boss và xuất ra `public/assets/enemies/`. Ô nào là dáng nào khai báo ở `src/data/enemySprites.ts`. Cửu U Yêu Vương đã chuyển sang `sprites:poses`, đừng ghi đè bằng lệnh này |
| `npm run sprites:actions -- <thư mục nhân vật>` | Ghép ảnh chạy (`_chay.png`), ảnh đứng và chém (`_dung_chem.png`), ảnh đỡ, trúng đòn và tung chiêu (`_do_trung_chieu.png`) nền xanh lá trong `raw_sprites/` thành sprite sheet. Đủ ba ảnh thì thay hẳn sheet 4x4, thiếu thì nối vào dưới. Prompt là `create-run-8-frames.md`, `create-idle-slash.md`, `create-guard-hit-cast.md` trong `.prompt/`. Chạy lại `build_spritesheet.py` cho nhân vật đó thì phải chạy lại lệnh này với đúng số trong mục `actions` của `spritesheet.json` |
| `npm run sprites:poses -- <cha\|yeu_lang\|huyet_lang_vuong\|yeu_lang_vuong\|cuu_u_yeu_vuong>` | Ghép ảnh dáng 4x2 nền xanh lá trong `raw_sprites/` thành bảng dáng của NPC, quái hoặc boss, có sẵn nhịp thở. Con khác thì thêm một mục vào `RECIPES` trong script |
| `blender -b --factory-startup -P scripts/blender/props.py -- <thư mục>` | Dựng lại cột, tường, nhà cửa (`buildings.py`), trúc của sân thành `props.glb` và bóng bake sẵn `shadow.jpg`. Mặt sàn: `floor.py -- tile <thư mục> 1024 16`, trận đồ: `floor.py -- medallion <thư mục> 640 16`. Chép kết quả vào `public/assets/arenas/hau_son/`, không commit file `.blend` |
| `blender -b --factory-startup -P scripts/blender/forest.py -- props <thư mục>` | Dựng sân Rừng gần thôn, chép vào `public/assets/arenas/rung_thon/`. Mặt sàn: `tile <thư mục> 1024 16` và `medallion <thư mục> 640 16` thay cho `props <thư mục>` |
| `blender -b --factory-startup -P scripts/blender/spring.py -- props <thư mục>` | Dựng sân Linh Mạch Cổ Đàm, chép vào `public/assets/arenas/linh_mach/`. `tile` và `medallion` như rừng |
| `blender -b --factory-startup -P scripts/blender/village.py -- props <thư mục>` | Dựng thôn, chép vào `public/assets/arenas/thon_que/`. `tile` và `medallion` như rừng. Cây, đá dùng chung ở `nature.py` |
| `blender -b --factory-startup -P scripts/blender/gate.py -- <thư mục>` | Dựng sân Sơn môn Hằng Nhạc, chép vào `public/assets/arenas/son_mon/`. Mặt sàn: `floor.py -- --son-mon tile <thư mục> 1024 16` và `floor.py -- --son-mon medallion <thư mục> 640 16` |
| `blender -b --factory-startup -P scripts/blender/soul_blast.py -- <thư mục>` | Dựng lại hai sprite sheet cú nổ Cửu U Trấn Hồn (hồn phun lên, sàn nứt), chép vào `public/assets/effects/soul_seal/` |
| `blender -b --factory-startup -P scripts/blender/five_blast.py -- <thư mục>` | Dựng lại sprite sheet cú nổ từng hệ của Ngũ Hành Đại Trận, chép vào `public/assets/effects/five_elements/` |
| `blender -b --factory-startup -P scripts/blender/soul_array.py -- <thư mục>` | Dựng lại trận đồ, vũng mực, hồn phan, xích, làn hồn và hồn cầu của Cửu U Trấn Hồn, chép vào cùng thư mục |
| `node scripts/build-story-art.mjs scene\|portrait\|figure\|sheet …` | Xử lý ảnh phim và chân dung thành webp. `figure` tách nền hình đứng lớn cho bảng Nhân vật (trường `figure` của preset). `sheet` là cách ghép bảng dáng NPC cũ, người cha giờ dùng `sprites:poses` |
| `node scripts/build-ground-art.mjs <sân> tile\|medallion <ảnh>` | Đưa ảnh mặt đất vẽ tay vào `public/assets/arenas/<sân>/`: làm liền mép cho `tile.jpg`, hoà vành `medallion.jpg` vào cỏ. Làm `tile` trước |
| `node scripts/build-surface-art.mjs` | Tạo lại vân bề mặt `public/assets/surfaces.webp` sau khi sửa công thức trong script |
| `python scripts/voice/generate_film_voices.py <mã phim>` | Tạo lại giọng đọc phim từ `src/data/films.json` và ghi `seconds`. Cần gói `edge-tts` và mạng |
| `py build_spritesheet.py <ảnh>` | Xoá nền ảnh 4x4 và xuất ra `public/assets/characters/<tên ảnh>/` |

**Sau mỗi lần sửa code, bắt buộc chạy cả `npx tsc --noEmit` và `npm run build`. Cả hai phải không có lỗi thì mới được báo là xong.** Hai lệnh này không kiểm tra hình ảnh: khi sửa phần render, animation hoặc input, hãy chạy thêm dev server và xem kết quả. Nói rõ những gì chưa kiểm tra được.

## Kiến trúc: tách rời engine và UI

```
src/data/        Dữ liệu tinh chỉnh và chữ UI. Không có logic, không có Three.js. Số liệu kỹ năng thường và quái nằm trong JSON, file `.ts` cùng tên giữ kiểu và khuôn.
src/schema/      dataSchema: bộ kiểm tra các file JSON trong src/data/. changelog: đọc CHANGELOG.md cho game và trang dev.
src/engine/      TypeScript + Three.js thuần. Không bao giờ import React hay src/components/.
  core/          EventBus, RunEvents (sự kiện nội bộ của ván), InputManager, AudioSFX, MusicPlayer, VoicePlayer (giọng nói), AssetRegistry, ObjectPool, SpatialHashGrid,
                 SaveStore (cài đặt, ô lưu, kỷ lục, Linh Thạch), deal (một lần giao dịch), bagua (hoạ tiết Bát Quái), LoadTracker (tiến độ tải ảnh chung)
  character/     CharacterPartsFactory, ModularCharacterRig, SpriteSheetRig, CharacterAnimator,
                 CharacterController
  entities/      Enemy (trạng thái một con quái), EnemyRenderer (vẽ cả bầy), EnemyHealthBars (thanh máu trên đầu quái), enemyArt, enemyPose (chọn dáng trong ảnh vẽ), Afflictions (hiệu ứng đang dính trên một con), AfflictionMarks (biểu tượng của chúng), AfflictionBodies (băng, độc, vết nứt giáp trên thân), FootRing (vòng sáng dưới chân), enemyPortraits (hình nhỏ cho bảng chọn map), dragonArt,
                 Projectile (phi kiếm), XPOrb (Linh Khí), SpriteBatch (vẽ hai loại này), PropRenderer, propArt và debrisArt (vật trên sân và mảnh vỡ), GroundMarks (vết cháy, vết nứt), Litter và leafArt (lá, cỏ vụn), ExplosionArt (quầng lửa), CritterRenderer và critterArt (gà, chó), GlowBatch (quầng sáng, vệt bay), SerpentFlight (đường bay và chỗ trúng đòn của boss rồng), SerpentOrb (Long Châu đánh vỡ được), SerpentScars (vệt sét đọng trên sàn), SerpentDragon (vẽ rồng), SpiritPearl (viên châu của Tư Đồ Nam), TreasureBeast và SealedRing (vật của sự kiện giữa trận), TeleportArray (truyền tống trận)
  systems/       SpawnSystem (đợt quái, di chuyển, tách bầy), CombatSystem (sát thương hai chiều),
                 DamageLedger (sát thương theo nguồn), EnemyAttackSystem (đòn riêng có cảnh báo), AttackSlot (một chỗ ra đòn), FrenzySystem (tuyệt kỹ tối thượng của boss), EnemyBulletSystem (đạn của quái),
                 BossSystem (cảnh báo, giáng lâm), BossBarrierSystem (rào trận pháp thu hẹp sân lúc đánh boss), DuelSystem (trận Tâm ma: gọi bóng đen, đếm đòn trúng), ChampionSystem (tinh anh theo lịch của màn), ChestSystem (rương trên sân), BoonSystem (thẻ Cơ Duyên), BoonAttacks (phần đánh của thẻ phẩm Linh và Tiên), SkyStrikes (thiên lôi có cảnh báo, dùng lại được), TribulationSystem (nhịp Thiên Phạt), EnemyAuraSystem (lửa quanh con đang nổi giận), OffscreenTracker (hướng quái ngoài khung hình),
                 EnvironmentSystem (lực lên cỏ và vật trên sân) và environmentReactions (từng phản ứng), HazardSystem (thùng dầu, nước dẫn điện, linh tuyền, cây đổ), CritterHerd (hành vi vật nuôi), SerpentBossSystem (đưa boss rồng vào trận), serpentSpecials (sáu đòn của rồng), DifficultySystem (độ khó và XP theo thời gian của màn), GameSystem (interface chung),
                 enemySpecials (từng kiểu đòn của quái), StatSheet (chỉ số gộp từ nhiều nguồn), Cultivation (luật tu luyện), ItemEffects (tác dụng vật phẩm),
                 EncounterSystem (sự kiện giữa trận),
                 SkillSystem (kỹ năng thường) và skills/ (từng kiểu kỹ năng), SkillCollection (kho kỹ năng và bộ mang theo), SkinSkillSystem (chiêu Q của Hắc Bào và Bạch Bào), SwordStrikeSystem (Nhất Kiếm Trảm), DragonSystem (Giáng Long Chưởng), BaguaSystem (Bát Hoang Lục Hợp), FreezeSystem (Định Thân Thuật), RainSystem (Hoán Vũ), SpellSystem (chiêu theo khung chung) và spells/ (từng kiểu chiêu, hình của chúng), HordeCondition (cả bầy chậm lại, nhận thêm sát thương), AfflictionSystem (đồng hồ hiệu ứng bất lợi của hệ), ElementReactions (hai hệ gặp nhau), PickupSystem (Linh Khí), ItemSystem (vật phẩm rơi), UpgradeSystem (XP, bốc thẻ)
  sandbox/       SandboxEngine (nơi lắp ráp và vòng lặp), RunFlow (luồng của ván), LoadingFlow (tải lúc mở game và vào map), StoryFlow (luật cốt truyện), VillageScene (người trong thôn), GoalArrow (mũi tên chỉ đường), BossIntro (cảnh boss xuất hiện), TestRoom (Phòng thử) và Trainer (chỉnh nhanh bản lưu tạm), cả hai chỉ có khi chạy trên máy, GraphicsPipeline (đường vẽ, quầng sáng, mức đồ hoạ), CameraRig (camera, sương, rung), SkyMood (trời tối đi vì mưa hoặc giông, nơi duy nhất chỉnh đèn giữa ván),
                 PlayerActions (hành động của người chơi thành đòn và phản hồi), runFeedback, ArenaBuilder (dựng và đổi sân, va chạm, sân dự phòng), arenaModel (hình sân từ Blender), surfaceMaterial (vân nổi, gió, mặt nước), InfluenceField (bản đồ lực làm cỏ rạp), ArenaAmbience (đèn lồng, đom đóm), TrainingDummy,
                 VFXManager, MiasmaBurst (yêu khí và trận triệu hồi của boss), SpriteEffects (hiệu ứng sprite sheet, đang thử), DamageNumbers
src/dev/         Trang dev #/dev (tra thông số, mô tả file, kế hoạch, nhật ký). Có cả trên host, nạp riêng khi mở; mã nguồn và `docs/` hiện ở đó là công khai. Riêng Phòng thử (`TestPanel`, `testScenes`) và Trainer (`TrainerPanel`, `trainerItems`) chỉ có khi chạy trên máy.
src/components/  UI React. Chỉ import từ engine những gì cần để mount và dùng bus.
```

- Không được dùng `@react-three/fiber`. Engine sở hữu vòng lặp `requestAnimationFrame` duy nhất, trong `SandboxEngine.tick`.
- `GameCanvas` khởi tạo engine trong `useEffect` trên ref của `<canvas>`. Mọi giao tiếp khác dùng `EventBus` có kiểu (`src/engine/core/EventBus.ts`).
  - Sự kiện `cmd:*` đi từ UI sang engine. Mọi sự kiện khác đi từ engine sang UI.
  - Muốn thêm thông điệp mới, khai báo trong interface `EngineEvents` trước. Dùng `on(..., { replay: true })` khi UI cần giá trị hiện tại sau khi remount.
  - Ngoại lệ duy nhất: điều khiển cảm ứng ghi trực tiếp vào `InputManager` (`press`, `setVirtualMove`, `setVirtualBlock`).
- Không bao giờ đưa dữ liệu theo từng frame vào React state. Giá trị rời rạc (trạng thái, HP, combo) chỉ phát khi thay đổi. Giá trị liên tục (tiến trình, telemetry) giới hạn ở 10-15 Hz và ghi vào DOM qua ref.
- Phụ thuộc trong module nhân vật đi một chiều: `CharacterController` điều khiển `CharacterAnimator` (trạng thái và tư thế, không có Three.js) và `ModularCharacterRig` (mesh, không có luật chơi). Bất kỳ `CharacterIntent` nào cũng điều khiển được controller: hiện tại là `InputManager` của người chơi, sau này là AI.
- Mỗi nhân vật chỉ có một cửa nhận sát thương: `CharacterController.receiveHit`. Những thứ người chơi đánh trúng được thì triển khai `CombatTarget`. Mục tiêu lẻ đăng ký qua `SandboxEngine.addTarget`; `TrainingDummy` là ví dụ mẫu, gồm cả cách báo trước đòn đánh bằng `Telegraph`.
- Quái trong bầy không đăng ký từng con: `Enemy` nằm trong `ObjectPool`, `SpawnSystem` dựng lại `SpatialHashGrid` mỗi frame và `CombatSystem` tìm mục tiêu qua lưới. Chỉ số trong lưới là chỉ số của `pool.active`, nên chỉ được `release` trong `SpawnSystem.update`, trước khi dựng lưới.
- **Đòn của quái nhỏ phải có hình và hiệu ứng riêng, hợp với con quái và hệ, và đẹp** (người dùng chốt ngày 2026-12-29). Không dùng kiểu quăng một cục màu đỏ. Chi tiết ở skill `add-game-content`.
- Đòn riêng của quái khai báo ở mảng `specials` trong `src/data/enemies.json` (nhiều đòn thì luân phiên) và chạy qua `EnemyAttackSystem`. Phần riêng của mỗi kiểu đòn (vùng cảnh báo, lúc tung đòn, dáng) nằm ở `enemySpecials.ts`; đòn phủ rộng thì khai báo `isExclusive` để không chồng lên nhau (đạn của `bolt` không tính là phủ rộng); quái đánh từ xa đặt `keepDistance`; khác biệt giữa boss và quái thường là dữ liệu (`isMajor`, `isSteadfast`, `sound`, `shake`), không hỏi `isBoss`. Mọi đòn của bầy lên người chơi đi qua `CombatSystem.hitPlayer`, nơi gọi `receiveHit` rồi xử lý đỡ đòn và thời gian nghỉ của bầy.
- Đòn mới của quái con nằm ở `upgrade` trong `enemies.json`, thay hẳn đòn cũ và chỉ bật ở ải có `hasUpgradedMoves` trong `STAGES`; tinh anh mượn con đó không được hưởng. `upgrade.share` là phần số con được đổi. Vũng độc ở `VenomPools`. Đòn có `art` thì vẽ hình riêng (`moveArt.ts`, `MoveEffects`).
- Độ khó chỉ có một nơi: đường cong trong `src/data/difficulty.ts`, áp dụng bởi `DifficultySystem`. Độ khó đi theo phần thời gian đã qua của màn (`PRESSURE`), không theo số đợt. Chỉ số trong `enemies.json` là chỉ số lúc mở màn; số con mỗi đợt, máu, sát thương và XP cần cho từng cấp đều tự tính từ `durationMinutes` và `maxLevel` trong `STAGES`. Muốn quái đông hay thưa hơn ở mọi màn thì chỉ sửa `WAVE_RULES.quantity`; boss và tinh anh mạnh hay yếu hơn thì sửa `RANK_BOOST`. Quái, boss hay màn mới phải đi qua đó, và kiểm tra bằng skill `balance-game`.
- Con thân dài đặt `isSerpent` trong `enemies.json`: `Enemy.serpent` là đường bay của nó, `position` chỉ là cái đầu. Tìm chỗ trúng, tầm và hướng ngắm phải đi qua `CombatSystem` (`findNearest`, `angleTo`, `isInLane`…), không đọc thẳng `target.position`, vì đầu có thể ở rất xa khúc thân đang trúng. Không hỏi mã của boss rồng ở đâu trong code.
- **Mọi nhân vật chơi được, boss và NPC đều phải có vòng sáng dưới chân.** Ai dùng vòng nào khai báo ở `src/data/footRings.ts` (thiếu thì TypeScript báo), mọi vòng vẽ bằng `FootRing`, không tự tạo vòng riêng. Boss không dùng màu đỏ hoặc cam đỏ, vì đó là màu vùng cảnh báo. Quái thường và tinh anh không có vòng. Các bước ở mục "Vòng sáng dưới chân" của skill `add-game-content`.
- Đòn không né được, chỉ đỡ hoàn hảo mới thoát thì đặt `IncomingHit.crush` (số giây choáng); cả luật nằm ở `CharacterController.crush`. Loại đòn này luôn báo bằng vòng vàng `VFXManager.guardCue`, không dùng màu đỏ, vì đỏ nghĩa là chạy ra khỏi chỗ đó. Người chơi đang choáng thì không con nào ra đòn mới.
- Người chơi chọn được kiểu vùng cảnh báo của boss (`Settings.bossWarning`: đầy đủ, tối giản, tắt). Chỉ vùng được `Telegraph.setBoss(true)` mới đổi theo; `AttackSlot` tự đặt. Vùng nào chạm vào là mất máu (không chỉ báo trước) thì gọi `setBoss(false)` để luôn hiện.
- Hệ sát thương ở `src/data/elements.ts` (nguồn nào thuộc hệ nào, vòng khắc chế, miễn nhiễm). Quái ghi hệ ở `elements` trong `enemies.json`; boss và tinh anh hệ Lôi, Quang, Ám tự miễn nhiễm hệ của mình (`isImmuneTo`). Khắc chế và miễn nhiễm chỉ tính ở `CombatSystem.hurt`, không nhân ở nơi khác; sát thương theo nhịp không nhân lại vì đòn gốc đã nhân.
- Hiệu ứng bất lợi: mỗi hệ một hiệu ứng, khai báo ở `AFFLICTIONS` trong `src/data/afflictions.ts`. `CombatSystem.hurt` tự gây ra theo `source`, kỹ năng không tự gọi. Đòn không được để lại hiệu ứng (vùng cháy trên sàn) đặt `noAffliction`; sát thương theo nhịp của hiệu ứng đặt `isLingering` để quái không khựng và không sinh hiệu ứng mới. Đóng băng của hệ Thủy (`Enemy.isIced`) khác Định Thân Thuật, và Định Thân Thuật giữ đè lên được. Hiệu ứng mới phải có hình trong `AFFLICTION_ICONS`: quái thường và tinh anh hiện trên đầu (`AfflictionMarks`), boss chỉ hiện ở khung thông tin (`BossAfflictions`), vì hình bám theo thân rồng luôn chậm một nhịp; người dùng không muốn lửa hay sao trùm lên thân, nên `AfflictionBodies` chỉ còn băng, độc, phá giáp. Kháng của từng hạng quái (`AFFLICTION_RESIST`) làm hiệu ứng ngắn đi (độc thì yếu đi), không bao giờ làm mất hẳn, để kỹ năng đánh thưa không bị thiệt. Hai hệ gặp nhau trên một con thì có phản ứng (`REACTIONS`, `ElementReactions`): sát thương của nó là `isFixed` và `isLingering`, nên không nổ dây chuyền. Kỹ năng có hệ hiện huy hiệu qua `ElementBadge`, câu mô tả lấy số từ `AFFLICTIONS`. Mọi thứ làm quái đau hơn cộng vào `CombatSystem.damageTakenBy` với trần chung `MAX_DAMAGE_TAKEN`. Độc lên người chơi (`PLAYER_POISON`, đòn đặt `poisons`) nằm ở `CharacterController`: không làm khựng, không giết chết, lướt là hết, theo hai chỉ số `resist` và `recovery`.
- Trainer: phím F8 ở menu và ở thôn, chỉ khi chạy trên máy. Lúc bật, các ô lưu nằm trong bản tạm (`SaveStore.openDraft`) nên bản lưu thật không bị ghi; tắt thì về menu và đọc lại bản thật từ đầu. Trạng thái mới không nằm trong ô lưu mà đổi được ở menu hoặc ở thôn thì đặt lại trong `RunFlow.reopenSlot`. Thứ gì cần chỉnh nhanh để thử (tiền, đồ, mở khoá) thì thêm một mục vào `TRAINER_ITEMS` (`src/dev/trainerItems.ts`), không làm công cụ riêng.
- Thẻ Cơ Duyên có trainer riêng trong trận (F8, `src/dev/TrainerBoons.tsx`, chỉ khi chạy trên máy) vì thẻ không nằm trong ô lưu; ván đã dùng thì không tính kỷ lục.
- Phòng thử: chạy `npm run dev` rồi mở `#thu/<mã>` là vào thẳng một tình huống, ví dụ `#thu/dong-bang`. Làm xong tính năng nào thử được trong trận thì thêm một tình huống vào `TEST_SCENES` (`src/dev/testScenes.ts`) và gửi link đó cho người dùng. Nó chỉ tạo khi `import.meta.env.DEV`, và không được ghi gì vào ô lưu (`RunFlow.isTesting`).
- Ải ngắn có `finale` thay cho `boss`: hết giờ `ChampionSystem` thả tinh anh cuối (`Enemy.isFinale`), hạ nó là thắng, không rương, không rào trận pháp, không linh dược, không cần phim. Code không hỏi mã ải mà hỏi `boss` hoặc `finale`. Lời của ải ở `STAGE_STORY` trong `story.ts`; thoại ngoài thôn hiện bằng `StoryDialogue`, câu trong trận đi qua `story:line`.
- Sân đổi giờ hoặc cách bày là một mục riêng trong `ARENAS` trải từ sân gốc (dùng chung `model`, cột và nhà), đêm cố định thì đặt `isAlwaysNight`. Đổi thứ tự mở ải thì thêm bước nâng cấp ô lưu ghi vào `openedStages`.
- Bậc độ khó của ải (Thường, Khó, Hiểm) ở `src/data/tiers.ts`. `DifficultySystem.setTier` nhân máu, sát thương và lịch tinh anh (`championsOf`), `RunFlow` nhân Linh Thạch và chọn bậc; không nhân ở nơi khác. Sao bậc Khó, Hiểm lưu ở `tierStars`; kỷ lục và thưởng thắng lần đầu chỉ ở Thường. Luyện tập, Phòng thử, Tâm ma luôn là Thường.
- Màn khai báo ở `STAGES` trong `src/data/stages.ts`. Hết `durationMinutes` thì `SpawnSystem` ngừng ra đợt và `BossSystem` gọi boss. Boss là một `Enemy` trong pool chung với `rank: 'boss'` và `isSteadfast`: không khựng khi trúng đòn, chỉ cú choáng của đỡ hoàn hảo và Định Thân Thuật mới ngắt được đòn, và lúc đang tung tuyệt kỹ thì Định Thân Thuật cũng không giữ được. Các giai đoạn sau khai báo ở mảng `phases` trong `enemies.json`, dùng được cho mọi quái; chỉ ghi chỗ khác `PHASE_DEFAULTS`. Tới ngưỡng thì máu dừng lại, `Enemy` gầm (`isRoaring`) rồi nối thêm đòn mới, và `CombatSystem` phát `enemy:phase`. Mọi đòn lúc đó là bản đã tăng tốc theo `tempo` và `flight`. Giai đoạn có `frenzy` mở đầu bằng tuyệt kỹ tối thượng: `FrenzySystem` cho đòn chồng lên nhau bằng các cái bóng (`Enemy.echo`), và trong lúc đó không thứ gì khác được phủ sàn.
- Sân khai báo ở `ARENAS` trong `src/data/arenas.ts`; mỗi màn trong `STAGES` trỏ tới một sân (`arena`) và liệt kê quái của mình (`enemies`). Vào màn đi qua `LoadingFlow.requestStart`: sân chưa sẵn sàng thì hiện loading (`load:change`, tiến độ thật), nạp và compile xong mới bắt đầu ván, và sân cũ được giải phóng hẳn. Tải hỏng thì không tự vào ván: người chơi chọn thử lại hoặc chơi với hình vẽ bằng code. Thứ gì đổi theo sân thì đặt trong `applyAtmosphere` hoặc `ArenaBuilder`, không giữ bản sao ở nơi khác.
- Thứ trên sân ảnh hưởng tới trận đánh nằm ở `HazardSystem`, số liệu ở `HAZARDS` và `PROPS`, sát thương dùng nguồn `environment` và tính theo phần máu tối đa (`isFixed`). Mọi nguồn hệ Lôi đều dẫn điện qua nước. Vật cản tạm đi qua `ArenaBuilder.addObstacle`, phải gọi hàm gỡ khi hết ván.
- Tương tác môi trường: mọi lực lên sân đi qua `EnvironmentSystem.impulse`, gọi sẵn trong `CombatSystem.strike`, `blast`, `pierce`. Vật khai báo ở `PROPS` bằng các phản ứng ghép lại (`onTouch`, `onBreak`), đặt ở `props` của sân trong `ARENAS`; code không hỏi vật là loại gì. Vật không phải `CombatTarget`, để kỹ năng tự nhắm không phí đòn. Chiêu để lại dấu trên sàn thì thêm vào `GROUND_MARKS`, `CombatSystem` tự gọi theo `source`; dấu luôn vẽ dưới vùng cảnh báo. Vật nuôi khai báo ở `CRITTERS`, đặt ở `critters` của sân; chỉ để ngắm, không phải `CombatTarget`. Hệ thống này dùng dãy ngẫu nhiên riêng, không gọi `Math.random` khi sân không có vật, và chạy cả trong thôn.
- Bảng Chọn Ải (`StageDialog`, `Dialog` với `isFull`) có hai tầng: toàn cảnh các chương (`WorldMap`) và đường đi qua các ải (`StageRoute`, chỗ đứng tự chia theo số ải). Xem ải nào cũng không đổi ải đang chọn, chỉ nút Vào Ải mới gửi `cmd:start`. Vùng và tranh nền ở `REGIONS` trong `src/data/regions.ts`, mỗi màn ghi `region`. Quái, phần thưởng hiện ở đó suy từ dữ liệu trong `stageInfo.ts`, độ khó chấm tay ở `difficulty` của `STAGES`, chỉ tên và mô tả viết trong `locale.ts`.
- Boss ra (`boss:appeared`) thì `BossIntro` chạy trước, `SandboxEngine.playIntro` thay cho `simulate`, nên cả trận đứng yên và không ai mất máu. Thứ gì cần cử động trong cảnh này thì thêm vào `playIntro`.
- Cốt truyện: `FlowPhase` `VILLAGE` là đi lại trong thôn, tick gọi `simulateVillage` nên không hệ thống nào của ván chạy, và `InputManager.setPeaceful` chỉ nhận di chuyển cùng lướt. `RunFlow.isStory` đánh dấu ván đi từ thôn. Thôn là một `Destination` đi qua `LoadingFlow` như mọi sân. Đoạn thoại nào chạy do `StoryFlow` quyết, lời thoại chỉ nằm ở `src/data/story.ts`, việc đã trải qua lưu bằng `StoryFlag` trong ô lưu. Thắng Rừng gần thôn rồi thì cổng thôn khoá hẳn (`StoryFlow.isGateClosed`, cánh cổng là mesh `gate` trong `props.glb`); từ đó đi các ải bằng truyền tống trận giữa thôn (`PORTAL`), tới gần bấm F thì mở bảng Chọn Ải.
- Bảng nhân vật (`CharacterDialog`, kín màn hình, tranh và đường leo núi ở `CHARACTER_SCREEN`) mở bằng phím C hoặc viên châu của Tư Đồ Nam và chỉ mở được ở thôn; trong trận chỉ có bảng chỉ số ở phím Tab. Hiệu ứng lên bậc đi từ `useBreakthrough` (ba mức, suy từ bậc mới), nhịp ở `BREAKTHROUGH`; nó không bao giờ được chặn nút Tu luyện. Tính năng mới của thôn có một người hoặc vật trong thôn mở nó, phím tắt là phụ.
- Thử thách khai báo ở `src/data/challenges.ts`, luật ở `systems/Challenges.ts`. Đạt rồi là mốc `challenge:<mã>`, nên chiêu thưởng mở qua `SKILL_UNLOCKS`; skin thưởng ghi vào `skins` của ô lưu. `RunFlow` xét lúc mở ô, cuối ván và sau đột phá. Trận dùng Debug hoặc Thiên Nghịch Châu không tính.
- Mọi việc thêm hoặc bớt Linh Thạch và đồ (linh dược, Trúc Cơ Đan) đi qua `SaveStore.transact`; luật nằm ở `settle` trong `deal.ts`. Tiền của ván cộng dồn trong `RunFlow` và ghi đúng một lần ở `finish`; bỏ ván giữa chừng hoặc ván có `markAssisted` thì không có. Tu luyện chỉ lưu số bậc, chỉ số là nguồn `cultivation` của `StatSheet`.
- Ải có `isPractice` trong `STAGES` (Luyện tập) không ghi gì vào bản lưu: không tiền, kỷ lục hay mốc. Ở đó dùng được mọi kỹ năng với bộ riêng không lưu lại, E và R mở theo `PRACTICE_SLOT_LEVELS`. Hỏi `isPractice`, không hỏi mã ải.
- Tâm ma tung lại chiêu của người chơi bằng đòn `mimic` (`mimicSpecials`, `MimicArts`), luật đi theo `kind` trong `SPELLS`. Chiêu mới cùng kiểu chỉ cần thêm hình ở `ART_OF`; kiểu mới thì viết thêm một nhánh, TypeScript báo thiếu.
- Trận Tâm ma không phải một ải: là `Destination` `tam_ma` và chế độ `RunFlow.isDuel` (không thẻ, XP, kỹ năng thường, kỷ lục), số liệu ở `tamMa.ts`, bóng đen là boss `tam_ma` trong `enemies.json`.
- Mọi đoạn phim chạy qua `FilmPlayer` (DOM), dữ liệu ở `films.json`, engine chỉ phát giọng theo `cmd:film`. Độ dài cảnh suy từ độ dài file tiếng, thiếu ảnh hoặc tiếng phim vẫn chạy. Vào ải luôn đi qua `StoryFlow.startStage`: ải có phim trong `STAGE_FILMS` mà ô lưu chưa xem thì chiếu trước (`film:change`, `cmd:film-end`).
- Lời boss giữa trận là `lines` của `bosses` trong `locale.ts`, hiện bằng `BattleLines` và không dừng trận; boss mới chỉ cần thêm lời. Tư Đồ Nam có chuyện mới thì phím F ở viên châu nghe ông nói trước, luật ở `StoryFlow.omen`.
- Giọng nói chỉ phát qua `AudioSFX.playVoice`: `story` (phim, thoại cha, boss) ngắt giọng khác và hạ nhạc còn `VOICE_MIX.music`, `shout` (hô chiêu) bị bỏ qua khi có giọng khác hoặc chưa đủ `cooldown`. Không bao giờ có hai giọng cùng lúc.
- Mép sân đọc từ `ArenaBuilder.halfSize`, không dùng `wallHalfSize` (cả sân tới tường): lúc đánh boss `BossBarrierSystem` thu nó còn `BOSS_BARRIER.halfSize`. Đồ rơi phải nhặt được cả khi rào đang dựng.
- Tinh anh (`champion` trong code, khác hạng `elite` của Thạch Ma) là quái có sẵn được ghép thêm số liệu từ `champions.json`; lịch ra ở `champions` trong `STAGES`. Nhận biết bằng `Enemy.championId`. Nó chết thì `ChestSystem` thả rương, không bao giờ được làm mất rương. Phần thưởng chốt trong `RunFlow` (`UpgradeSystem.grant`) trước khi bảng hiện, UI chỉ chạy hiệu ứng. Mỗi lúc chỉ một bảng: thẻ lên cấp trước, rồi tới rương.
- Thẻ Nghịch Thiên (`pact` trong code) khai báo ở `PACTS` trong `upgrades.ts`, là nguồn `pacts` của `StatSheet`. Số thẻ đã lấy cũng là bậc Thiên Phạt, nhịp ở `tribulation.ts`. Thẻ này không bao giờ ra từ rương và luôn đi kèm thẻ thường. Thiên lôi và đòn `isExclusive` của quái chờ nhau.
- Sự kiện giữa trận khai báo ở `src/data/encounters.ts`, chạy qua `EncounterSystem`: `kind` chọn cách chạy, mã trong `MISSION_IDS` là nhiệm vụ nhỏ. Mỗi suất trong lịch chỉ có `ENCOUNTER_PLAN.chance` khả năng xảy ra. Ván nào tự có sự kiện do `RunFlow.hasEncounters` quyết; bài playtest tắt bằng `engine.encounters.isEnabled`.
- Thẻ Cơ Duyên (`boon` trong code) khai báo ở `src/data/boons.ts`, chạy qua `BoonSystem`: mỗi `effect.kind` là một nhánh trong `apply`, code không hỏi mã thẻ. Luật riêng của người chơi đi qua `CharacterController.perks`, chỉ số đi qua nguồn `boons` của `StatSheet`. Quái bù theo điểm thẻ ở `DifficultySystem.setBoonPoints`, chốt từ đợt kế tiếp. Mỗi mốc trong `CO_DUYEN.at` chỉ có `CO_DUYEN.chance` khả năng gặp, xét một lần ở `BoonSystem.checkDue`. Bảng dừng game như bảng lên cấp (`cmd:boon`); thẻ lên cấp đang chờ mở ngay sau nó. Phòng thử chỉ mở khi tình huống đặt `hasBoon`; bài playtest tắt bằng `engine.boons.isEnabled`. Thẻ tự gây sát thương thì thêm mã vào `CARD_SOURCES` (skills.ts), hệ ghi ở `ELEMENT_OF`, và không được kích hoạt thẻ khác. Cặp mạnh và cặp bị cấm ở `BOON_PAIRS`, `BOON_BANS`; điểm của một bộ thẻ chỉ tính bằng `boonPointsOf`.
- Vòng chơi nằm ở `RunFlow.phase` (`MENU`, `PLAYING`, `VICTORY`, `GAME_OVER`), phát qua `flow:change`. `finish` chốt kết quả, rồi `BOSS_FLOW.ending` giây sau bảng tổng kết mới hiện.
- Hệ thống gameplay mới triển khai `GameSystem` và thêm vào danh sách `systems` của `SandboxEngine`, đúng thứ tự cần chạy. Vậy là đủ để được cập nhật, dừng khi tạm dừng và đặt lại đầu ván; `reset` phải xoá mọi trạng thái của ván.
- Việc nhiều nơi trong engine cùng quan tâm (quái chết, boss, nhặt đồ, lên cấp, kết thúc ván) đi qua `RunEvents`, không thêm callback mới vào `SandboxEngine`. `EventBus` chỉ dành cho ranh giới engine/UI. Object trong sự kiện nằm trong pool, nên chỉ đọc ngay lúc nhận.
- File JSON trong `src/data/` đi qua `loadData` lúc nạp; plugin `check-game-data` trong `vite.config.ts` chạy cùng phép kiểm tra đó khi build. Trường mới phải có trong cả interface lẫn khuôn (thiếu thì TypeScript báo). Đổi tên, xoá hoặc đổi nghĩa một trường thì tăng `version` ở cả hai nơi. Màu trong JSON viết `"#rrggbb"`.
- Kỹ năng thường khai báo trong `src/data/skills.json` và chạy qua `SkillSystem`. Trường `type` chọn lớp trong `systems/skills/`, mỗi kỹ năng một instance giữ trạng thái riêng, và lớp đó không được nhắc tới mã của một kỹ năng cụ thể. Chúng gây sát thương bằng `CombatSystem.hurt`, `blast` (nổ tròn) hoặc `pierce` (bay xuyên), cửa chung với đòn chém và chiêu (tham số `style` quyết định hiệu ứng), nên quái chết kiểu nào cũng rơi Linh Khí qua sự kiện `enemy:killed`. Không giữ kết quả tìm mục tiêu trong mảng dùng chung khi đang gây sát thương.
- Mọi lời gọi `CombatSystem.hurt` và mọi `Strike` phải khai báo `source`, để `DamageLedger` tính công đúng trong bảng tổng kết. Nguồn mới thì thêm vào `DamageSource`.
- Chỉ `SaveStore` được chạm vào `localStorage`. Dữ liệu lưu dùng mã ổn định; đổi mã hoặc cấu trúc thì thêm bước vào cuối `SLOT_MIGRATIONS` hoặc `SETTINGS_MIGRATIONS`. Không ghi theo từng frame.
- HUD trong trận có hai bản, chọn bằng media query trong `global.css`: máy có chuột dùng `BattleBar` và `StageBar`, cảm ứng dùng `ActionPad`, `VirtualJoystick`, `ProgressHUD` và số liệu trong `GameHUD`. Phím chiêu đổi ở `InputManager` thì sửa cả `listSlots` trong `BattleBar`.
- Lệnh Debug nào làm ván dễ đi phải gọi `RunFlow.markAssisted`, để ván đó không tính kỷ lục.
- Nhạc nền là file AAC tạo sẵn, không tổng hợp lúc chơi vì quá nặng. Engine chỉ gọi `AudioSFX.playMusic` và `setMusicDucked`.
- Từ `CARD_BATCH.fromLevel`, thẻ lên cấp được gom: đủ `size` thẻ bảng mới tự mở (`UpgradeSystem.isDue`). Phím F và ô thẻ trên HUD gửi `cmd:cards` để mở sớm; boss sắp ra thì `RunFlow` tự mở thẻ lẻ.
- Mẹo chơi (`GameTips`, nhịp ở `tips.ts`) chỉ là UI nghe sự kiện. Mô tả chiêu và kỹ năng ở HUD dùng chung `SkillInfo`, mặc định tắt (`Settings.isInfoEnabled`).
- Cỡ HUD (`Settings.hudScale`) áp dụng bằng `zoom: var(--hud-scale)` cho từng phần HUD trong `global.css`. Phần HUD mới cho máy có chuột thì thêm vào nhóm đó; đổi bề ngang `BattleBar` thì sửa `HUD_WIDTH`.
- Vào ván chưa có kỹ năng thường nào; chừng nào chưa có thì bảng thẻ chỉ ra kỹ năng (`UpgradeSystem.draw`). Số ô kỹ năng thường (mang vào và học trong ván) là `BASE_SKILL_SLOTS` cộng các mốc ở `SKILL_SLOT_UNLOCKS` (unlocks.ts), tính bằng `countSkillSlots`. Dạng tối thượng là cấp kế sau cấp cuối của `levels`, khai báo ở `ultimate`.
- Hai chiêu mang theo (`SpecialLoadout`) chọn ở menu, `RunFlow` giữ và lưu vào ô lưu khi vào ván, phát qua `loadout:change`. Phím E và R trỏ tới ô, ô trỏ tới chiêu; ô tự mở khi đạt cấp trong `SPECIAL_SLOT_LEVELS`, dù đặt chiêu nào. Chiêu mới thêm vào `SPECIAL_SKILL_IDS` (chỗ còn thiếu thì TypeScript báo). `UpgradeSystem.isUnlocked` giữ luật, `CharacterController` bỏ qua phím của chiêu còn khoá, HUD tự tính ô khoá từ cấp trong `progress:change`.
- Chiêu đặc biệt mới khai báo ở `SPELLS` trong `src/data/spells.ts` và chạy qua `SpellSystem`: `kind` chọn lớp trong `systems/spells/`, lớp đó không được nhắc tới mã của một chiêu cụ thể. Mã chiêu cũng là `CastKind` và `DamageSource`. Không làm thêm hệ thống riêng cho từng chiêu như năm chiêu cũ. Chiêu đánh vào một chỗ trên sàn đặt `aim: 'point'` và kế thừa `PointBehavior`: chỗ ngắm do `CharacterController.aimSpot` tính, dấu chỉ chỗ là `SpotMarker`, không dùng `Telegraph`. Giữ chân là `Enemy.root`, luật ở `ROOT` trong `afflictions.ts`, luôn có quãng nghỉ. Kéo quái là `Enemy.pull` (hạng bị kéo ở `PULL_RANKS`), không ghi thẳng `position`, để tường và cột vẫn cản. Màu của `ShaderMaterial` là màu tuyến tính, nên cam phải viết khoảng `vec3(0.8, 0.15, 0.0)`.
- Kho kỹ năng: `SKILL_UNLOCKS` trong `src/data/unlocks.ts` ghi kỹ năng nào mở ở mốc nào (`MILESTONES`), `RunFlow.reach` ghi nhận mốc, `SaveStore` chỉ lưu mốc và bộ đã chọn. `STAGE_UNLOCKS` cùng file ghi thứ tự mở màn; `SandboxEngine` bỏ qua `cmd:start` của màn còn khoá. Thứ gì mở theo tiến trình thì thêm loại mốc ở đây, không làm hệ thống mở khoá thứ hai. Kỹ năng gắn `HIDDEN` là đang cất đi: chỉ còn ở Luyện tập và Phòng thử, `fitLoadout` đổi ô đang mang nó; mở lại thì thay bằng một mốc. Thẻ lên cấp chỉ bốc kỹ năng mới trong `UpgradeSystem.bag` (tối đa `UpgradeSystem.slots` ô), và bộ không đổi giữa ván.
- Quái bị Định Thân Thuật giữ (`Enemy.isFrozen`) thì mọi đồng hồ của nó dừng theo, kể cả hồi đòn. Thứ làm cả bầy chậm lại hoặc đau hơn thì ghi vào `HordeCondition`. Sát thương tính theo phần trăm máu phải đặt `isFixed` để không bị nhân thêm.
- Hệ số chỉ số của người chơi nằm ở `StatSheet.values`, gộp từ nhiều nguồn có tên; tu vi là nguồn `passives`. Nguồn mới (trang bị, thẻ bùa, cảnh giới) gọi `StatSheet.set` (mỗi dòng ghi `from` để `StatsDialog` hiện được nguồn) rồi `CharacterController.refreshModifiers`, không sửa kỹ năng, chiêu hay preset.
- Trạng thái LEVEL_UP: `SandboxEngine` ngừng gọi `simulate` cho tới khi nhận `cmd:upgrade` hoặc `cmd:skip`. Mở rương (`cmd:chest-close`), tạm dừng (`cmd:pause`) và bảng tổng kết cũng theo cách này (`RunFlow.isFrozen`). Lúc đó sân không được vẽ lại, trừ khi camera còn trôi; đổi thứ gì nhìn thấy được từ ngoài `simulate` thì gọi `requestRender`. Mất WebGL context giữa ván thì tự tạm dừng.
- Quái không dùng rig nhiều part. `EnemyRenderer` vẽ mỗi loại (`EnemyLook`: mã quái, hoặc mã tinh anh có hình riêng) bằng một `InstancedMesh`, vẫn theo quy tắc billboard, `alphaTest` và `customDepthMaterial`. Con có mục trong `ENEMY_SPRITES` (`src/data/enemySprites.ts`) dùng ảnh vẽ nhiều dáng, thiếu ảnh thì về hình pixel của `enemyArt`.

### Trạng thái animation

Các chiêu dùng chung trạng thái CAST_SKILL, phân biệt bằng `CastKind`: `slam` là chiêu Q của skin (`SKIN_Q` trong `skinSkills.ts`: Bất Khuất Quyền, Hồn Phiên, Huyền Băng Kiếm; đều mạnh dần khi mất máu, số ở `unyieldingFist.ts`; hai chiêu sau chạy ở `SkinSkillSystem`), `sword` là Nhất Kiếm Trảm, `palm` là Giáng Long Chưởng, `bagua` là Bát Hoang Lục Hợp, `freeze` là Định Thân Thuật, `rain` là Hoán Vũ, còn chiêu trong `SPELLS` dùng luôn mã của nó (`fireSnake`, `iceSpikes`, `vines`, `mountainSeal`, `soulSeal`). Mỗi chiêu có hồi chiêu riêng. Chiêu mới phải phát `skill:title` để hiện tên.

`bagua` giữ thế vận chiêu trong lúc `BaguaSystem` dời nhân vật bằng `blinkTo`, cho tới khi hệ thống gọi `finishBagua`. Trong lúc đó nhân vật bất tử và camera đứng yên ở tâm trận.

Lướt né không phải một trạng thái: `CharacterController` tự dời nhân vật, còn animator chạy MOVE. Lướt dùng chung linh lực với trận hộ thân nhưng không bao giờ làm vỡ trận.

Hướng của đòn chém, Nhất Kiếm Trảm, Hoả Xà Thuật và Giáng Long Chưởng lấy từ `CharacterController.resolveAim`: con trỏ chuột nếu lần nhấn đó có ngắm (`InputManager.readAim`: chuột trái và các phím trong `AIMED_KEYS`), không thì hướng đang đi, rồi tới hướng mặt. Chiêu định hướng mới cũng đi qua đó.

Ưu tiên: `HIT > CAST_SKILL > BLOCK > ATTACK > MOVE > IDLE` (`STATE_PRIORITY`). Chỉ trạng thái có ưu tiên cao hơn hẳn mới được ngắt. Riêng các chiêu ở phím E và R không bị đòn đánh ngắt: trúng đòn vẫn mất máu nhưng không vào HIT, trừ khi cạn máu. `BLOCK_IMPACT` là sub-state của BLOCK, không phải một trạng thái riêng. Đòn đánh hoặc chiêu đã bị huỷ không được phát sự kiện trúng đòn hay tung chiêu.

## Quy tắc render 2.5D

- Nhân vật là một chồng mặt phẳng trong `THREE.Group`. Gốc nằm trên mặt sàn và cả hình được neo ở bàn chân.
- Geometry của mỗi part được dời để pivot nằm đúng gốc toạ độ cục bộ. Thân có pivot ở giữa cạnh đáy; các part khác có pivot ở khớp: mép trên áo choàng, hông, cổ, tay cầm vũ khí. Không đặt mặt phẳng ở tâm rồi bù bằng offset.
- Thứ tự lớp do offset `PART_Z` quyết định. Part mới phải có giá trị Z riêng. Không dùng `renderOrder` hay `depthTest: false` cho part nhân vật.
- Material nhân vật: `side: THREE.DoubleSide` (để hình nộm vẫn hiện khi lật bằng `scale.x` âm), `alphaTest: 0.5`, `transparent: false`. Độ trong suốt chỉ dành cho VFX và bóng tiếp xúc.
- Mỗi part có một `customDepthMaterial`: `MeshDepthMaterial` với `RGBADepthPacking`, cùng `map` và `alphaTest: 0.5`. Thiếu nó thì bóng đổ sai dáng hoặc thành hình chữ nhật. Khi đổi map, phải đổi ở cả hai material (`applyPartAsset` đã làm việc này).
- Preset có `spriteSheet` hiện một tấm phẳng duy nhất qua `SpriteSheetRig`; thiếu ảnh thì tự về búp bê giấy. Texture của nó đi qua `configureSheetTexture` (`LinearFilter`, không mipmap). Mỗi rig clone texture một lần, và `map` của material lẫn `customDepthMaterial` phải là cùng instance đó để bóng đổi theo frame.
- Chỗ nhân vật bị quái che thì hiện bóng (`createSilhouette`) nhờ stencil: material của quái ghi `ENEMY_STENCIL`, material của part ghi 0. Renderer phải bật `stencil: true`. Material mới của quái hoặc part phải giữ hai giá trị này.
- Texture pixel art đi qua `configurePixelTexture`: `NearestFilter` cho min và mag, không mipmap, sRGB.
- Nhân vật đổi hướng mặt tức thì bằng UV (`setCellUv`), không dùng `scale.x` âm và không lerp `scale.x` qua 0. Vị trí x và góc xoay của part nhân với hướng mặt. `Pose` luôn viết cho hướng quay phải. Riêng `TrainingDummy` vẫn lật tức thì bằng `scale.x` âm.
- Dùng `THREE.PCFShadowMap`. Bản Three.js đang cài (0.188) đã bỏ `PCFSoftShadowMap` và chuyển sang `PCFShadowMap` kèm cảnh báo.
- Không cấp phát bộ nhớ theo từng frame trong hot path. Dùng lại vector, và dùng các pool trong `VFXManager` cho hiệu ứng.

- Mọi lần vẽ đi qua `GraphicsPipeline.render`, không gọi thẳng `renderer.render`. Tone mapping chỉ dành cho hình của sân: `keepColors` tắt `toneMapped` cho mọi thứ khác ở tick đầu, nên material tạo sau đó mà không thuộc sân phải tự đặt `toneMapped: false`.
- Vân của sân: mô hình không có UV, loại vân của từng mặt ghi ở kênh alpha của màu đỉnh (`SURFACES` trong `common.py` và `surfaces.ts` phải cùng thứ tự, alpha 1 là không có vân). Đường đất nằm trong `path.jpg`, mặt nước là mesh tên `water`, đèn lồng là mốc `LIGHT_` trong `props.glb`. Cột đèn phải có trong `pillars`.
- Đèn thật tối đa bốn cái (`GRAPHICS[…].lamps`), `ArenaAmbience` dời chúng theo người chơi. Không bật tắt đèn giữa chừng, vì đổi số đèn làm mọi shader compile lại.
- Vật liệu của sân là `SurfaceMaterial` (kế thừa `MeshStandardMaterial`) có `envMap` riêng. Không đặt `scene.environment`, vì nó làm sáng cả nhân vật và quái. Vật phát sáng của sân nhân màu với `ENVIRONMENT.emitters` để vượt ngưỡng `BLOOM`.
- Hướng nắng ở `sun.from` của từng sân trong `ARENAS`, phải trùng `SUN` trong script Blender của sân đó, vì bóng của vật đứng yên đã tính sẵn.
- Ban đêm của sân là `night` trong `ARENAS`, áp dụng ở `SandboxEngine.applyAtmosphere` và `ArenaBuilder.setNight`; khi nào tối do `isNight` quyết (cài đặt `villageTime`, hoặc `NIGHT_FLAG` trong ô lưu). Chỉ đổi số và màu, không thêm bớt đèn. Hướng trăng luôn trùng hướng nắng.
- Thứ gì nặng thêm cho hình thì gắn với mức đồ hoạ trong `GRAPHICS` (`src/data/graphics.ts`).

## Vòng đời an toàn với StrictMode

Khi phát triển, React StrictMode mount, unmount rồi mount lại trên cùng một canvas. `SandboxEngine.dispose()` phải hoàn tác toàn bộ constructor và `start()`:

1. Huỷ animation frame. Gọi `start()` nhiều lần vẫn chỉ có một vòng lặp, và `activeLoops` không bao giờ vượt quá 1 (panel Debug có hiển thị).
2. Huỷ đăng ký khỏi bus, ngắt `ResizeObserver` và gỡ listener DOM. Đăng ký listener DOM kèm signal của `AbortController` để một lần `abort()` gỡ được hết.
3. Dispose nhân vật, mọi geometry, material (gồm cả `customDepthMaterial`) và texture của scene, đèn, `AssetRegistry` và renderer. Đóng `AudioContext`.
4. Chỉ gọi `forceContextLoss()` khi canvas đã rời khỏi document. StrictMode dùng lại canvas, nên mất context sẽ làm hỏng lần mount thứ hai.

Gọi `dispose()` hai lần phải an toàn. Bất cứ thứ gì mới có listener, timer, tài nguyên GPU hoặc audio node đều cần một `dispose()` được gọi từ đây. Compile shader ở tick đầu tiên, không phải trong constructor, để instance bị StrictMode bỏ đi không tốn việc GPU.

## Skill và MCP cài từ bên ngoài

Quy tắc trong file này luôn được ưu tiên hơn các skill bên ngoài. Chỉ cài một phần của mỗi bộ, những skill không hợp với game đã được bỏ. Giữ nguyên bản gốc tiếng Anh của các skill này để dễ cập nhật.

| Nguồn | Commit / phiên bản | Nơi cài |
| --- | --- | --- |
| [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills) | `208aaaf` | `.claude/skills/threejs-*` (17 skill, bỏ `threejs-react-three-fiber`) |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440` | `react-best-practices`, `web-design-guidelines` |
| [anthropics/skills](https://github.com/anthropics/skills) | `c82f95b` | `frontend-design`, `webapp-testing` |
| [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | `0.0.88` | `.mcp.json` (MCP server, không phải skill) |

### Skill viết riêng cho dự án

Các skill này viết bằng tiếng Việt, theo code của dự án. Khi đổi tên file hoặc đổi quy tắc mà skill nhắc tới, cập nhật skill cùng lúc.

| Skill | Dùng khi |
| --- | --- |
| `add-game-content` | Thêm kỹ năng, quái, boss hoặc preset trang bị |
| `add-sprite-character` | Có ảnh nhân vật 4x4 mới: xoá nền, tạo sprite sheet và gắn vào nhân vật |
| `boss-cutscene` | Thêm ải có boss, đổi boss của ải, hoặc làm phim giới thiệu có lồng tiếng của boss |
| `balance-game` | Chọn chỉ số cho nội dung mới, chỉnh độ khó và nhịp lên cấp bằng máy chơi thử |
| `engine-command` | Thêm nút, tuỳ chọn hoặc phím điều khiển engine |
| `ui-style` | Thêm hoặc sửa bất kỳ phần UI nào, để giao diện đồng nhất cả game |
| `stylized-map` | Làm đẹp hoặc đổi phong cách đồ hoạ của một sân |
| `ui-fonts` | Đổi font hoặc kiểu chữ, kể cả chữ vẽ trên canvas |
| `dev-docs-sync` | Thêm, đổi tên, xoá file hoặc hằng số tinh chỉnh; giữ trang `#/dev` khớp với code |
| `review-after-coding` | Sau mỗi lần sửa code trong `src/`, trước khi báo xong |

`engine-command` (từ `store-action`), `ui-fonts`, `dev-docs-sync` và `review-after-coding` được viết lại từ bộ skill của một game khác do người dùng cung cấp.

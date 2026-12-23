---
name: balance-game
description: Cân bằng độ khó bằng hệ thống chung (src/data/difficulty.ts, DifficultySystem) và máy chơi thử tự động 10 phút. Dùng sau khi thêm hoặc sửa quái, boss, màn, vũ khí, tu vi hay nhân vật, khi người dùng nói game quá dễ, quá khó, lên cấp quá nhanh hoặc chậm, và khi cần chọn chỉ số cho nội dung mới.
---

# Cân bằng game

Độ khó có một nơi quyết định: `src/data/difficulty.ts` giữ các đường cong, `src/engine/systems/DifficultySystem.ts` áp dụng chúng. Không viết công thức tăng theo đợt ở nơi khác, và không chỉnh riêng từng con quái cho từng đợt.

## Cái gì tự động

| Khai báo | Hệ thống tự tính |
| --- | --- |
| `maxHp`, `contactDamage` trong `ENEMIES` (chỉ số ở đợt 1) | Độ nguy hiểm (`threatOf`), XP rơi ra, số con mỗi đợt |
| `rank` | Máu và sát thương tăng nhanh hay chậm theo đợt |
| `spawn: { fromWave, share }` | Xuất hiện từ đợt nào, chiếm bao nhiêu ngân sách của đợt |
| Sát thương của đòn `special` | Nhân cùng hệ số với đòn chạm |
| `STAGES[id]` | Cả màn khó hơn (`power`) hoặc đông hơn (`budget`) |

Thêm một loại quái không làm cả đợt khó lên: ngân sách giữ nguyên và được chia lại.

## Thêm nội dung

- **Quái:** làm theo skill `add-game-content`, rồi chọn `rank` và `spawn`. `threatOf` chỉ nhìn máu và sát thương chạm; con nào nguy hiểm vì tốc độ hoặc đòn riêng thì giảm `share`.
- **Boss:** `rank: 'boss'`, bỏ trống `spawn` để không lẫn vào đợt. Chọn máu theo thời gian hạ mong muốn: lấy `dps` ở phút boss xuất hiện trong báo cáo của máy chơi thử, nhân với số giây (gợi ý 45 đến 60), nhân 0.5 vì `dps` đó tính trên cả bầy, rồi chia cho `scaleFor('boss').hp` của đợt đó. Boss không nằm trong bầy vẫn phải lấy hệ số từ `DifficultySystem.scaleFor('boss')`.
- **Màn:** thêm id vào `StageId` và mục trong `STAGES`. `SandboxEngine` hiện luôn tạo `DifficultySystem('stage_1')`; khi có nhiều màn thì truyền id được chọn vào đó.
- **Vũ khí, tu vi, nhân vật:** không có đường cong riêng. Chạy máy chơi thử và so với mục tiêu.

## Chạy máy chơi thử

1. Dev server phải chạy ở `http://localhost:5173`. Nếu người dùng đã mở thì dùng luôn, không khởi động lại.
2. Gọi `browser_run_code_unsafe` của Playwright MCP với `filename: .claude/skills/balance-game/scripts/simulate.js`.
3. Kết quả có `isBalanced`, `misses` (chỉ số lệch mục tiêu) và diễn biến từng phút của ván đầu.

Mục tiêu nằm trong `TARGETS` đầu script. Máy không né và không đỡ, nên người chơi thật sẽ chết ít hơn. Kết quả có tính ngẫu nhiên: lệch dưới khoảng 15% là nhiễu, chạy lại trước khi sửa số. **Không nới mục tiêu cho vừa kết quả**; chỉ đổi khi người dùng muốn trải nghiệm khác.

## Lệch thì sửa ở đâu

| Triệu chứng | Sửa |
| --- | --- |
| `levelAt*` cao hoặc thấp | `XP_CURVE` trong `upgrades.ts` |
| `deathsBy3` cao | `WAVE_RULES.budget.linear`; giữ `POWER_CURVE.hp.linear` thấp để Âm Hồn còn chết trong một đòn ở vài đợt đầu |
| `deathsBy10` cao hoặc thấp | Phần `quadratic` của `POWER_CURVE.hp` và `WAVE_RULES.budget` |
| `đông nhất` chạm 220 quá lâu | Giảm ngân sách và tăng máu, vì sân đã đầy |
| `maxedAt` quá sớm | `XP_CURVE.quadratic`, hoặc thêm cấp vũ khí |
| Chỉ một nhân vật lệch | Chỉ số của preset đó, không đụng đường cong |

Mỗi lần chỉ sửa một nhóm số rồi chạy lại. Sau cùng làm theo `dev-docs-sync` và `review-after-coding`. Trong báo cáo, nêu số trước và sau, và mục tiêu nào còn lệch.

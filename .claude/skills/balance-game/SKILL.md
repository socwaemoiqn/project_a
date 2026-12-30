---
name: balance-game
description: Cân bằng độ khó bằng hệ thống chung (src/data/difficulty.ts, DifficultySystem) và máy chơi thử tự động trọn màn. Dùng sau khi thêm hoặc sửa quái, boss, màn, kỹ năng, tu vi hay nhân vật, khi người dùng nói game quá dễ, quá khó, lên cấp quá nhanh hoặc chậm, và khi cần chọn chỉ số cho nội dung mới.
---

# Cân bằng game

**Chỉ đo cân bằng khi người dùng xác nhận.** Không tự chạy máy chơi thử đo cân bằng (`simulate.js`), kể cả chỉ để đo mốc; hỏi trước và chờ đồng ý.

Độ khó có một nơi quyết định: `src/data/difficulty.ts` giữ các đường cong, `src/engine/systems/DifficultySystem.ts` áp dụng chúng. Độ khó đi theo phần thời gian đã qua của màn, gọi là mức áp lực `n` (`PRESSURE`), không theo số đợt. Không viết công thức tăng độ khó ở nơi khác, và không chỉnh riêng từng con quái cho từng đợt.

## Cái gì tự động

| Khai báo | Hệ thống tự tính |
| --- | --- |
| `maxHp`, `contactDamage` trong `enemies.json` (chỉ số lúc mở màn) | Độ nguy hiểm (`threatOf`), XP rơi ra, số con mỗi đợt |
| `rank` | Máu và sát thương tăng nhanh hay chậm (`RANK_GROWTH`), và hệ số cố định cho máu, sát thương, tốc độ chạy (`RANK_BOOST`) |
| `spawn: { from, share }` | Xuất hiện từ mức áp lực nào (0 là mở màn, 21 là cuối màn 1), chiếm bao nhiêu ngân sách của đợt |
| Sát thương của các đòn trong `specials` | Nhân cùng hệ số với đòn chạm |
| `durationMinutes`, `maxLevel` trong `STAGES[id]` | Nhịp tăng độ khó, mức khó cuối màn, XP cần cho từng cấp |
| `power`, `budget`, `bossHp` trong `STAGES[id]` | Cả màn khó hơn (`power`), đông hơn (`budget`), hoặc chỉ boss trâu hơn (`bossHp`) |

Thêm một loại quái không làm cả đợt khó lên: ngân sách giữ nguyên và được chia lại.

## Thêm nội dung

- **Quái:** làm theo skill `add-game-content`, rồi chọn `rank` và `spawn`. `threatOf` chỉ nhìn máu và sát thương chạm; con nào nguy hiểm vì tốc độ hoặc đòn riêng thì giảm `share`.
- **Boss:** `rank: 'boss'`, bỏ trống `spawn` để không lẫn vào đợt. Chọn máu theo thời gian hạ mong muốn: lấy `dps` ở phút boss xuất hiện trong báo cáo của máy chơi thử, nhân với số giây (gợi ý 45 đến 60), nhân 0.5 vì `dps` đó tính trên cả bầy, rồi chia cho `scaleFor('boss').hp` ở phút đó. Máy chơi thử đánh luôn trận boss và báo `bossSeconds`; lệch thì chỉnh `maxHp` nếu mọi màn đều lệch, `bossHp` nếu chỉ một màn lệch.
- **Tinh anh:** thêm mục trong `champions.json` rồi đặt vào `champions` của màn. `maxHp` là máu lúc mở màn; `RANK_GROWTH.champion` lo phần tăng theo màn, nên một con dùng được ở mọi thời điểm. Báo cáo có `championSeconds`, thời gian sống của từng con: người chơi chạy và đánh nên mất khoảng 10 đến 25 giây.
- **Màn:** thêm id vào `StageId` và mục trong `STAGES`. Bảng chọn map tự có thẻ cho màn mới, theo `region` của nó. Đổi `STAGE_ID` ở đầu script máy chơi thử để chơi thử màn đó, hoặc đặt `STAGE` để thử trước khi thêm. Màn ngắn như `trial` có `levelAt10` chỉ vài giây nên không đáng tin. Đã thử 5 phút cấp 15 và 20 phút cấp 40: nhịp lên cấp khớp, màn 20 phút hơi dễ nên cần tăng `power` hoặc `budget`.
- **Kỹ năng, tu vi, nhân vật:** không có đường cong riêng. Chạy máy chơi thử và so với mục tiêu.

## Chạy máy chơi thử

1. Dev server phải chạy ở `http://localhost:5173`. Nếu người dùng đã mở thì dùng luôn, không khởi động lại.
2. Gọi `browser_run_code_unsafe` của Playwright MCP với `filename: .claude/skills/balance-game/scripts/simulate.js`.
3. Kết quả có `isBalanced`, `misses` (chỉ số lệch mục tiêu) và diễn biến từng phút của ván đầu.

Mục tiêu nằm trong `TARGETS` đầu script. Mốc thời gian là phần trăm độ dài màn, nên dùng chung cho mọi màn. Máy tạt qua nhặt Linh Khí, chỉ biết lướt khi boss lấy đà, chạy khỏi vòng Huyết Trận, nhặt rương, áp sát tinh anh, và không đỡ, nên người chơi thật sẽ chết ít hơn. Kết quả có tính ngẫu nhiên: lệch dưới khoảng 15% là nhiễu, chạy lại trước khi sửa số. **Không nới mục tiêu cho vừa kết quả**; chỉ đổi khi người dùng muốn trải nghiệm khác.

## Lệch thì sửa ở đâu

| Triệu chứng | Sửa |
| --- | --- |
| `levelAt*` cao hoặc thấp | `LEVEL_PACE`: `demand` cho cả màn, `exponent` cho đầu hay cuối màn |
| `deathsBy30` cao | `WAVE_RULES.budget.linear`; giữ `POWER_CURVE.hp.linear` thấp để Âm Hồn còn chết trong một đòn ở vài đợt đầu |
| `deathsBy100` cao hoặc thấp | Phần `quadratic` của `POWER_CURVE.hp` và `WAVE_RULES.budget` |
| `đông nhất` chạm `HORDE.maxAlive` (290) quá lâu | Giảm ngân sách và tăng máu, vì sân đã đầy |
| `maxedAt` quá sớm | Giảm `maxLevel`, hoặc thêm cấp kỹ năng |
| Chỉ một nhân vật lệch | Chỉ số của preset đó, không đụng đường cong |

Mỗi lần chỉ sửa một nhóm số rồi chạy lại. Sau cùng làm theo `dev-docs-sync` và `review-after-coding`. Trong báo cáo, nêu số trước và sau, và mục tiêu nào còn lệch.

## Phạm vi đo (người dùng chốt ngày 2026-12-30)

- Chỉ đo khi người dùng cho phép, gom thành đợt.
- Chỉ đo một mốc: ải bậc Thường ở một mức đồ. Mốc nâng cấp khác, bậc Khó, Hiểm và ải khó hơn thì tự đề xuất tương đối từ mốc đó và ghi rõ là chưa đo. Số chính xác cần người chơi thật.


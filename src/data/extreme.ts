/**
 * @file Số liệu Cực Cảnh: thanh sát ý nạp bằng gì, bật được bao lâu, mạnh thêm bao nhiêu, cú nổ lúc bật, và màu sét quanh
 * người. `ExtremeSystem` và `ExtremeAura` đọc. Chỉ có dữ liệu. Số chưa đo bằng máy chơi thử.
 */
import type { MilestoneId } from './unlocks';

export const EXTREME = {
  /** Hạ ải này rồi thì có thanh sát ý ở mọi ải, trừ Luyện tập và Tâm ma. */
  unlock: 'stage:thon_chay' as MilestoneId,
  /** Số lượt bật trong một trận, và số lượt cộng thêm (một lần) khi boss cuối ra. */
  uses: 1,
  bossUses: 2,
  /** Phần thanh nạp được khi hạ một con, theo hạng. */
  kill: { normal: 0.03, champion: 0.35 },
  perfectBlock: 0.5,
  /** Lướt xuyên qua một đòn, mỗi lần lướt tính một lần. */
  dodge: 0.2,
  /** Đang đánh trúng boss thì mỗi giây nạp chừng này, coi là còn đang đánh trong `bossHitMemory` giây sau đòn cuối. */
  bossPerSecond: 0.02,
  bossHitMemory: 1,
  /** Đang đánh bầy mà chừng này giây không hạ được con nào thì thanh bắt đầu tụt. Đánh boss và lúc thanh đã đầy thì không tụt. */
  decayAfter: 4,
  decayPerSecond: 0.06,
  duration: 10,
  /** Phần chạy, chém và hồi chiêu nhanh thêm. */
  haste: 0.5,
  /** Phần sát thương tăng thêm. */
  damage: 0.6,
  /** Boss khựng chừng này giây khi Cực Cảnh bật. Đang tung tuyệt kỹ thì chờ nó tung xong. */
  stagger: 3,
  /** Sát ý nổ quanh người lúc bật: xoá đạn, hất và choáng quái trong bán kính. `freeze` là số giây khựng hình. */
  burst: { radius: 7, knockback: 16, stun: 1.5, freeze: 0.3, shake: 0.7, color: 0xff2a3c },
  /**
   * Sét "Tử": tia đầu sau `first` giây, rồi cứ `every` giây một tia, tối đa `bolts` tia mỗi lần bật. Tia mới phóng quấn `turns` vòng quanh người trong `orbit` giây, lượn một vòng rộng cỡ
   * `reach` khắp sân trong `wander` giây, rồi mới đi lần lượt qua
   * tối đa `targets` quái con: bay `flight` giây tới con kế trong `range`, trúng là chết, đứng lại `pause` giây rồi mới bay tiếp.
   * `voice` là tiếng hô, mỗi lần bật hô một lần, cùng lúc chữ "Tử" hiện.
   */
  death: { first: 1, every: 3, bolts: 3, targets: 10, orbit: 0.6, turns: 2, wander: 1, reach: 7, flight: 0.12, pause: 0.16, range: 14, voice: 'assets/audio/cuc_canh/tu.mp3' },
} as const;

/** Hình một tia sét "Tử": số khúc, độ lệch, bề rộng lõi và viền, thời gian tan, độ cao trên sàn. */
export const DEATH_BOLT = { segments: 9, jitter: 0.35, width: 0.11, edge: 0.3, life: 0.28, height: 0.7 } as const;

/** Đuôi của tia lúc đang lượn: số điểm giữ lại, bề rộng lõi và viền ở đầu tia (đuôi thon dần về không). */
export const DEATH_TRAIL = { points: 30, width: 0.2, edge: 0.55 } as const;

/** Tia sét đỏ đen, cột sát khí và bóng mờ bám theo người lúc đang Cực Cảnh. */
export const EXTREME_AURA = {
  bolts: 11,
  segments: 6,
  /** Bán kính quanh trục người và chiều cao tia đạt tới. */
  radius: 0.85,
  height: 2.3,
  /** Độ lệch ngang của mỗi khúc. */
  jitter: 0.24,
  width: 0.07,
  /** Bề rộng lớp viền đen bọc ngoài lõi đỏ. */
  edge: 0.2,
  /** Số lần vẽ lại hình tia mỗi giây. */
  rate: 18,
  core: 0xff2a3c,
  shadow: 0x14000a,
  /** Cột sát khí sau lưng: rộng, cao, độ đậm. */
  glow: { width: 2.4, height: 3.2, opacity: 0.55 },
  /** Bóng mờ đỏ để lại khi di chuyển: số bóng, cách nhau bao lâu, tan trong bao lâu. */
  ghosts: { count: 6, every: 0.06, life: 0.36, opacity: 0.55 },
} as const;

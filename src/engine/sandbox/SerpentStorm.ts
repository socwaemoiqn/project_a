/**
 * @file Giông kéo tới cùng Thanh Mộc Giao Long: trời tối dần khi rồng có mặt, tối sầm thêm lúc rồng tung tuyệt kỹ, lâu lâu có chớp xa rọi sáng sân rồi tiếng sấm tới sau.
 * `SerpentBossSystem` cập nhật. Chỉ tính nhịp, còn đèn và màu trời do `SkyMood` chỉnh. Số liệu ở `SERPENT_STORM` trong serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_STORM } from '../../data/serpentDragon';
import type { SkyMood } from './SkyMood';

export interface SerpentStormContext {
  sky: SkyMood;
  /** Tiếng sấm của lần chớp vừa rồi đã vọng tới. */
  onThunder(): void;
}

/** Mỗi lần chớp nháy hai nhịp: lúc nào và sáng bao nhiêu. */
const PULSES = [[0, 0.65], [0.19, 1]] as const;
/** Chớp tắt nhanh hay chậm. */
const DECAY = 7;

export class SerpentStorm {
  private gloom = 0;
  private doom = 0;
  private untilFlash = 0;
  /** Đã bao lâu từ lần chớp gần nhất. */
  private sinceFlash = Infinity;
  private isThunderDue = false;

  constructor(private readonly context: SerpentStormContext) {
    this.untilFlash = SERPENT_STORM.flash.gap[0];
  }

  /** @param isDoomed rồng đang tung tuyệt kỹ */
  update(dt: number, isPresent: boolean, isDoomed: boolean): void {
    if (!isPresent && this.gloom === 0) return;
    const { fadeTime, doomTime, flash } = SERPENT_STORM;
    this.doom = THREE.MathUtils.clamp(this.doom + (isDoomed ? dt : -dt) / doomTime, 0, 1);
    this.gloom = THREE.MathUtils.clamp(this.gloom + (isPresent ? dt : -dt) / fadeTime, 0, 1);
    this.sinceFlash += dt;
    this.untilFlash -= dt;
    if (isPresent && this.untilFlash <= 0) {
      this.sinceFlash = 0;
      this.isThunderDue = true;
      this.untilFlash = flash.gap[0] + Math.random() * (flash.gap[1] - flash.gap[0]);
    }
    if (this.isThunderDue && this.sinceFlash >= flash.thunderDelay) {
      this.isThunderDue = false;
      this.context.onThunder();
    }
    this.apply();
  }

  /** Quang trời ngay. */
  reset(): void {
    this.gloom = this.doom = 0;
    this.sinceFlash = Infinity;
    this.untilFlash = SERPENT_STORM.flash.gap[0];
    this.isThunderDue = false;
    this.apply();
  }

  private apply(): void {
    let level = 0;
    for (const [at, strength] of PULSES) {
      const age = this.sinceFlash - at;
      if (age >= 0) level = Math.max(level, strength * Math.exp(-age * DECAY));
    }
    // Giông tan tới đâu thì chớp yếu đi tới đó, nên trời quang hẳn là không còn gì.
    this.context.sky.setStorm(THREE.MathUtils.smoothstep(this.gloom, 0, 1) * (1 + this.doom * SERPENT_STORM.doom), level < 0.01 ? 0 : level * this.gloom);
  }
}

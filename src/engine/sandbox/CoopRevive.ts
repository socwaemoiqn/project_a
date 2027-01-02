/**
 * @file Cứu bạn trong trận chung: người còn đứng ở cạnh người gục đủ lâu thì người đó đứng dậy. Thời gian tính trong nhịp
 * chung nên hai máy giống nhau; vòng tròn trên sàn chỉ để thấy còn bao lâu. `SandboxEngine.stepCoop` gọi; số ở coop.ts.
 */
import { COOP } from '../../data/coop';
import type { CharacterController } from '../character/CharacterController';
import type { Telegraph, VFXManager } from './VFXManager';

export class CoopRevive {
  private readonly times = [0, 0];
  private readonly rings: Telegraph[] = [];

  constructor(private readonly vfx: VFXManager) {}

  update(dt: number, party: readonly CharacterController[]): void {
    party.forEach((member, i) => {
      const ring = (this.rings[i] ??= this.vfx.createTelegraph(COOP.reviveColor, true));
      if (!member.isDead) {
        this.times[i] = 0;
        ring.hide();
        return;
      }
      const { x, z } = member.position;
      const isHelped = party.some((other) => !other.isDead && Math.hypot(other.position.x - x, other.position.z - z) <= COOP.reviveRadius);
      this.times[i] = isHelped ? this.times[i] + dt : 0;
      ring.showCircle(x, z, COOP.reviveRadius);
      ring.setProgress(this.times[i] / COOP.reviveSeconds);
      if (this.times[i] < COOP.reviveSeconds) return;
      this.times[i] = 0;
      ring.hide();
      member.revive(x, z, COOP.reviveHp, COOP.reviveGuard);
      member.rig.root.visible = true;
    });
  }

  /** Bắt đầu hoặc rời trận. */
  reset(): void {
    this.times.fill(0);
    for (const ring of this.rings) ring.hide();
  }
}

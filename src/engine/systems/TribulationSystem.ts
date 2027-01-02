/**
 * @file Thiên Phạt: cứ một lúc lại gọi một loạt thiên lôi xuống chỗ người chơi, dày dần theo số Thẻ Nghịch Thiên đã lấy.
 * Nhịp ở tribulation.ts, bậc lấy từ `UpgradeSystem`, sét do `SkyStrikes` đánh. Không ra cùng lúc với đòn phủ rộng của quái.
 */
import { TRIBULATION } from '../../data/tribulation';
import type { CharacterController } from '../character/CharacterController';
import { gameRandom } from '../core/gameRandom';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { SkyStrikes } from './SkyStrikes';

export interface TribulationContext {
  player: CharacterController;
  difficulty: DifficultySystem;
  strikes: SkyStrikes;
  /** Bậc Thiên Phạt hiện tại, 0 là chưa lấy thẻ nào. */
  rank(): number;
  /** Quái đang ra đòn phủ rộng, nên phải chờ để người chơi còn chỗ né. */
  isBlocked(): boolean;
  /** Một loạt vừa bắt đầu. */
  onWarning(): void;
}

export class TribulationSystem implements GameSystem {
  /** Thời gian đã qua từ loạt trước. */
  private waited = 0;
  /** Số tia còn phải gọi của loạt hiện tại, và thời gian tới tia kế. */
  private remaining = 0;
  private gap = 0;

  constructor(private readonly context: TribulationContext) {}

  reset(): void {
    this.waited = this.remaining = this.gap = 0;
    this.context.strikes.clear();
  }

  /** Bỏ loạt đang đánh, giữ nguyên nhịp. Dùng khi boss gầm, để người chơi không bị đẩy vào sét. */
  interrupt(): void {
    this.remaining = 0;
    this.context.strikes.clear();
  }

  update(dt: number, { billboard, canFight }: FrameContext): void {
    const { strikes, rank, isBlocked, onWarning } = this.context;
    strikes.update(dt, billboard, TRIBULATION.color);
    const current = rank();
    if (!canFight || current === 0) return;
    const { interval, count } = TRIBULATION.ranks[Math.min(current, TRIBULATION.ranks.length) - 1];
    if (this.remaining === 0) {
      this.waited += dt;
      if (this.waited < interval || isBlocked()) return;
      this.waited = this.gap = 0;
      this.remaining = count;
      onWarning();
      this.castNext(0);
      return;
    }
    this.gap += dt;
    if (this.gap >= TRIBULATION.gap) this.castNext(TRIBULATION.scatter);
  }

  private castNext(scatter: number): void {
    const { player: { position }, difficulty, strikes } = this.context;
    const angle = gameRandom() * Math.PI * 2;
    const offset = scatter * gameRandom();
    const { strike } = TRIBULATION;
    strikes.cast(
      position.x + Math.cos(angle) * offset, position.z + Math.sin(angle) * offset, strike, strike.damage * difficulty.stormDamage,
    );
    this.remaining--;
    this.gap = 0;
  }
}

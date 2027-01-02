/**
 * @file Đồng bộ trận chơi chung theo nhịp cố định: hai máy cùng tự tính trận, chỉ gửi nút bấm (`InputFrame`).
 * Một nhịp chỉ chạy khi đã có nút của cả hai người, nút bấm bây giờ có hiệu lực sau `COOP.inputDelay` nhịp.
 * Thỉnh thoảng hai máy đổi mã băm trạng thái để phát hiện lệch. `CoopFlow` tạo, `SandboxEngine` chạy từng nhịp.
 */
import { COOP } from '../../data/coop';
import { createRandom, useRandom } from '../core/gameRandom';
import { IDLE_FRAME, TickIntent, type InputFrame } from '../core/TickIntent';
import type { PeerMessage } from '../net/protocol';

export interface CoopMatchContext {
  send(message: PeerMessage): void;
  /** Đọc nút bấm của người chơi ở máy này. */
  sample(): InputFrame;
  /** Tính một nhịp, sau khi `intents` đã nhận nút của nhịp đó. */
  step(dt: number): void;
  /** Mã băm trạng thái trận, cộng thêm trạng thái của nguồn ngẫu nhiên. */
  hash(randomState: number): number;
  /** Hai máy đã tính ra hai trận khác nhau. */
  desync(): void;
}

export class CoopMatch {
  /** Nút của chủ phòng và khách, theo thứ tự chung của hai máy. */
  readonly intents: readonly [TickIntent, TickIntent] = [new TickIntent(), new TickIntent()];
  private readonly frames: readonly [Map<number, InputFrame>, Map<number, InputFrame>] = [new Map(), new Map()];
  /** Mã băm đang chờ đối chiếu, của máy này và máy kia. */
  private readonly hashes: readonly [Map<number, number>, Map<number, number>] = [new Map(), new Map()];
  private readonly random;
  private tick = 0;
  private sampled: number = COOP.inputDelay;
  private backlog = 0;
  /** Số giây đã đứng chờ nút của máy kia. */
  waiting = 0;
  private isAlone = false;

  constructor(
    /** 0 là chủ phòng, 1 là khách. */
    readonly side: 0 | 1,
    seed: number,
    private readonly context: CoopMatchContext,
  ) {
    this.random = createRandom(seed);
    for (let i = 0; i < COOP.inputDelay; i++) for (const frames of this.frames) frames.set(i, IDLE_FRAME);
  }

  /** Bạn chơi đã rời: từ đây chỉ còn nút của máy này, không chờ và không đối chiếu nữa. */
  abandon(): void {
    this.isAlone = true;
  }

  receive(message: PeerMessage): void {
    if (message.type === 'input') this.frames[1 - this.side].set(message.tick, message.frame);
    else if (message.type === 'check') this.compare(1, message.tick, message.hash);
  }

  /** Chạy những nhịp đã tới hạn và đã đủ nút của hai người. */
  advance(realDt: number): void {
    this.backlog = Math.min(this.backlog + realDt, COOP.maxBacklog);
    while (this.backlog >= COOP.step) {
      this.gather();
      if (this.isAlone && !this.frames[1 - this.side].has(this.tick)) this.frames[1 - this.side].set(this.tick, IDLE_FRAME);
      const host = this.frames[0].get(this.tick);
      const guest = this.frames[1].get(this.tick);
      if (!host || !guest) {
        this.waiting += realDt;
        return;
      }
      this.waiting = 0;
      this.backlog -= COOP.step;
      this.run(host, guest);
    }
  }

  private gather(): void {
    while (this.sampled <= this.tick + COOP.inputDelay) {
      const frame = this.context.sample();
      this.frames[this.side].set(this.sampled, frame);
      this.context.send({ type: 'input', tick: this.sampled, frame });
      this.sampled++;
    }
  }

  private run(host: InputFrame, guest: InputFrame): void {
    this.intents[0].apply(host);
    this.intents[1].apply(guest);
    this.frames[0].delete(this.tick);
    this.frames[1].delete(this.tick);
    useRandom(this.random);
    try {
      this.context.step(COOP.step);
    } finally {
      useRandom(null);
    }
    this.tick++;
    if (this.isAlone || this.tick % COOP.checkEvery !== 0) return;
    const hash = this.context.hash(this.random.state);
    this.context.send({ type: 'check', tick: this.tick, hash });
    this.compare(0, this.tick, hash);
  }

  private compare(from: 0 | 1, tick: number, hash: number): void {
    const other = this.hashes[1 - from].get(tick);
    if (other === undefined) {
      this.hashes[from].set(tick, hash);
      return;
    }
    this.hashes[1 - from].delete(tick);
    if (other !== hash) this.context.desync();
  }
}

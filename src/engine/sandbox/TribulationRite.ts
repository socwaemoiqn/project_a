/**
 * @file Cảnh độ kiếp ở đài bế quan: kiểm điều kiện, trời tối, sét đánh quanh người, rồi sang trận Tâm ma.
 * Đột phá Trúc Cơ chiếu lại cảnh này (`celebrate`) với sét màu theo phẩm, xong thì báo `breakthrough:done` chứ không vào trận.
 * `SandboxEngine` kéo camera lại gần trong lúc đó, gọi theo lệnh `cmd:tribulation` và gọi `update` mỗi bước ở thôn. Số liệu ở `TRIBULATION_RITE` trong src/data/story.ts, điều kiện ở src/data/tamMa.ts. Sét ở đây chỉ để ngắm, không gây sát thương.
 * Đừng nhầm với `TribulationSystem`, là Thiên Phạt trong trận.
 */
import type * as THREE from 'three';
import type { ChallengeId } from '../../data/challenges';
import { FOUNDATION, type FoundationGrade } from '../../data/foundation';
import { BREAKTHROUGH_SECONDS, TRIBULATION_RITE } from '../../data/story';
import { TRIBULATION_STEP } from '../../data/tamMa';
import type { CharacterController } from '../character/CharacterController';
import type { AudioSFX } from '../core/AudioSFX';
import type { EventBus } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';
import type { RunEvents } from '../core/RunEvents';
import type { SaveStore } from '../core/SaveStore';
import type { RunFlow } from './RunFlow';
import type { SkyMood } from './SkyMood';
import type { StoryFlow } from './StoryFlow';
import type { VFXManager } from './VFXManager';

export interface TribulationRiteContext {
  bus: EventBus;
  events: RunEvents;
  player: CharacterController;
  vfx: VFXManager;
  audio: AudioSFX;
  input: InputManager;
  saves: SaveStore;
  run: RunFlow;
  story: StoryFlow;
  sky: SkyMood;
  shake(amount: number): void;
  /** Sang trận Tâm ma, qua màn hình loading nếu cần. */
  travel(): void;
}

export class TribulationRite {
  /** Số giây đã chiếu, null là không chiếu. */
  private time: number | null = null;
  private nextBolt = 0;
  private flash = 0;
  private canSkip = false;
  /** Phẩm đang ăn mừng, null là đang độ kiếp. */
  private grade: FoundationGrade | null = null;
  /** Thử thách được trao đúng lần đột phá này. */
  private challenges: readonly ChallengeId[] = [];

  constructor(private readonly context: TribulationRiteContext) {
    // Rời thôn giữa chừng, ví dụ về menu từ bảng tạm dừng, thì bỏ cảnh.
    context.events.on('phase:changed', (phase) => {
      if (phase !== 'VILLAGE') this.stop();
    });
  }

  get isActive(): boolean {
    return this.time !== null;
  }

  start(): void {
    const { run, story, saves } = this.context;
    if (this.isActive || run.phase !== 'VILLAGE' || run.isPaused || story.isTalking) return;
    if ((saves.loadSlot(saves.activeSlot)?.cultivation ?? 0) < TRIBULATION_STEP) return;
    this.open(null, story.hasSeenTribulation);
  }

  /** Cảnh mừng đột phá. Đồ đã trừ và phẩm đã ghi từ trước, nên bỏ dở cũng không mất gì. */
  celebrate(grade: FoundationGrade, challenges: readonly ChallengeId[]): void {
    if (this.isActive) return;
    this.challenges = challenges;
    this.open(grade, true);
  }

  private open(grade: FoundationGrade | null, canSkip: boolean): void {
    const { story, input, bus } = this.context;
    this.grade = grade;
    this.time = 0;
    this.nextBolt = TRIBULATION_RITE.firstBolt;
    this.flash = 0;
    this.canSkip = canSkip;
    story.isHeld = true;
    input.setEnabled(false);
    bus.emit('tribulation:change', { canSkip, isBreakthrough: grade !== null });
  }

  skip(): void {
    if (this.canSkip) this.finish();
  }

  /** @param dt thời gian của game */
  update(dt: number, billboard: THREE.Quaternion): void {
    if (this.time === null) return;
    this.time += dt;
    const { darken } = TRIBULATION_RITE;
    const seconds = this.grade ? BREAKTHROUGH_SECONDS : TRIBULATION_RITE.seconds;
    this.flash = Math.max(0, this.flash - dt * 4);
    this.context.sky.setStorm(Math.min(1, this.time / darken), this.flash);
    if (this.time >= this.nextBolt) this.strike(billboard);
    if (this.time >= seconds) this.finish();
  }

  private strike(billboard: THREE.Quaternion): void {
    const { player: { position }, vfx, audio, shake } = this.context;
    const { seconds, firstBolt, gap, lastGap, near, far, radius } = TRIBULATION_RITE;
    const color = this.grade ? FOUNDATION[this.grade].color : TRIBULATION_RITE.color;
    const progress = Math.min(1, (this.nextBolt - firstBolt) / (seconds - firstBolt));
    this.nextBolt += gap + (lastGap - gap) * progress;
    const angle = Math.random() * Math.PI * 2;
    const reach = near + Math.random() * (far - near);
    vfx.lightningStrike(position.x + Math.cos(angle) * reach, position.z + Math.sin(angle) * reach, radius, billboard, color);
    audio.play('thunder');
    shake(0.2 + progress * 0.25);
    this.flash = 0.25;
  }

  private finish(): void {
    const { run, story, travel, input, bus } = this.context;
    const grade = this.grade;
    if (!this.stop()) return;
    if (grade) {
      input.setEnabled(true);
      bus.emit('breakthrough:done', { grade, challenges: this.challenges });
      return;
    }
    story.rememberTribulation();
    run.setTribulation(true);
    travel();
  }

  /** Trả trời và UI về bình thường. Trả về false nếu không có gì đang chiếu. */
  private stop(): boolean {
    if (this.time === null) return false;
    const { story, sky, bus } = this.context;
    this.time = null;
    story.isHeld = false;
    sky.setStorm(0, 0);
    bus.emit('tribulation:change', null);
    return true;
  }
}

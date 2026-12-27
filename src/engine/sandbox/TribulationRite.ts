/**
 * @file Cảnh độ kiếp ở đài bế quan: kiểm điều kiện, trời tối, sét đánh quanh người, rồi sang trận Tâm ma.
 * `SandboxEngine` kéo camera lại gần trong lúc đó, gọi theo lệnh `cmd:tribulation` và gọi `update` mỗi bước ở thôn. Số liệu ở `TRIBULATION_RITE` trong src/data/story.ts, điều kiện ở src/data/tamMa.ts. Sét ở đây chỉ để ngắm, không gây sát thương.
 * Đừng nhầm với `TribulationSystem`, là Thiên Phạt trong trận.
 */
import type * as THREE from 'three';
import { TRIBULATION_RITE } from '../../data/story';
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
    const { run, story, saves, input, bus } = this.context;
    if (this.isActive || run.phase !== 'VILLAGE' || run.isPaused || story.isTalking) return;
    if ((saves.loadSlot(saves.activeSlot)?.cultivation ?? 0) < TRIBULATION_STEP) return;
    this.time = 0;
    this.nextBolt = TRIBULATION_RITE.firstBolt;
    this.flash = 0;
    this.canSkip = story.hasSeenTribulation;
    story.isHeld = true;
    input.setEnabled(false);
    bus.emit('tribulation:change', { canSkip: this.canSkip });
  }

  skip(): void {
    if (this.canSkip) this.finish();
  }

  /** @param dt thời gian của game */
  update(dt: number, billboard: THREE.Quaternion): void {
    if (this.time === null) return;
    this.time += dt;
    const { seconds, darken } = TRIBULATION_RITE;
    this.flash = Math.max(0, this.flash - dt * 4);
    this.context.sky.setStorm(Math.min(1, this.time / darken), this.flash);
    if (this.time >= this.nextBolt) this.strike(billboard);
    if (this.time >= seconds) this.finish();
  }

  private strike(billboard: THREE.Quaternion): void {
    const { player: { position }, vfx, audio, shake } = this.context;
    const { seconds, firstBolt, gap, lastGap, near, far, radius, color } = TRIBULATION_RITE;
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
    const { run, story, travel } = this.context;
    if (!this.stop()) return;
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

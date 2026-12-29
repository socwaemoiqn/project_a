/**
 * @file Sự kiện giữa trận (kỳ ngộ): xếp lịch mỗi ván, cho Linh thú ôm bảo vật và Rương phong ấn xuất hiện, xét xong hay lỡ.
 * Số liệu ở src/data/encounters.ts. Phát `encounter:change` cho `EncounterBanner`; `SandboxEngine` đọc `status` theo nhịp telemetry.
 * Luyện tập, Tâm ma và Phòng thử không tự có sự kiện; Phòng thử gọi `force`. Boss tới thì sự kiện đang chạy tan đi.
 */
import * as THREE from 'three';
import { CO_DUYEN } from '../../data/boons';
import { ENCOUNTER_IDS, ENCOUNTER_PLAN, ENCOUNTERS, type EncounterId, type FleeEncounter, type HoldEncounter } from '../../data/encounters';
import type { CharacterController } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { RunEvents } from '../core/RunEvents';
import { SealedRing } from '../entities/SealedRing';
import { TreasureBeast } from '../entities/TreasureBeast';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface EncounterContext {
  bus: EventBus;
  events: RunEvents;
  player: CharacterController;
  arena: ArenaBuilder;
  vfx: VFXManager;
  difficulty: DifficultySystem;
  combat: CombatSystem;
  /** Ván này có tự ra sự kiện không. */
  isEligible(): boolean;
  dropChest(x: number, z: number): void;
  addStones(amount: number): void;
  stageMinutes(): number;
  playSound(name: 'warning' | 'gem' | 'cultivate'): void;
}

/** Cập nhật tại chỗ, `SandboxEngine` đọc theo nhịp telemetry. */
export interface EncounterStatus {
  /** Phần thời hạn còn lại, 0..1, và số giây tròn. */
  timeRatio: number;
  seconds: number;
  /** Linh thú: máu đã mất. Rương: phần đã giữ. 0..1. */
  progress: number;
}

/** Góc lệch thử thêm khi linh thú bị dồn vào tường, radian. */
const DODGE_ANGLES = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2] as const;
/** Bước dò phía trước để biết có đụng tường hoặc cột không. */
const PROBE = 1.2;
const BURST_COLOR = 0xffd257;

export class EncounterSystem implements GameSystem {
  readonly group = new THREE.Group();
  /** Bài chơi thử và máy so vết tắt đi, để không lẫn vào tình huống đang đo. */
  isEnabled = true;
  readonly status: EncounterStatus = { timeRatio: 1, seconds: 0, progress: 0 };

  private readonly beast = new TreasureBeast();
  private readonly ring = new SealedRing();
  private readonly probe = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();
  /** Các sự kiện còn chờ, theo thứ tự ra. Null là ván này chưa xếp lịch. */
  private plan: { at: number; id: EncounterId }[] | null = null;
  private active: EncounterId | null = null;
  private time = 0;
  private held = 0;
  private facing: 1 | -1 = 1;

  constructor(private readonly context: EncounterContext) {
    this.group.add(this.beast.group, this.ring.group);
    context.combat.addTarget(this.beast);
    // Trận boss là phần riêng: bỏ sự kiện đang chạy và mọi sự kiện còn chờ.
    context.events.on('boss:due', () => {
      this.plan = [];
      this.clear();
    });
  }

  /** Chỗ của sự kiện đang chạy, để vẽ mũi tên chỉ hướng. Null là không có. */
  get target(): THREE.Vector3 | null {
    if (!this.active) return null;
    return this.active === 'treasureBeast' ? this.beast.position : this.spot;
  }

  /** Phát lại sự kiện đang chạy, để UI vừa remount thấy được. */
  emitState(): void {
    this.context.bus.emit('encounter:change', this.active ? { id: this.active, state: 'active' } : null);
  }

  /** Cho ra ngay một sự kiện, dùng ở Phòng thử. */
  force(id: EncounterId): void {
    this.clear();
    this.begin(id);
  }

  reset(): void {
    this.plan = null;
    this.clear();
  }

  dispose(): void {
    this.beast.dispose();
  }

  update(dt: number, { isRunning, billboard }: FrameContext): void {
    if (!isRunning) return;
    if (!this.plan && this.isEnabled && this.context.isEligible()) this.plan = this.makePlan();
    const next = this.plan?.[0];
    if (!this.active && next && this.context.difficulty.progress >= next.at) {
      this.plan?.shift();
      this.begin(next.id);
    }
    if (!this.active) return;
    this.time += dt;
    const encounter = ENCOUNTERS[this.active];
    this.status.timeRatio = Math.max(0, 1 - this.time / encounter.seconds);
    this.status.seconds = Math.ceil(Math.max(0, encounter.seconds - this.time));
    if (encounter.kind === 'flee') this.updateBeast(dt, encounter, billboard);
    else this.updateRing(dt, encounter, billboard);
    if (this.active && this.time >= encounter.seconds) this.finish(false);
  }

  private begin(id: EncounterId): void {
    const { player, vfx, difficulty, bus, playSound } = this.context;
    const encounter = ENCOUNTERS[id];
    this.active = id;
    this.time = this.held = 0;
    this.status.timeRatio = 1;
    this.status.seconds = encounter.seconds;
    this.status.progress = 0;
    // Vòng giữ rộng thì đặt xa hơn, để rương không hiện ra ngay dưới chân người chơi. Trục z bị ép còn 0,7.
    if (encounter.kind === 'flee') this.pickSpot(player.position, encounter.radius, ENCOUNTER_PLAN.distance, ENCOUNTER_PLAN.distance * 0.6);
    else this.pickSpot(player.position, 1, Math.max(ENCOUNTER_PLAN.distance, encounter.radius / 0.7 + 0.5), encounter.radius + 0.3);
    if (encounter.kind === 'flee') {
      this.beast.spawn(this.spot.x, this.spot.z, encounter.hp * difficulty.scaleFor('elite').hp, encounter.radius);
      this.facing = this.spot.x >= player.position.x ? 1 : -1;
    } else {
      this.ring.show(this.spot.x, this.spot.z, encounter.radius);
    }
    vfx.sparkBurst(this.spot.x, 0.8, this.spot.z, 0, 24, BURST_COLOR);
    playSound('warning');
    bus.emit('encounter:change', { id, state: 'active' });
  }

  /** Một chỗ trống trên sân, cách người chơi chừng `distance`, ưu tiên còn xa ít nhất `atLeast` sau khi tường đẩy vào. */
  private pickSpot(from: THREE.Vector3, radius: number, distance: number, atLeast: number): void {
    const { arena } = this.context;
    for (let attempt = 0; attempt < 12; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      this.spot.set(from.x + Math.cos(angle) * distance, 0, from.z + Math.sin(angle) * distance * 0.7);
      arena.resolveCircle(this.spot, radius);
      if (this.spot.distanceTo(from) >= atLeast) return;
    }
  }

  private updateBeast(dt: number, { speed, radius, lingerDistance }: FleeEncounter, billboard: THREE.Quaternion): void {
    const { player: { position: from }, arena, vfx, dropChest } = this.context;
    const { beast, probe } = this;
    const { position } = beast;
    this.status.progress = 1 - beast.health;
    if (beast.isDead) {
      vfx.sparkBurst(position.x, 0.6, position.z, 0, 40, BURST_COLOR);
      dropChest(position.x, position.z);
      this.finish(true);
      return;
    }
    const away = Math.atan2(position.z - from.z, position.x - from.x);
    const pace = Math.hypot(position.x - from.x, position.z - from.z) > lingerDistance ? speed * 0.3 : speed;
    // Chạy ngược hướng người chơi; phía đó vướng tường hay cột thì thử lệch dần sang hai bên.
    let heading = away;
    for (const offset of DODGE_ANGLES) {
      const angle = away + offset;
      probe.set(position.x + Math.cos(angle) * PROBE, 0, position.z + Math.sin(angle) * PROBE);
      const x = probe.x;
      const z = probe.z;
      arena.resolveCircle(probe, radius);
      if (Math.abs(probe.x - x) < 0.05 && Math.abs(probe.z - z) < 0.05) {
        heading = angle;
        break;
      }
    }
    position.x += Math.cos(heading) * pace * dt;
    position.z += Math.sin(heading) * pace * dt;
    arena.resolveCircle(position, radius);
    if (Math.abs(Math.cos(heading)) > 0.25) this.facing = Math.cos(heading) > 0 ? 1 : -1;
    if (Math.random() < dt * 12) vfx.trail(position.x, 0.4 + Math.random() * 0.4, position.z, BURST_COLOR);
    beast.draw(dt, this.facing, billboard);
  }

  private updateRing(dt: number, { hold, radius, stonesPerMinute }: HoldEncounter, billboard: THREE.Quaternion): void {
    const { player: { position: player }, arena, vfx, addStones, stageMinutes } = this.context;
    // Rào trận pháp khép lại thì rương vào theo.
    arena.clampInside(this.spot, 1);
    this.ring.group.position.set(this.spot.x, 0, this.spot.z);
    const isInside = Math.hypot(player.x - this.spot.x, player.z - this.spot.z) <= radius;
    if (isInside) this.held += dt;
    const ratio = Math.min(1, this.held / hold);
    this.status.progress = ratio;
    this.ring.draw(dt, ratio, isInside, billboard);
    if (ratio < 1) return;
    const stones = Math.round(stonesPerMinute * stageMinutes());
    addStones(stones);
    vfx.sparkBurst(this.spot.x, 0.8, this.spot.z, 0, 40, BURST_COLOR);
    this.finish(true, stones);
  }

  private finish(isDone: boolean, stones?: number): void {
    const id = this.active;
    if (!id) return;
    const { bus, playSound, vfx } = this.context;
    const at = this.target;
    if (!isDone && at) vfx.mistRing(at.x, at.z, 0.8, 12);
    this.hide();
    if (isDone) playSound(stones ? 'cultivate' : 'gem');
    bus.emit('encounter:change', { id, state: isDone ? 'done' : 'failed', stones });
  }

  private clear(): void {
    this.context.bus.emit('encounter:change', null);
    this.hide();
  }

  private hide(): void {
    this.active = null;
    this.beast.hide();
    this.ring.hide();
  }

  /**
   * Mỗi sự kiện một lần, tránh mốc tinh anh và Cơ Duyên. Xếp từ sự kiện có `from` muộn nhất, sự kiện sau đó phải ra trước nó.
   * Mốc muộn nhất còn chừa đủ thời hạn trước boss. Không tìm được mốc thì bỏ sự kiện đó.
   */
  private makePlan(): { at: number; id: EncounterId }[] {
    const { from, to, apart, clearance } = ENCOUNTER_PLAN;
    const busy = [...this.context.difficulty.champions.map(({ at }) => at), ...CO_DUYEN.at];
    const stageSeconds = this.context.stageMinutes() * 60;
    const earliest = (id: EncounterId): number => ENCOUNTERS[id].from ?? from;
    const ids = [...ENCOUNTER_IDS].sort((a, b) => earliest(b) - earliest(a) || Math.random() - 0.5);
    const plan: { at: number; id: EncounterId }[] = [];
    for (const id of ids) {
      const low = earliest(id);
      const high = Math.min(to, 1 - ENCOUNTERS[id].seconds / stageSeconds, plan.length ? plan[0].at - apart : to);
      for (let attempt = 0; attempt < 200 && high >= low; attempt++) {
        const at = low + Math.random() * (high - low);
        if (busy.some((other) => Math.abs(other - at) < clearance)) continue;
        plan.unshift({ at, id });
        break;
      }
    }
    return plan;
  }
}

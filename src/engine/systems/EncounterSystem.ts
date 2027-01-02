/**
 * @file Sự kiện giữa trận và nhiệm vụ nhỏ: xếp lịch mỗi ván, chạy Linh thú, Rương phong ấn, Tế đàn, hạ quái và giữ mình, xét xong hay lỡ.
 * Số liệu ở src/data/encounters.ts. Phát `encounter:change` cho `EncounterBanner`; `SandboxEngine` đọc `status` theo nhịp telemetry và báo đòn trúng qua `countHit`.
 * Sức mạnh từ Tế đàn là nguồn `altar` của `StatSheet`, giữ tới hết ván.
 * Luyện tập, Tâm ma và Phòng thử không tự có; Phòng thử gọi `force`. Boss tới thì cái đang chạy tan đi.
 */
import * as THREE from 'three';
import { CO_DUYEN } from '../../data/boons';
import {
  ENCOUNTER_IDS, ENCOUNTER_PLAN, ENCOUNTERS, MISSION_IDS,
  type EncounterId, type FleeEncounter, type HoldEncounter, type OfferEncounter,
} from '../../data/encounters';
import type { CharacterController } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { Party } from '../core/Party';
import { gameRandom } from '../core/gameRandom';
import type { RunEvents } from '../core/RunEvents';
import { ALTAR_LOOK, CHEST_LOOK, SealedRing } from '../entities/SealedRing';
import { TreasureBeast } from '../entities/TreasureBeast';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { StatSheet } from './StatSheet';

export interface EncounterContext {
  bus: EventBus;
  events: RunEvents;
  /** Người chơi ở máy này. */
  player: CharacterController;
  /** Sự kiện là của chung: ai làm cũng tính. */
  party: Party;
  /** Chỉ số của bạn chơi, để Tế đàn đổi đúng người đứng trong vòng. */
  partnerStats: StatSheet;
  arena: ArenaBuilder;
  vfx: VFXManager;
  difficulty: DifficultySystem;
  combat: CombatSystem;
  stats: StatSheet;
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
  /** Linh thú: máu đã mất. Rương, tế đàn: phần đã giữ. Nhiệm vụ: phần đã đạt. 0..1. */
  progress: number;
  /** Số đếm cạnh tên, như "12/30". Rỗng là không hiện. */
  tally: string;
}

/** Góc lệch thử thêm khi linh thú bị dồn vào tường, radian. */
const DODGE_ANGLES = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2] as const;
/** Bước dò phía trước để biết có đụng tường hoặc cột không. */
const PROBE = 1.2;
const BURST_COLOR = 0xffd257;
/** Độ mịn của các mốc được xét khi xếp lịch, theo phần thời gian màn. */
const PLAN_STEP = 0.005;

export class EncounterSystem implements GameSystem {
  readonly group = new THREE.Group();
  /** Bài chơi thử và máy so vết tắt đi, để không lẫn vào tình huống đang đo. */
  isEnabled = true;
  readonly status: EncounterStatus = { timeRatio: 1, seconds: 0, progress: 0, tally: '' };

  private readonly beast = new TreasureBeast();
  private readonly ring = new SealedRing(CHEST_LOOK);
  private readonly altar = new SealedRing(ALTAR_LOOK);
  private kills = 0;
  /** Số con phải hạ của nhiệm vụ đang chạy. */
  private goal = 0;
  private hasAltar = false;
  /** Số giây liền đang ở ngoài vòng tế đàn. */
  private away = 0;
  private readonly probe = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();
  /** Các sự kiện còn chờ, theo thứ tự ra. Null là ván này chưa xếp lịch. */
  private plan: { at: number; id: EncounterId }[] | null = null;
  private active: EncounterId | null = null;
  private time = 0;
  private held = 0;
  private facing: 1 | -1 = 1;

  constructor(private readonly context: EncounterContext) {
    this.group.add(this.beast.group, this.ring.group, this.altar.group);
    context.combat.addTarget(this.beast);
    // Trận boss là phần riêng: bỏ sự kiện đang chạy và mọi sự kiện còn chờ.
    context.events.on('boss:due', () => {
      this.plan = [];
      this.clear();
    });
    context.events.on('enemy:killed', () => {
      if (this.active && ENCOUNTERS[this.active].kind === 'slay') this.kills++;
    });
  }

  /** Có sự kiện hoặc nhiệm vụ đang chạy. */
  get isActive(): boolean {
    return this.active !== null;
  }

  /** Người chơi vừa mất máu vì một đòn. */
  countHit(): void {
    if (this.active && ENCOUNTERS[this.active].kind === 'unscathed') this.finish(false);
  }

  /** Chỗ của sự kiện đang chạy, để vẽ mũi tên chỉ hướng. Null là không có chỗ nào để đi tới. */
  get target(): THREE.Vector3 | null {
    if (!this.active) return null;
    const { kind } = ENCOUNTERS[this.active];
    if (kind === 'flee') return this.beast.position;
    return kind === 'hold' || kind === 'offer' ? this.spot : null;
  }

  /** Phát lại sự kiện đang chạy, để UI vừa remount thấy được. */
  emitState(): void {
    this.context.bus.emit('encounter:change', this.active ? { id: this.active, state: 'active', goal: this.goal } : null);
    this.context.bus.emit('altar:change', { isTaken: this.hasAltar });
  }

  /** Cho ra ngay một sự kiện, dùng ở Phòng thử. */
  force(id: EncounterId): void {
    this.clear();
    this.begin(id);
  }

  reset(): void {
    this.plan = null;
    this.clear();
    // Sức mạnh đổi ở Tế đàn chỉ kéo dài tới hết ván.
    for (const stats of [this.context.stats, this.context.partnerStats]) stats.set('altar', []);
    for (const member of this.context.party.members) member.refreshModifiers();
    this.hasAltar = false;
    this.context.bus.emit('altar:change', { isTaken: false });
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
    const isOver = this.time >= encounter.seconds;
    switch (encounter.kind) {
      case 'flee':
        this.updateBeast(dt, encounter, billboard);
        break;
      case 'hold':
        this.updateRing(dt, encounter, billboard);
        break;
      case 'offer':
        this.updateAltar(dt, encounter, billboard);
        break;
      case 'slay':
        this.status.progress = Math.min(1, this.kills / this.goal);
        this.status.tally = `${Math.min(this.kills, this.goal)}/${this.goal}`;
        if (this.kills >= this.goal) this.reward(encounter.stonesPerMinute);
        break;
      case 'unscathed':
        this.status.progress = Math.min(1, this.time / encounter.seconds);
        if (isOver) this.reward(encounter.stonesPerMinute);
        break;
    }
    if (this.active && isOver) this.finish(false);
  }

  private begin(id: EncounterId): void {
    const { party, vfx, difficulty, bus, playSound } = this.context;
    // Chỗ xuất hiện tính theo người còn đứng đầu tiên, giống nhau ở hai máy.
    const player = party.members.find((member) => !member.isDead) ?? party.members[0];
    const encounter = ENCOUNTERS[id];
    this.active = id;
    this.time = this.held = this.kills = this.away = 0;
    this.status.timeRatio = 1;
    this.status.seconds = encounter.seconds;
    this.status.progress = 0;
    this.goal = encounter.kind !== 'slay' ? 0 : difficulty.progress >= 0.5 ? encounter.lateKills : encounter.kills;
    this.status.tally = encounter.kind === 'slay' ? `0/${this.goal}` : '';
    // Vòng giữ rộng thì đặt xa hơn, để vật không hiện ra ngay dưới chân người chơi. Trục z bị ép còn 0,7.
    if (encounter.kind === 'flee') {
      this.pickSpot(player.position, encounter.radius, ENCOUNTER_PLAN.distance, ENCOUNTER_PLAN.distance * 0.6);
      this.beast.spawn(this.spot.x, this.spot.z, encounter.hp * difficulty.scaleFor('elite').hp, encounter.radius);
      this.facing = this.spot.x >= player.position.x ? 1 : -1;
    } else if (encounter.kind === 'hold' || encounter.kind === 'offer') {
      this.pickSpot(player.position, 1, Math.max(ENCOUNTER_PLAN.distance, encounter.radius / 0.7 + 0.5), encounter.radius + 0.3);
      (encounter.kind === 'hold' ? this.ring : this.altar).show(this.spot.x, this.spot.z, encounter.radius);
    } else {
      // Nhiệm vụ không có chỗ trên sân, chỉ cần một chỗ cho tia lửa báo bắt đầu.
      this.spot.copy(player.position);
    }
    vfx.sparkBurst(this.spot.x, 0.8, this.spot.z, 0, 24, BURST_COLOR);
    playSound('warning');
    bus.emit('encounter:change', { id, state: 'active', goal: this.goal });
  }

  /** Một chỗ trống trên sân, cách người chơi chừng `distance`, ưu tiên còn xa ít nhất `atLeast` sau khi tường đẩy vào. */
  private pickSpot(from: THREE.Vector3, radius: number, distance: number, atLeast: number): void {
    const { arena } = this.context;
    for (let attempt = 0; attempt < 12; attempt++) {
      const angle = gameRandom() * Math.PI * 2;
      this.spot.set(from.x + Math.cos(angle) * distance, 0, from.z + Math.sin(angle) * distance * 0.7);
      arena.resolveCircle(this.spot, radius);
      if (this.spot.distanceTo(from) >= atLeast) return;
    }
  }

  private updateBeast(dt: number, { speed, radius, lingerDistance }: FleeEncounter, billboard: THREE.Quaternion): void {
    const { party, arena, vfx, dropChest } = this.context;
    const { beast, probe } = this;
    const { position } = beast;
    const from = party.nearest(position.x, position.z).position;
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
    const isInside = this.whoIsInside(radius) !== null;
    if (isInside) this.held += dt;
    const ratio = Math.min(1, this.held / hold);
    this.status.progress = ratio;
    this.ring.draw(dt, ratio, isInside, billboard);
    if (ratio < 1) return;
    this.context.vfx.sparkBurst(this.spot.x, 0.8, this.spot.z, 0, 40, BURST_COLOR);
    this.reward(stonesPerMinute);
  }

  private updateAltar(dt: number, { hold, grace, radius, hpCost, damageGain }: OfferEncounter, billboard: THREE.Quaternion): void {
    const { stats, partnerStats, player, vfx } = this.context;
    const who = this.whoIsInside(radius);
    const isInside = who !== null;
    this.away = isInside ? 0 : this.away + dt;
    if (isInside) this.held += dt;
    else if (this.away > grace) this.held = 0;
    const ratio = Math.min(1, this.held / hold);
    this.status.progress = ratio;
    this.altar.draw(dt, ratio, isInside, billboard);
    if (ratio < 1) return;
    // Đủ giờ mà vừa bước ra (còn trong `grace`) thì người đầu danh sách nhận.
    const taker = who ?? this.context.party.members[0];
    (taker === player ? stats : partnerStats).set('altar', [{ stat: 'damage', add: damageGain, from: 'altar' }, { stat: 'maxHp', multiply: 1 - hpCost, from: 'altar' }]);
    taker.refreshModifiers();
    if (taker === player) {
      this.hasAltar = true;
      this.context.bus.emit('altar:change', { isTaken: true });
    }
    vfx.sparkBurst(this.spot.x, 0.8, this.spot.z, 0, 40, ALTAR_LOOK.ring);
    this.finish(true);
  }

  /** Người còn đứng đầu tiên đang ở trong vòng. */
  private whoIsInside(radius: number): CharacterController | null {
    const { party, arena } = this.context;
    // Rào trận pháp khép lại thì vật vào theo.
    arena.clampInside(this.spot, 1);
    const view = this.active === 'altar' ? this.altar : this.ring;
    view.group.position.set(this.spot.x, 0, this.spot.z);
    for (const member of party.members) {
      if (party.isShared && member.isDead) continue;
      if (Math.hypot(member.position.x - this.spot.x, member.position.z - this.spot.z) <= radius) return member;
    }
    return null;
  }

  private reward(stonesPerMinute: number): void {
    const { addStones, stageMinutes } = this.context;
    const stones = Math.round(stonesPerMinute * stageMinutes());
    addStones(stones);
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
    this.altar.hide();
  }

  /**
   * Bốc sự kiện và nhiệm vụ của ván, rồi chọn mốc cho từng cái, từ cái có `from` muộn nhất: tránh tinh anh và Cơ Duyên, cách nhau ít nhất `apart`,
   * cái có `from` muộn hơn thì ra sau, mốc muộn nhất còn chừa đủ thời hạn trước boss. Không xếp nổi thì bớt một cái.
   */
  private makePlan(): { at: number; id: EncounterId }[] {
    const { from, to, apart, clearance, events, missions, chance } = ENCOUNTER_PLAN;
    const busy = [...this.context.difficulty.champions.map(({ at }) => at), ...CO_DUYEN.at];
    const stageSeconds = this.context.stageMinutes() * 60;
    const draw = (ids: readonly EncounterId[], count: number): EncounterId[] => {
      const pool = [...ids];
      const picked: EncounterId[] = [];
      while (picked.length < count && pool.length > 0) picked.push(...pool.splice(Math.floor(gameRandom() * pool.length), 1));
      return picked;
    };
    const earliest = (id: EncounterId): number => ENCOUNTERS[id].from ?? from;
    const ids = [...draw(ENCOUNTER_IDS.filter((id) => !MISSION_IDS.includes(id)), events), ...draw(MISSION_IDS, missions)].filter(() => gameRandom() < chance);
    // Khe trống giữa tinh anh và Cơ Duyên rất hẹp, nên chọn thẳng trong các mốc còn trống thay vì bốc mù rồi loại.
    const free: number[] = [];
    for (let step = 0; from + step * PLAN_STEP <= to; step++) {
      const at = from + step * PLAN_STEP;
      if (!busy.some((other) => Math.abs(other - at) < clearance)) free.push(at);
    }
    ids.sort((a, b) => earliest(b) - earliest(a) || gameRandom() - 0.5);
    for (; ids.length > 0; ids.pop()) {
      for (let attempt = 0; attempt < 50; attempt++) {
        const plan: { at: number; id: EncounterId }[] = [];
        for (const id of ids) {
          const low = earliest(id);
          const high = Math.min(to, 1 - ENCOUNTERS[id].seconds / stageSeconds);
          const options = free.filter((at) => at >= low && at <= high
            && plan.every((other) => Math.abs(other.at - at) >= apart && (earliest(other.id) <= low || at < other.at)));
          if (options.length === 0) break;
          plan.push({ id, at: options[Math.floor(gameRandom() * options.length)] });
        }
        if (plan.length === ids.length) return plan.sort((a, b) => a.at - b.at);
      }
    }
    return [];
  }
}

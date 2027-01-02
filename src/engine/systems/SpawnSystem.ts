/**
 * @file Sinh các đợt quái ngoài tầm nhìn, lái cả bầy về phía người chơi, tách các con chồng nhau và xử lý cột, tường.
 * Dựng lại `SpatialHashGrid` mỗi frame và là nơi duy nhất trả quái về pool. Số con và nhịp lấy từ `DifficultySystem`; hết giờ thì báo `boss:due`. `isHeld` chặn hẳn việc ra đợt, dùng cho trận đấu tay đôi.
 */
import { COOP } from '../../data/coop';
import { gameRandom } from '../core/gameRandom';
import * as THREE from 'three';
import { WAVE_RULES } from '../../data/difficulty';
import { ENEMIES, ENEMY_IDS, HORDE, MAX_ENEMY_RADIUS, type EnemyId } from '../../data/enemies';
import type { CharacterController } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import { fillRecord } from '../core/records';
import type { RunEvents } from '../core/RunEvents';
import type { SpatialHashGrid } from '../core/SpatialHashGrid';
import type { Enemy } from '../entities/Enemy';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { HordeCondition } from './HordeCondition';

export interface SpawnContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  grid: SpatialHashGrid;
  arena: ArenaBuilder;
  difficulty: DifficultySystem;
  camera: THREE.PerspectiveCamera;
  /** Quái ở xa hơn `fog.far` thì chìm hẳn trong sương, nên tính là ngoài tầm nhìn. */
  fog: THREE.Fog;
  events: RunEvents;
  /** Cả bầy đang đi chậm lại bao nhiêu. */
  horde: HordeCondition;
  /** Chơi chung: mọi người chơi trong trận. `null` là chỉ có `player`. */
  party?(): readonly CharacterController[] | null;
}

/** Dò điểm xuất hiện từ người chơi ra xa, theo đơn vị world. */
const SEARCH = { from: 6, to: 48, step: 1.5, attempts: 12 } as const;
/** Mép màn hình là 1. Phần dư chừa chỗ cho bề ngang và chiều cao của quái. */
const OFFSCREEN = 1.12;
/** Chiều cao dùng để kiểm tra quái có ló lên ở mép dưới màn hình không. */
const HEAD_HEIGHT = 2.3;

/** Lún vào con phía trước chừng này lần bán kính của mình thì coi như bị chắn hẳn. */
const QUEUE_OVERLAP = 0.35;

/**
 * Sinh các đợt quái ngoài tầm nhìn và lái cả bầy về phía người chơi. Thứ tự mỗi frame: trả quái đã tan biến về
 * pool, thả quái mới, di chuyển, dựng lưới, tách các con chồng nhau, rồi xử lý cột và tường. Lưới dựng ở đây
 * được `CombatSystem` dùng tiếp, và chỉ số trong lưới còn đúng cho đến lần `update` sau.
 */
export class SpawnSystem implements GameSystem {
  private enabled = true;
  /** Trận một đối một: không ra đợt quái và đồng hồ màn đứng yên. Khác `enabled`, vốn là công tắc Debug. */
  isHeld = false;
  /** Đợt hiện tại, đếm từ 1. Bằng 0 là chưa bắt đầu. */
  private wave = 0;
  /** Số quái các đợt đã thả trong ván. */
  private spawnedCount = 0;
  /** Đã tới lượt boss, nên không ra đợt mới nữa. */
  private isBossPhase = false;
  private waveTime = 0;
  private packTime = 0;
  private packInterval = 0;
  private breather: number = HORDE.breather;
  /** Số quái của mỗi loại còn chờ ra. */
  private readonly queue = fillRecord(ENEMY_IDS, 0);
  private readonly neighbors: Int32Array;
  private readonly point = new THREE.Vector3();
  private readonly probe = new THREE.Vector3();

  constructor(private readonly context: SpawnContext) {
    this.neighbors = new Int32Array(context.enemies.capacity);
  }

  get isEnabled(): boolean {
    return this.enabled;
  }
  get currentWave(): number {
    return this.wave;
  }
  get spawned(): number {
    return this.spawnedCount;
  }

  /** Tắt thì cả bầy tan biến. Bật lại thì bắt đầu từ đợt 1. */
  setEnabled(isEnabled: boolean): void {
    if (this.enabled === isEnabled) return;
    this.enabled = isEnabled;
    this.reset();
  }

  /** Cả bầy tan biến và bắt đầu lại từ đợt 1, nếu đang bật. */
  reset(): void {
    this.wave = this.waveTime = this.packTime = this.spawnedCount = 0;
    this.isBossPhase = false;
    this.breather = HORDE.breather;
    this.context.difficulty.restart();
    for (const id of ENEMY_IDS) this.queue[id] = 0;
    for (const enemy of this.context.enemies.active) enemy.vanish();
    this.context.events.emit('horde:restarted', null);
  }

  /** Thả ngay một lượng lớn quái, theo tỉ lệ của `WAVE_RULES.burstPressure`. Dùng để thử tải; quá sức chứa thì phần dư bị bỏ. */
  burst(count: number): void {
    if (!this.enabled) return;
    const counts = { ...this.queue };
    this.context.difficulty.composeWave(counts, WAVE_RULES.burstPressure);
    const total = ENEMY_IDS.reduce((sum, id) => sum + counts[id], 0);
    for (let i = 0; i < count; i++) {
      let pick = gameRandom() * total;
      const id = ENEMY_IDS.find((candidate) => (pick -= counts[candidate]) < 0) ?? this.context.difficulty.roster[0];
      if (i % HORDE.packSize === 0) this.findHiddenPoint(this.point);
      if (!this.spawn(id)) return;
    }
  }

  /** Mồi nhử (phân thân của Vương Thể): quái thường (hạng `minion`) trong `radius` đuổi theo chỗ này thay cho người chơi. 0 là không có. */
  readonly lure = { x: 0, z: 0, radius: 0 };

  /** Ngừng ra đợt mới và gọi boss ngay, không chờ hết giờ. Độ khó giữ theo thời điểm hiện tại. */
  startBossPhase(): void {
    if (!this.enabled || this.isBossPhase) return;
    this.isBossPhase = true;
    for (const id of ENEMY_IDS) this.queue[id] = 0;
    this.context.difficulty.beginWave(this.wave);
    this.context.events.emit('boss:due', null);
  }

  /** Ngoài ván thì đồng hồ của màn đứng yên và không ra quái mới, nhưng bầy còn lại vẫn cử động. */
  update(dt: number, { isRunning }: FrameContext): void {
    const { enemies, grid, player, arena, horde } = this.context;
    const { active } = enemies;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) if (active[i].isGone) enemies.release(active[i]);
    if (this.enabled && !this.isHeld && isRunning) this.updateWaves(dt);

    const party = this.context.party?.() ?? null;
    grid.clear();
    for (let i = 0; i < active.length; i++) {
      const enemy = active[i];
      enemy.pace = horde.pace[enemy.definition.rank] * enemy.afflictions.pace;
      // Con đánh từ xa phải vào hẳn trong sân rồi mới dừng, để người chơi còn chạm tới được.
      // Chơi chung chưa có đòn đánh xa, nên con đứng xa cũng phải xông vào.
      const standoff = enemy.isInside && !party ? enemy.definition.keepDistance ?? 0 : 0;
      const { lure } = this;
      const isLured = lure.radius > 0 && enemy.definition.rank === 'minion' && Math.hypot(enemy.position.x - lure.x, enemy.position.z - lure.z) < lure.radius;
      if (isLured) enemy.steer(dt, lure.x, lure.z, enemy.radius + 0.4);
      else {
        const target = this.targetOf(enemy.position);
        enemy.steer(dt, target.position.x, target.position.z, Math.max(target.preset.radius + enemy.radius, standoff));
      }
      // Quái đang tan biến không còn cản đường và không trúng đòn nữa.
      if (enemy.isAlive && enemy.serpent) grid.insertWide(i);
      else if (enemy.isAlive) grid.insert(i, enemy.position.x, enemy.position.z);
    }
    this.separate(dt);
    for (let i = 0; i < active.length; i++) {
      const enemy = active[i];
      // Đang lướt thì người chơi xuyên qua bầy; lướt xong quái mới bị đẩy ra.
      if (enemy.isAlive && !enemy.passesThrough) {
        if (!party) this.keepOutOfPlayer(enemy, player);
        else for (const member of party) if (!member.isDead) this.keepOutOfPlayer(enemy, member);
      }
      if (!enemy.serpent) this.collide(enemy, dt);
      enemy.updateVisuals(dt, enemy.isInside ? 0 : arena.wallHop(enemy.position.x, enemy.position.z, enemy.radius));
    }
  }

  /** Người chơi còn đứng gần chỗ này nhất. Chơi một mình thì luôn là `player`. */
  private targetOf({ x, z }: Readonly<THREE.Vector3>): CharacterController {
    const party = this.context.party?.();
    let target = this.context.player;
    if (!party) return target;
    let nearest = Infinity;
    for (const member of party) {
      if (member.isDead) continue;
      const distance = Math.hypot(member.position.x - x, member.position.z - z);
      if (distance < nearest) {
        nearest = distance;
        target = member;
      }
    }
    return target;
  }

  private updateWaves(dt: number): void {
    const { enemies, difficulty } = this.context;
    difficulty.advance(dt);
    if (difficulty.isBossTime) this.startBossPhase();
    if (this.isBossPhase) return;
    if (this.breather > 0) {
      this.breather -= dt;
      if (this.breather <= 0) this.startWave(this.wave + 1);
      return;
    }
    this.waveTime += dt;
    this.packTime -= dt;
    const waiting = this.countQueue();
    if (waiting === 0) {
      if (enemies.active.length === 0) this.breather = HORDE.breather;
      else if (this.waveTime >= difficulty.waveDuration) this.startWave(this.wave + 1);
      return;
    }
    if (this.packTime > 0) return;
    this.packTime = this.packInterval;
    this.findHiddenPoint(this.point);
    const size = Math.min(HORDE.packSize, waiting);
    for (let i = 0; i < size; i++) {
      const id = this.pickQueued();
      if (!id || !this.spawn(id)) return;
      this.queue[id]--;
      this.spawnedCount++;
    }
  }

  private startWave(wave: number): void {
    this.wave = wave;
    this.waveTime = this.packTime = 0;
    const { difficulty } = this.context;
    difficulty.beginWave(wave);
    difficulty.composeWave(this.queue);
    this.packInterval = difficulty.packIntervalOf(this.countQueue());
    this.context.events.emit('wave:started', wave);
  }

  private countQueue(): number {
    let total = 0;
    for (const id of ENEMY_IDS) total += this.queue[id];
    return total;
  }

  /** Chọn ngẫu nhiên theo số còn lại, nên các loại ra xen kẽ và cùng hết một lúc. */
  private pickQueued(): EnemyId | null {
    let pick = gameRandom() * this.countQueue();
    for (const id of ENEMY_IDS) {
      pick -= this.queue[id];
      if (pick < 0) return id;
    }
    return null;
  }

  /**
   * Gọi một con quái thường hiện ngay tại (x, z), ngoài các đợt (hồn nô của đòn hút hồn). Đã ở trong sân nên bị tường giữ.
   * @returns con vừa gọi, hoặc null khi pool đã hết chỗ
   */
  summon(id: EnemyId, x: number, z: number): Enemy | null {
    const enemy = this.context.enemies.acquire();
    if (!enemy) return null;
    enemy.spawn(id, x, z, this.context.difficulty.scaleFor(ENEMIES[id].rank), this.context.difficulty.definitionOf(id));
    enemy.isInside = true;
    return enemy;
  }

  /** Thả một con quanh `point`. Trả về false khi pool đã hết chỗ. */
  private spawn(id: EnemyId): boolean {
    const enemy = this.context.enemies.acquire();
    if (!enemy) return false;
    let { x, z } = this.point;
    // Toả ra quanh tâm tốp, nhưng không để con nào lọt vào tầm nhìn.
    const spreadX = x + (gameRandom() - 0.5) * 2 * HORDE.packSpread;
    const spreadZ = z + (gameRandom() - 0.5) * 2 * HORDE.packSpread;
    if (this.isHidden(spreadX, spreadZ)) {
      x = spreadX;
      z = spreadZ;
    }
    enemy.spawn(id, x, z, this.context.difficulty.scaleFor(ENEMIES[id].rank), this.context.difficulty.definitionOf(id));
    return true;
  }

  /**
   * Chọn một hướng ngẫu nhiên quanh người chơi rồi đi ra xa đến khi khuất khỏi camera. Khi tắt sương, phía xa có thể
   * vẫn trong tầm nhìn ở mọi khoảng cách, nên thử hướng khác.
   */
  findHiddenPoint(out: THREE.Vector3): void {
    // Chơi chung: quanh một người bất kỳ, và không theo người của riêng máy nào.
    const party = this.context.party?.();
    const center = party ? party[Math.floor(gameRandom() * party.length)] : this.context.player;
    const { x, z } = center.position;
    for (let attempt = 0; attempt < SEARCH.attempts; attempt++) {
      const angle = gameRandom() * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let distance: number = SEARCH.from; distance <= SEARCH.to; distance += SEARCH.step) {
        out.set(x + cos * distance, 0, z + sin * distance);
        if (this.isHidden(out.x, out.z)) return;
      }
    }
  }

  /** Một con quái đứng ở đây có nằm hoàn toàn ngoài khung hình, hoặc chìm hẳn trong sương không. */
  private isHidden(x: number, z: number): boolean {
    // Chơi chung: hai máy hai khung hình, nên chỉ xét khoảng cách tới người chơi.
    const party = this.context.party?.();
    if (party) {
      for (const member of party) {
        if (Math.hypot(member.position.x - x, member.position.z - z) < COOP.spawnDistance) return false;
      }
      return true;
    }
    const { camera, fog } = this.context;
    const foot = this.probe.set(x, 0, z).applyMatrix4(camera.matrixWorldInverse);
    if (-foot.z > fog.far + 1 || -foot.z < camera.near) return true;
    foot.applyMatrix4(camera.projectionMatrix);
    if (Math.abs(foot.x) > OFFSCREEN || foot.y > OFFSCREEN) return true;
    return this.probe.set(x, HEAD_HEIGHT, z).project(camera).y < -1;
  }

  /** Đẩy các cặp chồng nhau ra xa, con nhẹ bị đẩy nhiều hơn. */
  private separate(dt: number): void {
    const { enemies, grid } = this.context;
    const { active } = enemies;
    const stiffness = 1 - Math.exp(-HORDE.separation * dt);
    for (let i = 0; i < active.length; i++) active[i].crowding = 0;
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      if (!a.isAlive || a.passesThrough) continue;
      const count = grid.query(a.position.x, a.position.z, a.radius + MAX_ENEMY_RADIUS, this.neighbors);
      for (let n = 0; n < count; n++) {
        const j = this.neighbors[n];
        if (j <= i) continue; // Mỗi cặp chỉ xét một lần.
        const b = active[j];
        if (b.passesThrough || (a.isAnchored && b.isAnchored)) continue;
        let dx = b.position.x - a.position.x;
        let dz = b.position.z - a.position.z;
        const minimum = a.radius + b.radius;
        const distanceSq = dx * dx + dz * dz;
        if (distanceSq >= minimum * minimum) continue;
        let distance = Math.sqrt(distanceSq);
        if (distance < 1e-4) {
          // Trùng khít: tách theo một hướng tuỳ chỉ số, để cả chùm không dồn về cùng một phía.
          dx = Math.cos(j * 2.4);
          dz = Math.sin(j * 2.4);
          distance = 1;
        }
        const overlap = minimum - Math.sqrt(distanceSq);
        // Con ở xa người chơi hơn là con đang chen từ phía sau, nên chỉ nó phải chậm lại.
        const { x, z } = this.targetOf(a.position).position;
        const isBehind = Math.hypot(b.position.x - x, b.position.z - z) > Math.hypot(a.position.x - x, a.position.z - z);
        const last = isBehind ? b : a;
        const blocked = Math.min(1, overlap / (last.radius * QUEUE_OVERLAP));
        // Con nhẹ không chắn được con nặng.
        last.crowding = Math.max(last.crowding, blocked * Math.min(1, (isBehind ? a : b).definition.mass / last.definition.mass));
        const push = (overlap / distance) * stiffness;
        // Con bị định thân hoặc giữ chân không xê dịch, con kia tự dạt ra.
        const share = a.isAnchored ? 0 : b.isAnchored ? 1 : b.definition.mass / (a.definition.mass + b.definition.mass);
        a.position.x -= dx * push * share;
        a.position.z -= dz * push * share;
        b.position.x += dx * push * (1 - share);
        b.position.z += dz * push * (1 - share);
      }
    }
  }

  /** Đang lướt thì người chơi xuyên qua bầy. */
  private keepOutOfPlayer(enemy: Enemy, player: CharacterController): void {
    if (player.isDashing) return;
    const dx = enemy.position.x - player.position.x;
    const dz = enemy.position.z - player.position.z;
    const distance = Math.hypot(dx, dz);
    const minimum = player.preset.radius + enemy.radius;
    if (distance >= minimum) return;
    if (enemy.isSteadfast) {
      // Không xô được con này: người chơi mới là bên bị đẩy ra.
      const shove = distance < 1e-4 ? 0 : (minimum - distance) / distance;
      player.position.x -= shove > 0 ? dx * shove : enemy.facing * minimum;
      player.position.z -= dz * shove;
      this.context.arena.resolveCircle(player.position, player.preset.radius);
      return;
    }
    if (distance < 1e-4) {
      enemy.position.x -= enemy.facing * minimum;
      return;
    }
    const push = (minimum - distance) / distance;
    enemy.position.x += dx * push;
    enemy.position.z += dz * push;
  }

  private collide(enemy: Enemy, dt: number): void {
    const { arena } = this.context;
    const { position, radius } = enemy;
    const { x, z } = position;
    arena.resolvePillars(position, radius);
    const pushX = position.x - x;
    const pushZ = position.z - z;
    if (pushX !== 0 || pushZ !== 0) {
      enemy.slideAlong(dt, pushX, pushZ);
      arena.resolvePillars(position, radius);
    }
    if (enemy.isInside) arena.clampInside(position, radius);
    else enemy.isInside = arena.isInside(position, radius);
  }
}


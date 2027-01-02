/**
 * @file Phòng thử: vào thẳng một tình huống có sẵn kỹ năng và quái, rồi đổi kỹ năng, chiêu, quái và luật ngay trong trận. Chỉ có khi chạy trên máy (dev).
 * `SandboxEngine` tạo và chuyển các lệnh `cmd:test-*` tới đây, báo ra UI qua `test:change`. Bảng điều khiển ở src/dev/TestPanel.tsx, các tình huống ở src/dev/testScenes.ts. Không ghi gì vào ô lưu, xem `RunFlow.isTesting`.
 */
import * as THREE from 'three';
import type { AnomalyId } from '../../data/anomalies';
import { CHAMPION_IDS, type ChampionId } from '../../data/champions';
import type { PresetId } from '../../data/characterConfig';
import type { EncounterId } from '../../data/encounters';
import type { SetTiers } from '../../data/gear';
import { ENEMIES, HORDE, type BossId, type EnemyId } from '../../data/enemies';
import { SKILL_IDS, SKILLS, type SkillId, type SpecialLoadout } from '../../data/skills';
import type { StageId } from '../../data/stages';
import type { Destination } from '../../data/story';
import type { CharacterController } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import type { BossSystem } from '../systems/BossSystem';
import type { BoonSystem } from '../systems/BoonSystem';
import type { CombatSystem } from '../systems/CombatSystem';
import type { DifficultySystem } from '../systems/DifficultySystem';
import type { EncounterSystem } from '../systems/EncounterSystem';
import type { WantedSystem } from '../systems/WantedSystem';
import type { ExtremeSystem } from '../systems/ExtremeSystem';
import type { SkillSystem } from '../systems/SkillSystem';
import type { SpawnSystem } from '../systems/SpawnSystem';
import type { UpgradeSystem } from '../systems/UpgradeSystem';
import type { ArenaBuilder } from './ArenaBuilder';
import type { RunFlow } from './RunFlow';

/** Con thả được trong Phòng thử: quái thường, boss hoặc tinh anh. */
export type TestEnemyId = EnemyId | ChampionId;

export interface TestGroup {
  id: TestEnemyId;
  count: number;
}

export interface TestRules {
  /** Quái cạn máu thì đầy lại, không chết. */
  isEndless: boolean;
  /** Quái đứng yên và không ra đòn, trừ khi bị đẩy. */
  isStill: boolean;
  isImmortal: boolean;
  /** Đợt quái, tinh anh và boss tự ra như trong màn thật. */
  hasWaves: boolean;
}

/** Mọi thứ cần để dựng lại một tình huống. */
export interface TestSetup extends TestRules {
  /** Mở ngay bảng chọn thẻ lên cấp khi vào. */
  hasCard?: true;
  /** Mở ngay bảng chọn thẻ Cơ Duyên khi vào. */
  hasBoon?: boolean | 'immortal';
  /** Vào trận với thanh sát ý đã đầy. */
  isCharged?: boolean;
  /** Thanh Truy nã đầy ngay khi vào trận (chỉ ở ải có truy nã). */
  isWanted?: boolean;
  /** Vào trận với tóc bạc. */
  isWhiteHair?: boolean;
  /** Bật hiệu ứng và hào quang của bộ trang bị, không cộng chỉ số và không đụng tới túi trong ô lưu. */
  gearSets?: SetTiers;
  /** Xem bản tiến hóa bằng Mảnh công pháp, không đụng tới ô lưu. */
  isEvolved?: true;
  /** Bật nút lớn và hào quang Vương Thể, không đụng tới ô lưu. */
  isVuongBody?: true;
  /** Thêm nút lớn Lướt chấn sóng của Thần Thể (đi cùng `isVuongBody`). */
  isThanBody?: true;
  /** Cho mượn Thiên Nghịch Châu để thử bảng lúc ngã xuống. */
  hasPearl?: true;
  /** Đẩy boss thả ra tới giai đoạn này luôn (1 là giai đoạn thứ hai). */
  bossPhase?: number;
  /** Cho ra ngay sự kiện giữa trận này khi vào. */
  encounter?: EncounterId;
  /** Dị tượng của tình huống; bỏ trống là không có. */
  anomaly?: AnomalyId | null;
  stage: StageId;
  /** Vào thẳng trận Tâm ma. Luật của trận đó, nên các trường còn lại không có tác dụng và không có bảng Phòng thử. */
  isDuel?: true;
  /** Cấp của từng kỹ năng thường. Quá cấp cuối là tối thượng, không ghi là chưa có. */
  skills: Readonly<Partial<Record<SkillId, number>>>;
  loadout: SpecialLoadout;
  groups: readonly TestGroup[];
  /** Tinh anh thả trong `groups` là tinh anh cuối (`Enemy.makeFinale`). */
  isFinale?: true;
  /** Skin mặc trong tình huống này; bỏ trống là skin trong ô lưu. */
  preset?: PresetId;
}

export interface TestRoomContext {
  bus: EventBus;
  events: RunEvents;
  run: RunFlow;
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  arena: ArenaBuilder;
  spawner: SpawnSystem;
  boss: BossSystem;
  combat: CombatSystem;
  skills: SkillSystem;
  upgrades: UpgradeSystem;
  boons: BoonSystem;
  extreme: ExtremeSystem;
  wanted: WantedSystem;
  encounters: EncounterSystem;
  difficulty: DifficultySystem;
  /** Vào ải, qua màn hình loading nếu cần, và không chiếu phim. */
  travel(destination: Destination): void;
  setTimeScale(value: number): void;
  applyGearSets(tiers: SetTiers): void;
  applyBodyKeystones(isWave: boolean): void;
  /** Buộc dùng bản tiến hóa của chiêu, hoặc thôi. */
  forceEvolution(isOn: boolean): void;
}

/** Quái thả ra xếp theo hình xoắn ốc quanh người chơi, từ gần ra xa. */
const RING = { from: 3.6, step: 0.62, turn: 2.4 } as const;

const isChampion = (id: TestEnemyId): id is ChampionId => (CHAMPION_IDS as readonly string[]).includes(id);
const isBoss = (id: TestEnemyId): id is BossId => !isChampion(id) && ENEMIES[id].rank === 'boss';

export class TestRoom {
  /** Null là không ở trong Phòng thử. */
  private setup: TestSetup | null = null;
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: TestRoomContext) {
    // Mọi đường vào ván (mở, làm lại, chơi lại) đều qua đây, sau khi mọi hệ thống đã về đầu ván.
    context.events.on('phase:changed', (phase) => {
      if (phase === 'PLAYING') this.arrange();
    });
  }

  open(setup: TestSetup): void {
    if (setup.isDuel) {
      this.leave();
      this.context.run.setTribulation(false);
      this.context.travel('tam_ma');
      return;
    }
    this.setup = { ...setup };
    this.context.run.setTestLoadout(setup.loadout, setup.preset ?? null);
    this.context.travel(setup.stage);
    this.report();
  }

  /** Dựng lại tình huống với kỹ năng, luật và quái đang chọn trên bảng. */
  restart(): void {
    if (this.isActive) this.context.run.start();
  }

  /** Trả mọi thứ về như chưa từng mở. Gọi trước khi về menu hoặc vào ải khác. */
  leave(): void {
    if (!this.setup) return;
    const { run, spawner, setTimeScale } = this.context;
    this.setup = null;
    this.setImmortal(false);
    spawner.setEnabled(true);
    setTimeScale(1);
    run.setTestLoadout(null);
    this.report();
  }

  /** Có tác dụng ngay. Đạn và vùng cháy của cấp cũ được dọn trước. */
  setSkill(id: SkillId, level: number): void {
    if (!this.setup || !this.isActive) return;
    this.setup = { ...this.setup, skills: { ...this.setup.skills, [id]: level } };
    this.context.skills.restart(id);
    this.applySkills();
    this.report();
  }

  change(changes: Partial<TestRules & Pick<TestSetup, 'loadout' | 'anomaly'>>): void {
    if (!this.setup || !this.isActive) return;
    const { spawner, run } = this.context;
    this.setup = { ...this.setup, ...changes };
    if (changes.loadout) run.setTestLoadout(changes.loadout);
    if (changes.anomaly !== undefined) run.setAnomaly(changes.anomaly);
    // Bật hoặc tắt đợt quái thì cả sân được dọn, nên danh sách cũng trống theo.
    if (changes.hasWaves !== undefined && changes.hasWaves !== spawner.isEnabled) {
      this.setup = { ...this.setup, groups: [] };
      spawner.setEnabled(changes.hasWaves);
    }
    if (changes.isImmortal !== undefined) this.setImmortal(changes.isImmortal);
    this.report();
  }

  release(group: TestGroup): void {
    if (!this.setup || !this.isActive) return;
    // Mỗi lúc chỉ một boss, nên boss mới thì dọn sân trước.
    if (isBoss(group.id)) this.clear();
    const same = this.setup.groups.find(({ id }) => id === group.id);
    const count = Math.min(HORDE.maxAlive, group.count + (same?.count ?? 0));
    this.setup = { ...this.setup, groups: [...this.setup.groups.filter((other) => other !== same), { id: group.id, count }] };
    this.place(group);
    this.report();
  }

  clear(): void {
    if (!this.setup || !this.isActive) return;
    this.setup = { ...this.setup, groups: [] };
    this.context.spawner.reset();
    this.report();
  }

  /** Con nào cũng theo luật đang chọn, kể cả con do đợt quái hoặc boss thả ra. */
  update(): void {
    if (!this.setup) return;
    const { active } = this.context.enemies;
    for (let i = 0; i < active.length; i++) {
      active[i].isUndying = this.setup.isEndless;
      active[i].isIdle = this.setup.isStill;
      this.advancePhase(active[i], this.setup.bossPhase ?? 0);
    }
  }

  /** Trừ máu tới đúng ngưỡng của giai đoạn kế. Đang rơi xuống hay đang gầm thì đòn này bị bỏ qua, frame sau làm lại. */
  private advancePhase(enemy: Enemy, target: number): void {
    const next = enemy.isBoss && enemy.phaseIndex < target ? enemy.definition.phases?.[enemy.phaseIndex] : undefined;
    if (!next) return;
    // Boss không hạ được thì trừ máu không tới ngưỡng, nên đẩy thẳng sang giai đoạn kế.
    if (enemy.damageShare < 1) {
      if (!enemy.isDropping && !enemy.isRoaring) enemy.advancePhase();
      return;
    }
    // Trừ dư một chút cho chắc chạm ngưỡng; máu tự dừng đúng ngưỡng.
    enemy.receiveHit({ damage: enemy.currentHp - enemy.maxHp * next.hpRatio + 1, knockback: 0, directionX: 1, directionZ: 0 });
  }

  private get isActive(): boolean {
    return this.setup !== null && this.context.run.phase !== 'MENU' && this.context.run.phase !== 'VILLAGE';
  }

  private arrange(): void {
    if (!this.setup) return;
    this.context.spawner.setEnabled(this.setup.hasWaves);
    this.setImmortal(this.setup.isImmortal);
    this.applySkills();
    if (this.setup.gearSets) this.context.applyGearSets(this.setup.gearSets);
    if (this.setup.isVuongBody) this.context.applyBodyKeystones(this.setup.isThanBody === true);
    // Đặt trước khi thả quái, để chúng ra với đúng tốc độ và sát thương.
    this.context.run.setAnomaly(this.setup.anomaly ?? null);
    if (this.setup.isCharged) this.context.extreme.fill();
    this.context.forceEvolution(this.setup.isEvolved === true);
    if (this.setup.isWanted) this.context.wanted.force();
    this.context.player.rig.setWhiteHair(this.setup.isWhiteHair === true);
    for (const group of this.setup.groups) this.place(group);
    if (this.setup.hasPearl) this.context.run.grantPearl();
    if (this.setup.hasCard) this.context.upgrades.addCard();
    if (this.setup.encounter) this.context.encounters.force(this.setup.encounter);
    if (this.setup.hasBoon) this.context.boons.force(this.setup.hasBoon === 'immortal' ? 'immortal' : null);
  }

  private applySkills(): void {
    const { upgrades, combat, difficulty, run } = this.context;
    for (const id of SKILL_IDS) upgrades.skillLevels[id] = Math.min(SKILLS[id].levels.length + 1, this.setup?.skills[id] ?? 0);
    combat.ledger.track(upgrades.skillLevels, difficulty.time);
    run.emitProgress();
  }

  private place({ id, count }: TestGroup): void {
    const { player: { position }, enemies, arena, difficulty, boss, events } = this.context;
    if (isBoss(id)) {
      boss.summon(id);
      return;
    }
    for (let i = 0; i < count; i++) {
      const enemy = enemies.acquire();
      if (!enemy) return;
      const reach = RING.from + Math.sqrt(i) * RING.step;
      const { x, z } = this.point.set(position.x + Math.cos(i * RING.turn) * reach, 0, position.z + Math.sin(i * RING.turn) * reach);
      if (isChampion(id)) {
        enemy.spawnChampion(id, x, z, difficulty.scaleFor('champion'));
        if (this.setup?.isFinale) enemy.makeFinale();
      }
      else enemy.spawn(id, x, z, difficulty.scaleFor(ENEMIES[id].rank), difficulty.definitionOf(id));
      arena.resolveCircle(enemy.position, enemy.radius);
      enemy.isInside = true;
    }
    if (isChampion(id)) events.emit('champion:appeared', id);
  }

  private setImmortal(isImmortal: boolean): void {
    this.context.player.isImmortal = isImmortal;
    this.context.bus.emit('immortal:change', { isImmortal });
  }

  private report(): void {
    this.context.bus.emit('test:change', this.setup);
  }
}

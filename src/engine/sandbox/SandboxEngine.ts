/**
 * @file Nơi lắp ráp engine: tạo renderer, nhân vật và mọi hệ thống, giữ vòng lặp khung hình duy nhất, nối `EventBus` với `RunEvents`.
 * `GameCanvas` tạo và dispose lớp này. Hệ thống gameplay mới thêm vào danh sách `systems`. Trận Tâm ma do `DuelSystem` và `RunFlow.startDuel` lo, cảnh độ kiếp do `TribulationRite`. Ngã xuống mà còn Thiên Nghịch Châu thì chờ `cmd:pearl` rồi mới quay ngược (`PearlSystem`) hoặc cho thua. Sự kiện giữa trận do `EncounterSystem`. Dị tượng do `RunFlow` bốc, ở đây bật trời đỏ (`SkyMood`) và màn sương (`AnomalyMist`).
 * Đòn chí mạng hỏi `UpgradeSystem.useRevive` (thẻ Bất Diệt); chiêu Q, E, R báo cho `BoonAttacks` (Vạn Kiếm Giáng Thế).
 * Tay cầm được đọc mỗi frame bằng `GamepadInput`, kể cả lúc game đang dừng.
 */
import { gameRandom } from '../core/gameRandom';
import * as THREE from 'three';
import type { AfflictionKind, ElementWord } from '../../data/afflictions';
import { ARENAS, type ArenaDefinition } from '../../data/arenas';
import type { CameraSettings } from '../../data/cameraConfig';
import { DASH, TIME_SCALE, TRAINING_DUMMY, type PresetId } from '../../data/characterConfig';
import { RAIN_SPELL } from '../../data/rainSpell';
import { DRAGON_PALM, DRAGON_TURNS } from '../../data/dragonPalm';
import { WANTED } from '../../data/wanted';
import { EXTREME } from '../../data/extreme';
import { FIVE_SOUNDS } from '../../data/fiveElements';
import { ENEMIES, HORDE, type BossId, type MimicSpellId } from '../../data/enemies';
import { GRAPHICS } from '../../data/graphics';
import { FILMS, filmSound } from '../../data/films';
import { NIGHT_FLAG, VILLAGE } from '../../data/story';
import { SPRITE_EFFECT_PREVIEW_DISTANCE, type SpriteEffectId } from '../../data/spriteEffects';
import type { Settings } from '../../data/settings';
import { BOSS_FLOW, STAGES } from '../../data/stages';
import { SKILL_IDS, SKILLS, SPECIAL_SKILL_IDS, type SkillId, type SpecialSkillId } from '../../data/skills';
import { CharacterController } from '../character/CharacterController';
import { registerProceduralParts } from '../character/CharacterPartsFactory';
import { characterSheetTasks } from '../character/SpriteSheetRig';
import { AssetRegistry } from '../core/AssetRegistry';
import { AudioSFX } from '../core/AudioSFX';
import { disposeObject } from '../core/disposeObject';
import type { EngineEvents, EventBus } from '../core/EventBus';
import { GamepadInput } from '../core/GamepadInput';
import { InputManager } from '../core/InputManager';
import { SwitchIntent } from '../core/TickIntent';
import { Party } from '../core/Party';
import { CoopCards, REROLL_PICK, CHEST_PICK, SKIP_PICK } from './CoopCards';
import { createCoopPartner, type CoopPartner } from './CoopPartner';
import { CoopRevive } from './CoopRevive';
import { GoalArrow } from './GoalArrow';
import { MAXED_HEAL, SKIP_HEAL } from '../../data/upgrades';
import { LoadTracker } from '../core/LoadTracker';
import { ObjectPool } from '../core/ObjectPool';
import { fillRecord } from '../core/records';
import { RunEvents } from '../core/RunEvents';
import { SaveStore } from '../core/SaveStore';
import { openSave, SAVE_EXTENSION, sealSave } from '../core/saveFile';
import { CloudSync } from './CloudSync';
import { BodyPlate } from '../entities/BodyPlate';
import { RealmPlate } from '../entities/RealmPlate';
import { FOUNDATION, foundationPhase } from '../../data/foundation';
import { LOCALES } from '../../data/locale';
import { CULTIVATION_STEPS } from '../systems/Cultivation';
import { SpatialHashGrid } from '../core/SpatialHashGrid';
import { Enemy } from '../entities/Enemy';
import { enemySpriteTasks, registerEnemyArt } from '../entities/enemyArt';
import { drawEnemyPortraits } from '../entities/enemyPortraits';
import { EnemyRenderer } from '../entities/EnemyRenderer';
import { ANOMALIES } from '../../data/anomalies';
import { CRYSTAL_COLORS } from '../../data/crystalColors';
import { GEAR_GRADES, SET_BONUS, type SetTiers } from '../../data/gear';
import { SetBonusSystem } from '../systems/SetBonusSystem';
import { GRADE_COLORS } from '../../data/grades';
import { equipDeal, lockDeal, sellDeal, sellManyDeal, unequipDeal } from '../systems/Gear';
import { AnomalyMist } from './AnomalyMist';
import { AfflictionSystem } from '../systems/AfflictionSystem';
import { BaguaSystem } from '../systems/BaguaSystem';
import { AnomalySystem } from '../systems/AnomalySystem';
import { BoonAttacks } from '../systems/BoonAttacks';
import { BoonSystem } from '../systems/BoonSystem';
import { BossBarrierSystem } from '../systems/BossBarrierSystem';
import { BossSystem } from '../systems/BossSystem';
import { ChampionSystem } from '../systems/ChampionSystem';
import { WantedSystem } from '../systems/WantedSystem';
import { ChestSystem } from '../systems/ChestSystem';
import { BodySystem } from '../systems/BodySystem';
import { NO_BODY_PERKS, openBodyDeal, resetBodyDeal } from '../systems/BodyTree';
import { CloneArts } from '../systems/CloneArts';
import { CoopFlow } from './CoopFlow';
import { CombatSystem, type CombatTarget } from '../systems/CombatSystem';
import { DifficultySystem } from '../systems/DifficultySystem';
import { EncounterSystem } from '../systems/EncounterSystem';
import { DragonSystem } from '../systems/DragonSystem';
import { DuelSystem } from '../systems/DuelSystem';
import { MindSeaSystem } from '../systems/MindSeaSystem';
import { MimicArts } from '../systems/MimicArts';
import { EnemyAttackSystem, type EnemyAttackContext } from '../systems/EnemyAttackSystem';
import { EnemyAuraSystem } from '../systems/EnemyAuraSystem';
import { ExtremeSystem } from '../systems/ExtremeSystem';
import { ElixirSystem } from '../systems/ElixirSystem';
import { EnemyBulletSystem } from '../systems/EnemyBulletSystem';
import { BoneWhipArt } from '../systems/BoneWhipArt';
import { BossShroud } from '../systems/BossShroud';
import { SoulChainArt } from '../systems/SoulChainArt';
import { DevourArt } from '../systems/DevourArt';
import { ElderArt } from '../systems/ElderArt';
import { SoulBannerArt } from '../systems/SoulBannerArt';
import { BossSwordArt } from '../systems/BossSwordArt';
import { SoulRiteSystem } from '../systems/SoulRiteSystem';
import { SwordTrenches } from '../systems/SwordTrenches';
import { MoveEffects } from '../entities/MoveEffects';
import { EnvironmentSystem } from '../systems/EnvironmentSystem';
import { HazardSystem } from '../systems/HazardSystem';
import { FreezeSystem } from '../systems/FreezeSystem';
import { FrenzySystem } from '../systems/FrenzySystem';
import type { FrameContext, GameSystem } from '../systems/GameSystem';
import { HordeCondition } from '../systems/HordeCondition';
import { ItemSystem } from '../systems/ItemSystem';
import { OffscreenTracker } from '../systems/OffscreenTracker';
import { PickupSystem } from '../systems/PickupSystem';
import { RainSystem } from '../systems/RainSystem';
import { SpellSystem } from '../systems/SpellSystem';
import { SkyStrikes } from '../systems/SkyStrikes';
import { VenomPools } from '../systems/VenomPools';
import { SpawnSystem } from '../systems/SpawnSystem';
import { StatSheet } from '../systems/StatSheet';
import { SwordStrikeSystem } from '../systems/SwordStrikeSystem';
import { EVOLVED_TITLES, isManualSpell } from '../../data/manuals';
import { TribulationSystem } from '../systems/TribulationSystem';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { SerpentBossSystem } from '../systems/SerpentBossSystem';
import { SkillSystem } from '../systems/SkillSystem';
import { FiveElementsSystem } from '../systems/FiveElementsSystem';
import { SkinSkillSystem } from '../systems/SkinSkillSystem';
import { PearlSystem } from '../systems/PearlSystem';
import { ArenaBuilder } from './ArenaBuilder';
import { BossIntro } from './BossIntro';
import { CameraRig } from './CameraRig';
import { DamageNumbers } from './DamageNumbers';
import { GraphicsPipeline } from './GraphicsPipeline';
import { LoadingFlow } from './LoadingFlow';
import { PlayerActions } from './PlayerActions';
import { SkyMood } from './SkyMood';
import { connectRunFeedback } from './runFeedback';
import { loadChoice, RunFlow } from './RunFlow';
import { StoryFlow } from './StoryFlow';
import { TestRoom } from './TestRoom';
import { Trainer } from './Trainer';
import { TrainingDummy, type DummyAttack } from './TrainingDummy';
import { CHANNEL_SECONDS, VFXManager } from './VFXManager';
import { TribulationRite } from './TribulationRite';
import { VillageScene } from './VillageScene';

const TELEMETRY_INTERVAL = 1 / 12;
/** Bước mô phỏng dài nhất, để tab bị khựng không làm nhân vật xuyên qua cột. */
const MAX_STEP = 1 / 20;
/** Trong lúc hit-stop, thời gian game chạy chậm lại còn chừng này. */
const HIT_STOP_SCALE = 0.05;
/** Sân vẫn được vẽ sau menu trong chừng này giây đầu. */
const MENU_WARM_UP = 2;
/** Khi sân đứng yên thì chỉ vẽ lại mỗi chừng này giây, để ảnh tải xong muộn vẫn hiện ra. */
const FROZEN_RENDER_INTERVAL = 0.5;
/** Độ cao của chữ báo đóng băng và phản ứng, theo bán kính con quái. */
/** Độ cao treo tên chiêu trên đầu Tâm ma. */
const FOE_TITLE_HEIGHT = 3;
const ELEMENT_WORD_HEIGHT = { base: 0.9, perRadius: 2 } as const;
const DUMMY_SPAWN = { x: 3.6, z: 0 } as const;
/** Cạnh ô của lưới tìm hàng xóm, bằng đường kính của quái cỡ vừa. */
const GRID_CELL = ENEMIES.yeu_lang.radius * 2;

/**
 * Nơi lắp ráp toàn bộ phía game: renderer, scene, vòng lặp và các hệ thống. React chỉ khởi tạo nó,
 * giao tiếp qua {@link EventBus} và gọi {@link dispose}.
 */
export class SandboxEngine {
  /** Số vòng lặp đang chạy, tính trên mọi instance. Không bao giờ được vượt quá 1. */
  private static activeLoops = 0;

  readonly input: InputManager;
  private readonly intent: SwitchIntent;
  /** Những người chơi mà phía quái nhắm tới. */
  private readonly party: Party;
  /** Các hệ thống chạy trong trận chung. */
  private readonly coopSystems: readonly GameSystem[];
  private readonly partnerStats = new StatSheet();
  private readonly partnerUpgrades: UpgradeSystem;
  private readonly coopCards: CoopCards;
  private readonly coopRevive: CoopRevive;
  private readonly partnerArrow = new GoalArrow();
  /** Bạn chơi, tạo ở trận chung đầu tiên rồi dùng lại. */
  private partner: CoopPartner | null = null;
  /** Điểm thẻ Cơ Duyên của người ở máy này và của bạn chơi. Chơi chung thì quái mạnh theo trung bình hai người. */
  private readonly boonPoints: [number, number] = [0, 0];
  private coopFrame!: FrameContext;
  private readonly gamepad: GamepadInput;
  readonly assets = new AssetRegistry();
  readonly player: CharacterController;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly graphics: GraphicsPipeline;
  private readonly scene = new THREE.Scene();
  private readonly view = new CameraRig();
  private readonly events = new RunEvents();
  private readonly arena: ArenaBuilder;
  private readonly vfx = new VFXManager();
  private readonly numbers = new DamageNumbers();
  private readonly dummy: TrainingDummy;
  private readonly audio = new AudioSFX();
  private readonly saves = new SaveStore();
  private readonly cloud: CloudSync;
  private settings: Settings = this.saves.loadSettings();
  private readonly enemies = new ObjectPool(HORDE.maxAlive, () => new Enemy());
  private readonly grid = new SpatialHashGrid(GRID_CELL, HORDE.maxAlive);
  private readonly enemyRenderer: EnemyRenderer;
  private readonly spawner: SpawnSystem;
  private readonly combat: CombatSystem;
  private readonly enemyAttacks: EnemyAttackSystem;
  private readonly bullets: EnemyBulletSystem;
  private readonly bossSwords: BossSwordArt;
  private readonly boneWhip: BoneWhipArt;
  private readonly soulChains: SoulChainArt;
  private readonly devourArt: DevourArt;
  private readonly soulBanner: SoulBannerArt;
  private readonly elderArt = new ElderArt();
  private readonly shroud: BossShroud;
  private readonly soulRite: SoulRiteSystem;
  private readonly trenches: SwordTrenches;
  private readonly moveEffects = new MoveEffects();
  private readonly venomPools: VenomPools;
  private readonly boss: BossSystem;
  private readonly duel: DuelSystem;
  private readonly mimicArts: MimicArts;
  private readonly barrier: BossBarrierSystem;
  private readonly champions: ChampionSystem;
  private readonly wanted: WantedSystem;
  private readonly chests: ChestSystem;
  private readonly tribulation: TribulationSystem;
  private readonly encounters: EncounterSystem;
  private readonly difficulty: DifficultySystem;
  private readonly statSheet = new StatSheet();
  private readonly stats = this.statSheet.values;
  private readonly upgrades: UpgradeSystem;
  private readonly boons: BoonSystem;
  private readonly boonAttacks: BoonAttacks;
  private readonly anomalies: AnomalySystem;
  private readonly cloneArts: CloneArts;
  private readonly bodySystem: BodySystem;
  private readonly skills: SkillSystem;
  private readonly fiveElements: FiveElementsSystem;
  private readonly skinSkills: SkinSkillSystem;
  private readonly sword: SwordStrikeSystem;
  private readonly dragon: DragonSystem;
  private readonly bagua: BaguaSystem;
  private readonly freezeSpell: FreezeSystem;
  private readonly rain: RainSystem;
  /** Mưa của Tâm ma, chỉ có hình. */
  private readonly foeRain: RainSystem;
  private readonly spells: SpellSystem;
  private readonly serpent: SerpentBossSystem;
  private readonly sky: SkyMood;
  private readonly horde = new HordeCondition();
  private readonly skyLight = new THREE.HemisphereLight();
  private readonly background = new THREE.Color();
  private readonly environment: EnvironmentSystem;
  private readonly hazards: HazardSystem;
  private readonly pickups: PickupSystem;
  private readonly items: ItemSystem;
  private readonly pearl: PearlSystem;
  private readonly actions: PlayerActions;
  private readonly run: RunFlow;
  private readonly extreme: ExtremeSystem;
  private readonly elixirs: ElixirSystem;
  private readonly loading: LoadingFlow;
  private readonly coop: CoopFlow;
  private readonly intro: BossIntro;
  private readonly village = new VillageScene();
  private readonly rite: TribulationRite;
  private readonly story: StoryFlow;
  /** Phòng thử, chỉ có khi chạy trên máy. Bản đưa lên web không có nó. */
  private readonly testRoom: TestRoom | null;
  private readonly trainer: Trainer | null;
  /**
   * Mọi hệ thống gameplay, theo thứ tự chạy trong một frame. Thứ tự có ý nghĩa: `SpawnSystem` dựng lưới tìm hàng xóm
   * cho các hệ thống sau, và mọi đòn phải xong trước khi xét nhặt đồ. Hệ thống mới chỉ cần thêm vào đây.
   */
  private readonly setBonus: SetBonusSystem;
  private readonly systems: GameSystem[];
  private readonly frameContext: FrameContext;
  private readonly offscreen = new OffscreenTracker();
  private readonly mist: AnomalyMist;
  /** Dị tượng Sương mù đang bật. Cảnh boss xuất hiện thì màn sương được cất tạm. */
  private isMisty = false;
  /** Huỷ đăng ký hình nộm. Null khi hình nộm đang được cất. */
  private removeDummy: (() => void) | null = null;
  private isDummyAttackEnabled = true;
  private readonly subscriptions: (() => void)[];
  private readonly resizeObserver: ResizeObserver;

  private frame = 0;
  private lastTime = 0;
  private elapsed = 0;
  private timeScale: number = TIME_SCALE.default;
  private telemetryTime = 0;
  /** Gửi kèm `telemetry`, cập nhật tại chỗ. */
  private readonly skillCooldowns: Record<SkillId, number> = fillRecord(SKILL_IDS, 0);
  /** Dùng lại mỗi lần gửi `telemetry`. */
  private readonly bossAfflictions: Record<AfflictionKind, { stacks: number; strength: number }> = {
    burn: { stacks: 0, strength: 0 }, poison: { stacks: 0, strength: 0 }, chill: { stacks: 0, strength: 0 }, sunder: { stacks: 0, strength: 0 }, stun: { stacks: 0, strength: 0 },
  };
  private readonly specialCooldowns: Record<SpecialSkillId, number> = fillRecord(SPECIAL_SKILL_IDS, 0);
  private readonly specialCooldownRatios: Record<SpecialSkillId, number> = fillRecord(SPECIAL_SKILL_IDS, 0);
  private telemetryFrames = 0;
  /** Số giây thực còn lại của cú khựng khi đánh trúng. */
  private hitStop = 0;
  /** Số giây thực kể từ lần vẽ gần nhất. `Infinity` là phải vẽ ngay ở frame này. */
  private sinceRender = Infinity;
  private readonly abort = new AbortController();
  private isDisposed = false;
  private isCompiled = false;
  private readonly weaponTip = new THREE.Vector3();
  private readonly labelPoint = new THREE.Vector3();
  private readonly realmPlate = new RealmPlate();
  private readonly bodyPlate = new BodyPlate();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly bus: EventBus,
  ) {
    // Tạo renderer trước: đây là bước dễ thất bại nhất (máy không có WebGL). Khử răng cưa và stencil nằm ở ảnh đệm của `GraphicsPipeline`.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.graphics = new GraphicsPipeline(this.renderer);
    this.renderer.shadowMap.enabled = true;
    // Three.js 0.188 đã bỏ PCFSoftShadowMap và tự chuyển sang PCFShadowMap.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const choice = loadChoice(this.saves);
    const { preset, stage } = choice;
    this.difficulty = new DifficultySystem(STAGES[stage]);
    this.arena = new ArenaBuilder(ARENAS[STAGES[stage].arena]);
    this.view.shakeScale = this.settings.shake;
    this.vfx.setBossWarning(this.settings.bossWarning);
    this.applyGraphics();
    this.audio.setLevels(this.settings);
    this.audio.playMusic('menu');
    this.input = new InputManager(canvas);
    this.intent = new SwitchIntent(this.input);
    this.gamepad = new GamepadInput(this.input, bus, () => this.run.isFrozen || !this.input.isAccepting);
    registerProceduralParts(this.assets);
    registerEnemyArt(this.assets);
    this.upgrades = new UpgradeSystem(this.difficulty, this.statSheet);
    this.partnerUpgrades = new UpgradeSystem(this.difficulty, this.partnerStats);
    this.player = new CharacterController(this.assets, preset, this.intent, this.arena, {
      onAttack: (step, aimX, aimZ) => this.actions.attack(step, aimX, aimZ),
      onCast: (kind) => {
        // Bát Hoang Lục Hợp chỉ hiện tên khi bắt đầu dịch chuyển.
        if (kind !== 'bagua') this.actions.announce(isManualSpell(kind) && this.run.spellTier(kind) > 0 ? EVOLVED_TITLES[kind] : kind);
      },
      // Phân thân (nếu có thẻ) tung cùng chiêu ngay sau người chơi.
      onSlam: (aimX, aimZ) => {
        this.boonAttacks.onSkillCast();
        this.actions.slam(aimX, aimZ);
        this.cloneArts.slam(aimX, aimZ);
      },
      onSwordStrike: (aimX, aimZ) => {
        this.boonAttacks.onSkillCast();
        this.actions.swordStrike(aimX, aimZ);
        this.cloneArts.swordStrike(aimX, aimZ);
      },
      onDragonPalm: (aimX, aimZ) => {
        this.boonAttacks.onSkillCast();
        this.actions.dragonPalm(aimX, aimZ);
        this.cloneArts.dragonPalm(aimX, aimZ);
      },
      // Vạn Kiếm Giáng Thế đi theo chiêu đã thật sự tung ra, chiêu bị ngắt giữa chừng không gọi kiếm.
      onBaguaStart: () => {
        this.boonAttacks.onSkillCast();
        this.actions.baguaStart();
      },
      onBaguaBlast: () => this.actions.baguaBlast(),
      onFreeze: () => {
        this.boonAttacks.onSkillCast();
        this.actions.freezeSpell();
      },
      onRain: () => {
        this.boonAttacks.onSkillCast();
        this.actions.rain();
      },
      onSpell: (id, aimX, aimZ) => {
        this.boonAttacks.onSkillCast();
        this.actions.castSpell(id, aimX, aimZ);
        this.cloneArts.castSpell(id, aimX, aimZ);
      },
      onDash: () => {
        this.actions.dash();
        // Trong thôn các hệ thống của ván không chạy, phân thân sẽ đứng kẹt lại.
        if (this.run.phase !== 'VILLAGE') this.bodySystem.dash();
        this.run.noteDash();
      },
      onFootstep: (foot) => this.actions.footstep(foot),
      onStateChange: (state, subState, previous) => {
        if (state === 'CAST_SKILL') this.audio.startChannel(CHANNEL_SECONDS / this.timeScale);
        else if (previous === 'CAST_SKILL') this.audio.stopChannel();
        bus.emit('state:change', { state, subState, previous });
      },
      onComboChange: (count) => bus.emit('combo:change', { count }),
      onHpChange: (hp, maxHp) => bus.emit('hp:change', { hp, maxHp }),
      onHit: (result, hit, damage) => {
        this.actions.hit(result, hit, damage);
        this.duel.count(result);
        // Đỡ được và độc ngấm không tính là trúng đòn.
        if ((result === 'HIT' || result === 'CRUSHED') && !hit.isLingering) {
          this.encounters.countHit();
          this.run.noteHit();
        }
      },
      // Số 0 nhạt ngay trên người là dấu vừa né được.
      onDodge: () => this.numbers.spawn(this.player.position.x, 1.9, this.player.position.z + 0.3, 0, 0x9fe8ff),
      onPoison: (event) => {
        if (event === 'tick') this.actions.poisonTick();
        else bus.emit('player:poison', { isPoisoned: event === 'start' });
      },
      onGuardBreak: () => this.actions.guardBreak(),
      onDeath: () => this.onPlayerDeath(),
      canHeal: () => !this.upgrades.blocksHealing,
      onLethal: () => {
        const ratio = this.upgrades.useRevive();
        if (ratio > 0) this.actions.reviveByPact();
        return ratio;
      },
    }, this.stats, (id) => this.upgrades.isUnlocked(id));
    const party = this.party = new Party(this.player, () => this.coop.party);
    // Đòn và đồ rơi tính theo chỉ số của người đang được xử lý.
    const mine = this.statSheet.values;
    const partners = this.partnerStats.values;
    const focusStats = { get stats() { return party.focus === party.home ? mine : partners; } };
    this.dummy = new TrainingDummy(
      {
        assets: this.assets,
        world: this.arena,
        vfx: this.vfx,
        billboard: this.player.rig.billboard.quaternion,
        playerPosition: this.player.position,
        getPlayerRadius: () => this.player.preset.radius,
        hitPlayer: (hit) => this.player.receiveHit(hit),
        onWarning: () => this.audio.play('warning'),
        onStrike: (kind) => this.onDummyStrike(kind),
      },
      DUMMY_SPAWN.x,
      DUMMY_SPAWN.z,
    );
    this.dummy.setActive(false);
    this.enemyRenderer = new EnemyRenderer(this.assets, HORDE.maxAlive);
    const { player, enemies, grid, arena, vfx, numbers, events, audio, stats, difficulty, upgrades, horde } = this;
    const { camera, fog } = this.view;
    const shake = (amount: number): void => this.view.shake(amount);
    const freeze = (seconds: number): void => {
      // Khựng hình làm lệch nhịp giữa hai máy.
      if (!this.run.isCoop) this.hitStop = seconds;
    };
    this.spawner = new SpawnSystem({ party, player, enemies, grid, arena, camera, fog, difficulty, events, horde });
    this.boss = new BossSystem({ get player() { return party.focus; }, enemies, arena, difficulty, events });
    this.barrier = new BossBarrierSystem({ player, arena, events });
    // Mưa của đối thủ được dựng sau, khi đã có trời, nên đưa vào qua một lớp gọi hộ.
    const foeRain = () => this.foeRain;
    this.duel = new DuelSystem(
      bus, this.boss, () => ({ equipped: this.upgrades.loadout, unlocked: this.run.unlocked }),
      { cast: (seconds) => foeRain().cast(seconds), get isRaining() { return foeRain().isRaining; } },
      () => this.announceFoe('rain'),
    );
    this.champions = new ChampionSystem({ enemies, difficulty, spawner: this.spawner, events });
    this.wanted = new WantedSystem({ bus, events, enemies, difficulty, spawner: this.spawner, isEnabled: () => this.run.hasWanted });
    this.chests = new ChestSystem({ party, arena, vfx, events });
    this.pickups = new PickupSystem({ party, player, arena, get stats() { return focusStats.stats; }, events });
    this.environment = new EnvironmentSystem({
      player, enemies, arena, vfx,
      playSound: (name) => audio.play(name),
      dropOrb: (x, z, xp) => this.pickups.drop(x, z, xp),
      hazards: () => this.hazards,
      isInert: () => this.run.isCoop,
    });
    this.items = new ItemSystem({ player, party, arena, pickups: this.pickups, vfx, numbers, events, dropScale: () => this.run.dropScale });
    this.combat = new CombatSystem({ party, level: () => upgrades.level, stage: () => this.difficulty.rules, get stats() { return focusStats.stats; }, get player() { return party.focus; }, enemies, grid, vfx, numbers, events, horde, environment: this.environment, onImmune: (_, element) => bus.emit('boss:immune', { element }), onElementWord: (enemy, word) => this.showElementWord(enemy, word) });
    this.setBonus = new SetBonusSystem({ events, combat: this.combat, enemies, player, vfx });
    this.hazards = new HazardSystem({ player, combat: this.combat, vfx, numbers, shake, playSound: (name) => audio.play(name) });
    this.skills = new SkillSystem({
      player, arena, vfx,
      combat: this.combat,
      stats,
      levels: upgrades.skillLevels,
      onFire: (id) => {
        const skill = SKILLS[id];
        if ('sound' in skill) audio.play(skill.sound);
      },
    });
    this.fiveElements = new FiveElementsSystem({
      player, vfx,
      combat: this.combat,
      stats,
      levels: upgrades.skillLevels,
      onActivate: () => {
        this.actions.announce('nguHanh');
        audio.play('lotus');
      },
      onPetal: (element) => {
        audio.play(FIVE_SOUNDS[element]);
        shake(0.28);
      },
    });
    this.skinSkills = new SkinSkillSystem({
      player, vfx, shake,
      combat: this.combat,
      environment: this.environment,
      conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
      playSound: (name) => audio.play(name),
    });
    this.sword = new SwordStrikeSystem({ player, arena, vfx, combat: this.combat, isEvolved: () => this.run.spellTier('sword') > 0 });
    this.dragon = new DragonSystem({
      player, arena, vfx,
      combat: this.combat,
      onDepart: () => {
        audio.play('dash');
        shake(0.35);
      },
      onBlast: () => {
        audio.play('slam');
        shake(0.8);
        freeze(0.07);
      },
    });
    this.bagua = new BaguaSystem({
      player, arena, vfx,
      combat: this.combat,
      onBlink: () => this.audio.play('blink'),
    });
    this.freezeSpell = new FreezeSystem({
      player, arena, enemies, vfx,
      combat: this.combat,
      onBurst: () => {
        audio.play('freezeBurst');
        shake(0.35);
      },
    });
    this.scene.background = this.background;
    this.sky = new SkyMood({
      sun: this.view.sun,
      skyLight: this.skyLight,
      skies: [this.background, fog.color],
      setExposure: (scale) => this.graphics.setExposure(scale),
    });
    this.rain = new RainSystem({
      player, horde,
      sky: this.sky,
      stats: this.statSheet,
      onChange: () => this.run.emitProgress(),
    });
    this.foeRain = new RainSystem({ player, sky: this.sky, onChange: () => {} });
    this.spells = new SpellSystem({
      player, arena, vfx,
      combat: this.combat,
      events: this.events,
      sky: this.sky,
      tierOf: (id) => this.run.spellTier(id),
      onPulse: ({ sound, shake: amount }) => {
        audio.play(sound);
        shake(amount);
      },
    });
    this.applyAtmosphere(ARENAS[STAGES[stage].arena]);
    this.bullets = new EnemyBulletSystem({ get player() { return party.focus; }, party, arena, vfx, get stats() { return focusStats.stats; }, combat: this.combat });
    this.bossSwords = new BossSwordArt(this.assets, enemies, vfx, this.sky);
    const trenches = this.trenches = new SwordTrenches(party, this.combat);
    const strikes = new SkyStrikes({
      party, arena, vfx,
      combat: this.combat,
      onStrike: () => {
        audio.play('thunder');
        shake(0.3);
      },
    });
    this.mimicArts = new MimicArts({ arena, vfx, combat: this.combat, playSound: (name) => audio.play(name), shake });
    this.venomPools = new VenomPools({ party, combat: this.combat });
    this.boneWhip = new BoneWhipArt();
    this.soulChains = new SoulChainArt();
    this.devourArt = new DevourArt();
    this.soulBanner = new SoulBannerArt();
    this.shroud = new BossShroud({ enemies, chains: this.soulChains, vfx, sky: this.sky });
    this.soulRite = new SoulRiteSystem({
      chains: this.soulChains,
      get player() { return party.focus; },
      party, arena, vfx,
      combat: this.combat,
      bullets: this.bullets,
      spawner: this.spawner,
      isBlocked: () => this.enemyAttacks.isExclusiveActive,
    });
    const special: EnemyAttackContext = {
      get player() { return party.focus; },
      party, arena, vfx, enemies,
      isFloorBusy: () => strikes.isActive || this.anomalies.isStriking || frenzy.isActive,
      combat: this.combat,
      bullets: this.bullets,
      swords: this.bossSwords,
      trenches,
      onLockdown: (seconds) => {
        this.bullets.reset();
        trenches.reset();
        this.venomPools.reset();
        for (const enemy of enemies.active) if (!enemy.isBoss) enemy.stun(seconds, true);
      },
      onShout: ({ id }, voice) => {
        // Loại `story` để tiếng hô không bị bỏ qua vì vừa có giọng khác.
        this.audio.playVoice(`assets/audio/${voice}.mp3`, 'story');
        bus.emit('boss:shout', { id: id as BossId });
        bus.emit('boss:crush', {});
        this.audio.play('warning');
      },
      onTaunt: ({ id }) => bus.emit('boss:shout', { id: id as BossId }),
      whip: this.boneWhip,
      chains: this.soulChains,
      devour: this.devourArt,
      banner: this.soulBanner,
      elder: this.elderArt,
      onQuake: shake,
      rite: this.soulRite,
      effects: this.moveEffects,
      pools: this.venomPools,
      strikes,
      mimic: this.mimicArts,
      dt: 0,
      onWarning: (warned) => {
        if (warned.isMajor) this.audio.play('warning');
        if (warned.kind === 'guardCrush') bus.emit('boss:crush', {});
        if (warned.kind === 'mimic') this.announceFoe(warned.spell);
      },
      onStrike: (special) => {
        audio.play(special.sound);
        if (special.shake) shake(special.shake);
      },
    };
    const frenzy = new FrenzySystem(special);
    this.enemyAttacks = new EnemyAttackSystem(special);
    this.tribulation = new TribulationSystem({
      player, difficulty, strikes,
      rank: () => (this.run.isCoop && player.isDead ? 0 : upgrades.pacts.length),
      isBlocked: () => this.enemyAttacks.isExclusiveActive || frenzy.isActive,
      onWarning: () => audio.play('warning'),
    });
    const createTribulation = (who: CharacterController): TribulationSystem => new TribulationSystem({
      player: who, difficulty,
      strikes: new SkyStrikes({
        party, arena, vfx, combat: this.combat,
        onStrike: () => {
          audio.play('thunder');
          shake(0.3);
        },
      }),
      rank: () => (who.isDead ? 0 : this.partnerUpgrades.pacts.length),
      isBlocked: () => this.enemyAttacks.isExclusiveActive || frenzy.isActive,
      onWarning: () => audio.play('warning'),
    });
    this.anomalies = new AnomalySystem({
      player, difficulty, stats: this.statSheet, combat: this.combat,
      strikes: new SkyStrikes({
        party, arena, vfx, combat: this.combat,
        onStrike: (x, z, radius) => {
          audio.play('thunder');
          shake(0.2);
          this.anomalies.strikeHorde(x, z, radius);
        },
      }),
      isBlocked: () => this.enemyAttacks.isExclusiveActive || frenzy.isActive || strikes.isActive,
      conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
    });
    this.boonAttacks = new BoonAttacks({
      player, arena, combat: this.combat, vfx, stats, events, playSound: (name) => audio.play(name), shake,
      random: () => (this.run.isCoop ? this.coopCards.randomFor(player) : gameRandom()),
      level: () => this.upgrades.level,
      clearBullets: (x, z, radius) => this.bullets.dispelWithin(x, z, radius),
      conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
    });
    this.cloneArts = new CloneArts({
      player, arena, vfx, stats, events,
      attacks: this.boonAttacks,
      combat: this.combat,
      environment: this.environment,
      conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
      isFiveElements: () => this.fiveElements.isActive,
      tierOf: (id) => this.run.spellTier(id),
    });
    this.bodySystem = new BodySystem({ player, sheet: this.statSheet, enemies: this.enemies, spawner: this.spawner, combat: this.combat, vfx, stats, playSound: (name) => audio.play(name), shake });
    this.actions = new PlayerActions({
      isFiveElements: () => this.fiveElements.isActive,
      skinSkills: this.skinSkills,
      boons: this.boonAttacks,
      bus, audio, player, camera, vfx, numbers, stats, shake, freeze,
      combat: this.combat,
      sword: this.sword,
      dragon: this.dragon,
      bagua: this.bagua,
      freezeSpell: this.freezeSpell,
      rain: this.rain,
      spells: this.spells,
    });
    this.serpent = new SerpentBossSystem({
      get player() { return party.focus; },
      party, arena, vfx, shake, difficulty, events,
      sky: this.sky,
      onRoar: () => audio.play('serpentRoar'),
      onThunder: () => audio.play('farThunder'),
      onBreach: () => audio.play('fissure'),
      addTarget: (target) => this.combat.addTarget(target),
      // Compile ngay lúc còn đánh quái, để trận không khựng khi rồng ra.
      onLoaded: () => this.graphics.compile(this.scene, camera),
    });
    this.boons = new BoonSystem({ player, difficulty: this.difficultyFor(0), stats: this.statSheet, attacks: this.boonAttacks, summonChampion: () => this.champions.summonExtra() });
    this.pearl = new PearlSystem({ player, enemies, bullets: this.bullets, pools: this.venomPools, vfx });
    this.encounters = new EncounterSystem({
      party,
      partnerStats: this.partnerStats,
      bus, events, player, arena, vfx, difficulty,
      combat: this.combat,
      stats: this.statSheet,
      isEligible: () => this.run.hasEncounters,
      dropChest: (x, z) => this.chests.drop(x, z),
      addStones: (amount) => this.run.addStones(amount),
      stageMinutes: () => this.difficulty.durationMinutes,
      playSound: (name) => audio.play(name),
    });
    this.extreme = new ExtremeSystem({
      scene: this.scene, events, player, stats: this.statSheet,
      enemies: () => enemies.active,
      isUnlocked: () => this.run.hasExtreme,
      burst: () => this.burstExtreme(),
      execute: (enemy) => this.executeByExtreme(enemy),
      onDeathCast: (isFirst) => {
        audio.play('thunder');
        if (isFirst) {
          bus.emit('extreme:death', null);
          audio.playVoice(EXTREME.death.voice, 'shout');
        }
        this.view.shake(isFirst ? 0.45 : 0.2);
      },
      onChange: (state, uses) => {
        bus.emit('extreme:change', { state, uses });
        if (state === 'ready') audio.play('reward');
      },
    });
    this.elixirs = new ElixirSystem({ bus, events, player, stats: this.statSheet });
    this.systems = [
      // Đứng đầu: về đầu ván thì điểm thẻ phải về 0 trước khi `SpawnSystem` chốt lại độ khó.
      this.boons, this.barrier, this.spawner, this.duel, this.boss, this.champions, this.wanted, new EnemyAuraSystem(enemies, vfx), this.extreme, this.enemyAttacks, this.soulRite, this.boneWhip, this.shroud, this.soulChains, this.devourArt, this.soulBanner, this.elderArt, this.mimicArts, this.serpent, frenzy, this.tribulation, this.anomalies, this.bullets, this.moveEffects, this.venomPools, this.bossSwords, trenches, this.combat, new AfflictionSystem(enemies, this.combat), this.setBonus, this.actions, this.boonAttacks,
      this.skills, this.fiveElements, this.skinSkills, this.sword, this.dragon, this.bagua, this.freezeSpell, this.rain, this.foeRain, this.spells, this.cloneArts, this.bodySystem, this.environment, this.hazards, this.pickups, this.items, this.chests, this.encounters, this.pearl, this.elixirs,
    ];
    this.systems.push(new MindSeaSystem(arena, this.sky, events));
    const solo = new Set<GameSystem>([
      this.boons, this.duel, this.wanted, this.extreme, this.tribulation, this.anomalies, this.setBonus, this.actions, this.boonAttacks,
      this.skills, this.fiveElements, this.skinSkills, this.sword, this.dragon, this.bagua, this.freezeSpell, this.rain, this.foeRain,
      this.spells, this.cloneArts, this.bodySystem, this.environment, this.hazards,
      this.pearl, this.elixirs,
    ]);
    this.coopSystems = this.systems.filter((system) => !solo.has(system));
    this.mist = new AnomalyMist(player.position);
    // Đạn và phi kiếm của địch là hình đặc, phải thấy rõ trong sương.
    AnomalyMist.lift(this.bullets.mesh, this.boneWhip.group, this.soulRite.group, this.shroud.group, this.soulChains.mesh, this.devourArt.group, this.soulBanner.group, this.elderArt.group, this.bossSwords.group, this.moveEffects.group);
    this.intro = new BossIntro(bus, () => this.input.clearPresses());
    this.run = new RunFlow({
      bus, events, audio, player, upgrades, partnerUpgrades: this.partnerUpgrades, difficulty,
      boons: this.boons,
      input: this.input,
      saves: this.saves,
      stats: this.statSheet,
      combat: this.combat,
      setDuel: (isDuel) => {
        this.duel.isActive = this.spawner.isHeld = isDuel;
      },
      duelHits: () => this.duel.hitCount,
      applyGearSets: (tiers) => this.applyGearSets(tiers),
      showDrop: (grade, x, z) => {
        const rank = GEAR_GRADES.indexOf(grade);
        const color = new THREE.Color(GRADE_COLORS[rank]).getHex();
        // Phẩm càng cao thì càng nhiều vòng và tia; Thiên rung cả màn.
        for (let ring = 0; ring <= rank; ring++) this.vfx.shockwave(x, z, 1 + ring * 0.8, color);
        this.vfx.sparkBurst(x, 0.8, z + 0.2, 0, 8 + rank * 10, color);
        if (grade === 'heaven') this.view.shake(0.4);
      },
      elixirs: this.elixirs,
      showCrystal: (level, x, z) => {
        const color = CRYSTAL_COLORS[level - 1];
        this.vfx.sparkBurst(x, 0.6, z + 0.2, 0, 4 + level * 2, color);
        if (level >= 3) this.vfx.shockwave(x, z, 0.5 + level * 0.15, color);
      },
      showAnomaly: (id) => {
        this.combat.elementScale = (id && ANOMALIES[id].elementDamage) || {};
        this.publishDamageScale();
        this.sky.setBloodMoon(id === 'bloodMoon' ? 1 : 0);
        this.isMisty = id === 'mist';
        this.sky.setTempest(id === 'thunder' ? 1 : 0);
        this.anomalies.set(id);
        this.mist.setOn(this.isMisty, [this.enemyRenderer.group, this.arena.group, this.environment.group, this.hazards.group]);
        this.requestRender();
      },
      resetSystems: () => {
        this.hitStop = 0;
        this.intro.reset();
        this.numbers.clear();
        this.coopRevive.reset();
        this.partnerArrow.mesh.visible = false;
        for (const system of this.systems) system.reset();
      },
      hasDebugAdvantage: () => player.isImmortal || this.timeScale !== TIME_SCALE.default || !this.spawner.isEnabled
        || this.dragon.turns !== DRAGON_PALM.orbit.turns,
    }, choice);
    this.story = new StoryFlow({
      bus, events, player,
      input: this.input,
      saves: this.saves,
      run: this.run,
      scene: this.village,
      travel: (destination) => this.loading.requestStart(destination),
      preload: (destination) => this.loading.preload(destination),
    });
    this.rite = new TribulationRite({
      bus, events, player, vfx, audio, shake,
      input: this.input,
      saves: this.saves,
      run: this.run,
      story: this.story,
      sky: this.sky,
      travel: () => this.loading.requestStart('tam_ma'),
    });
    this.testRoom = import.meta.env.DEV
      ? new TestRoom({
        applyGearSets: (tiers) => this.applyGearSets(tiers),
        forceEvolution: (isOn) => { this.run.isEvolutionForced = isOn; },
        applyBodyKeystones: (isWave) => {
          this.player.body = { ...NO_BODY_PERKS, isDecoy: true, isWave };
          this.player.rig.setBodyAura(isWave ? 'than' : 'vuong');
        },
        bus, events, player, enemies, arena, difficulty, upgrades,
        boons: this.boons,
        encounters: this.encounters,
        extreme: this.extreme,
        wanted: this.wanted,
        run: this.run,
        spawner: this.spawner,
        boss: this.boss,
        combat: this.combat,
        skills: this.skills,
        travel: (id) => this.loading.requestStart(id),
        setTimeScale: (value) => this.setTimeScale(value),
      })
      : null;
    this.trainer = import.meta.env.DEV
      ? new Trainer({
        bus, run: this.run, saves: this.saves,
        isBusy: () => this.story.isTalking || this.story.isFilmPlaying || this.rite.isActive || this.loading.isWaiting,
        openMenu: () => this.openMenu(),
        refreshVillage: () => {
          this.story.refresh();
          this.dressVillage();
        },
      })
      : null;
    this.cloud = new CloudSync({
      bus,
      saves: this.saves,
      canApply: () => this.run.phase === 'MENU' && !this.loading.isWaiting && !this.story.isFilmPlaying,
      onApplied: () => this.run.reopenSlot(),
    });
    const createBoons = (who: CharacterController): { boons: BoonSystem; attacks: BoonAttacks; clones: CloneArts } => {
      const attacks = new BoonAttacks({
        player: who, arena, combat: this.combat, vfx, stats: this.partnerStats.values, events, playSound: (name) => audio.play(name), shake: () => {},
        random: () => this.coopCards.randomFor(who),
        level: () => this.partnerUpgrades.level,
        clearBullets: (x, z, radius) => this.bullets.dispelWithin(x, z, radius),
        conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
      });
      const clones = new CloneArts({
        player: who, arena, vfx, stats: this.partnerStats.values, events,
        attacks,
        combat: this.combat,
        environment: this.environment,
        conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
        isFiveElements: () => false,
        tierOf: (id) => this.coop.partnerTier(id),
      });
      const boons = new BoonSystem({ player: who, difficulty: this.difficultyFor(1), stats: this.partnerStats, attacks, summonChampion: () => this.champions.summonExtra() });
      return { boons, attacks, clones };
    };
    const createPartner = (preset: PresetId): CoopPartner => this.partner ??= createCoopPartner({
      bus, events, audio, camera, enemies,
      assets: this.assets, world: this.arena, arena: this.arena, vfx: this.vfx, numbers: this.numbers, combat: this.combat, horde: this.horde,
      sky: this.sky, environment: this.environment, conduct: (x, z, radius) => this.hazards.conduct(x, z, radius),
      modifiers: this.partnerStats.values, stats: this.partnerStats, upgrades: this.partnerUpgrades,
      tierOf: (id) => this.coop.partnerTier(id), countHit: () => this.encounters.countHit(), createTribulation, createBoons,
    }, preset);
    this.coopRevive = new CoopRevive(this.vfx);
    this.scene.add(this.partnerArrow.mesh);
    this.coopCards = new CoopCards({
      bus, upgrades: this.upgrades, partnerUpgrades: this.partnerUpgrades, partnerStats: this.partnerStats, skills: this.skills, skipHeal: SKIP_HEAL, maxedHeal: MAXED_HEAL, events,
      onChest: (isOpen) => {
        if (isOpen) this.audio.stopChannel();
        else {
          this.audio.stopWheel();
          this.input.clearPresses();
        }
        this.audio.setMusicDucked(isOpen);
      },
      arts: [this.skinSkills, this.sword, this.dragon, this.bagua, this.freezeSpell, this.rain, this.spells, this.tribulation],
      boons: this.boons,
      gifts: [this.boons, this.boonAttacks, this.cloneArts],
      partner: () => this.partner!,
      changed: () => this.run.emitProgress(),
    });
    this.coop = new CoopFlow({
      intent: this.intent,
      partner: createPartner,
      step: (dt, party) => this.stepCoop(dt, party),
      hash: (party, randomState) => this.hashCoop(party, randomState),
      bus,
      input: this.input,
      player: this.player,
      scene: this.scene,
      bag: () => this.run.coopBag(),
      isFinished: () => this.run.outcome !== null,
      cards: this.coopCards,
      accessToken: () => this.cloud.accessToken(),
      travel: (stage) => this.loading.requestStart(stage),
      dress: () => this.graphics.keepColors(this.scene, this.arena.group, this.environment.group),
    });
    this.loading = new LoadingFlow({
      bus, arena,
      shared: new LoadTracker([...characterSheetTasks(this.assets), ...enemySpriteTasks(this.assets), this.village.load]),
      applyAtmosphere: (definition) => this.applyAtmosphere(definition),
      warmUp: () => this.graphics.render(this.scene, camera),
      onSharedReady: () => bus.emit('portraits:change', drawEnemyPortraits(this.assets)),
      begin: (id) => {
        if (id === 'village' || id === 'market') {
          this.story.enter(id);
          this.dressVillage(); // Sân có thể đã tải sẵn từ trước khi đổi ô lưu.
        } else if (id === 'tam_ma') this.run.startDuel();
        else if (this.coop.isPending(id)) {
          this.run.startCoop(id);
          this.coop.begin();
        } else this.run.start(id);
        // Người chơi đã sang cửa sổ khác trong lúc chờ tải. Trận chung không dừng, để bạn chơi không phải nhìn mình đứng im.
        if (!document.hasFocus() && !this.run.isCoop) this.run.setPaused(true);
      },
    });
    this.frameContext = this.createFrameContext();
    const { frameContext, run } = this;
    // Người chơi của máy này gục thì trận vẫn chạy cho cả hai.
    this.coopFrame = { camera: frameContext.camera, billboard: frameContext.billboard, get isRunning() { return run.isRunning; }, canFight: true };
    // Người nghe được gọi theo thứ tự đăng ký: phản hồi trước, rồi mới tới phần kết thúc ván.
    connectRunFeedback(events, { audio, vfx, shake, now: () => this.elapsed });
    this.connectRunEvents();

    this.input.setEnabled(false);
    this.buildScene();
    this.subscriptions = [
      bus.on('cmd:trigger', ({ action }) => {
        if (!this.run.isRunning) return;
        // Lệnh này bỏ qua hồi chiêu và nạp đầy linh lực.
        this.run.markAssisted();
        this.player.trigger(action);
      }),
      bus.on('cmd:preset', ({ preset: id }) => this.run.changePreset(id)),
      bus.on('cmd:hair', ({ isBlack }) => this.run.setBlackHair(isBlack)),
      bus.on('cmd:loadout', ({ loadout, isPractice }) => this.run.setLoadout(loadout, isPractice)),
      bus.on('cmd:skills', ({ skills, isPractice }) => this.run.setSkills(skills, isPractice)),
      bus.on('cmd:start', ({ stage: id, tier }) => {
        // Màn còn khoá thì bỏ qua.
        if (!this.run.isOpen(id)) return;
        this.coop.leave();
        this.testRoom?.leave();
        this.run.setTier(tier ?? 'normal');
        this.story.startStage(id);
      }),
      bus.on('cmd:village', ({ hub }) => {
        if (hub === 'market' && !this.run.canVisitMarket) return;
        this.coop.leave();
        this.testRoom?.leave();
        this.setDummy({ isActive: false });
        this.loading.requestStart(hub ?? 'village');
      }),
      bus.on('cmd:tribulation', () => this.rite.start()),
      bus.on('cmd:tribulation-skip', () => this.rite.skip()),
      bus.on('cmd:breakthrough', () => {
        if (this.rite.isActive) return;
        const reached = this.run.breakthrough();
        if (reached) this.rite.celebrate(reached.grade, reached.challenges);
      }),
      bus.on('cmd:village-preload', () => this.loading.preload('village')),
      bus.on('cmd:film', (at) => this.narrate(at)),
      bus.on('cmd:film-end', () => this.story.endFilm()),
      bus.on('cmd:talk', () => this.story.talk()),
      bus.on('cmd:bounty-claim', ({ id, element }) => this.run.claimBounty(id, element)),
      bus.on('cmd:manual-evolve', ({ spell }) => this.run.evolveSpell(spell)),
      bus.on('cmd:village-panel', ({ isOpen }) => this.story.setPanelOpen(isOpen)),
      bus.on('cmd:cultivate', () => this.run.cultivate()),
      bus.on('cmd:foundation-train', () => this.run.trainFoundation()),
      bus.on('cmd:loadout-seen', () => this.run.markLoadoutSeen()),
      bus.on('cmd:challenges-seen', () => this.run.markChallengesSeen()),
      bus.on('cmd:body-refund-seen', () => this.run.markBodyRefundSeen()),
      bus.on('cmd:perks-seen', ({ ids }) => this.run.markPerksSeen(ids)),
      bus.on('cmd:herb-fuse', ({ grade }) => this.run.fuseHerb(grade)),
      bus.on('cmd:pill-buy', () => this.run.buyPill()),
      bus.on('cmd:gear-equip', ({ uid }) => this.run.changeGear(() => equipDeal(uid))),
      bus.on('cmd:gear-unequip', ({ slot }) => this.run.changeGear(() => unequipDeal(slot))),
      bus.on('cmd:gear-lock', ({ uid }) => this.run.changeGear(() => lockDeal(uid))),
      bus.on('cmd:gear-sell', ({ uid }) => this.run.changeGear((bag) => sellDeal(bag, uid))),
      bus.on('cmd:gear-sell-many', ({ uids }) => this.run.changeGear((bag) => sellManyDeal(bag, uids))),
      bus.on('cmd:body-open', ({ node }) => this.run.changeBody(openBodyDeal(node))),
      bus.on('cmd:body-reset', () => this.run.changeBody(resetBodyDeal())),
      bus.on('cmd:gear-fuse', ({ uids }) => this.run.fuseGear(uids)),
      bus.on('cmd:gear-swap', ({ take, sell }) => this.run.swapGear(take, sell)),
      bus.on('cmd:gear-enhance', ({ uid, bet }) => this.run.enhanceGear(uid, bet)),
      bus.on('cmd:gear-transfer', ({ from, to }) => this.run.transferEnhance(from, to)),
      bus.on('cmd:gear-extract', ({ uid }) => this.run.extractCrystals(uid)),
      bus.on('cmd:crystal-buy', ({ count }) => this.run.buyCrystals(count)),
      bus.on('cmd:alchemy-brew', ({ id }) => this.run.brew(id)),
      bus.on('cmd:alchemy-reveal', ({ isSuccess }) => this.run.revealBrew(isSuccess)),
      bus.on('cmd:alchemy-slot', ({ slot, id }) => this.run.slotElixir(slot, id)),
      bus.on('cmd:alchemy-carry', ({ id }) => this.run.carryElixir(id)),
      bus.on('cmd:recipe-buy', ({ id }) => this.run.buyRecipe(id)),
      bus.on('cmd:material-sell', ({ id, count }) => this.run.sellMaterial(id, count)),
      bus.on('cmd:herb-sell', ({ grade }) => this.run.sellHerb(grade)),
      bus.on('cmd:elixir', ({ slot }) => this.run.useElixir(slot)),
      bus.on('cmd:crystal-fuse', ({ realm, level, times }) => this.run.fuseCrystals(realm, level, times)),
      bus.on('cmd:crystal-split', ({ realm, level, times }) => this.run.splitCrystals(realm, level, times)),
      bus.on('cmd:dialogue-end', () => this.story.endDialogue()),
      bus.on('cmd:load-retry', () => this.loading.retry()),
      bus.on('cmd:load-skip', () => this.loading.skip()),
      bus.on('cmd:intro-skip', () => {
        if (!this.run.isFrozen) this.intro.skip();
      }),
      bus.on('cmd:restart', () => {
        if (this.run.phase !== 'VILLAGE' && !this.run.isCoop) this.run.restart();
      }),
      bus.on('cmd:menu', () => this.openMenu()),
      bus.on('cmd:boss', () => {
        if (!this.run.isRunning) return;
        this.run.markAssisted();
        this.spawner.startBossPhase();
      }),
      bus.on('cmd:champion', () => {
        if (!this.run.isRunning) return;
        this.run.markAssisted();
        this.champions.summon();
      }),
      bus.on('cmd:pact', () => this.run.takePact()),
      bus.on('cmd:immortal', ({ isImmortal }) => {
        this.player.isImmortal = isImmortal;
        if (isImmortal) this.run.markAssisted();
        bus.emit('immortal:change', { isImmortal });
      }),
      ...this.listenToTests(),
      bus.on('cmd:anomaly-force', ({ id }) => {
        if (import.meta.env.DEV) this.run.forceAnomaly(id);
      }),
      bus.on('cmd:anomaly-set', ({ id }) => {
        if (!import.meta.env.DEV) return;
        this.run.setAnomaly(id);
        this.requestRender();
      }),
      bus.on('cmd:settings', (settings) => this.setSettings(settings)),
      bus.on('cmd:slot', ({ slot }) => this.run.selectSlot(slot)),
      bus.on('cmd:slot-delete', ({ slot }) => this.run.deleteSlot(slot)),
      bus.on('cmd:slot-export', ({ slot }) => void this.exportSlot(slot)),
      bus.on('cmd:slot-import', ({ slot, data }) => void this.importSlot(slot, data)),
      bus.on('save:change', () => this.refreshRealm(), { replay: true }),
      bus.on('settings:change', () => this.refreshRealm()),
      bus.on('cmd:timescale', ({ value }) => this.setTimeScale(value)),
      bus.on('cmd:dragon-turns', ({ turns }) => this.setDragonTurns(turns)),
      bus.on('cmd:dummy', (options) => this.setDummy(options)),
      bus.on('cmd:horde', ({ isEnabled }) => {
        if (!isEnabled) this.run.markAssisted();
        this.spawner.setEnabled(isEnabled);
      }),
      bus.on('cmd:horde-burst', ({ count }) => {
        this.run.markAssisted();
        this.spawner.burst(Math.min(HORDE.maxAlive, Math.max(0, count)));
      }),
      bus.on('cmd:upgrade', ({ index }) => (this.run.isCoop ? this.coop.pick(index) : this.run.chooseUpgrade(index))),
      bus.on('cmd:cards', () => this.run.requestCards()),
      bus.on('cmd:extreme', () => this.castExtreme()),
      bus.on('cmd:reroll', () => (this.run.isCoop ? this.coop.pick(REROLL_PICK) : this.run.rerollUpgrades())),
      bus.on('cmd:skip', () => (this.run.isCoop ? this.coop.pick(SKIP_PICK) : this.run.skipUpgrade())),
      bus.on('cmd:chest-cue', (cue) => {
        if (this.run.isOpeningChest || this.run.isCoop) this.audio.playChest(cue);
      }),
      bus.on('cmd:chest-close', () => (this.run.isCoop ? this.coop.pick(CHEST_PICK) : this.run.closeChest())),
      bus.on('cmd:pearl', ({ isUsed }) => this.answerPearl(isUsed)),
      bus.on('cmd:boon', ({ index }) => this.run.chooseBoon(index)),
      bus.on('cmd:boon-reroll', () => this.run.rerollBoons()),
      bus.on('cmd:trainer-boon-all', ({ isOn }) => {
        if (!import.meta.env.DEV) return;
        this.run.setAllBoons(isOn);
        this.requestRender();
      }),
      bus.on('cmd:trainer-pact', ({ id, isOn }) => this.run.setPact(id, isOn)),
      bus.on('cmd:trainer-boon', ({ id, isOn }) => {
        if (!import.meta.env.DEV) return;
        this.run.setBoon(id, isOn);
        this.requestRender();
      }),
      bus.on('cmd:pause', ({ isPaused }) => {
        // Đang nghe thoại thì nhân vật đã đứng yên, và phím thuộc về khung thoại.
        if (!this.story.isTalking) this.run.setPaused(isPaused);
      }),
      bus.on('cmd:level-up', () => {
        if (!this.run.isRunning) return;
        this.run.markAssisted();
        events.emit('xp:collected', this.upgrades.xpNeeded - this.upgrades.xp);
      }),
      bus.on('cmd:camera', (settings) => this.setCamera(settings)),
      bus.on('cmd:fog', ({ isEnabled }) => {
        this.view.isFogEnabled = isEnabled;
        this.requestRender();
        bus.emit('fog:change', { isEnabled });
      }),
      bus.on('cmd:sprite-effects', ({ isEnabled }) => {
        this.vfx.isSpriteEnabled = isEnabled;
        bus.emit('sprite-effects:change', { isEnabled });
      }),
      bus.on('cmd:sprite-preview', ({ id }) => this.previewSprite(id)),
    ];
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    const { signal } = this.abort;
    // Mất hình (driver đồ hoạ khởi động lại) thì dừng ván, để người chơi không chết trong lúc không thấy gì.
    canvas.addEventListener('webglcontextlost', () => this.run.setPaused(true), { signal });
    canvas.addEventListener('webglcontextrestored', () => {
      this.arena.setEnvironment(this.graphics.bakeEnvironment());
      this.requestRender();
    }, { signal });
    this.resize();
    this.emitSnapshot();
  }

  /** Bắt đầu vòng lặp. Gọi lại khi đang chạy thì không có tác dụng. */
  start(): void {
    if (this.frame !== 0 || this.isDisposed) return;
    SandboxEngine.activeLoops++;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.tick);
    this.cloud.start();
  }

  /** Đăng ký một mục tiêu mà đòn của người chơi có thể trúng. Trả về hàm huỷ đăng ký. */
  addTarget(target: CombatTarget): () => void {
    return this.combat.addTarget(target);
  }

  /** Hiệu ứng, hệ số hệ Hỏa và hào quang của mốc bộ trang bị đang mặc. */
  private applyGearSets(tiers: SetTiers): void {
    this.setBonus.setTiers(tiers);
    this.combat.gearScale = tiers.fire >= 2 ? { fire: 1 + SET_BONUS.fire.elementDamage } : {};
    this.player.rig.setGearAura(tiers);
    this.publishDamageScale();
  }

  /** Gộp hai hệ số theo hệ đang có rồi báo cho UI. */
  private publishDamageScale(): void {
    const { elementScale, gearScale } = this.combat;
    const scale = { ...elementScale };
    for (const element of Object.keys(gearScale) as (keyof typeof gearScale)[]) scale[element] = (scale[element] ?? 1) * (gearScale[element] ?? 1);
    this.bus.emit('damage:scale', scale);
  }

  /** Dừng vòng lặp và giải phóng mọi listener, tài nguyên GPU và audio node. Gọi hai lần vẫn an toàn. */
  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    if (this.frame !== 0) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      SandboxEngine.activeLoops--;
    }
    this.subscriptions.forEach((unsubscribe) => unsubscribe());
    this.coop.dispose();
    this.partner?.dispose();
    for (const object of this.partner?.objects ?? []) disposeObject(object);
    this.cloud.dispose();
    this.realmPlate.dispose();
    this.bodyPlate.dispose();
    this.resizeObserver.disconnect();
    this.abort.abort();
    this.events.dispose();
    for (const system of this.systems) system.dispose?.();
    this.gamepad.dispose();
    this.input.dispose();
    this.audio.dispose();
    this.vfx.sprites.dispose();
    this.arena.dispose();
    this.enemyRenderer.dispose();
    this.player.dispose();
    this.dummy.dispose();
    disposeObject(this.scene);
    this.view.sun.dispose();
    this.assets.dispose();
    this.graphics.dispose();
    this.renderer.dispose();
    // StrictMode dùng lại cùng canvas, và context đã mất thì không khôi phục được, nên chỉ trả
    // context khi canvas thật sự đã rời khỏi trang.
    if (!this.canvas.isConnected) this.renderer.forceContextLoss();
  }

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    if (!this.isCompiled) {
      // Compile trước các VFX đang ẩn để tránh khựng ở lần dùng đầu. Làm ở đây chứ không ở
      // constructor, để instance bị StrictMode bỏ đi không phải compile gì.
      this.isCompiled = true;
      this.graphics.keepColors(this.scene, this.arena.group, this.environment.group);
      this.arena.setEnvironment(this.graphics.bakeEnvironment());
      this.graphics.compile(this.scene, this.view.camera);
      this.vfx.sprites.load((texture) => this.renderer.initTexture(texture));
      this.loading.preload(this.run.stage);
    }
    // Timestamp của rAF có thể sớm hơn một chút so với performance.now() lấy trong start().
    const realDt = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const cameraDt = Math.min(realDt, MAX_STEP);
    const isStopped = this.hitStop > 0;
    this.hitStop -= cameraDt;
    const dt = cameraDt * this.timeScale * (isStopped ? HIT_STOP_SCALE : 1) * (this.run.outcome ? BOSS_FLOW.endingTimeScale : 1);
    this.elapsed += cameraDt;
    this.loading.update(realDt);
    // Đọc cả lúc game đang dừng, để nút Menu của tay cầm mở lại được.
    this.gamepad.update();

    // Mở bảng chọn ở đầu frame, khi mọi hệ thống đã xong lượt trước.
    if (!this.run.isFrozen && !this.intro.isPlaying) this.run.offerPending();
    const isFrozen = this.run.isFrozen;
    if (!isFrozen) {
      if (this.run.phase === 'VILLAGE') this.simulateVillage(dt);
      else if (this.intro.isPlaying) this.playIntro(cameraDt);
      else if (this.run.isCoop) this.simulateCoop(cameraDt);
      else this.simulate(dt);
      this.run.advanceEnding(cameraDt);
    }
    // Dừng game thì tiếng mưa cũng im.
    this.audio.setRain(isFrozen ? 0 : Math.max(this.rain.level, this.foeRain.level));
    this.updateCamera(cameraDt);
    this.mist.mesh.visible = this.isMisty && this.intro.focus === null;
    const { rig, position } = this.player;
    this.realmPlate.mesh.visible = this.run.phase !== 'MENU' && this.intro.focus === null && rig.root.visible;
    this.realmPlate.update(isFrozen ? 0 : cameraDt, position, rig.root.scale.y, rig.billboard.quaternion, this.view.camera);
    // Danh hiệu Thể Tu theo luật thân thể đang dùng, nên Phòng thử cũng hiện.
    const { isWave, isDecoy } = this.player.body;
    const tier = isWave ? 'than' : isDecoy ? 'vuong' : null;
    this.bodyPlate.set(tier, tier ? LOCALES[this.settings.lang].body.tiers[tier].name : '');
    this.bodyPlate.mesh.visible = this.bodyPlate.isWorn && this.realmPlate.mesh.visible;
    this.bodyPlate.update(isFrozen ? 0 : cameraDt, position, rig.root.scale.y, rig.billboard.quaternion, this.view.camera);
    if (!isFrozen) this.mist.update(cameraDt);
    this.sinceRender += realDt;
    if (this.needsRender(isFrozen)) {
      this.graphics.render(this.scene, this.view.camera);
      this.sinceRender = 0;
    }
    this.reportTelemetry(realDt);
  };

  /** Trời đang tối: người chơi chọn trong cài đặt, hoặc theo cốt truyện của ô lưu đang dùng. */
  private get isNight(): boolean {
    const { villageTime } = this.settings;
    if (villageTime !== 'story') return villageTime === 'night';
    return this.saves.loadSlot(this.saves.activeSlot)?.story.includes(NIGHT_FLAG) ?? false;
  }

  /** Ngày đêm và cánh cổng của thôn theo cốt truyện trong ô lưu. */
  private dressVillage(): void {
    this.refreshNight();
    this.arena.setGate(this.run.hub === 'village' && this.story.isGateClosed ? VILLAGE.barrier : null);
  }

  /** Áp dụng lại ngày hoặc đêm. Sân không có ban đêm thì bỏ qua, để không động tới mưa đang rơi trong ván. */
  private refreshNight(): void {
    if (this.arena.current.night) this.applyAtmosphere(this.arena.current);
    this.requestRender();
  }

  /** Màu trời, sương và ánh sáng của sân, theo ngày hoặc đêm. */
  private applyAtmosphere(definition: ArenaDefinition): void {
    const night = definition.night && (definition.isAlwaysNight || this.isNight) ? definition.night : null;
    const { skyColor, sun, ambient } = night ?? definition;
    this.arena.setNight(night);
    this.rain.reset();
    this.background.set(skyColor);
    this.view.fog.color.set(skyColor);
    this.view.sun.color.set(sun.color);
    this.view.sun.intensity = sun.intensity;
    this.view.sunOffset.fromArray(definition.sun.from);
    this.skyLight.color.set(ambient.sky);
    this.skyLight.groundColor.set(ambient.ground);
    this.skyLight.intensity = ambient.intensity;
    this.sky.remember();
  }

  /**
   * Hình nền của menu che kín sân, nên chỉ vẽ lúc đầu để compile shader và nạp texture. Trong ván, sân đứng yên thì hình
   * cũ vẫn còn trên canvas, nên chỉ vẽ lại khi camera còn đang trôi hoặc có ai gọi `requestRender`.
   */
  private needsRender(isFrozen: boolean): boolean {
    if (this.run.phase === 'MENU') return this.elapsed < MENU_WARM_UP;
    return !isFrozen || this.view.isMoving || this.sinceRender >= FROZEN_RENDER_INTERVAL;
  }

  /** Vẽ lại ở frame tới dù sân đang đứng yên. Gọi sau khi đổi thứ gì đó nhìn thấy được từ bên ngoài `simulate`. */
  private requestRender(): void {
    this.sinceRender = Infinity;
  }

  private createFrameContext(): FrameContext {
    const { view, run, player } = this;
    return {
      camera: view.camera,
      billboard: player.rig.billboard.quaternion,
      get isRunning() {
        return run.isRunning;
      },
      get canFight() {
        return run.phase === 'PLAYING' && !player.isDead;
      },
    };
  }

  private openMenu(): void {
    this.coop.leave();
    this.testRoom?.leave();
    this.setDummy({ isActive: false });
    this.run.openMenu();
  }

  /** Các lệnh của Phòng thử và Trainer. Bản đưa lên web không nghe lệnh nào. */
  private listenToTests(): (() => void)[] {
    const { bus, testRoom, trainer } = this;
    if (!testRoom || !trainer) return [];
    return [
      bus.on('cmd:test-open', ({ setup }) => testRoom.open(setup)),
      bus.on('cmd:test-reset', () => testRoom.restart()),
      bus.on('cmd:test-skill', ({ id, level }) => testRoom.setSkill(id, level)),
      bus.on('cmd:test-change', (changes) => testRoom.change(changes)),
      bus.on('cmd:test-release', (group) => testRoom.release(group)),
      bus.on('cmd:test-clear', () => testRoom.clear()),
      bus.on('cmd:trainer-set', ({ isOn, isConfirmed }) => trainer.setOn(isOn, isConfirmed)),
      bus.on('cmd:trainer-apply', ({ deal }) => trainer.apply(deal)),
    ];
  }

  /** Nối các sự kiện của ván với những hệ thống cần phản ứng. Âm thanh và hình ảnh nằm ở `runFeedback`. */
  private connectRunEvents(): void {
    const { events, bus, run, audio } = this;
    events.on('enemy:killed', ({ isBoss, isFinale }) => {
      if (isBoss || isFinale) run.finish('VICTORY');
    });
    events.on('wave:started', () => this.emitHorde());
    events.on('horde:restarted', () => {
      this.boss.reset();
      this.intro.reset();
      this.barrier.reset();
      this.champions.reset();
      this.wanted.reset();
      this.bullets.reset();
      this.trenches.reset();
      this.moveEffects.reset();
      this.venomPools.reset();
      if (run.isRunning) audio.playMusic('stage');
      bus.emit('boss:change', null);
      this.emitHorde();
    });
    events.on('champion:appeared', (id) => {
      bus.emit('champion:appeared', { id });
      // Toán truy sát tự xưng tên.
      if (id === WANTED.leader) bus.emit('story:line', { id: 'wanted_arrive' });
    });
    events.on('wanted:caught', () => bus.emit('story:line', { id: 'wanted_caught' }));
    events.on('boss:due', () => {
      const { boss } = this.difficulty;
      if (boss) this.boss.summon(boss); // Trận ngắn thì `ChampionSystem` lo tinh anh cuối.
    });
    events.on('boss:warned', (id) => bus.emit('boss:warning', { id }));
    events.on('boss:appeared', (boss) => {
      this.venomPools.reset();
      this.emitBoss(boss);
      // Vừa gục đúng lúc boss ra thì đi thẳng tới bảng tổng kết. Trận chung không dừng xem boss: cảnh này chạy theo giờ thật, hai máy sẽ lệch.
      if (!this.run.outcome && !this.run.isCoop) this.intro.start(boss);
    });
    events.on('enemy:phase', (enemy) => {
      // Tiếng gầm thổi tan đạn đang bay, để người chơi không bị đẩy vào đạn.
      this.bullets.reset();
      this.moveEffects.reset();
      this.venomPools.reset();
      this.tribulation.interrupt();
      this.partner?.tribulation.interrupt();
      this.anomalies.interrupt();
      if (enemy.isBoss) this.emitBoss(enemy);
    });
    events.on('run:ended', (outcome) => {
      this.bullets.reset();
      this.trenches.reset(); // Khe lửa còn cháy không được làm đau người vừa thắng.
      this.moveEffects.reset();
      this.venomPools.reset();
      this.tribulation.reset();
      this.anomalies.interrupt();
      const boss = this.enemies.active.find(({ isBoss }) => isBoss);
      // Trụ đủ giờ thì boss chưa gục mà người chơi cũng chưa thua, nên không có câu nào của lão.
      if (boss && !(outcome === 'VICTORY' && boss.damageShare < 1)) bus.emit('boss:farewell', { id: boss.id as BossId, isDefeated: outcome === 'VICTORY' });
      if (outcome === 'VICTORY') for (const enemy of this.enemies.active) enemy.vanish();
    });
    events.on('phase:changed', (phase) => {
      this.skills.object.visible = phase === 'PLAYING';
      if (phase !== 'PLAYING') this.fiveElements.object.visible = false;
      // Về menu hoặc thôn thì không để sót phiên, kiếm trên sân; lúc chiến thắng thì ván đã đứng yên.
      if (phase === 'MENU' || phase === 'VILLAGE') this.skinSkills.reset();
      // Trong thôn không ai vẽ lại bầy quái, nên phải xoá hình của ván trước ở đây.
      if (phase === 'VILLAGE') this.enemyRenderer.update(0, [], this.frameContext.billboard);
      this.requestRender();
    });
  }

  /** Một bước của toàn bộ gameplay. Không được gọi khi game đang dừng. */
  private simulate(dt: number): void {
    const { camera } = this.view;
    this.input.updateAim(camera);
    this.player.update(dt, camera);
    if (this.removeDummy) this.separatePlayer();
    this.testRoom?.update();
    for (const system of this.systems) system.update(dt, this.frameContext);
    this.enemyRenderer.update(dt, this.enemies.active, this.frameContext.billboard);
    this.arena.update(dt, this.player.position);
    this.followPlayer(dt);
    this.numbers.update(dt, camera.quaternion);
  }

  /** Một frame của trận chung: trận chạy theo nhịp trong `stepCoop`, ở đây chỉ còn phần nhìn của máy này. */
  private simulateCoop(dt: number): void {
    const { camera } = this.view;
    this.input.updateAim(camera);
    this.coop.advance(dt);
    this.environment.update(dt);
    this.enemyRenderer.update(dt, this.enemies.active, this.frameContext.billboard);
    this.arena.update(dt, this.player.position);
    const ally = this.coop.ally;
    // Mình gục thì màn hình đi theo bạn chơi.
    this.followPlayer(dt, this.player.isDead && ally ? ally : this.player);
    this.partnerArrow.update(dt, this.player.position, !this.player.isDead && ally ? ally.position : null);
    this.numbers.update(dt, camera.quaternion);
  }

  /** Một nhịp của trận chung, giống hệt nhau ở hai máy. Quái và boss đã đủ đòn; người chơi mới có chém, đỡ và lướt. */
  /** Điểm thẻ của một người vào độ khó. Chơi một mình thì đi thẳng; chơi chung thì `stepCoop` lấy trung bình. */
  private syncBoonPoints(): void {
    const [mine, theirs] = this.boonPoints;
    this.difficulty.setBoonPoints(this.coop?.ally ? (mine + theirs) / 2 : mine);
  }

  private difficultyFor(slot: 0 | 1): ConstructorParameters<typeof BoonSystem>[0]['difficulty'] {
    const { boonPoints } = this;
    const difficulty = (): DifficultySystem => this.difficulty;
    return {
      get progress() { return difficulty().progress; },
      get isBossTime() { return difficulty().isBossTime; },
      setBoonPoints: (points) => {
        boonPoints[slot] = points;
        // Đổi thẻ lúc trận đang đứng cũng phải ra cùng một số ở hai máy ngay.
        this.syncBoonPoints();
      },
    };
  }

  private stepCoop(dt: number, party: readonly CharacterController[]): void {
    const { camera } = this.view;
    // Chỗ nào quên chọn mục tiêu thì cả hai máy cùng lấy người đầu danh sách.
    const cards = this.coopCards;
    // Đang chọn thẻ thì cả trận đứng, chỉ nhận lựa chọn của hai người.
    if (cards.isChoosing) {
      cards.choose(this.coop.picks);
      return;
    }
    for (const member of party) {
      this.party.focus = member;
      member.update(dt, camera);
    }
    this.party.focus = party[0];
    for (const system of this.coopSystems) system.update(dt, this.coopFrame);
    this.actions.update();
    this.partner?.actions.update();
    cards.updateSkills(dt, this.coopFrame, (member) => { this.party.focus = member; });
    // Một người tạnh mưa không được xoá luôn cơn mưa của người kia.
    if (this.rain.isRaining || this.partner?.rain.isRaining) this.horde.set(RAIN_SPELL.enemyPace, RAIN_SPELL.damageTaken);
    this.coopRevive.update(dt, party);
    this.syncBoonPoints();
    cards.open();
    this.party.focus = this.player;
    for (const member of party) {
      if (!member.isDead || !member.rig.root.visible) continue;
      member.rig.root.visible = false;
      if (member === this.player) this.actions.death();
      else this.partner?.actions.death();
    }
    if (party.every((member) => member.isDead)) this.run.finish('GAME_OVER');
  }

  /** Mã băm của những gì phải giống nhau ở hai máy. */
  private hashCoop(party: readonly CharacterController[], randomState: number): number {
    const words = new Float64Array(1);
    const bytes = new Uint8Array(words.buffer);
    let hash = 2166136261;
    const mix = (value: number): void => {
      words[0] = value;
      for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
    };
    mix(randomState);
    for (const { position, currentHp } of party) [position.x, position.z, currentHp].forEach(mix);
    for (const { position, currentHp } of this.enemies.active) [position.x, position.z, currentHp].forEach(mix);
    return hash >>> 0;
  }

  /** Một bước ở thôn: chỉ người chơi, người trong thôn và hiệu ứng. Đang chiếu phim hoặc chờ tải sân kế tiếp thì đứng yên. */
  private simulateVillage(dt: number): void {
    if (this.loading.isWaiting || this.story.isFilmPlaying) return;
    this.player.update(dt, this.view.camera);
    this.followPlayer(dt);
    if (this.rite.isActive) this.rite.update(dt, this.frameContext.billboard);
    else this.story.update(dt);
    this.environment.update(dt);
    this.arena.update(dt, this.player.position);
  }

  /** Hiệu ứng gắn với người chơi: vệt vũ khí, trận hộ thân, quầng sáng vận chiêu. */
  private followPlayer(dt: number, who: CharacterController = this.player): void {
    const { camera } = this.view;
    const { guardColor } = who.preset;
    who.rig.root.updateMatrixWorld(true);
    this.vfx.follow(
      dt,
      who.position,
      who.rig.getWeaponTip(this.weaponTip),
      camera,
      who.animator.state === 'BLOCK',
      guardColor,
      who.animator.channel,
      who.castColor,
    );
    this.vfx.update(dt, camera);
  }

  /** Giọng đọc của phim. Sang cảnh khác thì giọng cũ bị ngắt. */
  private narrate(at: EngineEvents['cmd:film']): void {
    this.audio.setNarrating(at !== null);
    if (!at) {
      this.audio.stopVoice();
      return;
    }
    const { scenes } = FILMS[at.id];
    this.audio.playVoice(filmSound(scenes[at.scene]), 'story');
    if (at.scene + 1 < scenes.length) this.audio.preloadVoice(filmSound(scenes[at.scene + 1]));
  }

  /** Một bước của cảnh boss xuất hiện: chỉ boss, rào trận pháp và hiệu ứng cử động, còn người chơi và bầy quái đứng yên. */
  private playIntro(dt: number): void {
    const { camera } = this.view;
    this.intro.update(dt);
    this.boss.update(dt, this.frameContext);
    this.serpent.update(dt, this.frameContext);
    this.bossSwords.update(dt, this.frameContext); // Thanh kiếm dưới chân boss lúc đang bay xuống.
    this.barrier.update(dt, this.frameContext);
    this.enemyRenderer.update(dt, this.enemies.active, this.frameContext.billboard);
    this.vfx.update(dt, camera);
    this.numbers.update(dt, camera.quaternion);
  }

  /** Sát ý nổ quanh người lúc Cực Cảnh bật: xoá đạn, hất văng và choáng quái, khựng hình một nhịp. */
  private burstExtreme(): void {
    const { radius, knockback, stun, freeze, shake, color } = EXTREME.burst;
    const { x, z } = this.player.position;
    this.bullets.dispel();
    this.combat.strike({ reach: radius, damage: 0, knockback, color, source: null, stun, sparesHunters: true });
    this.vfx.shockwave(x, z, radius, color);
    this.vfx.shockwave(x, z, radius * 0.55, color);
    this.view.shake(shake);
    this.hitStop = freeze;
    this.audio.play('baguaBlast');
  }

  /** Sét "Tử" đánh trúng: mất đúng phần máu còn lại, không né, không kháng. Con có nhiều giai đoạn thì đánh tiếp cho chết. */
  private executeByExtreme(enemy: Enemy): void {
    const { x, z } = enemy.position;
    for (let i = 0; i < 4 && enemy.isAlive; i++) {
      const hit = { damage: enemy.currentHp + 1, knockback: 0, directionX: 0, directionZ: 1, isFixed: true, noAffliction: true };
      if (!this.combat.hurt(enemy, hit, EXTREME.burst.color, 'extreme')) break;
    }
    this.vfx.shockwave(x, z, 0.9, EXTREME.burst.color);
  }

  private castExtreme(): void {
    if (this.run.isFrozen || !this.extreme.activate()) return;
    this.audio.preloadVoice(EXTREME.death.voice);
    this.audio.play('thunder');
    const { x, z } = this.player.position;
    const at = this.labelPoint.set(x, FOE_TITLE_HEIGHT, z).project(this.view.camera);
    this.bus.emit('skill:title', { title: 'extreme', x: (at.x + 1) / 2, y: (1 - at.y) / 2 });
  }

  /** Tên chiêu Tâm ma vừa mượn, hiện trên đầu nó. */
  private announceFoe(spell: MimicSpellId | 'rain'): void {
    const boss = this.boss.current;
    if (!boss) return;
    const { x, y } = this.labelPoint.set(boss.position.x, FOE_TITLE_HEIGHT, boss.position.z).project(this.view.camera);
    this.bus.emit('skill:title', { title: spell === 'dragon' ? 'palm' : spell, x: (x + 1) / 2, y: (1 - y) / 2, isFoe: true });
  }

  /** Báo cho UI chỗ hiện chữ "Đóng băng!", "Độc bạo!" hoặc "Vỡ băng!": ngay trên đầu con quái, với con thân dài là ngay trên chỗ trúng. */
  private showElementWord({ position, radius, serpent }: Enemy, word: ElementWord): void {
    const at = serpent?.hitPoint ?? position;
    const { x, y } = this.labelPoint.set(at.x, ELEMENT_WORD_HEIGHT.base + radius * ELEMENT_WORD_HEIGHT.perRadius, at.z).project(this.view.camera);
    if (Math.abs(x) < 1 && Math.abs(y) < 1) this.bus.emit('enemy:word', { word, x: (x + 1) / 2, y: (1 - y) / 2 });
  }

  private previewSprite(id: SpriteEffectId): void {
    const { position, facing } = this.player;
    this.vfx.sprites.play(id, position.x + facing * SPRITE_EFFECT_PREVIEW_DISTANCE, position.z, false);
  }

  private async exportSlot(slot: number): Promise<void> {
    const text = this.saves.exportSlot(slot);
    if (!text) return;
    const data = await sealSave(text);
    if (this.isDisposed) return;
    const day = new Date().toLocaleDateString('sv');
    this.bus.emit('slot:file', { slot, name: `tram-yeu-o${slot + 1}-${day}${SAVE_EXTENSION}`, data });
  }

  private async importSlot(slot: number, data: ArrayBuffer): Promise<void> {
    const text = await openSave(data);
    if (this.isDisposed) return;
    this.bus.emit('slot:imported', { slot, isDone: text !== null && this.run.importSlot(slot, text) });
  }

  /** Chữ trên đầu nhân vật theo cảnh giới của ô đang dùng. */
  private refreshRealm(): void {
    const save = this.saves.loadSlot(this.saves.activeSlot);
    const strings = LOCALES[this.settings.lang];
    const grade = save?.foundation;
    if (grade) {
      const { color } = FOUNDATION[grade];
      this.realmPlate.set(strings.foundation.name.replace('{grade}', strings.duel.grades[grade]), color, '#ffffff', strings.cultivationPhases[foundationPhase(save.foundationStep)]);
    } else {
      const { layer } = CULTIVATION_STEPS[save?.cultivation ?? 0];
      this.realmPlate.set(strings.realm, '#5dffd0', '#7fc4ff', strings.realmLayer.replace('{layer}', String(layer)));
    }
    this.requestRender();
  }

  private buildScene(): void {
    // Sương lục nhạt: bắt đầu ngay sau nhân vật nên mép sân chìm dần vào nền.
    this.scene.fog = this.view.fog;
    this.scene.add(this.skyLight, this.view.sun, this.view.sun.target);

    this.scene.add(
      this.arena.group, this.environment.group, this.hazards.group, this.village.group, this.barrier.group, this.player.rig.root, this.dummy.root, this.enemyRenderer.group, this.vfx.group,
      this.fiveElements.object, this.skinSkills.object, this.skills.object, this.sword.group, this.sword.aimLane.mesh, this.dragon.group, this.dragon.aimLane.mesh, this.bagua.group, this.freezeSpell.group, this.rain.group, this.foeRain.group, this.spells.group, this.mimicArts.group, this.bullets.mesh, this.moveEffects.group, this.venomPools.mesh, this.bossSwords.group, this.boneWhip.group, this.soulRite.group, this.shroud.group, this.soulChains.mesh, this.devourArt.group, this.soulBanner.group, this.elderArt.group, this.trenches.group, this.pickups.group, this.anomalies.motes.mesh, this.boonAttacks.group, this.cloneArts.group, this.bodySystem.group, this.items.group, this.chests.mesh, this.encounters.group, this.numbers.mesh, this.serpent.group, this.mist.mesh, this.realmPlate.mesh, this.bodyPlate.mesh,
    );
    this.updateCamera(1);
  }

  private updateCamera(dt: number): void {
    const { focus } = this.intro;
    const ally = this.player.isDead ? this.coop.ally : null;
    const target = focus ?? (this.bagua.isHoldingCamera ? this.bagua.center : (ally ?? this.player).position);
    this.view.isCloseUp = focus !== null || this.rite.isActive;
    this.view.update(dt, target, this.run.phase === 'MENU', this.elapsed);
  }

  private onDummyStrike(kind: DummyAttack): void {
    this.audio.play(kind === 'slash' ? 'swing' : 'shoot');
    if (kind === 'slash') this.view.shake(0.2);
  }

  /** Không cho người chơi đứng chồng lên hình nộm. */
  private separatePlayer(): void {
    const { position, preset } = this.player;
    const dx = position.x - this.dummy.position.x;
    const dz = position.z - this.dummy.position.z;
    const distance = Math.hypot(dx, dz);
    const minimum = preset.radius + TRAINING_DUMMY.radius;
    if (distance >= minimum) return;
    const push = distance > 0.001 ? (minimum - distance) / distance : 0;
    position.x += push > 0 ? dx * push : -minimum;
    position.z += dz * push;
    this.arena.resolveCircle(position, preset.radius);
  }

  /** Áp dụng mức đồ hoạ. Đổi giữa chừng thì gọi `resize` sau đó để ảnh đệm đổi cỡ. */
  private applyGraphics(): void {
    const { graphics } = this.settings;
    this.graphics.setQuality(graphics);
    this.view.setShadowSize(GRAPHICS[graphics].shadowMap);
    this.arena.setLampCount(GRAPHICS[graphics].lamps);
    this.arena.setReflection(GRAPHICS[graphics].hasReflection);
  }

  private setSettings(changes: Partial<Settings>): void {
    const { graphics, villageTime, bossWarning } = this.settings;
    this.settings = this.saves.changeSettings(changes);
    if (this.settings.bossWarning !== bossWarning) {
      this.vfx.setBossWarning(this.settings.bossWarning);
      this.requestRender(); // Đang tạm dừng thì vẫn thấy ngay vùng đang hiện đổi kiểu.
    }
    this.run.refreshBodyAura();
    if (this.settings.villageTime !== villageTime) this.refreshNight();
    if (this.settings.graphics !== graphics) {
      this.applyGraphics();
      this.resize();
    }
    this.audio.setLevels(this.settings);
    this.view.shakeScale = this.settings.shake;
    this.bus.emit('settings:change', this.settings);
  }

  private onPlayerDeath(): void {
    // Chơi chung: một người gục thì trận vẫn chạy, `stepCoop` xét lúc cả hai cùng gục.
    if (this.run.isCoop) return;
    if (!this.run.isRunning || this.run.offerPearl()) return;
    this.die();
  }

  private answerPearl(isUsed: boolean): void {
    if (!this.run.choosePearl(isUsed)) return;
    if (isUsed) {
      this.pearl.rewind();
      this.run.finishPending();
    } else this.die();
    this.requestRender();
  }

  private die(): void {
    this.actions.death();
    // Kỹ năng ngừng cập nhật khi người chơi đã ngã xuống, nên phải cất đi cùng lúc.
    this.player.rig.root.visible = this.skills.object.visible = false;
    this.sword.reset();
    this.dragon.reset();
    this.bagua.reset();
    this.freezeSpell.reset();
    this.spells.reset();
    this.run.finish('GAME_OVER');
  }

  private setDummy({ isActive, isAttackEnabled }: { isActive?: boolean; isAttackEnabled?: boolean }): void {
    if (isActive !== undefined && isActive !== (this.removeDummy !== null)) {
      this.removeDummy?.();
      this.removeDummy = isActive ? this.addTarget(this.dummy) : null;
      this.dummy.setActive(isActive);
    }
    if (isAttackEnabled !== undefined) {
      this.isDummyAttackEnabled = isAttackEnabled;
      this.dummy.setAttackEnabled(isAttackEnabled);
    }
    this.requestRender();
    this.emitDummy();
  }

  private emitDummy(): void {
    this.bus.emit('dummy:change', { isActive: this.removeDummy !== null, isAttackEnabled: this.isDummyAttackEnabled });
  }

  private emitBoss({ id, maxHp, phaseIndex, currentPhase, definition }: Enemy): void {
    this.bus.emit('boss:change', {
      id: id as BossId, maxHp, phase: phaseIndex, isUltimate: currentPhase?.frenzy !== undefined || currentPhase?.specials?.[0].isUltimate === true,
      phaseMarks: this.boss.timeLeft === null ? definition.phases?.map(({ hpRatio }) => hpRatio) ?? [] : [], elements: definition.elements,
      isUnbeatable: this.boss.timeLeft !== null,
    });
  }

  private emitHorde(): void {
    this.bus.emit('horde:change', { isEnabled: this.spawner.isEnabled, wave: this.spawner.currentWave });
  }

  private setTimeScale(value: number): void {
    this.timeScale = Math.min(TIME_SCALE.max, Math.max(TIME_SCALE.min, value));
    if (this.timeScale !== TIME_SCALE.default) this.run.markAssisted();
    this.bus.emit('timescale:change', { value: this.timeScale });
  }

  private setDragonTurns(turns: number): void {
    this.dragon.turns = Math.min(DRAGON_TURNS.max, Math.max(DRAGON_TURNS.min, turns));
    if (this.dragon.turns !== DRAGON_PALM.orbit.turns) this.run.markAssisted();
    this.bus.emit('dragon-turns:change', { turns: this.dragon.turns });
  }

  private setCamera(settings: Partial<CameraSettings>): void {
    this.view.configure(settings);
    this.requestRender();
    this.bus.emit('camera:change', { ...this.view.settings });
  }

  /** Phát toàn bộ trạng thái hiện tại, để UI đúng sau khi mount hoặc remount. */
  private emitSnapshot(): void {
    const { state, subState } = this.player.animator;
    this.bus.emit('state:change', { state, subState, previous: state });
    this.bus.emit('combo:change', { count: 0 });
    this.bus.emit('hp:change', { hp: this.player.currentHp, maxHp: this.player.maxHp });
    this.bus.emit('preset:change', { preset: this.player.preset.id });
    this.run.emitLoadout();
    this.bus.emit('settings:change', this.settings);
    this.run.emitSave();
    this.bus.emit('timescale:change', { value: this.timeScale });
    this.bus.emit('dragon-turns:change', { turns: this.dragon.turns });
    this.emitDummy();
    this.emitHorde();
    this.run.emitProgress();
    this.run.emitPearl();
    this.bus.emit('levelup:change', null);
    this.bus.emit('chest:change', null);
    this.encounters.emitState();
    this.run.emitAnomaly();
    this.bus.emit('pause:change', { isPaused: this.run.isPaused });
    this.bus.emit('boss:change', null);
    this.bus.emit('boss:intro', null);
    this.bus.emit('village:change', null);
    this.bus.emit('dialogue:change', null);
    this.bus.emit('tribulation:change', null);
    this.bus.emit('test:change', null);
    this.bus.emit('immortal:change', { isImmortal: this.player.isImmortal });
    this.run.emitFlow();
    this.bus.emit('fog:change', { isEnabled: this.view.isFogEnabled });
    this.bus.emit('sprite-effects:change', { isEnabled: this.vfx.isSpriteEnabled });
    this.bus.emit('camera:change', { ...this.view.settings });
  }

  private reportTelemetry(realDt: number): void {
    this.telemetryTime += realDt;
    this.telemetryFrames++;
    if (this.telemetryTime < TELEMETRY_INTERVAL) return;
    for (const id of SKILL_IDS) this.skillCooldowns[id] = this.skills.cooldownRatio(id);
    for (const id of SPECIAL_SKILL_IDS) {
      this.specialCooldowns[id] = this.player.cooldownOf(id);
      this.specialCooldownRatios[id] = this.player.cooldownRatioOf(id);
    }
    const boss = this.boss.current;
    let kind: AfflictionKind;
    for (kind in this.bossAfflictions) {
      const shown = this.bossAfflictions[kind];
      shown.stacks = boss?.afflictions.stacksOf(kind) ?? 0;
      shown.strength = boss?.afflictions.strengthOf(kind) ?? 0;
    }
    this.bus.emit('telemetry', {
      progress: this.player.animator.progress,
      extreme: this.extreme.charge,
      fps: this.telemetryFrames / this.telemetryTime,
      drawCalls: this.renderer.info.render.calls,
      activeLoops: SandboxEngine.activeLoops,
      enemies: this.enemies.active.length,
      kills: this.combat.kills,
      stones: this.run.stones,
      stageTime: this.difficulty.time,
      bossHp: boss?.currentHp ?? 0,
      bossTimeLeft: this.boss.timeLeft,
      bossAfflictions: this.bossAfflictions,
      xp: this.upgrades.xp,
      xpNeeded: this.upgrades.xpNeeded,
      specialCooldowns: this.specialCooldowns,
      specialCooldownRatios: this.specialCooldownRatios,
      dashCooldown: this.player.dashCooldown,
      dashCooldownRatio: this.player.dashCooldown / (DASH.cooldown * (1 - this.player.body.dashCooldown)),
      dashCost: this.player.dashCost,
      fiveCooldown: this.fiveElements.cooldown,
      fiveCooldownRatio: this.fiveElements.cooldownRatio,
      skillCooldowns: this.skillCooldowns,
      guard: this.player.guardRatio,
      guardMax: this.player.maxSpirit,
      isGuardBroken: this.player.isGuardBroken,
    });
    this.bus.emit('indicators', this.offscreen.update(this.enemies, this.chests.active, this.player.position, this.view.camera, this.view.fog.far, this.encounters.target));
    if (this.encounters.isActive) this.bus.emit('encounter:tick', this.encounters.status);
    this.telemetryTime = 0;
    this.telemetryFrames = 0;
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.graphics.setSize(clientWidth, clientHeight);
    this.view.setAspect(clientWidth / clientHeight);
    // Đổi kích thước thì canvas bị xoá trắng.
    this.requestRender();
  }
}

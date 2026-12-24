import * as THREE from 'three';
import { CAMERA_RANGES, DEFAULT_CAMERA, DEFAULT_FOG_ENABLED, MENU_CAMERA, type CameraSettingKey, type CameraSettings } from '../../data/cameraConfig';
import { DASH, DEFAULT_PRESET, SELECTABLE_PRESETS, TIME_SCALE, TRAINING_DUMMY, type PresetId } from '../../data/characterConfig';
import { DRAGON_PALM } from '../../data/dragonPalm';
import { ENEMIES, HORDE } from '../../data/enemies';
import { PILL_HEAL, type ItemId } from '../../data/items';
import { MAXED_HEAL, SKIP_HEAL, XP_ORB, type UpgradeChoice } from '../../data/upgrades';
import { SPRITE_EFFECT_PREVIEW_DISTANCE, type SpriteEffectId } from '../../data/spriteEffects';
import type { Settings } from '../../data/settings';
import { BOSS_FLOW, DEFAULT_STAGE, STAGES, type StageId } from '../../data/stages';
import { WEAPONS, type WeaponId } from '../../data/weapons';
import { CharacterController, type HitResult, type IncomingHit } from '../character/CharacterController';
import { registerProceduralParts } from '../character/CharacterPartsFactory';
import { loadCharacterSheets } from '../character/SpriteSheetRig';
import { AssetRegistry } from '../core/AssetRegistry';
import { AudioSFX, type SfxName } from '../core/AudioSFX';
import type { EngineEvents, EventBus, FlowPhase, RunSummary } from '../core/EventBus';
import { InputManager } from '../core/InputManager';
import { ObjectPool } from '../core/ObjectPool';
import { SaveStore } from '../core/SaveStore';
import { SpatialHashGrid } from '../core/SpatialHashGrid';
import { Enemy } from '../entities/Enemy';
import { registerEnemyArt } from '../entities/enemyArt';
import { EnemyRenderer } from '../entities/EnemyRenderer';
import { BaguaSystem } from '../systems/BaguaSystem';
import { BossSystem } from '../systems/BossSystem';
import { CombatSystem, type CombatTarget, type Strike } from '../systems/CombatSystem';
import { DifficultySystem, xpOf } from '../systems/DifficultySystem';
import { DragonSystem } from '../systems/DragonSystem';
import { EnemyAttackSystem } from '../systems/EnemyAttackSystem';
import { EnemyBulletSystem } from '../systems/EnemyBulletSystem';
import { ItemSystem } from '../systems/ItemSystem';
import { OffscreenTracker } from '../systems/OffscreenTracker';
import { PickupSystem } from '../systems/PickupSystem';
import { SpawnSystem } from '../systems/SpawnSystem';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { WeaponSystem } from '../systems/WeaponSystem';
import { ArenaBuilder } from './ArenaBuilder';
import { DamageNumbers } from './DamageNumbers';
import { TrainingDummy, type DummyAttack } from './TrainingDummy';
import { CHANNEL_SECONDS, VFXManager } from './VFXManager';

const SUN_OFFSET = new THREE.Vector3(-5, 10, 5.5);
const TELEMETRY_INTERVAL = 1 / 12;
/** Bước mô phỏng dài nhất, để tab bị khựng không làm nhân vật xuyên qua cột. */
const MAX_STEP = 1 / 20;
/** Trong lúc hit-stop, thời gian game chạy chậm lại còn chừng này. */
const HIT_STOP_SCALE = 0.05;
/** Màu nền và sương mù của sân đấu. */
const FOG_COLOR = 0x1b4038;
/** Sương bắt đầu và đặc hẳn cách điểm nhìn bao xa. Âm là phía gần camera hơn. Camera lùi hay tiến thì sương dời theo. */
const FOG_RANGE = { near: -6.6, far: 11.4 } as const;
/** Khi tắt, sương bị đẩy ra xa chừng này chứ không gỡ khỏi scene, để shader không phải compile lại. */
const FOG_OFF = 1e5;
/** Sân vẫn được vẽ sau menu trong chừng này giây đầu. */
const MENU_WARM_UP = 2;
/** Các tiếng lặp dày không được phát sát nhau hơn mức này, tính bằng giây thực. */
const SOUND_GAP = 0.06;
const WEAPON_SOUNDS: Readonly<Record<WeaponId, SfxName>> = {
  ngu_kiem: 'flyingSword', kiem_tran: 'flyingSword', thanh_lien: 'lotus', thien_loi: 'thunder', phong_luan: 'fireWheel',
};
const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
/** Tên chiêu hiện ở độ cao này, ngay trên đầu nhân vật. */
const TITLE_HEIGHT = 3;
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
  readonly assets = new AssetRegistry();
  readonly player: CharacterController;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(DEFAULT_CAMERA.fov, 1, 0.5, 160);
  private readonly cameraSettings: CameraSettings = { ...DEFAULT_CAMERA };
  private readonly fog = new THREE.Fog(FOG_COLOR);
  private isFogEnabled = DEFAULT_FOG_ENABLED;
  private readonly sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  private readonly arena = new ArenaBuilder();
  private readonly vfx = new VFXManager();
  private readonly numbers = new DamageNumbers();
  private readonly dummy: TrainingDummy;
  private readonly audio = new AudioSFX();
  private readonly saves = new SaveStore();
  private settings: Settings = this.saves.loadSettings();
  private readonly enemies = new ObjectPool(HORDE.maxAlive, () => new Enemy());
  private readonly grid = new SpatialHashGrid(GRID_CELL, HORDE.maxAlive);
  private readonly enemyRenderer: EnemyRenderer;
  private readonly spawner: SpawnSystem;
  private readonly combat: CombatSystem;
  private readonly enemyAttacks: EnemyAttackSystem;
  private readonly bullets: EnemyBulletSystem;
  private readonly boss: BossSystem;
  private readonly difficulty = new DifficultySystem(STAGES[DEFAULT_STAGE]);
  private readonly upgrades: UpgradeSystem;
  private readonly weapons: WeaponSystem;
  private readonly dragon: DragonSystem;
  private readonly bagua: BaguaSystem;
  private readonly pickups: PickupSystem;
  private readonly items: ItemSystem;
  private phase: FlowPhase = 'MENU';
  private stage: StageId = DEFAULT_STAGE;
  /** Ván này đã dùng công cụ Debug làm dễ đi, nên không được tính kỷ lục. */
  private isAssisted = false;
  /** Ván đã có kết quả. Trong `BOSS_FLOW.ending` giây đầu, `phase` vẫn là PLAYING và game chạy chậm lại. */
  private outcome: 'VICTORY' | 'GAME_OVER' | null = null;
  private endingTime = 0;
  /** Chốt lúc có kết quả, nên những gì xảy ra trong lúc chạy chậm không được tính. */
  private summary: RunSummary | null = null;
  /** 1 là góc máy của menu, 0 là góc máy khi chơi. */
  private menuBlend = 1;
  /** Người chơi đang tạm dừng. Khác với `isLevelingUp`, là lúc chờ chọn thẻ. */
  private isPaused = false;
  /** Đang chờ người chơi chọn thẻ. Mọi hệ thống đứng yên, chỉ còn vẽ. */
  private isLevelingUp = false;
  private levelUpTurn = 0;
  /** Thời điểm phát gần nhất của tiếng diệt quái và nhặt Linh Thạch. */
  private slaySoundAt = 0;
  private gemSoundAt = 0;
  private readonly offscreen = new OffscreenTracker();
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
  private readonly weaponCooldowns: Record<WeaponId, number> = {
    ngu_kiem: 0, kiem_tran: 0, thanh_lien: 0, thien_loi: 0, phong_luan: 0,
  };
  private telemetryFrames = 0;
  private trauma = 0;
  /** Số giây thực còn lại của cú khựng khi đánh trúng. */
  private hitStop = 0;
  private isDisposed = false;
  private isCompiled = false;
  private readonly focus = new THREE.Vector3();
  private readonly weaponTip = new THREE.Vector3();
  private readonly headPoint = new THREE.Vector3();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly bus: EventBus,
  ) {
    // Tạo renderer trước: đây là bước dễ thất bại nhất (máy không có WebGL). Stencil dùng cho bóng nhân vật sau bầy quái.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
    this.renderer.shadowMap.enabled = true;
    // Three.js 0.188 đã bỏ PCFSoftShadowMap và tự chuyển sang PCFShadowMap.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const preset = this.loadChoice();
    this.audio.setLevels(this.settings);
    this.audio.playMusic('menu');
    this.input = new InputManager(canvas);
    registerProceduralParts(this.assets);
    registerEnemyArt(this.assets);
    loadCharacterSheets(this.assets);
    this.upgrades = new UpgradeSystem(preset, this.difficulty);
    this.player = new CharacterController(this.assets, preset, this.input, this.arena, {
      onAttack: (step) => this.onAttack(step),
      onCast: (kind) => {
        // Bát Hoang Lục Hợp chỉ hiện tên khi bắt đầu dịch chuyển.
        if (kind !== 'bagua') this.announceSkill(kind);
      },
      onSkill: () => this.onSkill(),
      onDragonPalm: (aimX, aimZ) => this.onDragonPalm(aimX, aimZ),
      onBaguaStart: () => {
        this.announceSkill('bagua');
        this.bagua.begin(this.upgrades.stats.damage);
      },
      onBaguaBlast: () => this.onBaguaBlast(),
      onDash: () => this.onDash(),
      onFootstep: (foot) => this.onFootstep(foot),
      onStateChange: (state, subState, previous) => {
        if (state === 'CAST_SKILL') this.audio.startChannel(CHANNEL_SECONDS / this.timeScale);
        else if (previous === 'CAST_SKILL') this.audio.stopChannel();
        bus.emit('state:change', { state, subState, previous });
      },
      onComboChange: (count) => bus.emit('combo:change', { count }),
      onHpChange: (hp, maxHp) => bus.emit('hp:change', { hp, maxHp }),
      onHit: (result, hit, damage) => this.onPlayerHit(result, hit, damage),
      onGuardBreak: () => this.onGuardBreak(),
      onDeath: () => this.onPlayerDeath(),
    }, this.upgrades.stats);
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
    const { player, enemies, grid, arena, camera, fog, vfx, numbers } = this;
    this.spawner = new SpawnSystem({
      player, enemies, grid, arena, camera, fog,
      difficulty: this.difficulty,
      onWave: (wave) => {
        if (wave > 0) this.audio.play('wave');
        else this.clearBoss();
        this.emitHorde();
      },
      onBossTime: () => this.boss.summon(this.difficulty.boss),
    });
    this.boss = new BossSystem({
      player, enemies, arena,
      difficulty: this.difficulty,
      onWarning: (id) => {
        this.audio.play('bossWarning');
        this.audio.playMusic('boss');
        bus.emit('boss:warning', { id });
      },
      onAppear: (id, { maxHp }) => bus.emit('boss:change', { id, maxHp }),
      onLand: ({ position, definition }) => {
        this.vfx.bossBlast(position.x, position.z, BOSS_FLOW.arriveRadius, definition.color);
        this.audio.play('bossRoar');
        this.shake(1);
      },
    });
    this.pickups = new PickupSystem((xp) => this.collectXp(xp));
    this.items = new ItemSystem({ vfx, onPick: (id) => this.useItem(id) });
    this.combat = new CombatSystem({
      player, enemies, grid, vfx, numbers,
      onKill: ({ position, definition, isBoss }) => {
        if (isBoss) {
          this.vfx.bossBlast(position.x, position.z, BOSS_FLOW.arriveRadius, definition.color);
          this.audio.play('bossRoar');
          this.shake(1);
          this.finish('VICTORY');
          return;
        }
        this.pickups.drop(position.x, position.z, xpOf(definition));
        this.items.roll(position.x, position.z);
        if (this.elapsed - this.slaySoundAt < SOUND_GAP) return;
        this.slaySoundAt = this.elapsed;
        this.audio.play('slay');
      },
    });
    this.weapons = new WeaponSystem({
      player, vfx,
      combat: this.combat,
      upgrades: this.upgrades,
      onFire: (id) => this.audio.play(WEAPON_SOUNDS[id]),
    });
    this.dragon = new DragonSystem({
      vfx,
      combat: this.combat,
      onBlast: () => {
        this.audio.play('slam');
        this.shake(0.8);
        this.hitStop = 0.07;
      },
    });
    this.bagua = new BaguaSystem({
      player, vfx,
      combat: this.combat,
      onBlink: () => this.audio.play('blink'),
    });
    this.bullets = new EnemyBulletSystem({ player, arena, vfx, combat: this.combat });
    this.enemyAttacks = new EnemyAttackSystem({
      player, enemies, vfx,
      combat: this.combat,
      bullets: this.bullets,
      onWarning: (kind, isBoss) => {
        if (kind === 'slam' || isBoss) this.audio.play('warning');
      },
      onStrike: (kind, isBoss) => {
        if (isBoss) {
          this.audio.play(kind === 'nova' ? 'bloodShot' : 'bossDash');
          this.shake(0.35);
          return;
        }
        this.audio.play(kind === 'slam' ? 'quake' : 'pounce');
        if (kind === 'slam') this.shake(0.35);
      },
    });

    this.input.setEnabled(false);
    this.buildScene();
    this.subscriptions = [
      bus.on('cmd:trigger', ({ action }) => {
        if (!this.isRunning) return;
        // Lệnh này bỏ qua hồi chiêu và nạp đầy linh lực.
        this.isAssisted = true;
        this.player.trigger(action);
      }),
      bus.on('cmd:preset', ({ preset: id }) => this.setPreset(id)),
      bus.on('cmd:start', ({ stage }) => this.startRun(stage)),
      bus.on('cmd:restart', () => this.startRun(this.stage)),
      bus.on('cmd:menu', () => this.openMenu()),
      bus.on('cmd:boss', () => {
        if (!this.isRunning) return;
        this.isAssisted = true;
        this.spawner.startBossPhase();
      }),
      bus.on('cmd:immortal', ({ isImmortal }) => {
        this.player.isImmortal = isImmortal;
        if (isImmortal) this.isAssisted = true;
        bus.emit('immortal:change', { isImmortal });
      }),
      bus.on('cmd:settings', (settings) => this.setSettings(settings)),
      bus.on('cmd:slot', ({ slot }) => {
        if (this.phase === 'MENU' && this.saves.selectSlot(slot)) this.openSlot();
      }),
      bus.on('cmd:slot-delete', ({ slot }) => {
        if (this.phase !== 'MENU') return;
        this.saves.deleteSlot(slot);
        if (slot === this.saves.activeSlot) this.openSlot();
        else this.emitSave();
      }),
      bus.on('cmd:timescale', ({ value }) => this.setTimeScale(value)),
      bus.on('cmd:dummy', (options) => this.setDummy(options)),
      bus.on('cmd:horde', ({ isEnabled }) => {
        if (!isEnabled) this.isAssisted = true;
        this.spawner.setEnabled(isEnabled);
      }),
      bus.on('cmd:horde-burst', ({ count }) => {
        this.isAssisted = true;
        this.spawner.burst(Math.min(HORDE.maxAlive, Math.max(0, count)));
      }),
      bus.on('cmd:upgrade', ({ index }) => this.chooseUpgrade(index)),
      bus.on('cmd:reroll', () => this.rerollUpgrades()),
      bus.on('cmd:skip', () => this.skipUpgrade()),
      bus.on('cmd:pause', ({ isPaused }) => this.setPaused(isPaused)),
      bus.on('cmd:level-up', () => {
        if (!this.isRunning) return;
        this.isAssisted = true;
        this.collectXp(this.upgrades.xpNeeded - this.upgrades.xp);
      }),
      bus.on('cmd:camera', (settings) => this.setCamera(settings)),
      bus.on('cmd:fog', ({ isEnabled }) => {
        this.isFogEnabled = isEnabled;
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
    this.resize();
    this.emitSnapshot();
  }

  /** Bắt đầu vòng lặp. Gọi lại khi đang chạy thì không có tác dụng. */
  start(): void {
    if (this.frame !== 0 || this.isDisposed) return;
    SandboxEngine.activeLoops++;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Đăng ký một mục tiêu mà đòn của người chơi có thể trúng. Trả về hàm huỷ đăng ký. */
  addTarget(target: CombatTarget): () => void {
    return this.combat.addTarget(target);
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
    this.resizeObserver.disconnect();
    this.input.dispose();
    this.audio.dispose();
    this.combat.dispose();
    this.vfx.sprites.dispose();
    this.enemyRenderer.dispose();
    this.player.dispose();
    this.dummy.dispose();
    disposeObject(this.scene);
    this.sun.dispose();
    this.assets.dispose();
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
      this.renderer.compile(this.scene, this.camera);
      this.vfx.sprites.load((texture) => this.renderer.initTexture(texture));
    }
    // Timestamp của rAF có thể sớm hơn một chút so với performance.now() lấy trong start().
    const realDt = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const cameraDt = Math.min(realDt, MAX_STEP);
    const isStopped = this.hitStop > 0;
    this.hitStop -= cameraDt;
    const dt = cameraDt * this.timeScale * (isStopped ? HIT_STOP_SCALE : 1) * (this.outcome ? BOSS_FLOW.endingTimeScale : 1);
    this.elapsed += cameraDt;

    // Bảng tổng kết đang mở thì sân đứng yên, chỉ còn vẽ.
    if (!this.isPaused && (this.phase === 'MENU' || this.phase === 'PLAYING')) {
      // Mở bảng chọn ở đầu frame, khi mọi hệ thống đã xong lượt trước.
      if (this.isRunning && this.upgrades.hasPending && !this.isLevelingUp) this.offerUpgrades();
      if (!this.isLevelingUp) this.simulate(dt);
      if (this.outcome) this.advanceEnding(cameraDt);
    }
    this.updateCamera(cameraDt);
    // Hình nền của menu che kín sân, nên chỉ vẽ lúc đầu để compile shader và nạp texture.
    if (this.phase !== 'MENU' || this.elapsed < MENU_WARM_UP) this.renderer.render(this.scene, this.camera);
    this.reportTelemetry(realDt);
  };

  /** Đang trong ván và chưa có kết quả. */
  private get isRunning(): boolean {
    return this.phase === 'PLAYING' && !this.outcome;
  }

  /** Một bước của toàn bộ gameplay. Không được gọi khi game đang dừng. */
  private simulate(dt: number): void {
    this.player.update(dt, this.camera);
    if (this.removeDummy) this.separatePlayer();
    const billboard = this.player.rig.billboard.quaternion;
    this.spawner.update(dt, this.isRunning);
    if (this.isRunning) this.boss.update(dt);
    this.enemyAttacks.update(dt);
    this.bullets.update(dt, billboard);
    this.combat.update(dt);
    if (this.player.isDashing) this.trailDash();
    if (this.phase === 'PLAYING' && !this.player.isDead) {
      this.weapons.update(dt, this.camera);
      this.dragon.update(dt, this.camera);
      this.bagua.update(dt);
    }
    this.pickups.update(dt, this.player.position, XP_ORB.magnetRadius * this.upgrades.stats.magnet, billboard);
    this.items.update(dt, this.player.position, billboard);
    this.enemyRenderer.update(this.enemies.active, billboard);

    const { guardColor } = this.player.preset;
    this.player.rig.root.updateMatrixWorld(true);
    this.vfx.follow(
      dt,
      this.player.position,
      this.player.rig.getWeaponTip(this.weaponTip),
      this.camera,
      this.player.animator.state === 'BLOCK',
      guardColor,
      this.player.animator.channel,
      this.player.castColor,
    );
    this.vfx.update(dt, this.camera);
    this.numbers.update(dt, this.camera.quaternion);
  }

  private collectXp(xp: number): void {
    const { level } = this.upgrades;
    this.upgrades.addXp(xp);
    if (this.upgrades.level !== level) this.emitProgress();
    if (this.elapsed - this.gemSoundAt < SOUND_GAP) return;
    this.gemSoundAt = this.elapsed;
    this.audio.play('gem');
  }

  /** @returns false nếu chưa cần dùng, và vật phẩm nằm lại trên sân */
  private useItem(id: ItemId): boolean {
    const { x, z } = this.player.position;
    if (id === 'dan_duoc') {
      const gained = this.player.heal(PILL_HEAL);
      if (gained === 0) return false;
      this.numbers.spawn(x, 1.9, z + 0.3, gained, 0x7dff8a, 1.2);
      this.vfx.sparkBurst(x, 0.9, z + 0.2, 0, 18, 0x7dff8a);
      this.audio.play('heal');
      return true;
    }
    this.pickups.attractAll();
    this.vfx.shockwave(x, z, 4, 0xffd75a);
    this.audio.play('talisman');
    return true;
  }

  private previewSprite(id: SpriteEffectId): void {
    const { position, facing } = this.player;
    this.vfx.sprites.play(id, position.x + facing * SPRITE_EFFECT_PREVIEW_DISTANCE, position.z, false);
  }

  private setPaused(isPaused: boolean): void {
    if (isPaused === this.isPaused || (isPaused && (this.isLevelingUp || !this.isRunning))) return;
    this.isPaused = isPaused;
    if (isPaused) this.audio.stopChannel();
    // Phím nhấn trong lúc dừng không được thành đòn khi chạy tiếp.
    else this.input.clearPresses();
    this.audio.setMusicDucked(isPaused);
    this.bus.emit('pause:change', { isPaused });
  }

  /** Dừng game và đưa ra các thẻ. Mọi thứ đã tối đa thì chỉ hồi máu và chạy tiếp. */
  private offerUpgrades(): void {
    const choices = this.upgrades.roll();
    this.audio.play('levelUp');
    if (choices.length === 0) {
      this.player.heal(MAXED_HEAL);
      return;
    }
    this.isLevelingUp = true;
    this.audio.stopChannel();
    this.audio.setMusicDucked(true);
    this.emitOffer(choices);
  }

  private emitOffer(choices: readonly UpgradeChoice[]): void {
    const { level, rerollsLeft, canReroll, skipsLeft } = this.upgrades;
    this.bus.emit('levelup:change', {
      level, turn: ++this.levelUpTurn, choices, rerolls: rerollsLeft, canReroll, skips: skipsLeft,
    });
  }

  private rerollUpgrades(): void {
    const choices = this.isLevelingUp ? this.upgrades.reroll() : null;
    if (!choices) return;
    this.audio.play('gem');
    this.emitOffer(choices);
  }

  private skipUpgrade(): void {
    if (!this.isLevelingUp || !this.upgrades.skip()) return;
    this.player.heal(SKIP_HEAL);
    this.continueAfterChoice();
  }

  private chooseUpgrade(index: number): void {
    if (!this.isLevelingUp || !this.upgrades.choose(index)) return;
    this.combat.ledger.track(this.upgrades.weaponLevels, this.difficulty.time);
    this.player.refreshModifiers();
    this.emitProgress();
    this.continueAfterChoice();
  }

  private continueAfterChoice(): void {
    this.isLevelingUp = false;
    // Lên nhiều cấp một lúc thì bốc tiếp ngay, không để game chạy xen giữa.
    if (this.upgrades.hasPending) this.offerUpgrades();
    if (!this.isLevelingUp) this.resume();
  }

  private resume(): void {
    this.isLevelingUp = false;
    this.audio.setMusicDucked(false);
    this.input.clearPresses();
    this.bus.emit('levelup:change', null);
  }

  private emitProgress(): void {
    const { level, isMaxLevel, weaponLevels } = this.upgrades;
    this.bus.emit('progress:change', { level, isMaxLevel, weapons: { ...weaponLevels } });
  }

  private buildScene(): void {
    // Sương lục nhạt: bắt đầu ngay sau nhân vật nên mép sân chìm dần vào nền.
    this.scene.background = new THREE.Color(FOG_COLOR);
    this.scene.fog = this.fog;
    this.scene.add(new THREE.HemisphereLight(0xd9f5ea, 0x55706a, 1.7));

    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.mapSize.set(2048, 2048);
    shadow.camera.left = shadow.camera.bottom = -16;
    shadow.camera.right = shadow.camera.top = 16;
    shadow.camera.near = 1;
    shadow.camera.far = 40;
    shadow.bias = -0.0006;
    shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);

    this.scene.add(
      this.arena.group, this.player.rig.root, this.dummy.root, this.enemyRenderer.group, this.vfx.group,
      this.weapons.group, this.dragon.group, this.bagua.group, this.bullets.mesh, this.pickups.mesh, this.items.group, this.numbers.mesh,
    );
    this.updateCamera(1);
  }

  private updateCamera(dt: number): void {
    const { followSpeed } = this.cameraSettings;
    const { lerp } = THREE.MathUtils;
    this.focus.lerp(this.bagua.isHoldingCamera ? this.bagua.center : this.player.position, 1 - Math.exp(-followSpeed * dt));
    this.menuBlend = lerp(this.menuBlend, this.phase === 'MENU' ? 1 : 0, 1 - Math.exp(-MENU_CAMERA.blendSpeed * dt));
    const { aspect } = this.camera;
    // Ở màn hình dọc, lùi camera ra để vẫn thấy hai bên đấu trường. Menu nằm bên dưới nên nhân vật được đẩy lên trên.
    const isPortrait = aspect < 1;
    const portraitScale = Math.max(1, Math.min(1.6, 1.15 / aspect));
    const distance = lerp(this.cameraSettings.distance, MENU_CAMERA.distance, this.menuBlend) * portraitScale;
    const angle = THREE.MathUtils.degToRad(lerp(this.cameraSettings.pitch, MENU_CAMERA.pitch, this.menuBlend));
    const lookHeight = lerp(
      this.cameraSettings.lookHeight, isPortrait ? MENU_CAMERA.portraitLookHeight : MENU_CAMERA.lookHeight, this.menuBlend,
    );
    const focusX = this.focus.x + (isPortrait ? 0 : MENU_CAMERA.side * this.menuBlend);
    this.camera.position.set(
      focusX,
      lookHeight + Math.sin(angle) * distance,
      this.focus.z + Math.cos(angle) * distance,
    );
    this.camera.lookAt(focusX, lookHeight, this.focus.z);
    // Dời sương theo camera, nếu không thì lùi ra xa là cả nhân vật chìm trong sương.
    const fogStart = this.isFogEnabled ? distance : FOG_OFF;
    this.fog.near = fogStart + FOG_RANGE.near;
    this.fog.far = fogStart + FOG_RANGE.far;

    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    if (this.trauma > 0) {
      const strength = this.trauma * this.trauma * this.settings.shake;
      const t = this.elapsed * 60;
      this.camera.position.x += Math.sin(t * 1.1) * 0.22 * strength;
      this.camera.position.y += Math.sin(t * 1.37 + 1) * 0.22 * strength;
      this.camera.rotateZ(Math.sin(t * 0.93 + 2) * 0.02 * strength);
    }

    // Dời khung bóng đổ theo bước nguyên để mép bóng không bị rung khi di chuyển.
    const x = Math.round(this.focus.x);
    const z = Math.round(this.focus.z);
    this.sun.target.position.set(x, 0, z);
    this.sun.position.copy(SUN_OFFSET).add(this.sun.target.position);
  }

  private shake(amount: number): void {
    this.trauma = Math.min(1, Math.max(this.trauma, amount));
  }

  private onAttack(step: 0 | 1): void {
    const { player } = this;
    const { reach, halfArc, damage, slashColor } = player.preset.weapon;
    this.vfx.slash(player.position, player.rig.billboard.quaternion, player.facing, step, reach, slashColor);
    this.audio.play('swing');
    if (this.strike({ reach, halfArc, damage: damage * this.upgrades.stats.damage, knockback: 4, color: slashColor, source: 'slash' })) {
      this.audio.play('impact');
      this.shake(0.22);
      this.hitStop = 0.05;
    }
  }

  private onDash(): void {
    const { position, facing } = this.player;
    this.vfx.mistPuff(position.x, position.z, facing);
    this.vfx.mistRing(position.x, position.z, 0.25, 6);
    this.audio.play('dash');
  }

  /** Vệt sáng dọc thân người trong lúc lướt. */
  private trailDash(): void {
    const { position, preset } = this.player;
    for (let y = 0.3; y < 1.9; y += 0.4) this.vfx.trail(position.x, y, position.z, preset.guardColor);
  }

  private onSkill(): void {
    const { skill } = this.player.preset.weapon;
    this.vfx.skillRelease(this.player.position, skill.radius, skill.color);
    this.audio.play('slam');
    this.shake(0.75);
    const { radius, color } = skill;
    const damage = skill.damage * this.upgrades.stats.damage;
    if (this.strike({ reach: radius, halfArc: Math.PI, damage, knockback: 8, color, source: 'skill' })) this.hitStop = 0.08;
  }

  private onDragonPalm(aimX: number, aimZ: number): void {
    const { position, facing } = this.player;
    this.dragon.launch(position.x + aimX * 0.5, position.z + aimZ * 0.5, aimX, aimZ, this.upgrades.stats.damage);
    this.vfx.impact(position.x + facing * 0.6, 1, position.z + 0.2, facing, DRAGON_PALM.color, 1.8);
    this.vfx.mistRing(position.x, position.z, 0.4, 8);
    this.audio.play('dragon');
    this.shake(0.35);
  }

  private onBaguaBlast(): void {
    this.announceSkill('baguaBlast');
    this.audio.play('baguaBlast');
    this.shake(1);
    this.hitStop = 0.1;
    // Gây sát thương sau cùng, vì đòn này có thể hạ boss và kết thúc ván.
    this.bagua.explode();
  }

  /** Báo cho UI tên chiêu đang thi triển, kèm vị trí trên đầu nhân vật. */
  private announceSkill(title: EngineEvents['skill:title']['title']): void {
    const { position, preset } = this.player;
    const { x, y } = this.headPoint.set(position.x, TITLE_HEIGHT, position.z).project(this.camera);
    this.bus.emit('skill:title', { title, preset: preset.id, x: (x + 1) / 2, y: (1 - y) / 2 });
  }

  /** @returns true nếu trúng ít nhất một mục tiêu */
  private strike(strike: Strike): boolean {
    return this.combat.strike(strike) > 0;
  }

  private onDummyStrike(kind: DummyAttack): void {
    this.audio.play(kind === 'slash' ? 'swing' : 'shoot');
    if (kind === 'slash') this.shake(0.2);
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

  private onFootstep(foot: -1 | 1): void {
    const { position, facing, animator } = this.player;
    this.audio.play('step');
    if (animator.state === 'MOVE') this.vfx.mistPuff(position.x + foot * 0.12, position.z, facing);
  }

  private onGuardBreak(): void {
    const { position, preset } = this.player;
    this.vfx.sparkBurst(position.x, 1, position.z + 0.2, 0, 26, preset.guardColor);
    this.audio.play('guardBreak');
    this.shake(0.5);
  }

  private onPlayerHit(result: Exclude<HitResult, 'IGNORED'>, hit: IncomingHit, damage: number): void {
    const { position } = this.player;
    const from = -Math.sign(hit.directionX) || this.player.facing;
    if (result === 'PERFECT_BLOCK') {
      this.vfx.sparkBurst(position.x + from * 0.6, 1, position.z + 0.2, 0, 34, 0xffe9a8);
      this.vfx.impact(position.x + from * 0.6, 1, position.z + 0.3, from, 0xffe9a8, 1.9);
      this.vfx.guardImpact();
      this.hitStop = 0.09;
      this.audio.play('clang');
      this.audio.play('perfect');
      this.shake(0.4);
    } else if (result === 'BLOCK_IMPACT') {
      this.vfx.sparkBurst(position.x + from * 0.6, 0.9, position.z + 0.2, from, 22, 0xffc93d);
      this.vfx.impact(position.x + from * 0.6, 0.9, position.z + 0.3, from, 0xffc93d, 1.1);
      this.numbers.spawn(position.x, 1.9, position.z + 0.3, damage, 0x9fd4ff, 0.85);
      this.hitStop = 0.05;
      this.vfx.guardImpact();
      this.audio.play('clang');
      this.shake(0.3);
    } else {
      this.vfx.sparkBurst(position.x + from * 0.25, 1, position.z + 0.2, -from, 10, 0xff5a4a);
      this.numbers.spawn(position.x, 1.9, position.z + 0.3, damage, 0xff5a4a);
      this.audio.play('hurt');
      this.shake(0.45);
    }
  }

  /** Bắt đầu ván mới ở màn này. Đang chơi dở thì bỏ ván cũ. */
  private startRun(stage: StageId): void {
    const preset = this.player.preset.id;
    this.stage = stage;
    this.saves.rememberChoice(this.saves.activeSlot, preset, stage);
    this.emitSave();
    this.difficulty.load(STAGES[stage]);
    this.resetRun(preset);
    this.setPhase('PLAYING');
  }

  private openMenu(): void {
    this.setDummy({ isActive: false });
    this.resetRun(this.player.preset.id);
    this.setPhase('MENU');
  }

  /** Đọc màn của ô đang dùng vào `stage`, và trả về nhân vật. Nhân vật đang bị ẩn thì về mặc định. */
  private loadChoice(): PresetId {
    const save = this.saves.loadSlot(this.saves.activeSlot);
    this.stage = save?.stage ?? DEFAULT_STAGE;
    return save && SELECTABLE_PRESETS.includes(save.preset) ? save.preset : DEFAULT_PRESET;
  }

  /** Đưa lựa chọn của ô đang dùng ra màn hình bắt đầu. */
  private openSlot(): void {
    this.resetRun(this.loadChoice());
    this.emitSave();
    this.emitFlow();
  }

  private setSettings(changes: Partial<Settings>): void {
    this.settings = this.saves.changeSettings(changes);
    this.audio.setLevels(this.settings);
    this.bus.emit('settings:change', this.settings);
  }

  private emitSave(): void {
    const { activeSlot: slot, isPersistent } = this.saves;
    this.bus.emit('save:change', { slot, slots: this.saves.loadSlots(), isPersistent });
  }

  /** Đổi nhân vật. Mỗi nhân vật có vũ khí khởi đầu riêng, nên đang chơi thì ván phải bắt đầu lại. */
  private setPreset(preset: PresetId): void {
    this.resetRun(preset);
    if (this.phase !== 'MENU') this.setPhase('PLAYING');
  }

  private setPhase(phase: FlowPhase): void {
    this.phase = phase;
    this.audio.playMusic(phase === 'MENU' ? 'menu' : 'stage');
    this.weapons.group.visible = phase === 'PLAYING';
    this.input.setEnabled(phase === 'PLAYING');
    this.emitFlow();
  }

  /** Đưa mọi hệ thống về đầu ván. Hệ thống gameplay mới có trạng thái riêng phải được đặt lại ở đây. */
  private resetRun(preset: PresetId): void {
    this.outcome = this.summary = null;
    this.hitStop = 0;
    this.combat.kills = 0;
    this.upgrades.reset(preset);
    this.combat.ledger.reset();
    this.combat.ledger.track(this.upgrades.weaponLevels, 0);
    this.weapons.reset();
    this.dragon.reset();
    this.bagua.reset();
    this.pickups.clear();
    this.items.clear();
    this.spawner.restart();
    // Các tuỳ chọn Debug này còn hiệu lực từ ván trước.
    this.isAssisted = this.player.isImmortal || this.timeScale !== TIME_SCALE.default || !this.spawner.isEnabled;
    this.player.setPreset(preset);
    this.player.position.set(0, 0, 0);
    this.player.rig.root.visible = true;
    this.bus.emit('preset:change', { preset });
    this.emitProgress();
    if (this.isLevelingUp) this.resume();
    this.setPaused(false);
  }

  private clearBoss(): void {
    this.boss.reset();
    this.bullets.clear();
    if (this.isRunning) this.audio.playMusic('stage');
    this.bus.emit('boss:change', null);
  }

  /** Ván vừa có kết quả. Kết quả đến trước được giữ, nên không thể vừa thắng vừa thua. */
  private finish(outcome: 'VICTORY' | 'GAME_OVER'): void {
    if (!this.isRunning) return;
    this.outcome = outcome;
    this.endingTime = BOSS_FLOW.ending;
    this.summary = this.closeRun(outcome === 'VICTORY');
    this.input.setEnabled(false);
    this.audio.stopChannel();
    // Nhường chỗ cho tiếng báo thắng hoặc thua.
    this.audio.playMusic(null);
    this.bullets.clear();
    if (outcome === 'VICTORY') for (const enemy of this.enemies.active) enemy.vanish();
  }

  /** Ghi kỷ lục và lập bảng tổng kết. */
  private closeRun(isVictory: boolean): RunSummary {
    const { isAssisted, stage } = this;
    const seconds = this.difficulty.time;
    const { kills, ledger } = this.combat;
    const newRecords = isAssisted
      ? []
      : this.saves.recordRun(this.saves.activeSlot, { stage, preset: this.player.preset.id, isVictory, seconds, kills });
    this.emitSave();
    return { seconds, kills, level: this.upgrades.level, damage: ledger.report(seconds), newRecords, isAssisted };
  }

  /** @param dt thời gian thực */
  private advanceEnding(dt: number): void {
    this.endingTime -= dt;
    if (this.endingTime > 0 || !this.outcome) return;
    this.phase = this.outcome;
    this.audio.play(this.outcome === 'VICTORY' ? 'victory' : 'defeat');
    this.emitFlow();
  }

  private onPlayerDeath(): void {
    if (!this.isRunning) return;
    const { position, preset } = this.player;
    this.vfx.sparkBurst(position.x, 1, position.z, 0, 40, preset.guardColor);
    this.vfx.mistRing(position.x, position.z, 0.5, 14);
    this.vfx.flashLight(position.x, 1.2, position.z, preset.guardColor, 12);
    this.audio.play('guardBreak');
    this.shake(0.8);
    // Vũ khí ngừng cập nhật khi người chơi đã ngã xuống, nên phải cất đi cùng lúc.
    this.player.rig.root.visible = this.weapons.group.visible = false;
    this.dragon.reset();
    this.bagua.reset();
    this.finish('GAME_OVER');
  }

  private emitFlow(): void {
    this.bus.emit('flow:change', { phase: this.phase, stage: this.stage, summary: this.phase === this.outcome ? this.summary : null });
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
    this.emitDummy();
  }

  private emitDummy(): void {
    this.bus.emit('dummy:change', { isActive: this.removeDummy !== null, isAttackEnabled: this.isDummyAttackEnabled });
  }

  private emitHorde(): void {
    this.bus.emit('horde:change', { isEnabled: this.spawner.isEnabled, wave: this.spawner.currentWave });
  }

  private setTimeScale(value: number): void {
    this.timeScale = Math.min(TIME_SCALE.max, Math.max(TIME_SCALE.min, value));
    if (this.timeScale !== TIME_SCALE.default) this.isAssisted = true;
    this.bus.emit('timescale:change', { value: this.timeScale });
  }

  /** Áp dụng các thông số được gửi, giới hạn trong khoảng cho phép. Thông số không gửi thì giữ nguyên. */
  private setCamera(settings: Partial<CameraSettings>): void {
    for (const key of Object.keys(CAMERA_RANGES) as CameraSettingKey[]) {
      const value = settings[key];
      if (value === undefined || !Number.isFinite(value)) continue;
      this.cameraSettings[key] = THREE.MathUtils.clamp(value, CAMERA_RANGES[key].min, CAMERA_RANGES[key].max);
    }
    this.camera.fov = this.cameraSettings.fov;
    this.camera.updateProjectionMatrix();
    this.bus.emit('camera:change', { ...this.cameraSettings });
  }

  /** Phát toàn bộ trạng thái hiện tại, để UI đúng sau khi mount hoặc remount. */
  private emitSnapshot(): void {
    const { state, subState } = this.player.animator;
    this.bus.emit('state:change', { state, subState, previous: state });
    this.bus.emit('combo:change', { count: 0 });
    this.bus.emit('hp:change', { hp: this.player.currentHp, maxHp: this.player.maxHp });
    this.bus.emit('preset:change', { preset: this.player.preset.id });
    this.bus.emit('settings:change', this.settings);
    this.emitSave();
    this.bus.emit('timescale:change', { value: this.timeScale });
    this.emitDummy();
    this.emitHorde();
    this.emitProgress();
    this.bus.emit('levelup:change', null);
    this.bus.emit('pause:change', { isPaused: this.isPaused });
    this.bus.emit('boss:change', null);
    this.bus.emit('immortal:change', { isImmortal: this.player.isImmortal });
    this.emitFlow();
    this.bus.emit('fog:change', { isEnabled: this.isFogEnabled });
    this.bus.emit('sprite-effects:change', { isEnabled: this.vfx.isSpriteEnabled });
    this.bus.emit('camera:change', { ...this.cameraSettings });
  }

  private reportTelemetry(realDt: number): void {
    this.telemetryTime += realDt;
    this.telemetryFrames++;
    if (this.telemetryTime < TELEMETRY_INTERVAL) return;
    for (const id of WEAPON_IDS) this.weaponCooldowns[id] = this.weapons.cooldownRatio(id);
    this.bus.emit('telemetry', {
      progress: this.player.animator.progress,
      fps: this.telemetryFrames / this.telemetryTime,
      drawCalls: this.renderer.info.render.calls,
      activeLoops: SandboxEngine.activeLoops,
      enemies: this.enemies.active.length,
      kills: this.combat.kills,
      stageTime: this.difficulty.time,
      bossHp: this.boss.current?.currentHp ?? 0,
      xp: this.upgrades.xp,
      xpNeeded: this.upgrades.xpNeeded,
      skillCooldown: this.player.skillCooldown,
      skillCooldownRatio: this.player.skillCooldownRatio,
      dragonCooldown: this.player.dragonCooldown,
      dragonCooldownRatio: this.player.dragonCooldownRatio,
      baguaCooldown: this.player.baguaCooldown,
      baguaCooldownRatio: this.player.baguaCooldownRatio,
      dashCooldown: this.player.dashCooldown,
      dashCooldownRatio: this.player.dashCooldown / DASH.cooldown,
      weaponCooldowns: this.weaponCooldowns,
      guard: this.player.guardRatio,
      isGuardBroken: this.player.isGuardBroken,
    });
    this.bus.emit('indicators', this.offscreen.update(this.enemies, this.player.position, this.camera, this.fog.far));
    this.telemetryTime = 0;
    this.telemetryFrames = 0;
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
  }
}

/** Dispose geometry, material và texture của material nằm dưới `root`. */
function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (object instanceof THREE.InstancedMesh) object.dispose();
    (object.geometry as THREE.BufferGeometry).dispose();
    const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
      // Texture của ShaderMaterial nằm trong uniforms, không phải thuộc tính trực tiếp của material.
      if (material instanceof THREE.ShaderMaterial) {
        for (const { value } of Object.values(material.uniforms)) if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
  root.clear();
}

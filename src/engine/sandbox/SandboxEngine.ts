import * as THREE from 'three';
import { CAMERA_RANGES, DEFAULT_CAMERA, type CameraSettingKey, type CameraSettings } from '../../data/cameraConfig';
import { TIME_SCALE, TRAINING_DUMMY, type PresetId } from '../../data/characterConfig';
import { CharacterController, type IncomingHit } from '../character/CharacterController';
import { registerProceduralParts } from '../character/CharacterPartsFactory';
import { loadCharacterSheets } from '../character/SpriteSheetRig';
import { AssetRegistry } from '../core/AssetRegistry';
import { AudioSFX } from '../core/AudioSFX';
import type { EventBus } from '../core/EventBus';
import { InputManager } from '../core/InputManager';
import { ArenaBuilder } from './ArenaBuilder';
import { DamageNumbers } from './DamageNumbers';
import { TrainingDummy, type DummyAttack } from './TrainingDummy';
import { CHANNEL_SECONDS, VFXManager } from './VFXManager';

/**
 * Bất cứ thứ gì người chơi có thể gây sát thương: hình nộm tập luyện, sau này là quái theo wave.
 * Đăng ký bằng {@link SandboxEngine.addTarget}.
 */
export interface CombatTarget {
  readonly position: THREE.Vector3;
  readonly radius: number;
  /** Trả về false nếu đòn không có tác dụng (ví dụ mục tiêu đã gục), để không hiện hiệu ứng. */
  receiveHit(hit: IncomingHit): boolean;
  /** Được gọi mỗi frame với thời gian game (đã nhân time scale). */
  update?(dt: number): void;
}

const SUN_OFFSET = new THREE.Vector3(-5, 10, 5.5);
const TELEMETRY_INTERVAL = 1 / 12;
/** Bước mô phỏng dài nhất, để tab bị khựng không làm nhân vật xuyên qua cột. */
const MAX_STEP = 1 / 20;
/** Trong lúc hit-stop, thời gian game chạy chậm lại còn chừng này. */
const HIT_STOP_SCALE = 0.05;
/** Màu nền và sương mù của sân đấu. */
const FOG_COLOR = 0x1b4038;
/** Khoảng bắt đầu và kết thúc của sương mù khi camera ở khoảng cách mặc định. Camera lùi hay tiến thì sương dời theo. */
const FOG_RANGE = { near: 12, far: 30 } as const;
const DUMMY_SPAWN = { x: 3.6, z: 0 } as const;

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
  private readonly camera = new THREE.PerspectiveCamera(DEFAULT_CAMERA.fov, 1, 0.5, 60);
  private readonly cameraSettings: CameraSettings = { ...DEFAULT_CAMERA };
  private readonly fog = new THREE.Fog(FOG_COLOR, FOG_RANGE.near, FOG_RANGE.far);
  private readonly sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  private readonly arena = new ArenaBuilder();
  private readonly vfx = new VFXManager();
  private readonly numbers = new DamageNumbers();
  private readonly dummy: TrainingDummy;
  private readonly audio = new AudioSFX();
  private readonly targets = new Set<CombatTarget>();
  private readonly subscriptions: (() => void)[];
  private readonly resizeObserver: ResizeObserver;

  private frame = 0;
  private lastTime = 0;
  private elapsed = 0;
  private timeScale: number = TIME_SCALE.default;
  private telemetryTime = 0;
  private telemetryFrames = 0;
  private trauma = 0;
  /** Số giây thực còn lại của cú khựng khi đánh trúng. */
  private hitStop = 0;
  private isDisposed = false;
  private isCompiled = false;
  private readonly focus = new THREE.Vector3();
  private readonly weaponTip = new THREE.Vector3();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly bus: EventBus,
    preset: PresetId = 'swordCultivator',
  ) {
    // Tạo renderer trước: đây là bước dễ thất bại nhất (máy không có WebGL).
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    // Three.js 0.188 đã bỏ PCFSoftShadowMap và tự chuyển sang PCFShadowMap.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.input = new InputManager(canvas);
    registerProceduralParts(this.assets);
    loadCharacterSheets(this.assets);
    this.player = new CharacterController(this.assets, preset, this.input, this.arena, {
      onAttack: (step) => this.onAttack(step),
      onSkill: () => this.onSkill(),
      onFootstep: (foot) => this.onFootstep(foot),
      onStateChange: (state, subState, previous) => {
        if (state === 'CAST_SKILL') this.audio.startChannel(CHANNEL_SECONDS / this.timeScale);
        else if (previous === 'CAST_SKILL') this.audio.stopChannel();
        bus.emit('state:change', { state, subState, previous });
      },
      onComboChange: (count) => bus.emit('combo:change', { count }),
      onHpChange: (hp, maxHp) => bus.emit('hp:change', { hp, maxHp }),
      onHit: (result, hit, damage) => this.onPlayerHit(result, hit, damage),
    });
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
    this.addTarget(this.dummy);

    this.buildScene();
    this.subscriptions = [
      bus.on('cmd:trigger', ({ action }) => this.player.trigger(action)),
      bus.on('cmd:preset', ({ preset: id }) => this.setPreset(id)),
      bus.on('cmd:mute', ({ muted }) => {
        this.audio.setMuted(muted);
        bus.emit('mute:change', { muted });
      }),
      bus.on('cmd:timescale', ({ value }) => this.setTimeScale(value)),
      bus.on('cmd:dummy', ({ isAttackEnabled }) => {
        this.dummy.setAttackEnabled(isAttackEnabled);
        bus.emit('dummy:change', { isAttackEnabled });
      }),
      bus.on('cmd:camera', (settings) => this.setCamera(settings)),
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
    this.targets.add(target);
    return () => {
      this.targets.delete(target);
    };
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
    this.targets.clear();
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
    }
    // Timestamp của rAF có thể sớm hơn một chút so với performance.now() lấy trong start().
    const realDt = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const cameraDt = Math.min(realDt, MAX_STEP);
    const isStopped = this.hitStop > 0;
    this.hitStop -= cameraDt;
    const dt = cameraDt * this.timeScale * (isStopped ? HIT_STOP_SCALE : 1);
    this.elapsed += cameraDt;

    this.player.update(dt, this.camera);
    this.targets.forEach((target) => target.update?.(dt));
    this.separatePlayer();

    const { weapon, guardColor } = this.player.preset;
    this.player.rig.root.updateMatrixWorld(true);
    this.vfx.follow(
      dt,
      this.player.position,
      this.player.rig.getWeaponTip(this.weaponTip),
      this.camera,
      this.player.animator.state === 'BLOCK',
      guardColor,
      this.player.animator.channel,
      weapon.skill.color,
    );
    this.vfx.update(dt, this.camera);
    this.numbers.update(dt, this.camera.quaternion);
    this.updateCamera(cameraDt);
    this.renderer.render(this.scene, this.camera);
    this.reportTelemetry(realDt);
  };

  private buildScene(): void {
    // Sương lục nhạt: bắt đầu ngay sau nhân vật nên mép sân chìm dần vào nền.
    this.scene.background = new THREE.Color(FOG_COLOR);
    this.scene.fog = this.fog;
    this.scene.add(new THREE.HemisphereLight(0xd9f5ea, 0x55706a, 1.7));

    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.mapSize.set(2048, 2048);
    shadow.camera.left = shadow.camera.bottom = -11;
    shadow.camera.right = shadow.camera.top = 11;
    shadow.camera.near = 1;
    shadow.camera.far = 30;
    shadow.bias = -0.0006;
    shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);

    this.scene.add(this.arena.group, this.player.rig.root, this.dummy.root, this.vfx.group, this.numbers.mesh);
    this.updateCamera(1);
  }

  private updateCamera(dt: number): void {
    const { pitch, lookHeight, followSpeed, shake } = this.cameraSettings;
    this.focus.lerp(this.player.position, 1 - Math.exp(-followSpeed * dt));
    // Ở màn hình dọc, lùi camera ra để vẫn thấy hai bên đấu trường.
    const distance = this.cameraSettings.distance * Math.max(1, Math.min(1.6, 1.15 / this.camera.aspect));
    const angle = THREE.MathUtils.degToRad(pitch);
    this.camera.position.set(
      this.focus.x,
      lookHeight + Math.sin(angle) * distance,
      this.focus.z + Math.cos(angle) * distance,
    );
    this.camera.lookAt(this.focus.x, lookHeight, this.focus.z);
    // Dời sương theo camera, nếu không thì lùi ra xa là cả nhân vật chìm trong sương.
    this.fog.near = FOG_RANGE.near + distance - DEFAULT_CAMERA.distance;
    this.fog.far = FOG_RANGE.far + distance - DEFAULT_CAMERA.distance;

    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    if (this.trauma > 0) {
      const strength = this.trauma * this.trauma * shake;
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
    if (this.hitTargets(reach, halfArc, damage, 4, slashColor)) {
      this.audio.play('impact');
      this.shake(0.22);
      this.hitStop = 0.05;
    }
  }

  private onSkill(): void {
    const { skill } = this.player.preset.weapon;
    this.vfx.skillRelease(this.player.position, skill.radius, skill.color);
    this.audio.play('slam');
    this.shake(0.75);
    if (this.hitTargets(skill.radius, Math.PI, skill.damage, 8, skill.color)) this.hitStop = 0.08;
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

  /**
   * Kiểm tra hình nón quanh hướng quay mặt. Nửa góc bằng PI là cả vòng tròn.
   * @returns true nếu trúng ít nhất một mục tiêu
   */
  private hitTargets(reach: number, halfArc: number, damage: number, knockback: number, color: number): boolean {
    const { position, facing } = this.player;
    let hasHit = false;
    for (const target of this.targets) {
      const dx = target.position.x - position.x;
      const dz = target.position.z - position.z;
      if (Math.hypot(dx, dz) > reach + target.radius) continue;
      if (Math.abs(Math.atan2(dz, dx * facing)) > halfArc) continue;
      if (!target.receiveHit({ damage, directionX: dx, directionZ: dz, knockback })) continue;
      hasHit = true;
      const { x, z } = target.position;
      this.vfx.impact(x - Math.sign(dx) * 0.2, 1, z + 0.3, Math.sign(dx), color, damage >= 30 ? 1.3 : 0.9);
      this.numbers.spawn(x, 1.75, z + 0.3, damage, damage >= 30 ? 0xffb52e : 0xffffff, damage >= 30 ? 1.35 : 1);
    }
    return hasHit;
  }

  private onFootstep(foot: -1 | 1): void {
    const { position, facing, animator } = this.player;
    this.audio.play('step');
    if (animator.state === 'MOVE') this.vfx.mistPuff(position.x + foot * 0.12, position.z, facing);
  }

  private onPlayerHit(result: 'HIT' | 'BLOCK_IMPACT', hit: IncomingHit, damage: number): void {
    const { position } = this.player;
    const from = -Math.sign(hit.directionX) || this.player.facing;
    if (result === 'BLOCK_IMPACT') {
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

  private setPreset(preset: PresetId): void {
    this.player.setPreset(preset);
    this.bus.emit('preset:change', { preset });
  }

  private setTimeScale(value: number): void {
    this.timeScale = Math.min(TIME_SCALE.max, Math.max(TIME_SCALE.min, value));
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
    this.bus.emit('hp:change', { hp: this.player.currentHp, maxHp: this.player.preset.maxHp });
    this.bus.emit('preset:change', { preset: this.player.preset.id });
    this.bus.emit('mute:change', { muted: this.audio.muted });
    this.bus.emit('timescale:change', { value: this.timeScale });
    this.bus.emit('dummy:change', { isAttackEnabled: true });
    this.bus.emit('camera:change', { ...this.cameraSettings });
  }

  private reportTelemetry(realDt: number): void {
    this.telemetryTime += realDt;
    this.telemetryFrames++;
    if (this.telemetryTime < TELEMETRY_INTERVAL) return;
    this.bus.emit('telemetry', {
      progress: this.player.animator.progress,
      fps: this.telemetryFrames / this.telemetryTime,
      drawCalls: this.renderer.info.render.calls,
      activeLoops: SandboxEngine.activeLoops,
    });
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

/**
 * @file Định Thân Thuật: vòng khí lan từ chỗ nhân vật ra khắp sân, chạm con nào thì con đó đứng yên, hết giờ thì mất máu theo phần trăm.
 * `PlayerActions` gọi `cast`. Quái đứng yên do `Enemy.freeze`, sát thương qua `CombatSystem.hurt`. Số liệu ở freezeSpell.ts.
 */
import * as THREE from 'three';
import { FREEZE_SPELL } from '../../data/freezeSpell';
import type { CharacterController, IncomingHit } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface FreezeContext {
  player: CharacterController;
  arena: ArenaBuilder;
  enemies: ObjectPool<Enemy>;
  combat: CombatSystem;
  vfx: VFXManager;
  /** Có ít nhất một con vừa hết giờ đứng yên và mất máu. Gọi nhiều nhất một lần mỗi frame. */
  onBurst: () => void;
}

/** Một con đang bị giữ. `life` cho biết đó còn là con cũ hay đã được pool dùng lại. */
interface Captive {
  enemy: Enemy;
  life: number;
}

/** Bức màn khí ở mép vòng cao chừng này. */
const WALL_HEIGHT = 1.5;
/** Vòng ấn dưới chân quái to gấp chừng này lần bán kính của nó. */
const SEAL_SCALE = 3.1;
/** Vòng ấn bao trọn chân quái to cỡ này trở xuống thì vẫn thấy rõ. */
const SEAL_MIN = 1.3;

type WaveMaterial = THREE.ShaderMaterial & { uniforms: { uAlpha: THREE.IUniform<number>; uTime: THREE.IUniform<number> } };

export class FreezeSystem implements GameSystem {
  readonly group = new THREE.Group();

  private readonly wave = new THREE.Group();
  private readonly waveMaterials: readonly WaveMaterial[];
  /** Vòng ấn dưới chân từng con đang đứng yên, khép dần theo thời gian còn lại. */
  private readonly seals: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly sealTimes: THREE.InstancedBufferAttribute;
  /** Cấp sẵn đủ chỗ cho cả pool. Chỉ `count` phần tử đầu là đang dùng. */
  private readonly captives: Captive[];
  private count = 0;
  /** Bán kính hiện tại của vòng khí, âm là không có. */
  private reach = -1;
  /** Vòng khí lan tới đây thì tan: góc xa nhất của vùng đang được đi lại. */
  private range = 0;
  private fade = 0;
  private clock = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly hit: IncomingHit = { damage: 0, directionX: 0, directionZ: 0, knockback: 0, isFixed: true };

  constructor(private readonly context: FreezeContext) {
    const { enemies } = context;
    this.group.name = 'freezeSpell';
    this.captives = Array.from({ length: enemies.capacity }, () => ({ enemy: null as unknown as Enemy, life: -1 }));

    const ring = waveMaterial(/* glsl */ `
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      float angle = atan(p.y, p.x);
      // Các dải khí cuộn theo hai chiều, dày ở mép và loãng dần vào trong.
      float swirl = 0.5 + 0.5 * sin(angle * 9.0 + r * 16.0 - uTime * 9.0) * sin(angle * 5.0 - r * 11.0 + uTime * 6.0);
      float body = smoothstep(0.35, 0.97, r) * smoothstep(1.0, 0.985, r);
      a = body * (0.12 + 0.4 * swirl) + smoothstep(0.93, 0.975, r) * smoothstep(1.0, 0.985, r) * 0.8;
      color = mix(uColor, vec3(1.0), smoothstep(0.9, 0.98, r) * 0.6);
    `);
    const wall = waveMaterial(/* glsl */ `
      float curl = 0.5 + 0.5 * sin(vUv.x * 94.248 + sin(vUv.y * 5.0 + uTime * 7.0) * 1.6 - uTime * 5.0);
      a = pow(max(0.0, 1.0 - vUv.y), 1.8) * (0.3 + 0.5 * curl);
      color = mix(uColor, vec3(1.0), (1.0 - vUv.y) * 0.35);
    `);
    this.waveMaterials = [ring, wall];
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), ring);
    floor.position.y = 0.05;
    this.wave.add(floor, new THREE.Mesh(new THREE.CylinderGeometry(0.985, 0.985, WALL_HEIGHT, 72, 1, true).translate(0, WALL_HEIGHT / 2, 0), wall));
    this.wave.visible = false;

    this.sealTimes = new THREE.InstancedBufferAttribute(new Float32Array(enemies.capacity), 1).setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    geometry.setAttribute('aLeft', this.sealTimes);
    this.seals = new THREE.InstancedMesh(geometry, sealMaterial(), enemies.capacity);
    this.seals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.seals.frustumCulled = false;
    this.seals.count = 0;
    this.group.add(this.wave, this.seals);
  }

  /** Vòng khí bắt đầu lan từ chỗ nhân vật đang đứng. */
  cast(): void {
    const { player, arena: { halfSize } } = this.context;
    const { x, z } = player.position;
    this.range = Math.hypot(halfSize + Math.abs(x), halfSize + Math.abs(z));
    this.wave.position.set(x, 0, z);
    this.reach = 0;
    this.fade = 0;
  }

  /** Thả mọi con đang bị giữ mà không gây sát thương. */
  reset(): void {
    for (let i = 0; i < this.count; i++) {
      const { enemy, life } = this.captives[i];
      if (enemy.life === life) enemy.unfreeze();
    }
    this.count = 0;
    this.reach = -1;
    this.wave.visible = false;
    this.seals.count = 0;
  }

  update(dt: number, { canFight }: FrameContext): void {
    if (!canFight || (this.reach < 0 && this.count === 0)) return;
    this.clock += dt;
    if (this.reach >= 0) this.spread(dt);
    this.release();
    this.draw();
  }

  private spread(dt: number): void {
    const { speed, fadeTime } = FREEZE_SPELL;
    if (this.reach < this.range) {
      this.reach = Math.min(this.range, this.reach + speed * dt);
      this.capture();
      return;
    }
    this.fade += dt / fadeTime;
    if (this.fade >= 1) this.reach = -1;
  }

  /** Giữ những con vừa bị vòng khí chạm tới. Con không giữ được, như boss đang tung tuyệt kỹ, thì vòng khí đi qua. */
  private capture(): void {
    const { enemies: { active }, vfx } = this.context;
    const { x, z } = this.wave.position;
    for (const enemy of active) {
      // Con đang đóng băng vẫn bị giữ đè lên, nếu không nó thoát được cả thời gian đứng yên lẫn phần mất máu.
      if ((enemy.isFrozen && !enemy.isIced) || !isWithin(enemy, x, z, this.reach)) continue;
      if (!enemy.freeze(FREEZE_SPELL.effects[enemy.definition.rank].seconds)) continue;
      const captive = this.captives[this.count++];
      captive.enemy = enemy;
      captive.life = enemy.life;
      vfx.sparkBurst(enemy.position.x, 0.7, enemy.position.z + 0.2, 0, 2, FREEZE_SPELL.color);
    }
  }

  /** Con nào hết giờ thì mất máu. Con đã chết, hoặc vừa nổi giận mà thoát ra, thì chỉ bỏ khỏi danh sách. */
  private release(): void {
    let hasBurst = false;
    // Duyệt ngược vì phần tử cuối được đưa vào chỗ trống.
    for (let i = this.count - 1; i >= 0; i--) {
      const captive = this.captives[i];
      const { enemy, life } = captive;
      const isHeld = enemy.life === life && enemy.isAlive;
      if (isHeld && enemy.isFrozen) continue;
      const last = this.captives[--this.count];
      this.captives[this.count] = captive;
      this.captives[i] = last;
      if (isHeld && this.burst(enemy)) hasBurst = true;
    }
    if (hasBurst) this.context.onBurst();
  }

  private burst(enemy: Enemy): boolean {
    const { damageRatio, basis } = FREEZE_SPELL.effects[enemy.definition.rank];
    const { combat, vfx } = this.context;
    this.hit.damage = damageRatio * (basis === 'max' ? enemy.maxHp : enemy.currentHp);
    const { x, z } = enemy.position;
    const isMighty = basis === 'current';
    if (!combat.hurt(enemy, this.hit, FREEZE_SPELL.color, 'freeze', isMighty ? 'full' : 'auto')) return false;
    if (isMighty) vfx.shockwave(x, z, 2.2, FREEZE_SPELL.color);
    return true;
  }

  private draw(): void {
    this.wave.visible = this.reach > 0;
    if (this.wave.visible) {
      this.wave.scale.set(this.reach, 1, this.reach);
      for (const { uniforms } of this.waveMaterials) {
        uniforms.uTime.value = this.clock;
        uniforms.uAlpha.value = 1 - this.fade;
      }
    }
    for (let i = 0; i < this.count; i++) {
      const { enemy } = this.captives[i];
      const size = Math.max(SEAL_MIN, enemy.radius * SEAL_SCALE);
      this.matrix.makeScale(size, 1, size).setPosition(enemy.position.x, 0.04, enemy.position.z);
      this.seals.setMatrixAt(i, this.matrix);
      this.sealTimes.setX(i, enemy.frozenRatio);
    }
    this.seals.count = this.count;
    this.seals.instanceMatrix.needsUpdate = this.sealTimes.needsUpdate = true;
  }
}

/** Vòng khí tâm (x, z) đã lan tới con này chưa. Con thân dài thì chạm khúc nào cũng tính. */
function isWithin(enemy: Enemy, x: number, z: number, reach: number): boolean {
  const at = enemy.serpent?.contactAt(x, z);
  return Math.hypot((at ?? enemy.position).x - x, (at ?? enemy.position).z - z) <= reach + (at ?? enemy).radius;
}

/** @param body đoạn GLSL gán `a` và `color` */
function waveMaterial(body: string): WaveMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(FREEZE_SPELL.color) }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha, uTime;
      varying vec2 vUv;
      void main() {
        float a;
        vec3 color;
        ${body}
        gl_FragColor = vec4(color, clamp(a, 0.0, 1.0) * uAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }) as WaveMaterial;
}

/** Hai vòng tròn, vòng ngoài khép dần theo thời gian còn lại, ở giữa là bốn nét ấn. */
function sealMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(FREEZE_SPELL.color) } },
    vertexShader: /* glsl */ `
      attribute float aLeft;
      varying vec2 vPoint;
      varying float vLeft;
      void main() {
        vPoint = uv * 2.0 - 1.0;
        vLeft = aLeft;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vPoint;
      varying float vLeft;
      void main() {
        float r = length(vPoint);
        float turn = atan(vPoint.x, vPoint.y) / 6.28319 + 0.5;
        float outer = smoothstep(0.8, 0.84, r) * smoothstep(0.98, 0.94, r) * step(turn, vLeft);
        float inner = smoothstep(0.6, 0.63, r) * smoothstep(0.7, 0.67, r) * 0.6;
        vec2 q = abs(vPoint);
        float marks = step(min(q.x, q.y), 0.05) * step(0.3, r) * step(r, 0.62) * 0.6;
        float a = outer + inner + marks + smoothstep(0.95, 0.2, r) * 0.18;
        gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0) * 0.9);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

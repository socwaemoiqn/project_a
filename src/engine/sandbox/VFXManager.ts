/**
 * @file Mọi hiệu ứng hình ảnh dùng pool: kiếm khí, tia lửa, sóng xung kích, trận hộ thân, trận pháp, và vùng cảnh báo `Telegraph`
 * (vùng của boss vẽ theo mức người chơi chọn, `setBossWarning`).
 * Các hệ thống chiến đấu, `PlayerActions` và `runFeedback` gọi. Không chứa luật chơi. Đòn đánh thường của Bạch phát giao cho `SealStrikes`, hiệu ứng sprite sheet giao cho `SpriteEffects`, tia văng khi quái trúng đòn giao cho `HitSpray`, yêu khí của boss giao cho `MiasmaBurst`.
 */
import * as THREE from 'three';
import { ANIMATION_TIMING } from '../../data/characterConfig';
import { BOSS_WARNING_IDS, type BossWarningId } from '../../data/settings';
import { DEFAULT_SPRITE_EFFECTS_ENABLED } from '../../data/spriteEffects';
import { BOSS_FLOW } from '../../data/stages';
import { drawTaijiYang, drawTrigrams } from '../core/bagua';
import { HitSpray, type SprayPower } from './HitSpray';
import { MiasmaBurst } from './MiasmaBurst';
import { SealStrikes, type SealMove } from './SealStrikes';
import { SpriteEffects } from './SpriteEffects';
import type { SpriteEffectId } from '../../data/spriteEffects';

const VERTEX = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormalView;
  varying vec3 vView;
  void main() {
    vPos = position;
    vNormalView = normalize(normalMatrix * normal);
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-view.xyz);
    gl_Position = projectionMatrix * view;
  }
`;

const HEADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uProgress;
  uniform float uAlpha;
  varying vec3 vPos;
  varying vec3 vNormalView;
  varying vec3 vView;
`;

type FxMaterial = THREE.ShaderMaterial & {
  uniforms: {
    uColor: THREE.IUniform<THREE.Color>;
    uProgress: THREE.IUniform<number>;
    uAlpha: THREE.IUniform<number>;
  };
};

/** Material phát sáng kiểu cộng màu. `body` gán `float a` (độ đục) và có thể đổi `vec3 color`. */
function fxMaterial(body: string): FxMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(1, 1, 1) },
      uProgress: { value: 0 },
      uAlpha: { value: 1 },
    },
    vertexShader: VERTEX,
    fragmentShader: `${HEADER}
      void main() {
        float a = 0.0;
        vec3 color = uColor;
        ${body}
        gl_FragColor = vec4(color, clamp(a * uAlpha, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  }) as FxMaterial;
}

interface Particle {
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
}

/** Cỡ hạt theo phần đời còn lại (1 là vừa sinh ra, 0 là tắt), nhân với cỡ gốc của hạt. */
type SizeCurve = (remaining: number) => number;
const shrink: SizeCurve = (remaining) => Math.sqrt(remaining);
/** Sương nở nhanh ra rồi tan dần. */
const billow: SizeCurve = (remaining) => Math.sin(Math.PI * Math.sqrt(remaining) * 0.85) * 1.15;

/** Pool kích thước cố định vẽ bằng một instanced mesh, nên hạt không cấp phát bộ nhớ khi đang chơi. */
class ParticlePool {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly items: Particle[];
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();
  private next = 0;

  constructor(size: number, material: THREE.MeshBasicMaterial, private readonly sizeCurve: SizeCurve = shrink) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, size);
    this.mesh.frustumCulled = false;
    this.items = Array.from({ length: size }, () => ({
      life: 0,
      maxLife: 1,
      size: 0,
      gravity: 0,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
    }));
    for (let i = 0; i < size; i++) this.mesh.setColorAt(i, this.color);
    this.update(0, new THREE.Quaternion());
  }

  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, gravity: number, color: number): void {
    const index = this.next;
    this.next = (index + 1) % this.items.length;
    const p = this.items[index];
    p.position.set(x, y, z);
    p.velocity.set(vx, vy, vz);
    p.life = p.maxLife = life;
    p.size = size;
    p.gravity = gravity;
    this.mesh.setColorAt(index, this.color.setHex(color));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, facing: THREE.Quaternion): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (p.life > 0) {
        p.life -= dt;
        p.velocity.y -= p.gravity * dt;
        p.position.addScaledVector(p.velocity, dt);
        if (p.position.y < 0.03) {
          p.position.y = 0.03;
          p.velocity.y *= -0.35;
        }
      }
      const size = p.life > 0 ? p.size * this.sizeCurve(p.life / p.maxLife) : 0;
      this.mesh.setMatrixAt(i, this.matrix.compose(p.position, facing, this.scale.setScalar(size)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Một mesh có thời gian sống, ẩn đi khi không dùng. */
interface TimedFx {
  mesh: THREE.Object3D;
  material: FxMaterial;
  time: number;
  duration: number;
}

const random = (min: number, max: number): number => min + Math.random() * (max - min);
/** Mảnh đất đá bật lên theo Bất Khuất Quyền. */
const DEBRIS_COLOR = 0xb59468;
/** Quãng kiếm khí bay tới trước trong suốt thời gian hiện, theo đơn vị world. */
const SLASH_TRAVEL = 0.5;
const SLASH_TIME = 0.24;
const MIST_COLOR = 0xd4f3e8;
const SLASH_POOL = 4;
const SHOCKWAVE_POOL = 10;
const BOLT_POOL = 24;
const BOLT_TIME = 0.22;
const BOLT_WIDTH = 0.9;
/** Độ cao nơi tia sét giáng bắt đầu. */
const SKY_HEIGHT = 6;
/** Đoá sen của Thanh Liên Trận nở ra rồi tan trong chừng này giây. */
const PULSE_TIME = 0.55;
const FLASH_POOL = 5;
/** Vòng báo nhịp đỡ: bán kính vòng đích dưới chân, vòng ngoài thu vào bao nhiêu mỗi giây, và nửa cạnh của mặt phẳng vẽ. */
const CUE_RADIUS = 0.75;
const CUE_SPEED = 2.4;
const CUE_HALF = 5.4;

/** Cảnh báo đỏ trên sàn cho một nguồn tấn công. Hình dạng tính bằng khoảng cách nên viền luôn đều. */
export class Telegraph {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  /**
   * @param isOverlay vẽ đè lên mọi thứ, để vẫn thấy cảnh báo khi quái đứng kín sàn
   * @param strength độ đậm, 0..1
   * @param bossStyle mức cảnh báo của boss, một object dùng chung nên đổi một chỗ là mọi vùng đổi theo ngay
   */
  constructor(color: number, isOverlay = false, strength = isOverlay ? 0.6 : 1, bossStyle: THREE.IUniform<number> = { value: 0 }) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uProgress: { value: 0 },
        uFlash: { value: 0 },
        uSize: { value: new THREE.Vector2(1, 1) },
        uIsCircle: { value: 1 },
        uStrength: { value: strength },
        uIsBoss: { value: 0 },
        uBossStyle: bossStyle,
        // Nửa góc của hình quạt, dấu là chiều tô đầy; 0 là đủ cả vòng. Và bán kính phần chừa trống ở giữa.
        uSector: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: /* glsl */ `
        uniform vec2 uSize;
        varying vec2 vFloor;
        void main() {
          vFloor = position.xz * uSize;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec2 uSize;
        uniform float uProgress;
        uniform float uFlash;
        uniform float uIsCircle;
        uniform float uStrength;
        uniform float uIsBoss;
        uniform float uBossStyle;
        uniform vec2 uSector;
        varying vec2 vFloor;
        void main() {
          // 0 đầy đủ, 1 tối giản, 2 tắt: thứ tự của BOSS_WARNING_IDS.
          float style = uIsBoss * uBossStyle;
          if (style > 1.5) discard;
          vec2 box = abs(vFloor) - uSize * 0.5;
          float edge = mix(max(box.x, box.y), length(vFloor) - uSize.x * 0.5, uIsCircle);
          float reach = mix(vFloor.x / uSize.x + 0.5, length(vFloor) / (uSize.x * 0.5), uIsCircle);
          float away = length(vFloor);
          if (uSector.y > 0.0) edge = max(edge, uSector.y - away);
          if (uSector.x != 0.0) {
            float angle = atan(vFloor.y, vFloor.x);
            edge = max(edge, (abs(angle) - abs(uSector.x)) * away);
            reach = 0.5 + 0.5 * angle / uSector.x;
          }
          float inside = 1.0 - step(0.0, edge);
          float filled = step(reach, uProgress);
          float border = smoothstep(0.09, 0.05, abs(edge + 0.05));
          float pulse = 0.5 + 0.5 * sin(uProgress * uProgress * 40.0);
          float a = inside * (0.2 + filled * (0.3 + 0.12 * pulse)) + border * 0.75;
          a += inside * uFlash * 0.45;
          if (style > 0.5) {
            // Viền mảnh, mờ lúc đầu rồi sáng hẳn khi sắp nổ hoặc khi vùng vừa khoá.
            float alarm = max(smoothstep(0.55, 0.85, uProgress), uFlash);
            a = smoothstep(0.06, 0.03, abs(edge + 0.06)) * mix(0.75, 1.5, alarm);
          }
          gl_FragColor = vec4(mix(uColor, vec3(1.0), uFlash * 0.6), min(a, style > 0.5 ? 1.5 : 0.92) * inside * uStrength);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: !isOverlay,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
    this.mesh.position.y = 0.02;
    this.mesh.visible = false;
  }

  showCircle(x: number, z: number, radius: number): void {
    this.show(x, z, radius * 2, radius * 2, 0, 1);
  }

  /** Làn thẳng bắt đầu từ (x, z). Hướng phải là vector đơn vị. */
  showLane(x: number, z: number, directionX: number, directionZ: number, length: number, width: number): void {
    const half = length / 2;
    this.show(x + directionX * half, z + directionZ * half, length, width, Math.atan2(-directionZ, directionX), 0);
  }

  /** Vòng tròn chừa trống trong bán kính `inner`. */
  showRing(x: number, z: number, radius: number, inner: number): void {
    this.showCircle(x, z, radius);
    this.mesh.material.uniforms.uSector.value.set(0, inner);
  }

  /**
   * Hình quạt quanh hướng `angle`, chừa trống trong bán kính `inner`.
   * @param halfArc nửa góc. Dương thì tô đầy dần theo chiều góc tăng, âm thì ngược lại
   */
  showSector(x: number, z: number, radius: number, inner: number, angle: number, halfArc: number): void {
    this.show(x, z, radius * 2, radius * 2, -angle, 1);
    this.mesh.material.uniforms.uSector.value.set(halfArc, inner);
  }

  /** Phần đã đầy của cảnh báo, 0..1. Đầy hẳn là lúc đòn đánh trúng. */
  setProgress(progress: number): void {
    this.mesh.material.uniforms.uProgress.value = Math.min(1, progress);
  }

  /** Loé trắng, 0..1: báo là vùng này vừa khoá lại. */
  setFlash(level: number): void {
    this.mesh.material.uniforms.uFlash.value = Math.max(0, level);
  }

  /** Vùng này là của boss, nên vẽ theo mức người chơi chọn. Giữ nguyên cho tới lần gọi sau, vì vùng được dùng lại. */
  setBoss(isBoss: boolean): void {
    this.mesh.material.uniforms.uIsBoss.value = isBoss ? 1 : 0;
  }

  hide(): void {
    this.mesh.visible = false;
  }

  private show(x: number, z: number, sizeX: number, sizeZ: number, angle: number, isCircle: 0 | 1): void {
    const { uniforms } = this.mesh.material;
    uniforms.uSize.value.set(sizeX, sizeZ);
    uniforms.uIsCircle.value = isCircle;
    uniforms.uSector.value.set(0, 0);
    uniforms.uProgress.value = 0;
    uniforms.uFlash.value = 0;
    this.mesh.position.x = x;
    this.mesh.position.z = z;
    this.mesh.rotation.y = angle;
    this.mesh.scale.set(sizeX, 1, sizeZ);
    this.mesh.visible = true;
  }
}

/** Vòng đích và vòng thu vào, vẽ chung trên một mặt phẳng nằm sàn. */
function createGuardCue(): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const material = new THREE.ShaderMaterial({
    uniforms: { uRadius: { value: CUE_HALF }, uReady: { value: 0 }, uColor: { value: new THREE.Color(0xffc53d) } },
    vertexShader: /* glsl */ `
      varying vec2 vFloor;
      void main() {
        vFloor = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uRadius;
      uniform float uReady;
      varying vec2 vFloor;
      float line(float away, float radius, float width) {
        return smoothstep(width, width * 0.5, abs(away - radius));
      }
      void main() {
        float away = length(vFloor);
        float fade = smoothstep(${CUE_HALF.toFixed(1)}, ${(CUE_HALF - 0.8).toFixed(1)}, away);
        float closing = line(away, uRadius, 0.13) + 0.35 * line(away, uRadius, 0.45);
        float target = 0.8 * line(away, ${CUE_RADIUS.toFixed(2)}, 0.09) + uReady * 0.6 * step(away, ${CUE_RADIUS.toFixed(2)});
        float a = min(1.0, (closing + target) * fade);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), uReady * 0.75), a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CUE_HALF * 2, CUE_HALF * 2).rotateX(-Math.PI / 2), material);
  mesh.visible = false;
  return { mesh, material };
}

/** Bán kính nổ mà sprite sheet của Cửu U Trấn Hồn được dựng cho. */
const SOUL_BLAST_RADIUS = 3;

/** Hiệu ứng hình ảnh dùng pool. Mọi hiệu ứng trong suốt đều nằm ở đây (trừ bóng tiếp xúc của rig). */
export class VFXManager {
  readonly group = new THREE.Group();
  readonly sprites = new SpriteEffects();
  /** Dùng sprite sheet cho sét giáng và cú dậm. Tắt, hoặc ảnh chưa tải xong, thì dùng shader. */
  isSpriteEnabled = DEFAULT_SPRITE_EFFECTS_ENABLED;

  private readonly mist = new ParticlePool(
    64,
    new THREE.MeshBasicMaterial({ map: createMistTexture(), transparent: true, opacity: 0.42, depthWrite: false }),
    billow,
  );
  private readonly sparks = new ParticlePool(
    320,
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  private readonly spray = new HitSpray();
  private readonly miasma = new MiasmaBurst();
  private readonly seals = new SealStrikes();
  private readonly slashes: TimedFx[] = [];
  /** Vận tốc bay của từng kiếm khí, cùng chỉ số với `slashes`. */
  private readonly slashDrift = Array.from({ length: SLASH_POOL }, () => new THREE.Vector3());
  private nextSlash = 0;
  private readonly cue = createGuardCue();
  /** Uniform dùng chung của mọi `Telegraph`: số thứ tự trong `BOSS_WARNING_IDS`. */
  private readonly bossStyle: THREE.IUniform<number> = { value: 0 };
  /** `guardCue` vừa được gọi từ lần `update` trước. */
  private isCueFresh = false;
  private readonly shockwaves: TimedFx[] = [];
  private nextShockwave = 0;
  private readonly bolts: TimedFx[] = [];
  private nextBolt = 0;
  private readonly boltAxis = { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
  private readonly boltBasis = new THREE.Matrix4();
  private readonly flashes: TimedFx[] = [];
  private nextFlash = 0;
  /** Luôn có mặt trong scene với cường độ 0, để bật sáng không phải compile lại shader. */
  private readonly light = new THREE.PointLight(0xffffff, 0, 7, 1.6);
  private lightLevel = 0;
  private readonly guard: THREE.Mesh<THREE.SphereGeometry, FxMaterial>;
  private readonly guardSeal: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private guardLevel = 0;
  private guardFlash = 0;
  private readonly magic = new THREE.Group();
  private readonly magicFloor: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly magicLotus: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly tipGlow: THREE.Mesh<THREE.PlaneGeometry, FxMaterial>;
  private readonly pulse: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private pulseTime = PULSE_TIME;
  private pulseRadius = 1;
  private magicLevel = 0;
  private clock = 0;

  constructor() {
    this.group.name = 'vfx';
    for (let i = 0; i < SLASH_POOL; i++) {
      // Trăng khuyết nằm giữa hai đường tròn lệch tâm: dày ở giữa, nhọn dần về hai đầu.
      const material = fxMaterial(/* glsl */ `
        vec2 p = vPos.xy;
        float outer = 1.6 - length(p);
        float inner = length(p - vec2(-0.9, 0.0)) - 1.977;
        float depth = clamp(outer / max(outer + inner, 0.001), 0.0, 1.0); // 0 ở mép ngoài, 1 ở mép trong
        float shape = smoothstep(0.0, 0.03, outer) * smoothstep(0.0, 0.05, inner);
        // Lộ ra theo hướng vung kiếm, rồi giữ nguyên cả vầng khi bay đi.
        float t = (1.45 - atan(p.y, p.x)) / 2.9;
        float reveal = smoothstep(t - 0.12, t + 0.05, uProgress * 3.2);
        float wisps = 0.72 + 0.28 * sin(t * 34.0 + depth * 9.0 - uProgress * 14.0);
        float body = pow(1.0 - depth, 1.6) + 0.22 * wisps;
        a = shape * reveal * body * 1.5 * (1.0 - smoothstep(0.5, 1.0, uProgress));
        // Mép ngoài là lưỡi kiếm khí trắng, phía trong ngả về màu của vũ khí.
        color = mix(uColor, vec3(1.0), smoothstep(0.35, 0.0, depth) * 0.85);
      `);
      material.depthTest = false; // Kiếm khí quét thấp hơn mặt sàn; đừng để sàn cắt mất.
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.6, 40, 1, -1.45, 2.9), material);
      this.slashes.push(this.addTimed(mesh, material, SLASH_TIME));
    }

    this.cue.mesh.renderOrder = 4; // Vẽ sau tấm che đen của Thất Tinh Kiếm Trận, để lúc trời tối vẫn thấy.
    this.group.add(this.cue.mesh);
    for (let i = 0; i < SHOCKWAVE_POOL; i++) this.shockwaves.push(this.createShockwave());
    for (let i = 0; i < FLASH_POOL; i++) this.flashes.push(this.createFlash());
    const boltGeometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    for (let i = 0; i < BOLT_POOL; i++) this.bolts.push(this.createBolt(boltGeometry));

    this.guard = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 20),
      // Vỏ cầu có một vành tám quẻ chạy quanh. Quẻ đánh số như TRIGRAMS trong bagua.ts.
      fxMaterial(/* glsl */ `
        float rim = 1.0 - abs(dot(normalize(vNormalView), normalize(vView)));
        a = 0.04 + pow(rim, 2.5) * 0.7 + uProgress * (0.25 + rim * 0.6);

        float turn = (atan(vPos.z, vPos.x) / 6.28318 + 0.5) * 8.0;
        float sector = min(floor(turn), 7.0);
        float across = abs(fract(turn) - 0.5) * 0.785;
        float trigram = sector < 4.0 ? 7.0 - sector : sector - 4.0;
        float height = (vPos.y + 0.165) / 0.11;
        float row = floor(height);
        float weight = row < 0.5 ? 4.0 : (row < 1.5 ? 2.0 : 1.0);
        float isSolid = mod(floor(trigram / weight), 2.0);
        float line = step(0.0, height) * step(height, 3.0) * step(abs(fract(height) - 0.5), 0.27);
        line *= step(across, 0.2) * max(isSolid, step(0.045, across));
        float bands = smoothstep(0.014, 0.004, abs(abs(vPos.y) - 0.26));
        a += line * 0.75 + bands * 0.5;
        color = mix(uColor, vec3(1.0), line * 0.45 + uProgress * 0.4);
      `),
    );
    this.guard.material.side = THREE.FrontSide;
    this.guard.scale.set(1.0, 1.15, 1.0);
    this.guard.visible = false;

    const magicMaterial = (map: THREE.Texture): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    const seal = createCanvasTexture(paintBaguaSeal);
    this.guardSeal = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9).rotateX(-Math.PI / 2), magicMaterial(seal));
    this.guardSeal.position.y = 0.028;
    this.guardSeal.visible = false;
    this.magicFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), magicMaterial(seal));
    this.magicLotus = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2),
      magicMaterial(createCanvasTexture(paintLotus)),
    );
    this.pulse = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), magicMaterial(createCanvasTexture(paintLotus)));
    this.pulse.position.y = 0.035;
    this.pulse.visible = false;
    this.magicFloor.position.y = 0.03;
    this.magicLotus.rotation.order = 'YXZ';
    this.magic.add(this.magicFloor, this.magicLotus);
    this.magic.visible = false;

    this.tipGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      fxMaterial('a = pow(max(0.0, 1.0 - length(vPos.xy)), 2.2) * 1.3;'),
    );
    this.tipGlow.visible = false;

    this.light.position.y = 1;
    this.group.add(
      this.light, this.mist.mesh, this.sparks.mesh, this.spray.mesh, this.guard, this.guardSeal, this.magic, this.tipGlow,
      this.pulse, this.sprites.group, this.miasma.group, this.seals.group,
    );
  }

  /**
   * Kiếm khí hình trăng khuyết trong mặt phẳng `billboard`, xoay theo hướng chém và bay tới trước một đoạn ngắn.
   * @param aimX,aimZ hướng chém trên mặt sàn, đã chuẩn hoá
   * @param step 0 quét xuống, 1 quét lên
   */
  slash(origin: THREE.Vector3, billboard: THREE.Quaternion, aimX: number, aimZ: number, step: 0 | 1, reach: number, color: number): void {
    const fx = this.slashes[this.nextSlash];
    const drift = this.slashDrift[this.nextSlash];
    this.nextSlash = (this.nextSlash + 1) % SLASH_POOL;
    // Hướng chém nhìn trên màn hình.
    const { quaternion } = fx.mesh;
    drift.set(aimX, 0, aimZ).applyQuaternion(quaternion.copy(billboard).invert());
    const angle = Math.atan2(drift.y, drift.x);
    quaternion.copy(billboard);
    fx.mesh.rotateZ(angle);
    drift.set(SLASH_TRAVEL / SLASH_TIME, 0, 0).applyQuaternion(quaternion);
    // Lùi lại nửa quãng bay, để vầng kiếm khí nằm quanh đúng tầm đánh thật.
    fx.mesh.position.set(-SLASH_TRAVEL * 0.5, 0, 0.3).applyQuaternion(quaternion);
    fx.mesh.position.add(origin);
    fx.mesh.position.y += 0.95;
    const scale = reach / 1.6;
    // Chém sang trái thì hình đã xoay nửa vòng, nên lật lại để nhát chém xuống vẫn quét từ trên xuống.
    fx.mesh.scale.set(scale, (aimX < 0 ? -1 : 1) * (step === 0 ? 1 : -1) * scale, 1);
    this.start(fx, color);
  }

  /**
   * Đòn đánh thường của Bạch phát: điểm chỉ, chưởng hoặc đại ấn, thay kiếm khí. Xem {@link SealStrikes.strike}.
   */
  sealStrike(origin: THREE.Vector3, billboard: THREE.Quaternion, aimX: number, aimZ: number, move: SealMove, reach: number, color: number): void {
    this.seals.strike(origin, billboard, aimX, aimZ, move, reach);
    if (move === 2) this.shockwave(origin.x + aimX * reach * 0.65, origin.z + aimZ * reach * 0.65, reach * 0.8, color);
  }

  /** Khinh công: làn sương nhẹ bốc lên sau bàn chân vừa chạm đất. */
  mistPuff(x: number, z: number, facing: number): void {
    for (let i = 0; i < 4; i++) {
      this.mist.spawn(
        x + random(-0.22, 0.22), random(0.1, 0.18), z + random(-0.08, 0.14),
        -facing * random(0.3, 0.9), random(0.05, 0.25), random(-0.15, 0.15),
        random(0.4, 0.7), random(0.28, 0.48), -0.35, MIST_COLOR,
      );
    }
  }

  /** Chùm tia lửa. `directionX` làm lệch hướng bắn. */
  sparkBurst(x: number, y: number, z: number, directionX: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      this.sparks.spawn(
        x, y, z,
        directionX * random(0.5, 4) + random(-1.2, 1.2), random(-0.5, 4), random(-1, 2),
        random(0.18, 0.45), random(0.05, 0.12), 11, i % 3 === 0 ? 0xffffff : color,
      );
    }
  }

  /** Tia và giọt văng ra sau lưng mục tiêu. Xem {@link HitSpray.burst}. */
  hitSpray(x: number, z: number, radius: number, directionX: number, directionZ: number, color: number, power: SprayPower): void {
    this.spray.burst(x, z, radius, directionX, directionZ, color, power);
  }

  /** Vòng sóng lan trên sàn tới bán kính `radius`. */
  shockwave(x: number, z: number, radius: number, color: number): void {
    const fx = this.shockwaves[this.nextShockwave];
    this.nextShockwave = (this.nextShockwave + 1) % SHOCKWAVE_POOL;
    fx.mesh.position.set(x, 0.04 + this.nextShockwave * 0.004, z);
    fx.mesh.scale.setScalar(radius);
    this.start(fx, color);
  }

  /** Thanh Liên Trận: đoá sen lớn nở trên sàn cùng một vòng sóng, tới bán kính `radius`. */
  lotusPulse(x: number, z: number, radius: number, color: number): void {
    this.pulse.position.x = x;
    this.pulse.position.z = z;
    this.pulse.material.color.setHex(color);
    this.pulseRadius = radius;
    this.pulseTime = 0;
    this.shockwave(x, z, radius, color);
  }

  /** Sương toả ra thành vòng quanh một điểm. */
  mistRing(x: number, z: number, radius: number, count: number, roll: () => number = Math.random): void {
    const random = (min: number, max: number): number => min + roll() * (max - min);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + random(-0.2, 0.2);
      const speed = random(1.2, 2.6);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      this.mist.spawn(
        x + cos * radius, 0.16, z + sin * radius,
        cos * speed, random(0.1, 0.4), sin * speed,
        random(0.45, 0.8), random(0.4, 0.7), -0.3, MIST_COLOR,
      );
    }
  }

  /** Đòn trúng đích: chớp hình sao, tia lửa và ánh sáng loé. */
  impact(x: number, y: number, z: number, directionX: number, color: number, scale: number): void {
    const fx = this.flashes[this.nextFlash];
    this.nextFlash = (this.nextFlash + 1) % FLASH_POOL;
    fx.mesh.position.set(x, y, z);
    fx.mesh.scale.setScalar(scale);
    this.start(fx, color);
    this.sparkBurst(x, y, z, directionX, Math.round(10 * scale), color);
    this.flashLight(x, y + 0.5, z, color, 4.5 * scale);
  }

  /** Loé sáng ngắn lên sàn và cột. Chỉ có một đèn, lần gọi sau thay lần trước. */
  flashLight(x: number, y: number, z: number, color: number, intensity: number): void {
    this.light.color.setHex(color);
    this.light.position.set(x, y, z);
    this.lightLevel = intensity;
  }

  /**
   * Vòng vàng báo nhịp đỡ: thu dần vào vòng đích dưới chân, khít lại đúng lúc đòn tới. Gọi mỗi frame, thôi gọi thì tự ẩn.
   * @param left số giây còn lại trước khi đòn tới
   * @param isReady đang trong khoảng dựng trận thì được đỡ hoàn hảo
   */
  guardCue(x: number, z: number, left: number, isReady: boolean): void {
    const { mesh, material } = this.cue;
    material.uniforms.uRadius.value = CUE_RADIUS + Math.max(0, left) * CUE_SPEED;
    material.uniforms.uReady.value = isReady ? 1 : 0;
    mesh.position.set(x, 0.05, z);
    mesh.visible = this.isCueFresh = true;
  }

  /** Tia sét nối hai điểm, mặt phẳng quay về phía camera. */
  bolt(fromX: number, fromY: number, fromZ: number, toX: number, toY: number, toZ: number, billboard: THREE.Quaternion, color: number): void {
    const fx = this.bolts[this.nextBolt];
    this.nextBolt = (this.nextBolt + 1) % BOLT_POOL;
    const { x, y, z } = this.boltAxis;
    y.set(toX - fromX, toY - fromY, toZ - fromZ);
    const length = Math.max(0.01, y.length());
    y.divideScalar(length);
    x.crossVectors(y, z.set(0, 0, 1).applyQuaternion(billboard)).normalize();
    z.crossVectors(x, y);
    fx.mesh.quaternion.setFromRotationMatrix(this.boltBasis.makeBasis(x, y, z));
    fx.mesh.position.set(fromX, fromY, fromZ);
    fx.mesh.scale.set(BOLT_WIDTH, length, 1);
    this.start(fx, color);
  }

  /** Sét từ trời giáng xuống một điểm. Vòng sóng trên sàn cho biết đúng bán kính nổ. */
  lightningStrike(x: number, z: number, radius: number, billboard: THREE.Quaternion, color: number): void {
    this.shockwave(x, z, radius, color);
    if (this.isSpriteEnabled && this.sprites.play('lightning', x, z, true)) return;
    this.bolt(x, SKY_HEIGHT, z, x, 0, z, billboard, color);
  }

  /** Cú dậm làm nứt sàn. Vòng sóng cho biết đúng tầm của đòn. */
  groundSlam(x: number, z: number, radius: number, color: number): void {
    this.shockwave(x, z, radius, color);
    if (this.isSpriteEnabled && this.sprites.play('groundSlam', x, z, true)) return;
    this.mistRing(x, z, radius * 0.6, 10);
  }

  /** Rồng của Giáng Long Chưởng nổ ở cuối đường bay. Vòng sóng cho biết đúng bán kính nổ. */
  dragonBlast(x: number, z: number, radius: number, color: number): void {
    this.shockwave(x, z, radius, color);
    this.shockwave(x, z, radius * 0.6, 0xffd46a);
    this.mistRing(x, z, radius * 0.45, 16);
    this.flashLight(x, 1.6, z, color, 14);
    this.sparkBurst(x, 1, z, 0, 36, 0xffd46a);
    if (!this.isSpriteEnabled || !this.sprites.play('dragonBlast', x, z, true)) this.impact(x, 1, z, 0, color, 3.2);
  }

  /** Cú nổ một hệ của Ngũ Hành Đại Trận bằng ảnh vẽ sẵn: phần dựng đứng và vết trên sàn. Trả về false nếu ảnh chưa dùng được. */
  elementBlast(blast: SpriteEffectId, scar: SpriteEffectId, x: number, z: number, radius: number): boolean {
    if (!this.isSpriteEnabled) return false;
    // Hai ảnh vẽ cho bán kính 3.
    const scale = radius / 3;
    this.sprites.play(scar, x, z, true, scale);
    return this.sprites.play(blast, x, z, true, scale);
  }

  /**
   * Cú nổ của Cửu U Trấn Hồn: hồn và đầu quỷ trồi lên, sàn nứt. Ảnh dựng cho bán kính 3, bán kính khác thì co theo.
   * @returns false nếu không dùng được ảnh, để bên gọi vẽ cột máu thay
   */
  soulBlast(x: number, z: number, radius: number): boolean {
    if (!this.isSpriteEnabled) return false;
    const scale = radius / SOUL_BLAST_RADIUS;
    this.sprites.play('soulCracks', x, z, true, scale);
    return this.sprites.play('soulBlast', x, z, true, scale);
  }

  /** Trận của Bát Hoang Lục Hợp nổ. Vòng sóng ngoài cùng cho biết đúng bán kính nổ. */
  baguaBlast(x: number, z: number, radius: number, color: number): void {
    this.shockwave(x, z, radius, color);
    this.shockwave(x, z, radius * 0.7, 0xffffff);
    this.shockwave(x, z, radius * 0.4, color);
    this.mistRing(x, z, radius * 0.5, 24);
    this.impact(x, 1.2, z, 0, color, 4.5);
    this.flashLight(x, 2, z, color, 20);
    for (let i = 0; i < 48; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(4, 11);
      this.sparks.spawn(
        x, 0.3, z,
        Math.cos(angle) * speed, random(2, 7), Math.sin(angle) * speed,
        random(0.4, 0.8), random(0.08, 0.2), 10, i % 3 === 0 ? 0xffffff : color,
      );
    }
  }

  /** Boss chạm đất, hoặc tan biến khi bị diệt: trận triệu hồi và yêu khí bùng lên cùng hai vòng sóng. */
  bossBlast(x: number, z: number, radius: number, color: number): void {
    this.shockwave(x, z, radius, color);
    this.shockwave(x, z, radius * 0.55, 0xffd46a);
    this.mistRing(x, z, radius * 0.5, 20);
    this.flashLight(x, 1.8, z, color, 16);
    this.sparkBurst(x, 1.4, z, 0, 40, color);
    this.miasma.play(x, z, THREE.MathUtils.clamp(radius / BOSS_FLOW.arriveRadius, 0.65, 1.25));
  }

  /** Một hạt đuôi phía sau vật thể đang bay. */
  trail(x: number, y: number, z: number, color: number): void {
    this.sparks.spawn(
      x + random(-0.08, 0.08), y + random(-0.08, 0.08), z,
      random(-0.3, 0.3), random(-0.3, 0.3), random(-0.3, 0.3),
      random(0.15, 0.3), random(0.1, 0.2), 0, color,
    );
  }

  /** Tạo cảnh báo sàn cho một nguồn tấn công. Tạo một lần khi khởi tạo rồi dùng lại. */
  createTelegraph(color: number, isOverlay = false): Telegraph {
    const telegraph = new Telegraph(color, isOverlay, undefined, this.bossStyle);
    this.group.add(telegraph.mesh);
    return telegraph;
  }

  /** Đổi cách vẽ vùng cảnh báo của boss, kể cả những vùng đang hiện. */
  setBossWarning(id: BossWarningId): void {
    this.bossStyle.value = BOSS_WARNING_IDS.indexOf(id);
  }

  /** Tạo quả cầu năng lượng cho đạn. Bên gọi điều khiển vị trí và việc ẩn hiện. */
  createOrb(color: number): THREE.Object3D {
    const material = fxMaterial(/* glsl */ `
      float facing = abs(dot(normalize(vNormalView), normalize(vView)));
      a = 0.35 + pow(facing, 2.0);
      color = mix(uColor, vec3(1.0), pow(facing, 4.0));
    `);
    material.side = THREE.FrontSide;
    material.uniforms.uColor.value.setHex(color);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), material);
    orb.visible = false;
    this.group.add(orb);
    return orb;
  }

  /** Làm trận bát quái hộ thân sáng lên khi hấp thụ một cú đánh. */
  guardImpact(): void {
    this.guardFlash = 1;
  }

  /**
   * Bất Khuất Quyền nện xuống đất. Vòng sóng ngoài cùng cho biết đúng tầm của đòn.
   * @param fury 0 lúc đầy máu tới 1 lúc đòn mạnh nhất: hình to, sáng và nhiều đất đá hơn
   */
  fistQuake(origin: THREE.Vector3, radius: number, color: number, fury: number): void {
    const { x, z } = origin;
    this.shockwave(x, z, radius, color);
    this.shockwave(x, z, radius * 0.5, 0xffffff);
    if (fury >= 0.5) this.shockwave(x, z, radius * 0.78, 0xfff0c8);
    this.mistRing(x, z, radius * 0.5, 14 + Math.round(8 * fury));
    this.impact(x, 0.35, z + 0.2, 0, color, 1.6 + 1.6 * fury);
    this.flashLight(x, 1.4, z, color, 12 + 14 * fury);
    // Đất đá và linh khí bật lên từ chỗ nắm đấm chạm đất, máu càng thấp càng nhiều và càng cao.
    const count = 26 + Math.round(30 * fury);
    for (let i = 0; i < count; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(2, 6 + 4 * fury);
      this.sparks.spawn(
        x, 0.15, z,
        Math.cos(angle) * speed, random(2.5, 6 + 4 * fury), Math.sin(angle) * speed,
        random(0.35, 0.7), random(0.07, 0.15 + 0.08 * fury), 14, i % 3 === 0 ? DEBRIS_COLOR : i % 4 === 0 && fury > 0 ? 0xffffff : color,
      );
    }
  }

  /** Linh khí từ mặt đất bị hút lên người lúc vận Bất Khuất Quyền khi máu thấp. Gọi mỗi frame. */
  fistCharge(x: number, z: number, color: number, fury: number): void {
    if (Math.random() > 0.25 + 0.75 * fury) return;
    const angle = random(0, Math.PI * 2);
    const reach = random(0.7, 1.3);
    this.sparks.spawn(
      x + Math.cos(angle) * reach, 0.1, z + Math.sin(angle) * reach,
      -Math.cos(angle) * reach * 2.4, random(2.4, 4.2), -Math.sin(angle) * reach * 2.4,
      0.4, random(0.08, 0.12 + 0.08 * fury), 0, color,
    );
  }

  /**
   * Các hiệu ứng bám theo nhân vật liên tục.
   * @param channel tiến trình niệm chiêu 0..1; bằng 0 thì ẩn trận pháp dưới chân, kể cả khi chiêu bị huỷ
   */
  follow(
    dt: number,
    position: THREE.Vector3,
    weaponTip: THREE.Vector3,
    camera: THREE.Camera,
    isGuarding: boolean,
    guardColor: number,
    channel: number,
    skillColor: number,
  ): void {
    this.clock += dt;

    this.guardLevel += ((isGuarding ? 1 : 0) - this.guardLevel) * (1 - Math.exp(-18 * dt));
    this.guardFlash = Math.max(0, this.guardFlash - dt * 5);
    this.guard.visible = this.guardLevel > 0.02;
    this.guard.position.set(position.x, 0.95, position.z);
    this.guard.material.uniforms.uColor.value.setHex(guardColor);
    this.guard.material.uniforms.uAlpha.value = this.guardLevel * 0.8;
    this.guard.material.uniforms.uProgress.value = this.guardFlash;

    this.guard.rotation.y = this.clock * 0.9;
    this.guardSeal.visible = this.guard.visible;
    this.guardSeal.position.x = position.x;
    this.guardSeal.position.z = position.z;
    this.guardSeal.rotation.y = -this.clock * 0.7;
    this.guardSeal.scale.setScalar(0.7 + 0.3 * this.guardLevel + 0.12 * this.guardFlash);
    this.guardSeal.material.color.setHex(guardColor);
    this.guardSeal.material.opacity = this.guardLevel * (0.6 + 0.4 * this.guardFlash);

    const isChannelling = channel > 0;
    this.magicLevel += ((isChannelling ? 1 : 0) - this.magicLevel) * (1 - Math.exp(-(isChannelling ? 16 : 24) * dt));
    this.magic.visible = this.magicLevel > 0.02;
    this.magic.position.set(position.x, 0, position.z);
    this.magic.scale.setScalar(0.6 + 0.4 * this.magicLevel);
    this.magicFloor.rotation.y = this.clock * 1.6;
    this.magicLotus.position.y = 0.2 + channel * 0.6;
    this.magicLotus.rotation.set(0.14 * Math.sin(this.clock * 5), -this.clock * 2.6, 0);
    this.magicLotus.scale.setScalar(0.55 + 0.45 * channel);
    this.magicFloor.material.color.setHex(skillColor);
    this.magicFloor.material.opacity = this.magicLevel;
    this.magicLotus.material.color.setHex(skillColor);
    this.magicLotus.material.opacity = this.magicLevel;

    this.tipGlow.visible = this.magic.visible;
    this.tipGlow.position.copy(weaponTip);
    this.tipGlow.quaternion.copy(camera.quaternion);
    this.tipGlow.scale.setScalar(0.35 + channel * 0.45 + Math.sin(this.clock * 40) * 0.03);
    this.tipGlow.material.uniforms.uColor.value.setHex(skillColor);
    this.tipGlow.material.uniforms.uAlpha.value = this.magicLevel;
  }

  update(dt: number, camera: THREE.Camera): void {
    this.cue.mesh.visible = this.isCueFresh;
    this.isCueFresh = false;
    this.sprites.update(dt, camera);
    this.miasma.update(dt);
    this.seals.update(dt);
    this.mist.update(dt, camera.quaternion);
    this.sparks.update(dt, camera.quaternion);
    this.spray.update(dt, camera.quaternion);
    for (let i = 0; i < SLASH_POOL; i++) {
      const fx = this.slashes[i];
      if (fx.mesh.visible) fx.mesh.position.addScaledVector(this.slashDrift[i], dt);
      this.advance(fx, dt);
    }
    for (const fx of this.shockwaves) this.advance(fx, dt);
    for (const fx of this.bolts) this.advance(fx, dt);
    for (const fx of this.flashes) {
      this.advance(fx, dt);
      if (fx.mesh.visible) fx.mesh.quaternion.copy(camera.quaternion);
    }
    this.lightLevel *= Math.exp(-11 * dt);
    this.light.intensity = this.lightLevel < 0.05 ? 0 : this.lightLevel;
    this.pulseTime = Math.min(PULSE_TIME, this.pulseTime + dt);
    const pulse = this.pulseTime / PULSE_TIME;
    this.pulse.visible = pulse < 1;
    this.pulse.scale.setScalar(this.pulseRadius * (1 - 0.75 * (1 - pulse) ** 3));
    this.pulse.rotation.y = pulse * 0.6;
    this.pulse.material.opacity = (1 - pulse) * 0.9;
  }

  private createShockwave(): TimedFx {
    const material = fxMaterial(/* glsl */ `
      float r = length(vPos.xz);
      float edge = 1.0 - pow(1.0 - uProgress, 2.0);
      float fade = 1.0 - uProgress;
      a = smoothstep(edge - 0.28, edge, r) * step(r, edge) * fade * 1.2;
      a += smoothstep(0.03, 0.0, abs(r - edge)) * fade;
    `);
    return this.addTimed(
      new THREE.Mesh(new THREE.CircleGeometry(1.05, 64).rotateX(-Math.PI / 2), material),
      material,
      0.5,
    );
  }

  /** Tia sét gãy khúc dọc trục y, từ 0 đến 1. Hình đổi vài lần trong lúc hiện nên trông như nhấp nháy. */
  private createBolt(geometry: THREE.PlaneGeometry): TimedFx {
    const material = fxMaterial(/* glsl */ `
      float seed = floor(uProgress * 4.0) * 7.0 + 1.0;
      float cell = vPos.y * 9.0;
      float from = fract(sin((floor(cell) + seed) * 12.9898) * 43758.5453);
      float to = fract(sin((floor(cell) + 1.0 + seed) * 12.9898) * 43758.5453);
      float path = (mix(from, to, fract(cell)) - 0.5) * 0.7 * smoothstep(0.0, 0.12, vPos.y) * smoothstep(1.0, 0.88, vPos.y);
      float d = abs(vPos.x - path);
      float core = smoothstep(0.07, 0.02, d);
      a = (core + smoothstep(0.28, 0.0, d) * 0.45) * (1.0 - uProgress);
      color = mix(uColor, vec3(1.0), core * 0.8);
    `);
    return this.addTimed(new THREE.Mesh(geometry, material), material, BOLT_TIME);
  }

  private createFlash(): TimedFx {
    const material = fxMaterial(/* glsl */ `
      vec2 p = vPos.xy;
      float grow = 0.45 + 0.55 * pow(uProgress, 0.4);
      float r = length(p) / grow;
      float rays = pow(abs(cos(atan(p.y, p.x) * 2.0)), 10.0);
      float star = smoothstep(1.0, 0.0, r / (0.28 + 0.72 * rays));
      a = star * star * (1.0 - uProgress) * 2.2;
      color = mix(uColor, vec3(1.0), star);
    `);
    material.depthTest = false; // Chớp trúng đòn phải luôn thấy được trước nhân vật.
    return this.addTimed(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), material, 0.2);
  }

  private addTimed(mesh: THREE.Object3D, material: FxMaterial, duration: number): TimedFx {
    mesh.visible = false;
    this.group.add(mesh);
    return { mesh, material, time: 0, duration };
  }

  private start(fx: TimedFx, color: number): void {
    fx.time = 0;
    fx.mesh.visible = true;
    fx.material.uniforms.uColor.value.setHex(color);
    fx.material.uniforms.uProgress.value = 0;
  }

  private advance(fx: TimedFx, dt: number): void {
    if (!fx.mesh.visible) return;
    fx.time += dt;
    fx.material.uniforms.uProgress.value = Math.min(1, fx.time / fx.duration);
    if (fx.time >= fx.duration) fx.mesh.visible = false;
  }
}

/** Thời lượng phần niệm chiêu, dùng cho âm thanh đi kèm. */
export const CHANNEL_SECONDS = ANIMATION_TIMING.cast.duration * ANIMATION_TIMING.cast.channelEnd;

function createCanvasTexture(paint: (ctx: CanvasRenderingContext2D) => void, size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    paint(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4; // Trận pháp nằm trên sàn nên luôn bị nhìn xiên.
  return texture;
}

function strokeRing(ctx: CanvasRenderingContext2D, radius: number, width: number): void {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
}

/** Một vòng cánh sen, mỗi cánh đi từ bán kính `inner` đến `outer`. */
function petalRing(ctx: CanvasRenderingContext2D, count: number, inner: number, outer: number, turn: number): void {
  const bulge = ((inner + outer) / 2) * Math.tan(Math.PI / count) * 1.25;
  const middle = inner + (outer - inner) * 0.45;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate(((i + turn) / count) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -inner);
    ctx.quadraticCurveTo(-bulge, -middle, 0, -outer);
    ctx.quadraticCurveTo(bulge, -middle, 0, -inner);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/** Trận bát quái: vòng ngoài, tám quẻ, vành cánh sen và Thái Cực ở tâm. */
function paintBaguaSeal(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = ctx.fillStyle = '#fff';
  strokeRing(ctx, 248, 6);
  strokeRing(ctx, 236, 2);
  drawTrigrams(ctx, 202, 86, 11);
  strokeRing(ctx, 166, 4);
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  petalRing(ctx, 16, 92, 162, 0);
  strokeRing(ctx, 88, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  drawTaijiYang(ctx, 76);
  strokeRing(ctx, 76, 3);
}

/** Kim liên nhìn từ trên xuống: ba lớp cánh quanh nhuỵ. */
function paintLotus(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  petalRing(ctx, 8, 50, 246, 0);
  petalRing(ctx, 8, 40, 190, 0.5);
  petalRing(ctx, 8, 30, 120, 0);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 22, Math.sin(angle) * 22, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function createMistTexture(): THREE.CanvasTexture {
  return createCanvasTexture((ctx) => {
    const gradient = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-32, -32, 64, 64);
  }, 64);
}

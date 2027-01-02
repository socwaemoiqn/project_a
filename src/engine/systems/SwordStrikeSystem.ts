/**
 * @file Nhất Kiếm Trảm: đường kiếm khí hình trăng khuyết bay thẳng sát mặt sân, xuyên qua quái, để lại một vệt sáng rồi tan.
 * Bản tiến hóa thêm hai đường kiếm nhỏ chém chéo hai bên, mỗi đường là một bản `SwordStrikeSystem` con.
 * `PlayerActions` khởi động và hiện vệt chỉ hướng, sát thương đi qua `CombatSystem.pierce`. `MimicArts` dùng một bản thứ hai cho kiếm khí của Tâm ma. Số liệu ở src/data/swordStrike.ts.
 */
import * as THREE from 'three';
import { SPELL_EVOLUTIONS } from '../../data/spells';
import { SWORD_STRIKE } from '../../data/swordStrike';
import type { CharacterController } from '../character/CharacterController';
import { Projectile, type Shot } from '../entities/Projectile';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import { Telegraph, type VFXManager } from '../sandbox/VFXManager';
import type { SkillCombat } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface SwordStrikeContext {
  /** Người chém: kiếm khí bay ra từ chỗ này. */
  player: Pick<CharacterController, 'position'>;
  arena: ArenaBuilder;
  vfx: VFXManager;
  combat: SkillCombat;
  /** Thay cho việc đánh quái ở mỗi bước bay, dùng cho kiếm khí của Tâm ma. */
  hit?(shot: Projectile): void;
  /** Nhất Kiếm Trảm đã tiến hóa bằng Mảnh công pháp chưa. Bỏ trống là không bao giờ. */
  isEvolved?(): boolean;
}

/** Kiếm khí bay ngang thân quái. */
const FLY_HEIGHT = 0.6;
/** Vệt sáng nằm ngay trên mặt sàn. */
const WAKE_HEIGHT = 0.06;
/** Bay hết đường thì kiếm khí và vệt sáng tan trong chừng này giây. */
const FADE_TIME = 0.24;
/** Mỗi bước không dài hơn mức này, để máy giật hình thì kiếm khí cũng không nhảy qua đầu quái. */
const MAX_STEP = 0.8;
/** Quãng giữa hai lần thả tia sáng hai bên lưỡi. */
const SPARK_GAP = 0.45;
/** Độ đậm của vệt chỉ hướng. Phải mờ hơn hẳn cảnh báo đòn của quái. */
const AIM_LANE_STRENGTH = 0.32;

type StrikeMaterial = THREE.ShaderMaterial & { uniforms: { uColor: THREE.IUniform<THREE.Color>; uAlpha: THREE.IUniform<number> } };

/** Tấm phẳng nằm ngang, trục x cục bộ là hướng bay. `body` gán `a` (độ đục) và `white` (phần ngả trắng) từ `p` trong -1..1. */
function createSheet(body: string): THREE.Mesh<THREE.PlaneGeometry, StrikeMaterial> {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(SWORD_STRIKE.color) }, uAlpha: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying vec2 p;
      void main() {
        float a = 0.0;
        float white = 0.0;
        ${body}
        gl_FragColor = vec4(mix(uColor, vec3(1.0), white), clamp(a * uAlpha, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }) as StrikeMaterial;
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
}

/** Mỗi lúc chỉ có một đường kiếm khí, vì hồi chiêu dài hơn nhiều so với cả chuyến bay. */
export class SwordStrikeSystem implements GameSystem {
  readonly group = new THREE.Group();
  /** Vệt chỉ hướng trên sàn trong lúc vận chiêu. */
  readonly aimLane = new Telegraph(SWORD_STRIKE.color, false, AIM_LANE_STRENGTH);
  /** Trăng khuyết lồi về phía trước, mép trước là lưỡi trắng. */
  private readonly blade = createSheet(/* glsl */ `
    float outer = 1.0 - length(vec2((p.x + 0.15) / 1.1, p.y));
    float inner = length(vec2((p.x + 0.85) / 1.25, p.y * 0.96)) - 1.0;
    float depth = clamp(outer / max(outer + inner, 0.001), 0.0, 1.0);
    a = smoothstep(0.0, 0.05, outer) * smoothstep(0.0, 0.12, inner) * (1.5 - depth);
    white = smoothstep(0.55, 0.0, depth);
  `);
  /** Vệt dài từ chỗ tung chiêu tới lưỡi kiếm: một nét sáng ở giữa, quầng mờ hai bên. */
  private readonly wake = createSheet(/* glsl */ `
    float along = p.x * 0.5 + 0.5;
    float core = smoothstep(0.1, 0.0, abs(p.y));
    a = pow(along, 1.4) * (core * 0.9 + 0.35 * pow(1.0 - abs(p.y), 1.5));
    white = core * 0.7;
  `);
  /** Đường kiếm chính; tách riêng để hai đường bên còn hiện khi đường chính đã tan. */
  private readonly body = new THREE.Group();
  private readonly sides: readonly SwordStrikeSystem[];
  private readonly shot = new Projectile();
  private readonly flight: Shot = {
    speed: SWORD_STRIKE.speed, range: 0, radius: SWORD_STRIKE.radius, knockback: SWORD_STRIKE.knockback, hits: Infinity,
  };
  private readonly origin = new THREE.Vector3();
  private isFlying = false;
  /** Số giây còn lại trước khi tan hẳn, sau khi đã bay hết đường. */
  private fade = 0;
  private sparkGap = 0;

  /** @param width hệ số bề rộng của đường kiếm, cả hình và vùng trúng */
  constructor(private readonly context: SwordStrikeContext, private readonly width = 1) {
    this.group.name = 'swordStrike';
    this.group.visible = this.body.visible = false;
    this.flight.radius = SWORD_STRIKE.radius * width;
    this.blade.scale.set(SWORD_STRIKE.radius * 1.5 * width, 1, SWORD_STRIKE.radius * 2.3 * width);
    this.body.add(this.wake, this.blade);
    this.group.add(this.body);
    const { player, arena, vfx, combat } = context;
    this.sides = context.isEvolved
      ? [0, 1].map(() => new SwordStrikeSystem({ player, arena, vfx, combat }, SPELL_EVOLUTIONS.sword.width))
      : [];
    for (const side of this.sides) this.group.add(side.group);
  }

  /**
   * Chém ra từ chỗ nhân vật.
   * @param aimX,aimZ hướng bay, đã chuẩn hoá
   * @param power hệ số sát thương của người chơi
   */
  launch(aimX: number, aimZ: number, power: number): void {
    const { position } = this.context.player;
    this.flight.range = this.reachFrom(position.x, position.z, aimX, aimZ);
    this.origin.set(position.x, 0, position.z);
    this.shot.launch(position.x, FLY_HEIGHT, position.z, Math.atan2(aimZ, aimX), SWORD_STRIKE.damage * power, this.flight);
    this.blade.rotation.y = this.wake.rotation.y = -Math.atan2(aimZ, aimX);
    this.sparkGap = 0;
    this.fade = FADE_TIME;
    this.isFlying = this.group.visible = this.body.visible = true;
    this.draw();
    if (!this.context.isEvolved?.()) return;
    const { angle, damageRatio } = SPELL_EVOLUTIONS.sword;
    const heading = Math.atan2(aimZ, aimX);
    this.sides.forEach((side, i) => {
      const turn = heading + (i === 0 ? -angle : angle);
      side.launch(Math.cos(turn), Math.sin(turn), power * damageRatio);
    });
  }

  /**
   * Hiện vệt chỉ hướng bay.
   * @param aimX,aimZ hướng bay, đã chuẩn hoá
   * @param progress phần đã vận xong, 0..1
   */
  showAim(x: number, z: number, aimX: number, aimZ: number, progress: number): void {
    this.aimLane.showLane(x, z, aimX, aimZ, this.reachFrom(x, z, aimX, aimZ), SWORD_STRIKE.radius * 2);
    this.aimLane.setProgress(progress);
  }

  /** Cất kiếm khí đang bay và vệt chỉ hướng. */
  reset(): void {
    this.aimLane.hide();
    this.isFlying = this.group.visible = this.body.visible = false;
    for (const side of this.sides) side.reset();
  }

  update(dt: number, frame: FrameContext): void {
    if (!frame.canFight || !this.group.visible) return;
    this.advance(dt);
    for (const side of this.sides) side.update(dt, frame);
    this.group.visible = this.body.visible || this.sides.some((side) => side.group.visible);
  }

  private advance(dt: number): void {
    if (!this.body.visible) return;
    if (this.isFlying) this.fly(dt);
    else {
      this.fade -= dt;
      if (this.fade <= 0) {
        this.body.visible = false;
        return;
      }
    }
    this.draw();
  }

  private fly(dt: number): void {
    const { shot, context: { combat } } = this;
    const steps = Math.ceil((shot.speed * dt) / MAX_STEP);
    for (let i = 0; i < steps && this.isFlying; i++) {
      shot.advance(dt / steps);
      // Đòn này có thể hạ boss và kết thúc ván, lúc đó `reset` đã cất kiếm khí.
      if (this.context.hit) this.context.hit(shot);
      else combat.pierce(shot, SWORD_STRIKE.color, 'sword', 'special');
      if (shot.distanceLeft <= 0) this.isFlying = false;
    }
    this.sparkGap -= shot.speed * dt;
    if (this.sparkGap <= 0) this.dropSparks();
  }

  /** Tia sáng rơi lại ở hai đầu lưỡi, để thấy rõ bề rộng của đường chém. */
  private dropSparks(): void {
    this.sparkGap = SPARK_GAP;
    const { position: { x, z }, directionX, directionZ } = this.shot;
    for (const side of [-1, 1]) {
      const half = SWORD_STRIKE.radius * this.width * side;
      this.context.vfx.trail(x - directionZ * half, FLY_HEIGHT, z + directionX * half, SWORD_STRIKE.color);
    }
  }

  private draw(): void {
    const { shot: { position }, origin, wake, blade } = this;
    const alpha = this.isFlying ? 1 : this.fade / FADE_TIME;
    blade.position.copy(position);
    wake.position.set((origin.x + position.x) / 2, WAKE_HEIGHT, (origin.z + position.z) / 2);
    wake.scale.set(Math.max(0.01, Math.hypot(position.x - origin.x, position.z - origin.z)), 1, SWORD_STRIKE.radius * 2 * this.width * (0.3 + 0.7 * alpha));
    blade.material.uniforms.uAlpha.value = alpha;
    wake.material.uniforms.uAlpha.value = alpha * 0.8;
  }

  private reachFrom(x: number, z: number, aimX: number, aimZ: number): number {
    return Math.max(0.5, Math.min(SWORD_STRIKE.distance, this.context.arena.distanceToEdge(x, z, aimX, aimZ)));
  }
}

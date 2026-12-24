import * as THREE from 'three';
import { BAGUA_STRIKE } from '../../data/baguaStrike';
import type { CharacterController } from '../character/CharacterController';
import { drawTaijiYang, drawTrigrams } from '../core/bagua';
import { ARENA_HALF_SIZE } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';

export interface BaguaContext {
  player: CharacterController;
  vfx: VFXManager;
  combat: CombatSystem;
  /** Nhân vật vừa hiện ra ở một góc của trận. */
  onBlink(): void;
}

/** `WAIT` là đã về tâm trận, chờ nhân vật nện xuống. `FADE` là đã nổ, trận đang tan. */
type Phase = 'IDLE' | 'BLINK' | 'LINK' | 'WAIT' | 'FADE';

const CORNERS = 8;
/** Góc đầu tiên lệch nửa cạnh, để trận có cạnh nằm ngang như hình bát quái. */
const FIRST_ANGLE = Math.PI / CORNERS;
const COLUMN = { width: 1.7, height: 6.5, growTime: 0.12 } as const;
/** Bức màn sáng nối tám cột. */
const WALL_HEIGHT = 1.7;
/** Các góc cách tường ít nhất chừng này. */
const WALL_MARGIN = 0.5;
/** Khoảng cách từ tâm tới mép xa nhất của trận theo trục x hoặc z. */
const EXTENT = BAGUA_STRIKE.radius * Math.cos(FIRST_ANGLE);
/** Bán kính trận trên ảnh, tính bằng pixel. Ảnh rộng hơn một chút để nét ngoài không bị cắt. */
const SEAL_PIXELS = 480;
const SEAL_SIZE = 1024;
/** Số mục tiêu được vẽ chớp trúng đòn đầy đủ. */
const FULL_IMPACTS = 4;

type GlowMaterial = THREE.ShaderMaterial & {
  uniforms: { uColor: THREE.IUniform<THREE.Color>; uAlpha: THREE.IUniform<number>; uReveal: THREE.IUniform<number> };
};

/**
 * Bát Hoang Lục Hợp, Duy Ngã Độc Tôn. Hệ thống dời nhân vật qua tám góc, vẽ trận và gây sát thương lúc nổ; tư thế, bất
 * tử và hồi chiêu nằm ở `CharacterController`. Mỗi lúc chỉ có một trận, vì hồi chiêu dài hơn cả chiêu.
 */
export class BaguaSystem {
  readonly group = new THREE.Group();
  /** Tâm trận trên sàn. Camera nhìn vào đây khi {@link isHoldingCamera}. */
  readonly center = new THREE.Vector3();

  private readonly columns: readonly THREE.Mesh<THREE.PlaneGeometry, GlowMaterial>[];
  private readonly columnGlow: GlowMaterial;
  private readonly wall: THREE.Mesh<THREE.CylinderGeometry, GlowMaterial>;
  private readonly seal: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly near: CombatTarget[] = [];

  private phase: Phase = 'IDLE';
  /** Số giây từ khi trận bắt đầu, và từ khi giai đoạn hiện tại bắt đầu. */
  private time = 0;
  private phaseTime = 0;
  private visited = 0;
  private damage = 1;

  constructor(private readonly context: BaguaContext) {
    this.group.name = 'baguaStrike';
    this.group.visible = false;

    this.columnGlow = glowMaterial(/* glsl */ `
      float d = abs(vUv.x - 0.5) * 2.0;
      float core = smoothstep(0.3, 0.06, d);
      a = (core + pow(1.0 - d, 2.4) * 0.6) * smoothstep(1.0, 0.25, vUv.y);
      color = mix(uColor, vec3(1.0, 0.97, 0.86), core * 0.85);
    `);
    const columnGeometry = new THREE.PlaneGeometry(COLUMN.width, COLUMN.height).translate(0, COLUMN.height / 2, 0);
    this.columns = Array.from({ length: CORNERS }, (_, i) => {
      const column = new THREE.Mesh(columnGeometry, this.columnGlow);
      column.position.set(cornerX(i), 0, cornerZ(i));
      return column;
    });

    // Hình trụ tám mặt có cùng thứ tự góc với các cột, nên `uv.x` chính là phần đường đã nối.
    this.wall = new THREE.Mesh(
      new THREE.CylinderGeometry(BAGUA_STRIKE.radius, BAGUA_STRIKE.radius, WALL_HEIGHT, CORNERS, 1, true, FIRST_ANGLE)
        .translate(0, WALL_HEIGHT / 2, 0),
      glowMaterial(/* glsl */ `
        float isLinked = step(vUv.x, uReveal);
        float tip = smoothstep(0.05, 0.0, uReveal - vUv.x) * step(uReveal, 0.999);
        a = isLinked * (pow(1.0 - vUv.y, 2.2) * 0.6 + smoothstep(0.07, 0.02, vUv.y) + tip * (1.0 - vUv.y));
        color = mix(uColor, vec3(1.0, 0.97, 0.86), max(tip, smoothstep(0.08, 0.0, vUv.y)) * 0.8);
      `),
    );

    const size = (BAGUA_STRIKE.radius * SEAL_SIZE) / SEAL_PIXELS;
    this.seal = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: createSealTexture(), color: BAGUA_STRIKE.color, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.seal.position.y = 0.045;
    this.group.add(this.seal, this.wall, ...this.columns);
  }

  /** Camera đứng yên ở tâm trận trong lúc nhân vật dịch chuyển, để hình không giật theo. */
  get isHoldingCamera(): boolean {
    return this.phase !== 'IDLE' && this.phase !== 'FADE';
  }

  /**
   * Bắt đầu dịch chuyển quanh chỗ nhân vật đang đứng. Gần tường thì tâm trận dời vào trong cho đủ tám góc.
   * @param power hệ số sát thương từ tu vi
   */
  begin(power: number): void {
    const { x, z } = this.context.player.position;
    const limit = ARENA_HALF_SIZE - WALL_MARGIN - EXTENT;
    this.center.set(THREE.MathUtils.clamp(x, -limit, limit), 0, THREE.MathUtils.clamp(z, -limit, limit));
    this.group.position.copy(this.center);
    this.damage = power;
    this.time = 0;
    this.visited = 0;
    this.wall.visible = this.seal.visible = false;
    for (const column of this.columns) column.visible = false;
    this.columnGlow.uniforms.uAlpha.value = 1;
    this.group.visible = true;
    this.enter('BLINK');
  }

  /** Cất trận đang có. */
  reset(): void {
    this.phase = 'IDLE';
    this.group.visible = false;
  }

  update(dt: number): void {
    if (this.phase === 'IDLE') return;
    // Chiêu bị bỏ giữa chừng, ví dụ do nút của trang Debug, thì trận không được nổ.
    if (this.phase !== 'FADE' && !this.context.player.isCastingBagua) {
      this.reset();
      return;
    }
    this.time += dt;
    this.phaseTime += dt;
    if (this.phase === 'BLINK') this.advanceBlinks();
    if (this.phase === 'LINK' && this.phaseTime >= BAGUA_STRIKE.linkTime) {
      this.moveTo(this.center.x, this.center.z);
      this.enter('WAIT');
      this.context.player.finishBagua();
    }
    if (this.phase === 'FADE' && this.phaseTime >= BAGUA_STRIKE.fadeTime) {
      this.reset();
      return;
    }
    this.draw();
  }

  /** Nhân vật vừa nện xuống tâm trận: gây sát thương lên mọi mục tiêu trong tầm. */
  explode(): void {
    const { combat, vfx } = this.context;
    const { blast, color } = BAGUA_STRIKE;
    const { x, z } = this.center;
    this.enter('FADE');
    vfx.baguaBlast(x, z, blast.radius, color);
    const count = combat.findTargets(x, z, blast.radius, this.near);
    for (let i = 0; i < count; i++) {
      const target = this.near[i];
      combat.hurt(
        target,
        {
          damage: blast.damage * this.damage,
          knockback: blast.knockback,
          directionX: target.position.x - x || 0.01,
          directionZ: target.position.z - z,
        },
        color, 'bagua', i < FULL_IMPACTS ? 'full' : 'light',
      );
    }
    this.near.length = 0;
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private advanceBlinks(): void {
    while (this.visited < CORNERS && this.time >= this.visited * BAGUA_STRIKE.blinkInterval) {
      const i = this.visited++;
      const x = this.center.x + cornerX(i);
      const z = this.center.z + cornerZ(i);
      this.moveTo(x, z);
      this.context.vfx.shockwave(x, z, 1.3, BAGUA_STRIKE.color);
      this.columns[i].visible = true;
      this.context.onBlink();
    }
    if (this.visited === CORNERS) this.enter('LINK');
  }

  /** Dời nhân vật tức thì, để lại sương ở chỗ cũ và một vệt sáng dọc đường đi. */
  private moveTo(x: number, z: number): void {
    const { player, vfx } = this.context;
    const { x: fromX, z: fromZ } = player.position;
    vfx.mistRing(fromX, fromZ, 0.2, 4);
    for (let i = 1; i <= 8; i++) {
      vfx.trail(fromX + ((x - fromX) * i) / 8, 0.5 + (i % 3) * 0.5, fromZ + ((z - fromZ) * i) / 8, BAGUA_STRIKE.color);
    }
    player.blinkTo(x, z, this.center.x);
  }

  private draw(): void {
    const { linkTime, blinkInterval, fadeTime } = BAGUA_STRIKE;
    const fade = this.phase === 'FADE' ? 1 - this.phaseTime / fadeTime : 1;
    for (let i = 0; i < CORNERS; i++) {
      const grow = Math.min(1, Math.max(0, (this.time - i * blinkInterval) / COLUMN.growTime));
      // Cột vọt lên từ sàn, bè rộng rồi thon lại. Lúc nổ thì bè ra và tan.
      this.columns[i].scale.set((1.7 - 0.7 * grow) * (2 - fade), Math.max(0.01, grow), 1);
    }
    this.columnGlow.uniforms.uAlpha.value = fade;

    this.wall.visible = this.seal.visible = this.phase !== 'BLINK';
    const link = this.phase === 'LINK' ? this.phaseTime / linkTime : 1;
    const { uReveal, uAlpha } = this.wall.material.uniforms;
    // Nối xong ở ba phần tư quãng, phần còn lại để người chơi kịp thấy trọn trận.
    uReveal.value = Math.min(1, link / 0.75);
    uAlpha.value = fade;
    this.seal.material.opacity = link * link * fade;
  }
}

/** Góc thứ `i`, cùng cách đánh số với `CylinderGeometry`: bắt đầu từ +z rồi vòng về +x. */
function cornerX(i: number): number {
  return Math.sin(FIRST_ANGLE + (i * Math.PI * 2) / CORNERS) * BAGUA_STRIKE.radius;
}

function cornerZ(i: number): number {
  return Math.cos(FIRST_ANGLE + (i * Math.PI * 2) / CORNERS) * BAGUA_STRIKE.radius;
}

/** Material phát sáng kiểu cộng màu. `body` gán `float a` và có thể đổi `vec3 color`. */
function glowMaterial(body: string): GlowMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(BAGUA_STRIKE.color) }, uAlpha: { value: 1 }, uReveal: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uReveal;
      varying vec2 vUv;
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
  }) as GlowMaterial;
}

/** Trận bát quái tám cạnh: hai khung bát giác, tám quẻ nằm giữa các cạnh và Thái Cực ở tâm. */
function createSealTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SEAL_SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(SEAL_SIZE / 2, SEAL_SIZE / 2);
    ctx.strokeStyle = ctx.fillStyle = '#fff';
    ctx.lineJoin = 'round';
    strokeOctagon(ctx, SEAL_PIXELS, 12);
    strokeOctagon(ctx, SEAL_PIXELS - 34, 4);
    strokeOctagon(ctx, 268, 6);
    drawTrigrams(ctx, 338, 150, 20);
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < CORNERS; i++) {
      const angle = FIRST_ANGLE + (i * Math.PI * 2) / CORNERS;
      ctx.moveTo(Math.sin(angle) * 268, Math.cos(angle) * 268);
      ctx.lineTo(Math.sin(angle) * (SEAL_PIXELS - 34), Math.cos(angle) * (SEAL_PIXELS - 34));
    }
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 176, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    drawTaijiYang(ctx, 176);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function strokeOctagon(ctx: CanvasRenderingContext2D, radius: number, width: number): void {
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let i = 0; i < CORNERS; i++) {
    const angle = FIRST_ANGLE + (i * Math.PI * 2) / CORNERS;
    ctx.lineTo(Math.sin(angle) * radius, Math.cos(angle) * radius);
  }
  ctx.closePath();
  ctx.stroke();
}

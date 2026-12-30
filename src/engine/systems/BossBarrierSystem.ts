/**
 * @file Rào trận pháp của trận boss: phù văn hiện dần trên sàn lúc cảnh báo, boss chạm đất thì rào quét từ tường vào chỗ,
 * boss chết hoặc hết ván thì tan. Sân tròn (`isRound`) không dựng rào. Nghe `RunEvents`, thu hẹp sân qua `ArenaBuilder.confine`; va chạm, đòn và đồ rơi tự theo
 * mép sân đó. Số liệu ở `BOSS_BARRIER` trong stages.ts.
 */
import * as THREE from 'three';
import { BOSS_BARRIER, BOSS_FLOW } from '../../data/stages';
import type { CharacterController } from '../character/CharacterController';
import { TRIGRAMS } from '../core/bagua';
import type { RunEvents } from '../core/RunEvents';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { FrameContext, GameSystem } from './GameSystem';

export interface BossBarrierContext {
  player: CharacterController;
  arena: ArenaBuilder;
  events: RunEvents;
}

/** `MARKING` là phù văn đang hiện trên sàn, `CLOSING` là rào đang quét vào chỗ, `FADING` là đang tan. */
type Phase = 'IDLE' | 'MARKING' | 'CLOSING' | 'STANDING' | 'FADING';

/** Bề rộng dải phù văn trên sàn, nằm ở phía ngoài rào. */
const BAND_WIDTH = 0.8;
/** Một lượt tám quẻ phủ chừng này đơn vị world. */
const RUNE_SPAN = 11;

/** Bốn cạnh của hình vuông, đi vòng quanh sân: góc đầu và góc cuối. */
const SIDES = [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const;

const VERTEX = /* glsl */ `
  uniform float uHalf;
  uniform vec2 uSpread;
  varying vec2 vUv;
  varying vec2 vFloor;
  void main() {
    vUv = uv;
    // uSpread: phần uv.y đẩy ra phía ngoài, và phần đẩy lên cao.
    vec3 p = vec3(position.x * (uHalf + uv.y * uSpread.x), uv.y * uSpread.y, position.z * (uHalf + uv.y * uSpread.x));
    vFloor = p.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

type BarrierMaterial = THREE.ShaderMaterial & {
  uniforms: {
    uHalf: THREE.IUniform<number>; uAlpha: THREE.IUniform<number>; uReveal: THREE.IUniform<number>;
    uTime: THREE.IUniform<number>; uPlayer: THREE.IUniform<THREE.Vector2>;
  };
};

export class BossBarrierSystem implements GameSystem {
  readonly group = new THREE.Group();
  private readonly wall: THREE.Mesh<THREE.BufferGeometry, BarrierMaterial>;
  private readonly band: THREE.Mesh<THREE.BufferGeometry, BarrierMaterial>;
  private phase: Phase = 'IDLE';
  /** Số giây từ khi giai đoạn hiện tại bắt đầu. */
  private time = 0;
  private clock = 0;

  constructor(private readonly context: BossBarrierContext) {
    this.group.name = 'bossBarrier';
    this.group.visible = false;
    const runes = paintRunes();
    const geometry = createFrame();
    this.wall = new THREE.Mesh(geometry, barrierMaterial(runes, 0, BOSS_BARRIER.height, /* glsl */ `
      float glow = pow(1.0 - vUv.y, 2.6) * 0.6 + smoothstep(0.05, 0.0, vUv.y) * 0.7;
      float rune = texture2D(uRunes, vec2(along / ${RUNE_SPAN.toFixed(1)} - uTime * 0.035, (vUv.y - 0.22) / 0.42)).a
        * step(0.22, vUv.y) * step(vUv.y, 0.64);
      float wave = 0.75 + 0.25 * sin(along * 1.7 - uTime * 2.4) * sin(vUv.y * 9.0 - uTime * 3.1);
      // Tới gần thì rào sáng lên, để thấy rõ mình đang bị chặn ở đâu.
      float near = smoothstep(3.2, 0.4, distance(vFloor, uPlayer));
      a = (glow + rune * 0.4) * wave * (1.0 + near * 1.3) + near * 0.1 * (1.0 - vUv.y);
      color = mix(uColor, vec3(1.0, 0.96, 0.82), clamp(rune * 0.5 + near * 0.3, 0.0, 1.0));
    `));
    this.band = new THREE.Mesh(geometry, barrierMaterial(runes, BAND_WIDTH, 0, /* glsl */ `
      float edge = smoothstep(0.09, 0.03, vUv.y) + smoothstep(0.93, 0.98, vUv.y) * 0.6;
      float rune = texture2D(uRunes, vec2(along / ${RUNE_SPAN.toFixed(1)}, (vUv.y - 0.14) / 0.74)).a * step(0.14, vUv.y) * step(vUv.y, 0.88);
      // Mỗi cạnh lan từ giữa ra hai góc.
      float reach = min(1.0, abs(along) / uHalf);
      float tip = smoothstep(0.12, 0.0, uReveal - reach) * step(uReveal, 0.999);
      a = (edge + rune * 0.85 + 0.1 + tip * 0.6) * step(reach, uReveal) * (0.85 + 0.15 * sin(uTime * 4.0));
      color = mix(uColor, vec3(1.0, 0.96, 0.82), tip);
    `));
    this.band.position.y = 0.03;
    // Hình thật do shader kéo giãn, nên khung bao của geometry không dùng để loại khỏi khung hình được.
    this.wall.frustumCulled = this.band.frustumCulled = false;
    this.group.add(this.band, this.wall);

    const { events, arena } = context;
    // Đài tròn đã là rào của chính nó.
    events.on('boss:warned', () => !arena.current.isRound && this.enter('MARKING'));
    events.on('boss:landed', () => !arena.current.isRound && this.enter('CLOSING'));
    events.on('run:ended', () => {
      arena.confine();
      if (this.phase !== 'IDLE') this.enter('FADING');
    });
  }

  /** Cất rào và mở lại cả sân. */
  reset(): void {
    this.context.arena.confine();
    this.phase = 'IDLE';
    this.group.visible = false;
  }

  update(dt: number, _frame: FrameContext): void {
    if (this.phase === 'IDLE') return;
    this.time += dt;
    this.clock += dt;
    const { arena, player } = this.context;
    const wall = this.wall.material.uniforms;
    const band = this.band.material.uniforms;
    wall.uTime.value = band.uTime.value = this.clock;
    wall.uPlayer.value.set(player.position.x, player.position.z);
    if (this.phase === 'MARKING') {
      band.uReveal.value = Math.min(1, this.time / BOSS_FLOW.warning);
    } else if (this.phase === 'CLOSING') {
      band.uReveal.value = 1;
      const t = Math.min(1, this.time / BOSS_BARRIER.closeTime);
      // Vận tốc nhỏ dần khi tới chỗ, để người bị đẩy vào không bị hất.
      const half = arena.wallHalfSize + (BOSS_BARRIER.halfSize - arena.wallHalfSize) * (1 - (1 - t) ** 2);
      arena.confine(half);
      wall.uHalf.value = half;
      wall.uAlpha.value = t;
      if (t === 1) this.phase = 'STANDING';
    } else if (this.phase === 'FADING') {
      const left = 1 - this.time / BOSS_BARRIER.fadeTime;
      wall.uAlpha.value = Math.min(wall.uAlpha.value, Math.max(0, left));
      band.uAlpha.value = Math.max(0, left);
      if (left <= 0) this.reset();
    }
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.time = 0;
    this.group.visible = true;
    if (phase === 'FADING') return;
    this.band.material.uniforms.uAlpha.value = 1;
    this.wall.material.uniforms.uAlpha.value = 0;
  }
}

/** Khung vuông có nửa cạnh bằng 1. `uv.x` chạy dọc từng cạnh, `uv.y` là 0 ở mép rào và 1 ở mép kia; shader đặt chỗ thật. */
function createFrame(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  SIDES.forEach(([x0, z0, x1, z1], i) => {
    positions.push(x0, 0, z0, x1, 0, z1, x0, 0, z0, x1, 0, z1);
    uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
    const first = i * 4;
    indices.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/** @param body đoạn GLSL gán `a` và `color`. `along` là quãng đường dọc cạnh, tính bằng đơn vị world. */
function barrierMaterial(runes: THREE.Texture, outward: number, upward: number, body: string): BarrierMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uHalf: { value: BOSS_BARRIER.halfSize }, uSpread: { value: new THREE.Vector2(outward, upward) },
      uColor: { value: new THREE.Color(BOSS_BARRIER.color) }, uRunes: { value: runes },
      uAlpha: { value: 0 }, uReveal: { value: 0 }, uTime: { value: 0 }, uPlayer: { value: new THREE.Vector2() },
    },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform float uHalf, uAlpha, uReveal, uTime;
      uniform vec2 uPlayer;
      uniform vec3 uColor;
      uniform sampler2D uRunes;
      varying vec2 vUv;
      varying vec2 vFloor;
      void main() {
        // Đo theo toạ độ sàn chứ không theo uv.x, vì mặt hình thang ở góc làm uv.x bị gãy.
        float along = abs(vFloor.x) > abs(vFloor.y) ? vFloor.y : vFloor.x;
        float a;
        vec3 color;
        ${body}
        gl_FragColor = vec4(color, clamp(a, 0.0, 1.0) * uAlpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }) as BarrierMaterial;
}

/** Dải tám quẻ nối nhau, lặp được theo chiều ngang. Chỉ dùng kênh alpha. */
function paintRunes(): THREE.CanvasTexture {
  const cell = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cell * TRIGRAMS.length;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    TRIGRAMS.forEach((trigram, i) => {
      const x = i * cell;
      for (let line = 0; line < 3; line++) {
        const y = 10 + line * 17;
        if ((trigram >> line) & 1) ctx.fillRect(x + 30, y, 68, 9);
        else {
          ctx.fillRect(x + 30, y, 28, 9);
          ctx.fillRect(x + 70, y, 28, 9);
        }
      }
      // Hạt nối giữa hai quẻ.
      ctx.beginPath();
      ctx.arc(x, 31, 5, 0, Math.PI * 2);
      ctx.arc(x + cell, 31, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

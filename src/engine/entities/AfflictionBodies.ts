/**
 * @file Hình trên thân quái đang dính hiệu ứng: khối băng, bọt độc, vết nứt trên giáp. Cả bầy vẽ bằng một `InstancedMesh`.
 * `EnemyRenderer` sở hữu và cập nhật mỗi frame. Cỡ và độ đậm ở `AFFLICTION_BODY` trong afflictions.ts. Chỉ vẽ trên thân, không vẽ xuống sàn, để không lẫn với vùng cảnh báo.
 */
import * as THREE from 'three';
import { AFFLICTION_BODY } from '../../data/afflictions';
import type { Enemy } from './Enemy';

/** Đúng thứ tự mà shader hiểu, xem `aBody`. */
const KINDS = ['ice', 'poison', 'sunder'] as const;
type BodyKind = (typeof KINDS)[number];

/** Cháy, choáng và lạnh chưa đóng băng chỉ có màu và biểu tượng trên đầu, để thân quái không bị che. */
function kindOf({ isIced, afflictions: { visible } }: Enemy): BodyKind | null {
  if (isIced) return 'ice';
  return visible === 'poison' || visible === 'sunder' ? visible : null;
}

const VERTEX = /* glsl */ `
  attribute vec3 aBody; // loại hình theo KINDS; độ đậm; số lệch riêng của từng con
  varying vec2 vPlace;
  varying vec3 vBody;
  #include <fog_pars_vertex>
  void main() {
    vPlace = uv;
    vBody = aBody;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAGMENT = /* glsl */ `
  uniform sampler2D uArt; // nửa trái là khối băng, nửa phải là vết nứt
  uniform float uTime;
  varying vec2 vPlace;
  varying vec3 vBody;
  #include <fog_pars_fragment>
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 at = fract(p);
    at = at * at * (3.0 - 2.0 * at);
    return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), at.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), at.x), at.y);
  }
  vec4 art(float cell) {
    return texture2D(uArt, vec2((clamp(vPlace.x, 0.01, 0.99) + cell) * 0.5, vPlace.y));
  }
  // Bọt độc nổi lên, to dần rồi vỡ, trên một lớp sương xanh ở chân.
  vec4 venom() {
    float haze = smoothstep(0.55, 0.0, vPlace.y) * (1.0 - pow(abs(vPlace.x * 2.0 - 1.0), 3.0)) * (0.35 + 0.3 * noise(vec2(vPlace.x * 5.0 + vBody.z * 9.0, vPlace.y * 4.0 - uTime)));
    vec4 color = vec4(0.32, 0.72, 0.14, haze);
    for (int i = 0; i < 6; i++) {
      float seed = float(i) * 0.37 + vBody.z;
      float rise = fract(uTime * (0.55 + 0.25 * hash(vec2(seed, 2.0))) + hash(vec2(seed, 1.0)));
      vec2 at = vec2(0.18 + 0.64 * hash(vec2(seed, 3.0)) + 0.04 * sin(uTime * 4.0 + seed * 20.0), rise * 0.95);
      float size = 0.045 + 0.055 * rise;
      float reach = length(vPlace - at) / size;
      float bubble = smoothstep(1.0, 0.82, reach) * smoothstep(1.0, 0.85, rise);
      float shell = smoothstep(0.5, 0.95, reach);
      color = mix(color, vec4(mix(vec3(0.5, 0.95, 0.25), vec3(0.12, 0.38, 0.05), shell), 0.95), bubble);
    }
    return color;
  }
  void main() {
    vec4 color;
    if (vBody.x < 0.5) color = art(0.0);
    else if (vBody.x < 1.5) color = venom();
    else color = art(1.0);
    gl_FragColor = vec4(color.rgb, color.a * vBody.y);
    if (gl_FragColor.a < 0.01) discard;
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/** Thời gian của bọt độc quay vòng ở đây, để số không lớn dần làm nhiễu bị vỡ. */
const LOOP = 1000;

/** Mỗi frame gọi `begin`, `add` cho từng con, rồi `end`. */
export class AfflictionBodies {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly bodies: THREE.InstancedBufferAttribute;
  private readonly art = drawArt();
  private readonly time = { value: 0 };
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();

  constructor(capacity: number) {
    // Gốc ở giữa cạnh đáy, đặt đúng bàn chân quái.
    const geometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    this.bodies = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aBody', this.bodies);
    const material = new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uArt: { value: this.art }, uTime: this.time },
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, fog: true,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.name = 'afflictionBodies';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  begin(dt: number, billboard: THREE.Quaternion): void {
    this.count = 0;
    this.time.value = (this.time.value + dt) % LOOP;
    this.forward.set(0, 0, 1).applyQuaternion(billboard);
  }

  /** @param top độ cao của đỉnh hình quái so với bàn chân */
  add(enemy: Enemy, top: number, billboard: THREE.Quaternion): void {
    if (!enemy.isTargetable) return;
    const kind = kindOf(enemy);
    if (!kind) return;
    const { width, looks, toCamera } = AFFLICTION_BODY;
    const look = looks[kind];
    const { x, z } = enemy.position;
    const across = enemy.radius * 2 * width * (enemy.championId ? 1 : enemy.size);
    this.position.set(x, enemy.lift, z).addScaledVector(this.forward, toCamera);
    this.scale.set(across, top * look.height, 1);
    const strength = (enemy.isBoss ? look.bossOpacity : look.opacity) * (kind === 'ice' ? 1 : enemy.afflictions.strengthOf(kind));
    this.mesh.setMatrixAt(this.count, this.matrix.compose(this.position, billboard, this.scale));
    this.bodies.setXYZ(this.count, KINDS.indexOf(kind), strength, (enemy.life * 0.37) % 1);
    this.count++;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.bodies.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.art.dispose();
  }
}

/** Hai hình đặt cạnh nhau, mỗi ô 128 điểm ảnh. */
function drawArt(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.lineJoin = 'round';
    drawIce(ctx);
    ctx.translate(128, 0);
    drawCracks(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Vết nứt sáng lạnh màu thép chạy chéo thân, viền sẫm để nổi trên mọi màu lông. */
function drawCracks(ctx: CanvasRenderingContext2D): void {
  const cracks = new Path2D('M30 34L52 50L46 64L70 76L64 92L88 106M52 50L74 38L92 44M70 76L94 68M46 64L28 78');
  for (const [style, width] of [['rgb(24 26 40 / 90%)', 7], ['#aebfda', 4], ['#ffffff', 1.5]] as const) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke(cracks);
  }
}

/** Khối băng nhiều mặt: ruột trong để còn thấy con quái, cạnh sáng, vài mũi băng nhọn ở chân. */
function drawIce(ctx: CanvasRenderingContext2D): void {
  const facet = (points: string, fill: string): void => {
    const path = new Path2D(`M${points}Z`);
    ctx.fillStyle = fill;
    ctx.fill(path);
    ctx.strokeStyle = 'rgb(236 250 255 / 95%)';
    ctx.lineWidth = 2.5;
    ctx.stroke(path);
  };
  ctx.strokeStyle = 'rgb(28 84 130 / 85%)';
  ctx.lineWidth = 8;
  ctx.stroke(new Path2D('M20 124L10 78L26 30L58 6L92 14L116 58L112 124Z'));
  facet('20 124L10 78L26 30L44 52L40 124', 'rgb(96 176 230 / 52%)');
  facet('26 30L58 6L92 14L80 44L44 52', 'rgb(206 240 255 / 58%)');
  facet('44 52L80 44L86 124L40 124', 'rgb(150 214 250 / 34%)');
  facet('92 14L116 58L112 124L86 124L80 44', 'rgb(70 146 208 / 56%)');
  facet('4 126L14 96L30 126', 'rgb(214 244 255 / 88%)');
  facet('92 126L108 90L124 126', 'rgb(190 232 255 / 88%)');
  facet('46 126L56 106L68 126', 'rgb(224 247 255 / 85%)');
}

/**
 * @file Biểu tượng nhỏ trên đầu quái thường và tinh anh đang dính hiệu ứng bất lợi, loại có tầng thì kèm số tầng. Cả bầy vẽ bằng một `InstancedMesh`.
 * `EnemyRenderer` sở hữu và cập nhật mỗi frame. Hình ở afflictionIcons.ts, cỡ và chỗ đặt ở `AFFLICTION_MARK` trong afflictions.ts. Biểu tượng của boss nằm trên HUD (`BossAfflictions`).
 */
import * as THREE from 'three';
import { AFFLICTION_ICONS, ICON_INK, ICON_SIZE as CELL } from '../../data/afflictionIcons';
import { AFFLICTION_MARK, type AfflictionKind } from '../../data/afflictions';
import type { Enemy } from './Enemy';

/** Mỗi hiệu ứng chiếm bao nhiêu ô liền nhau: loại có tầng thì mỗi số tầng một ô. */
const SPANS: Readonly<Record<AfflictionKind, number>> = { burn: 1, chill: 3, poison: 5, stun: 1, sunder: 5 };
const KINDS = Object.keys(SPANS) as AfflictionKind[];
/** Ô đầu của từng hiệu ứng. */
const FIRST = Object.fromEntries(KINDS.map((kind, i) => [kind, KINDS.slice(0, i).reduce((sum, other) => sum + SPANS[other], 0)])) as Record<AfflictionKind, number>;
const CELLS = KINDS.reduce((sum, kind) => sum + SPANS[kind], 0);

/** Mỗi con một vec2: ô trong ảnh và độ mờ. */
const VERTEX = /* glsl */ `
  attribute vec2 aMark;
  varying vec2 vPlace;
  varying float vOpacity;
  #include <fog_pars_vertex>
  void main() {
    vPlace = vec2((uv.x + aMark.x) / ${CELLS.toFixed(1)}, uv.y);
    vOpacity = aMark.y;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAGMENT = /* glsl */ `
  uniform sampler2D uIcons;
  varying vec2 vPlace;
  varying float vOpacity;
  #include <fog_pars_fragment>
  void main() {
    vec4 icon = texture2D(uIcons, vPlace);
    gl_FragColor = vec4(icon.rgb, icon.a * vOpacity);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/** Mỗi frame gọi `begin`, `add` cho từng con, rồi `end`. */
export class AfflictionMarks {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly marks: THREE.InstancedBufferAttribute;
  private readonly icons = drawIcons();
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();

  constructor(capacity: number) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    this.marks = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aMark', this.marks);
    const material = new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uIcons: { value: this.icons } },
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, fog: true,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.name = 'afflictionMarks';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  begin(): void {
    this.count = 0;
  }

  /** @param top độ cao của đỉnh hình quái so với bàn chân */
  add(enemy: Enemy, top: number, billboard: THREE.Quaternion): void {
    const { afflictions } = enemy;
    const { visible } = afflictions;
    if (!visible || !enemy.isTargetable || enemy.isBoss) return;
    const { size, majorSize, gap } = AFFLICTION_MARK;
    const side = enemy.championId ? majorSize : size;
    this.up.set(0, 1, 0).applyQuaternion(billboard);
    this.position.set(enemy.position.x, enemy.lift, enemy.position.z).addScaledVector(this.up, top + gap + side / 2);
    this.mesh.setMatrixAt(this.count, this.matrix.compose(this.position, billboard, this.scale.setScalar(side)));
    this.marks.setXY(this.count, FIRST[visible] + Math.min(SPANS[visible], Math.max(1, afflictions.stacksOf(visible))) - 1, afflictions.strengthOf(visible));
    this.count++;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.marks.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.icons.dispose();
  }
}

/** Vẽ các biểu tượng cạnh nhau, viền tối để nổi trên mọi nền sân. */
function drawIcons(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * CELLS;
  canvas.height = CELL;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const kind of KINDS) {
      for (let i = 0; i < SPANS[kind]; i++) {
        ctx.save();
        ctx.translate(CELL * (FIRST[kind] + i + 0.5), CELL / 2);
        drawIcon(ctx, kind);
        if (SPANS[kind] > 1) drawCount(ctx, i + 1);
        ctx.restore();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Gốc toạ độ ở giữa ô. */
function drawIcon(ctx: CanvasRenderingContext2D, kind: AfflictionKind): void {
  for (const { path, fill, stroke, width = 1 } of AFFLICTION_ICONS[kind]) {
    const shape = new Path2D(path);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(shape);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
  }
}

/** Số tầng ở góc dưới bên phải của biểu tượng. */
function drawCount(ctx: CanvasRenderingContext2D, count: number): void {
  ctx.font = "800 36px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 9;
  ctx.strokeStyle = ICON_INK;
  ctx.strokeText(String(count), 18, 14);
  ctx.fillStyle = '#fff';
  ctx.fillText(String(count), 18, 14);
}

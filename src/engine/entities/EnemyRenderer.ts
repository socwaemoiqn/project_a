/**
 * @file Vẽ cả bầy quái và boss, mỗi loại một `InstancedMesh`, cùng bóng tiếp xúc dưới chân và vòng sáng dưới chân boss (`FootRing`).
 * Con dính hiệu ứng bất lợi thì ám màu, có biểu tượng (`AfflictionMarks`), có hình trên thân (`AfflictionBodies`). Ảnh có `shade`, `rim` thì được nhuộm màu và viền sáng. Chỉ đọc trạng thái từ `Enemy`. Hình lấy từ enemyArt; stencil phối hợp với `CharacterPartsFactory` để hiện bóng người chơi bị che.
 */
import * as THREE from 'three';
import type { ChampionId, EnemyLook } from '../../data/champions';
import { ENEMIES, type BossId, type EnemyId } from '../../data/enemies';
import type { EnemySprite } from '../../data/enemySprites';
import { BOSS_FOOT_RINGS } from '../../data/footRings';
import { ENEMY_STENCIL } from '../character/CharacterPartsFactory';
import type { AssetRegistry, PartAsset } from '../core/AssetRegistry';
import type { Enemy } from './Enemy';
import { AfflictionBodies } from './AfflictionBodies';
import { AfflictionMarks } from './AfflictionMarks';
import { EnemyHealthBars } from './EnemyHealthBars';
import { baseOfLook, ENEMY_LOOKS, enemyKey } from './enemyArt';
import { poseFrame } from './enemyPose';
import { FootRing } from './FootRing';

/** Độ đậm của bóng tiếp xúc dưới chân. */
const BLOB_OPACITY = 0.42;

/** Mỗi con một vec4: frame, hướng mặt (1 hoặc -1), nháy sáng (âm là ánh đỏ), phần đã tan biến. */
const VERTEX_PARS = /* glsl */ `
  attribute vec4 aSprite;
  uniform vec2 uGrid;
  varying vec4 vSprite;
  varying vec2 vCell;
`;
const VERTEX_UV = /* glsl */ `
  vSprite = aSprite;
  vCell = vec2(aSprite.y > 0.0 ? uv.x : 1.0 - uv.x, uv.y);
  // V của texture đi từ dưới lên, còn hàng của ảnh đếm từ trên xuống.
  float row = floor((aSprite.x + 0.5) / uGrid.x); // +0.5 để sai số của phép chia không làm lệch hàng
  vMapUv = vec2(vCell.x + aSprite.x - row * uGrid.x, vCell.y + uGrid.y - 1.0 - row) / uGrid;
`;
const FRAGMENT_PARS = /* glsl */ `
  varying vec4 vSprite;
  varying vec2 vCell;
`;
/** Tan biến theo từng ô vuông nhỏ, để hợp với pixel art và không cần vật liệu trong suốt. */
const FRAGMENT_DISSOLVE = /* glsl */ `
  vec2 grain = floor(vCell * 24.0);
  if (fract(sin(dot(grain, vec2(12.9898, 78.233))) * 43758.5453) < vSprite.w) discard;
`;

/** Con bị giữ đứng yên thì bạc màu và ngả hẳn sang màu này. Con đang dính hiệu ứng chỉ ám nhẹ, phần `mix`. */
const TINTS = {
  held: { color: 0x8fe8d4, mix: 1 },
  iced: { color: 0x9fd8ff, mix: 1 },
  burn: { color: 0xff7a2b, mix: 0.3 },
  chill: { color: 0x7fc4ff, mix: 0.35 },
  poison: { color: 0x7ddc4a, mix: 0.35 },
  stun: { color: 0xd9a55f, mix: 0.3 },
  sunder: { color: 0xc9d4e4, mix: 0.3 },
} as const;
type Tint = keyof typeof TINTS;
const TINT_IDS = Object.keys(TINTS) as Tint[];
/** Màu và độ ám của từng kiểu, theo thứ tự `TINT_IDS`. Dùng chung cho mọi material, không đổi lúc chơi. */
const TINT_UNIFORM = { value: TINT_IDS.map((id) => {
  const { r, g, b } = new THREE.Color(TINTS[id].color);
  return new THREE.Vector4(r, g, b, TINTS[id].mix);
}) };
/** Chỉ một màu mỗi con: bị giữ đứng trước, rồi tới hiệu ứng đang hiện. */
const tintOf = (enemy: Enemy): Tint | null => {
  if (!enemy.isAlive) return null;
  if (enemy.isFrozen) return enemy.isIced ? 'iced' : 'held';
  return enemy.afflictions.visible;
};
const FRAGMENT_TINT = /* glsl */ `
  int tint = int(vRim * 0.5 + 0.25) - 1;
  if (tint >= 0) {
    vec4 shade = uTints[tint];
    diffuseColor.rgb = mix(diffuseColor.rgb, shade.rgb * (0.1 + 1.5 * dot(diffuseColor.rgb, vec3(0.3, 0.45, 0.25))), shade.a);
  }
`;

/** Tinh anh có viền sáng: nét viền tối ngoài cùng của hình được tô thành màu này. */
const RIM_COLOR = 0xffc93d;
/** Viền dày một pixel của hình pixel, hoặc phần này của bề ngang ô nếu là ảnh vẽ (nét nhỏ hơn nhiều, một điểm ảnh thì không thấy). */
const RIM_SHARE = 0.01;
const rimWidthOf = ({ texture, columns, sprite }: PartAsset): number => (sprite ? ((texture.image as HTMLImageElement).width / columns) * RIM_SHARE : 1);
/** Điểm ảnh đặc có ít nhất một bên trong suốt là nét viền. Hình pixel art chừa viền trống nên không chạm sang frame bên. */
const FRAGMENT_RIM = /* glsl */ `
  if (mod(vRim, 2.0) > 0.5) {
    vec2 texel = uRimWidth / vec2(textureSize(map, 0));
    float inner = min(
      min(texture2D(map, vMapUv + vec2(texel.x, 0.0)).a, texture2D(map, vMapUv - vec2(texel.x, 0.0)).a),
      min(texture2D(map, vMapUv + vec2(0.0, texel.y)).a, texture2D(map, vMapUv - vec2(0.0, texel.y)).a)
    );
    if (inner < 0.5) totalEmissiveRadiance = uRim;
  }
`;

type EnemyMesh = THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial> & {
  customDepthMaterial: THREE.MeshDepthMaterial;
};

interface Batch {
  mesh: EnemyMesh;
  sprite: THREE.InstancedBufferAttribute;
  /** 1 là có viền sáng, cộng thêm hai lần thứ tự (từ 1) của màu ám trong `TINT_IDS`. */
  rim: THREE.InstancedBufferAttribute;
  /** Số cột và số hàng của ảnh. */
  grid: THREE.IUniform<THREE.Vector2>;
  /** Viền sáng của tinh anh dày bao nhiêu điểm ảnh của tấm hình. */
  rimWidth: THREE.IUniform<number>;
  /** Màu viền sáng: vàng của tinh anh, hoặc `EnemySprite.rim`. */
  rimColor: THREE.Color;
  /** Bảng dáng của ảnh vẽ. Hình pixel không có, nên chỉ lặp qua các ô. */
  sheet: EnemySprite | undefined;
  count: number;
  /** Đỉnh hình cách bàn chân bao xa, để đặt thanh máu. */
  top: number;
}

/** Vòng của một loại boss, và con đang đứng trên đó, tìm lại mỗi frame. */
interface RingSlot {
  id: BossId;
  ring: FootRing;
  owner: Enemy | null;
}

/**
 * Vẽ cả bầy quái: mỗi bộ hình (loại quái, hoặc tinh anh có hình riêng) một `InstancedMesh`, nên số draw call không tăng theo số quái. Vẫn giữ khuôn mẫu 2.5D
 * của nhân vật: tấm phẳng hướng về camera, `alphaTest` và `customDepthMaterial` cho bóng đổ đúng dáng.
 * Lật mặt bằng UV chứ không bằng scale âm, để chiều tam giác và ánh sáng không đổi.
 */
export class EnemyRenderer {
  readonly group = new THREE.Group();

  /** Tinh anh chỉ có mục khi có hình riêng, không thì vẽ chung với con gốc. */
  private readonly batches: Record<EnemyId, Batch> & Partial<Record<ChampionId, Batch>>;
  /** Mọi batch ở trên, để lặp mỗi frame. */
  private readonly batchList: readonly Batch[];
  /** Vòng sáng dưới chân boss, mỗi loại boss một cái. */
  private readonly rings = (Object.keys(BOSS_FOOT_RINGS) as BossId[]).map((id): RingSlot => (
    { id, ring: new FootRing(BOSS_FOOT_RINGS[id]), owner: null }
  ));
  private readonly blobs: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly healthBars: EnemyHealthBars;
  private readonly marks: AfflictionMarks;
  private readonly bodies: AfflictionBodies;
  private readonly stopListening: () => void;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly tilt = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly identity = new THREE.Quaternion();
  private static readonly FORWARD = new THREE.Vector3(0, 0, 1);

  constructor(private readonly assets: AssetRegistry, capacity: number) {
    this.group.name = 'enemies';
    this.batches = Object.fromEntries(ENEMY_LOOKS.map((id) => [id, this.createBatch(id, capacity)])) as typeof this.batches;
    this.batchList = Object.values(this.batches);
    this.blobs = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: createBlobTexture(), color: 0x000000, transparent: true, opacity: BLOB_OPACITY, depthWrite: false,
      }),
      capacity,
    );
    this.blobs.name = 'enemyBlobs';
    this.blobs.frustumCulled = false;
    this.blobs.count = 0;
    this.healthBars = new EnemyHealthBars(capacity);
    this.marks = new AfflictionMarks(capacity);
    this.bodies = new AfflictionBodies(capacity);
    this.group.add(this.blobs, this.bodies.mesh, this.healthBars.mesh, this.marks.mesh);
    for (const { ring } of this.rings) {
      ring.hide();
      this.group.add(ring.mesh);
    }
    this.stopListening = assets.onChange((key) => {
      for (const id of ENEMY_LOOKS) if (enemyKey(id) === key) this.applyAsset(id);
    });
  }

  /** Chép trạng thái hiển thị của mọi con vào instance buffer. Gọi mỗi frame. */
  update(dt: number, enemies: readonly Enemy[], billboard: THREE.Quaternion): void {
    for (const slot of this.rings) slot.owner = null;
    for (const batch of this.batchList) batch.count = 0;
    this.healthBars.begin();
    this.marks.begin();
    this.bodies.begin(dt, billboard);
    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (enemy.isBoss) for (const slot of this.rings) if (slot.id === enemy.id) slot.owner = enemy;
      // Con rồng có hình riêng do `SerpentDragon` vẽ, kể cả bóng. Hiệu ứng nó đang dính chỉ hiện trên HUD, vì hình bám theo thân dài luôn chậm một nhịp.
      if (enemy.serpent?.isDrawn) {
        this.blobs.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
        continue;
      }
      const batch = (enemy.championId && this.batches[enemy.championId]) || this.batches[enemy.id];
      const slot = batch.count++;
      const { x, z } = enemy.position;
      this.position.set(x, enemy.lift, z);
      const { sheet } = batch;
      this.tilt.setFromAxisAngle(EnemyRenderer.FORWARD, -enemy.roll * enemy.facing * (sheet?.sway ?? 1));
      this.rotation.copy(billboard).multiply(this.tilt);
      this.scale.set((1 + enemy.squash) * enemy.size, (1 - enemy.squash) * enemy.size, 1);
      batch.mesh.setMatrixAt(slot, this.matrix.compose(this.position, this.rotation, this.scale));
      const frame = sheet ? poseFrame(enemy, sheet) : Math.floor(enemy.frameTime) % batch.grid.value.x;
      const flash = sheet && enemy.flash < 0 ? enemy.flash * sheet.redGlow : enemy.flash;
      batch.sprite.setXYZW(slot, frame, enemy.facing, flash, enemy.dissolve);
      const tint = tintOf(enemy);
      batch.rim.setX(slot, (enemy.championId || sheet?.rim !== undefined ? 1 : 0) + (tint ? 2 * (TINT_IDS.indexOf(tint) + 1) : 0));

      const hasBar = enemy.healthBarTime > 0 || (enemy.championId !== null && enemy.isAlive);
      if (hasBar) this.healthBars.add(enemy, batch.top * enemy.size, billboard);
      this.marks.add(enemy, batch.top * enemy.size, billboard);
      this.bodies.add(enemy, batch.top * enemy.size, billboard);

      // `radius` của tinh anh đã nhân với cỡ của nó.
      const growth = enemy.championId ? 1 : enemy.size;
      const size = enemy.radius * 2.7 * growth * (1 - enemy.dissolve);
      this.position.set(x, 0.014, z);
      this.scale.set(size, 1, size * 0.6);
      this.blobs.setMatrixAt(i, this.matrix.compose(this.position, this.identity, this.scale));
    }
    for (const { mesh, sprite, rim, count } of this.batchList) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      sprite.needsUpdate = rim.needsUpdate = true;
    }
    this.healthBars.end();
    this.marks.end();
    this.bodies.end();
    this.blobs.count = enemies.length;
    this.blobs.instanceMatrix.needsUpdate = true;
    for (const slot of this.rings) placeRing(slot, dt);
  }

  /** Texture của quái thuộc về `AssetRegistry`, nên không dispose ở đây. */
  dispose(): void {
    this.stopListening();
    this.group.removeFromParent();
    for (const { mesh } of this.batchList) {
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.customDepthMaterial.dispose();
    }
    this.healthBars.dispose();
    this.marks.dispose();
    this.bodies.dispose();
    for (const { ring } of this.rings) ring.dispose();
    this.blobs.dispose();
    this.blobs.geometry.dispose();
    this.blobs.material.map?.dispose();
    this.blobs.material.dispose();
  }

  private createBatch(id: EnemyLook, capacity: number): Batch {
    const asset = this.assets.get(enemyKey(id));
    const grid = { value: new THREE.Vector2(asset.columns, asset.rows) };
    const rimWidth = { value: rimWidthOf(asset) };
    const { glow } = ENEMIES[baseOfLook(id)];
    const rimColor = new THREE.Color(RIM_COLOR);
    const material = new THREE.MeshLambertMaterial({
      map: asset.texture, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false,
      // Đánh dấu điểm ảnh đang thấy quái, để bóng nhân vật chỉ hiện xuyên qua quái.
      stencilWrite: true, stencilRef: ENEMY_STENCIL, stencilZPass: THREE.ReplaceStencilOp,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrid = grid;
      shader.uniforms.uGlow = { value: glow };
      shader.uniforms.uRimWidth = rimWidth;
      shader.uniforms.uRim = { value: rimColor };
      shader.uniforms.uTints = TINT_UNIFORM;
      injectSprite(shader);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aRim;\nvarying float vRim;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRim = aRim;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uGlow;\nuniform float uRimWidth;\nuniform vec3 uRim;\nuniform vec4 uTints[${TINT_IDS.length}];\nvarying float vRim;`)
        .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>${FRAGMENT_TINT}`)
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow + (vSprite.z < 0.0 ? vec3(-vSprite.z, 0.0, 0.0) : vec3(vSprite.z));${FRAGMENT_RIM}`,
        );
    };
    const depth = new THREE.MeshDepthMaterial({
      map: asset.texture, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: 0.5,
    });
    depth.onBeforeCompile = (shader) => {
      shader.uniforms.uGrid = grid;
      injectSprite(shader);
    };

    const geometry = new THREE.PlaneGeometry(1, 1);
    const sprite = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    sprite.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aSprite', sprite);
    const rim = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aRim', rim);
    const mesh = new THREE.InstancedMesh(geometry, material, capacity) as EnemyMesh;
    mesh.name = enemyKey(id);
    mesh.customDepthMaterial = depth;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = true;
    // Bounding sphere của InstancedMesh không tự cập nhật khi quái di chuyển.
    mesh.frustumCulled = false;
    mesh.count = 0;
    const top = this.placeGeometry(mesh, id);
    this.group.add(mesh);
    const batch: Batch = { mesh, sprite, rim, grid, rimWidth, rimColor, sheet: asset.sprite, count: 0, top };
    dye(batch);
    return batch;
  }

  /** Thay hình khi registry có asset mới, ví dụ PNG vừa tải xong. */
  private applyAsset(id: EnemyLook): void {
    const batch = this.batches[id];
    if (!batch) return;
    const { mesh, grid } = batch;
    const asset = this.assets.get(enemyKey(id));
    mesh.material.map = asset.texture;
    mesh.customDepthMaterial.map = asset.texture;
    grid.value.set(asset.columns, asset.rows);
    batch.rimWidth.value = rimWidthOf(asset);
    batch.sheet = asset.sprite;
    batch.top = this.placeGeometry(mesh, id);
    dye(batch);
  }

  /**
   * Đặt bốn đỉnh sao cho pivot của hình nằm đúng gốc toạ độ.
   * @returns độ cao của cạnh trên
   */
  private placeGeometry(mesh: EnemyMesh, id: EnemyLook): number {
    const { width, height, pivotX, pivotY } = this.assets.get(enemyKey(id));
    const { position, uv } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setXY(i, (uv.getX(i) - pivotX) * width, (uv.getY(i) - pivotY) * height);
    }
    position.needsUpdate = true;
    return (1 - pivotY) * height;
  }
}

/** Nhuộm hình và đổi màu viền theo ảnh đang dùng. */
function dye({ mesh, sheet, rimColor }: Batch): void {
  mesh.material.color.set(sheet?.shade ?? 0xffffff);
  rimColor.set(sheet?.rim ?? RIM_COLOR);
}

/** Chèn việc chọn ô, lật mặt và tan biến vào shader có sẵn. Dùng chung cho material màu và material bóng đổ. */
function injectSprite(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
    .replace('#include <uv_vertex>', `#include <uv_vertex>\n${VERTEX_UV}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
    .replace('#include <map_fragment>', `#include <map_fragment>\n${FRAGMENT_DISSOLVE}`);
}

/** Đặt vòng dưới chân boss. Còn đang rơi xuống, đang lặn dưới sàn hoặc đã chết thì vòng mờ đi. */
function placeRing({ ring, owner }: RingSlot, dt: number): void {
  if (!owner) {
    ring.hide();
    return;
  }
  ring.mesh.position.x = owner.position.x;
  ring.mesh.position.z = owner.position.z;
  ring.update(dt, owner.isAlive && !owner.isDropping && !owner.serpent?.isDiving);
}

/** Đốm tròn mờ dần ra mép, dùng làm bóng tiếp xúc. Bên gọi tự dispose. */
export function createBlobTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

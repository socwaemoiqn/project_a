/**
 * @file Hình Cực Cảnh: tia sét lõi đỏ viền đen bám quanh người chơi, cột sát khí sau lưng và bóng mờ đỏ kéo theo khi di
 * chuyển. Không lan xuống sàn để khỏi lẫn với vùng cảnh báo. `ExtremeSystem` điều khiển, số liệu ở `EXTREME_AURA` (src/data/extreme.ts).
 */
import * as THREE from 'three';
import { EXTREME_AURA } from '../../data/extreme';

const { bolts, segments, radius, height, jitter, glow, ghosts } = EXTREME_AURA;

/** Tấm đang vẽ nhân vật, để chép thành bóng mờ. */
export type DrawnSprite = THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
interface Ghost { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; age: number }
/** Hai lớp, mỗi khúc là một tứ giác gồm sáu đỉnh. */
const VERTICES = bolts * segments * 6;

export class ExtremeAura {
  private readonly group = new THREE.Group();
  private readonly edge = createLayer(EXTREME_AURA.shadow, 0);
  private readonly core = createLayer(EXTREME_AURA.core, 0.005);
  private readonly points = new Float32Array((segments + 1) * 2);
  private age = 0;
  private clock = 0;
  private readonly column = createColumn();
  private readonly ghosts: Ghost[] = [];
  private nextGhost = 0;
  private ghostWait = 0;
  private readonly last = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene) {
    this.group.add(this.column, this.edge, this.core);
    this.group.visible = false;
    scene.add(this.group);
  }

  update(dt: number, position: THREE.Vector3, billboard: THREE.Quaternion, sprite: DrawnSprite | null): void {
    this.group.position.copy(position);
    this.group.quaternion.copy(billboard);
    this.group.visible = true;
    this.clock += dt;
    const pulse = 1 + Math.sin(this.clock * 9) * 0.08;
    this.column.scale.set(pulse, 2 - pulse, 1);
    this.ghostWait -= dt;
    if (sprite && this.ghostWait <= 0 && this.last.distanceToSquared(position) > 0.04) {
      this.ghostWait = ghosts.every;
      this.last.copy(position);
      this.spawnGhost(sprite);
    }
    this.fadeGhosts(dt);
    this.age += dt;
    if (this.age < 1 / EXTREME_AURA.rate) return;
    this.age = 0;
    const edge = this.edge.geometry.getAttribute('position') as THREE.BufferAttribute;
    const core = this.core.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let bolt = 0; bolt < bolts; bolt++) {
      // Chia đều hai bên người, mỗi tia chiếm một đoạn cao khác nhau.
      const side = bolt % 2 === 0 ? 1 : -1;
      const x = side * radius * (0.45 + Math.random() * 0.55);
      const bottom = Math.random() * height * 0.55;
      const step = (height * (0.3 + Math.random() * 0.3)) / segments;
      for (let i = 0; i <= segments; i++) {
        this.points[i * 2] = x + (Math.random() - 0.5) * jitter * 2;
        this.points[i * 2 + 1] = bottom + i * step;
      }
      this.writeBolt(edge, bolt, EXTREME_AURA.edge);
      this.writeBolt(core, bolt, EXTREME_AURA.width);
    }
    edge.needsUpdate = core.needsUpdate = true;
  }

  hide(): void {
    this.group.visible = false;
    this.age = 1;
    for (const ghost of this.ghosts) ghost.mesh.visible = false;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.column.material.map?.dispose();
    for (const mesh of [this.edge, this.core, this.column]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    for (const { mesh } of this.ghosts) {
      mesh.removeFromParent();
      mesh.material.map?.dispose();
      mesh.material.dispose(); // Geometry là của nhân vật.
    }
    this.ghosts.length = 0;
  }

  private spawnGhost(sprite: DrawnSprite): void {
    const source = sprite.material.map;
    if (!source) return;
    let ghost = this.ghosts[this.nextGhost];
    if (!ghost) {
      const material = new THREE.MeshBasicMaterial({ color: EXTREME_AURA.core, transparent: true, depthWrite: false, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false });
      ghost = { mesh: new THREE.Mesh(sprite.geometry, material), age: 0 };
      ghost.mesh.matrixAutoUpdate = false;
      ghost.mesh.frustumCulled = false;
      this.scene.add(ghost.mesh);
      this.ghosts.push(ghost);
    }
    this.nextGhost = (this.nextGhost + 1) % ghosts.count;
    const { material } = ghost.mesh;
    // Mỗi bóng giữ ô hình riêng. Đổi skin thì ảnh gốc khác, phải clone lại.
    if (material.map?.source !== source.source) {
      material.map?.dispose();
      material.map = source.clone();
      material.needsUpdate = true;
    }
    material.map!.offset.copy(source.offset);
    material.map!.repeat.copy(source.repeat);
    ghost.mesh.geometry = sprite.geometry;
    ghost.mesh.matrix.copy(sprite.matrixWorld);
    ghost.mesh.matrix.elements[14] -= 0.03; // Nằm sau nhân vật.
    ghost.mesh.matrixWorldNeedsUpdate = true;
    ghost.mesh.visible = true;
    ghost.age = 0;
  }

  private fadeGhosts(dt: number): void {
    for (const ghost of this.ghosts) {
      if (!ghost.mesh.visible) continue;
      ghost.age += dt;
      ghost.mesh.material.opacity = ghosts.opacity * Math.max(0, 1 - ghost.age / ghosts.life);
      if (ghost.age >= ghosts.life) ghost.mesh.visible = false;
    }
  }

  private writeBolt(target: THREE.BufferAttribute, bolt: number, width: number): void {
    let vertex = bolt * segments * 6;
    for (let i = 0; i < segments; i++) {
      const ax = this.points[i * 2];
      const ay = this.points[i * 2 + 1];
      const bx = this.points[i * 2 + 2];
      const by = this.points[i * 2 + 3];
      // Thon dần về hai đầu tia.
      const a = (width / 2) * Math.sin(Math.PI * ((i + 0.3) / segments));
      const b = (width / 2) * Math.sin(Math.PI * Math.min(0.95, (i + 1.3) / segments));
      target.setXYZ(vertex++, ax - a, ay, 0);
      target.setXYZ(vertex++, ax + a, ay, 0);
      target.setXYZ(vertex++, bx + b, by, 0);
      target.setXYZ(vertex++, ax - a, ay, 0);
      target.setXYZ(vertex++, bx + b, by, 0);
      target.setXYZ(vertex++, bx - b, by, 0);
    }
  }
}

/** Quầng sát khí đứng sau lưng: ảnh loang tròn cộng sáng, gốc ở bàn chân. */
function createColumn(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 76, 4, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,60,70,0.9)');
    gradient.addColorStop(0.45, 'rgba(150,0,30,0.55)');
    gradient.addColorStop(1, 'rgba(40,0,10,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(glow.width, glow.height).translate(0, glow.height * 0.4, 0);
  const material = new THREE.MeshBasicMaterial({ map, opacity: glow.opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = -0.05;
  return mesh;
}

function createLayer(color: number, z: number): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VERTICES * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = z;
  mesh.frustumCulled = false;
  return mesh;
}

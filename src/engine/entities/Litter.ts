/**
 * @file Lá khô và cỏ vụn bị hất tung rồi chao xuống đất, vẽ cả đám bằng một `InstancedMesh`. Hình lá ở leafArt.ts.
 * `EnvironmentSystem` thả khi có lực mạnh. Số liệu ở `LITTER` trong src/data/environment.ts, lá của từng sân ở `litter` trong arenas.ts.
 */
import * as THREE from 'three';
import { LEAF_SHAPES, LITTER, type Foliage } from '../../data/environment';
import { paintLeaves } from './leafArt';

/** Số mảnh nhiều nhất cùng lúc. Đầy thì mảnh mới thay mảnh cũ nhất. */
const CAPACITY = 72;
const FLOOR = 0.03;

interface Leaf {
  life: number;
  size: number;
  phase: number;
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
}

export class Litter {
  readonly mesh: THREE.InstancedMesh;
  private readonly leaves: Leaf[] = Array.from({ length: CAPACITY }, () => ({
    life: 0, size: 0, phase: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3(),
  }));
  private readonly cells = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1);
  private next = 0;
  /** Số lá còn được thả ngay lúc này. Hồi dần theo `LITTER.perSecond`, nên đánh liên tục cũng không phủ kín sân. */
  private budget: number = LITTER.burst;
  private readonly matrix = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly scale = new THREE.Vector3();
  private readonly tint = new THREE.Color();

  constructor(private readonly random: () => number) {
    const geometry = new THREE.PlaneGeometry(1, 1, 4, 2).rotateX(-Math.PI / 2);
    const { position } = geometry.attributes;
    // Lá cong theo chiều dài và gập nhẹ theo sống.
    for (let i = 0; i < position.count; i++) position.setY(i, 0.1 - position.getX(i) ** 2 * 0.45 + Math.abs(position.getZ(i)) * 0.3);
    geometry.computeVertexNormals();
    geometry.setAttribute('aCell', this.cells);
    const material = new THREE.MeshLambertMaterial({ map: paintLeaves(), side: THREE.DoubleSide, alphaTest: 0.35 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aCell;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vec2((uv.x + aCell) / ${LEAF_SHAPES.length.toFixed(1)}, uv.y);`);
    };
    this.mesh = new THREE.InstancedMesh(geometry, material, CAPACITY);
    this.mesh.name = 'litter';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < CAPACITY; i++) this.mesh.setColorAt(i, this.tint);
  }

  /** Hất một chiếc lên, bay về phía (directionX, directionZ) đã chuẩn hoá. */
  toss(x: number, z: number, directionX: number, directionZ: number, { shapes, colors }: Foliage): void {
    if (this.budget < 1) return;
    this.budget--;
    const { random } = this;
    const index = this.next;
    this.next = (index + 1) % CAPACITY;
    const leaf = this.leaves[index];
    const speed = LITTER.speed * (0.4 + random() * 0.8);
    leaf.position.set(x, 0.1 + random() * 0.4, z);
    leaf.velocity.set(directionX * speed + random() - 0.5, LITTER.lift * (0.5 + random() * 0.7), directionZ * speed + random() - 0.5);
    leaf.life = LITTER.seconds * (0.7 + random() * 0.5);
    leaf.size = LITTER.size * (0.75 + random() * 0.5);
    leaf.phase = random() * 20;
    this.cells.setX(index, LEAF_SHAPES.indexOf(shapes[Math.floor(random() * shapes.length)]));
    this.cells.needsUpdate = true;
    this.mesh.setColorAt(index, this.tint.set(colors[Math.floor(random() * colors.length)]));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }

  clear(): void {
    for (const leaf of this.leaves) leaf.life = 0;
    this.budget = LITTER.burst;
    this.mesh.visible = false;
  }

  update(dt: number): void {
    this.budget = Math.min(LITTER.burst, this.budget + LITTER.perSecond * dt);
    if (!this.mesh.visible) return;
    let hasAny = false;
    const drag = Math.exp(-LITTER.drag * dt);
    for (let i = 0; i < CAPACITY; i++) {
      const leaf = this.leaves[i];
      const { position, velocity } = leaf;
      leaf.life = Math.max(0, leaf.life - dt);
      const isFlying = position.y > FLOOR;
      if (leaf.life > 0) {
        hasAny = true;
        if (isFlying) {
          velocity.multiplyScalar(drag);
          velocity.y -= LITTER.fall * dt;
          position.addScaledVector(velocity, dt);
          // Chao qua chao lại trong lúc rơi.
          position.x += Math.sin(leaf.life * 5 + leaf.phase) * 0.5 * dt;
          position.y = Math.max(FLOOR, position.y);
        }
      }
      // Chạm đất thì nằm yên.
      const sway = isFlying ? leaf.life * 5 + leaf.phase : 0;
      this.turn.setFromEuler(this.euler.set(Math.sin(sway) * 0.9, leaf.phase + sway * 0.4, Math.cos(sway * 1.3) * (isFlying ? 0.8 : 0)));
      this.mesh.setMatrixAt(i, this.matrix.compose(position, this.turn, this.scale.setScalar(leaf.size * Math.min(1, leaf.life * 3))));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = hasAny;
  }
}

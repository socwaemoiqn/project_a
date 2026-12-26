/**
 * @file Bản đồ lực trên mặt sân (`InfluenceField`): mỗi ô ghi cỏ ở đó đang bị đẩy về phía nào, rồi tự bật dậy như lò xo.
 * `EnvironmentSystem` ghi lực vào, shader cỏ trong surfaceMaterial.ts đọc. `ArenaBuilder` giữ và cập nhật. Số liệu ở src/data/environment.ts.
 */
import * as THREE from 'three';
import { GRASS_BEND } from '../../data/environment';

/** Số ô mỗi cạnh. Bao nhiêu nguồn lực cũng chỉ tốn chừng này ô. */
const CELLS = 128;
/** Bản đồ rộng hơn sân chừng này mỗi phía, để cỏ sát bờ cũng rạp. */
const MARGIN = 1.5;
/** Mọi ô dưới mức này thì coi như cỏ đã đứng yên, và ngừng tính. */
const REST = 0.006;
/** Ngọn cỏ từ độ cao này trở lên thì cắt ra được cỏ vụn. */
const TALL_GRASS = 0.42;

/** Hình quạt quanh tâm lực. Hướng đã chuẩn hoá, góc tính bằng radian. */
export interface ImpulseArc {
  readonly halfAngle: number;
  readonly aimX: number;
  readonly aimZ: number;
}

/** Điểm lệch (dx, dz) so với tâm có nằm trong hình quạt không. */
export const isInArc = ({ halfAngle, aimX, aimZ }: ImpulseArc, dx: number, dz: number): boolean =>
  Math.abs(Math.atan2(aimX * dz - aimZ * dx, aimX * dx + aimZ * dz)) <= halfAngle;

/** Những gì shader cần để đọc bản đồ. */
export interface BendUniforms {
  readonly map: { value: THREE.Texture };
  /** Cạnh vùng mà bản đồ phủ, tâm ở giữa sân. */
  readonly size: { value: number };
}

export class InfluenceField {
  readonly uniforms: BendUniforms;
  private readonly bendX = new Float32Array(CELLS * CELLS);
  private readonly bendZ = new Float32Array(CELLS * CELLS);
  private readonly speedX = new Float32Array(CELLS * CELLS);
  private readonly speedZ = new Float32Array(CELLS * CELLS);
  /** 127 là không bị đẩy. */
  private readonly pixels = new Uint8Array(CELLS * CELLS * 2).fill(127);
  private readonly texture = new THREE.DataTexture(this.pixels, CELLS, CELLS, THREE.RGFormat);
  private isResting = true;
  /** 1 ở những ô có cỏ cao. */
  private readonly cover = new Uint8Array(CELLS * CELLS);

  constructor(halfSize: number) {
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
    this.uniforms = { map: { value: this.texture }, size: { value: 1 } };
    this.resize(halfSize);
  }

  /** Phủ sân có nửa cạnh này, và cho cỏ đứng thẳng lại. */
  resize(halfSize: number): void {
    this.uniforms.size.value = (halfSize + MARGIN) * 2;
    this.cover.fill(0);
    this.clear();
  }

  /** Ghi nhớ chỗ nào có cỏ cao, từ các đỉnh của mesh cỏ. */
  readCover(grass: THREE.Mesh): void {
    const { position } = grass.geometry.attributes;
    const point = new THREE.Vector3();
    grass.updateWorldMatrix(true, false);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(grass.matrixWorld);
      const index = point.y >= TALL_GRASS ? this.cellAt(point.x, point.z) : -1;
      if (index >= 0) this.cover[index] = 1;
    }
  }

  hasTallGrass(x: number, z: number): boolean {
    const index = this.cellAt(x, z);
    return index >= 0 && this.cover[index] === 1;
  }

  /** Ô chứa điểm này, -1 nếu nằm ngoài bản đồ. */
  private cellAt(x: number, z: number): number {
    const { value: size } = this.uniforms.size;
    const column = Math.floor((x / size + 0.5) * CELLS);
    const row = Math.floor((z / size + 0.5) * CELLS);
    return column < 0 || row < 0 || column >= CELLS || row >= CELLS ? -1 : row * CELLS + column;
  }

  clear(): void {
    for (const values of [this.bendX, this.bendZ, this.speedX, this.speedZ]) values.fill(0);
    this.pixels.fill(127);
    this.texture.needsUpdate = true;
    this.isResting = true;
  }

  /** Đẩy cỏ trong vòng tròn, hoặc hình quạt, ngả ra xa tâm. Ô đang bị đẩy mạnh hơn thì giữ nguyên. */
  push(x: number, z: number, radius: number, power: number, arc?: ImpulseArc): void {
    const { bendX, bendZ, speedX, speedZ } = this;
    const cell = this.uniforms.size.value / CELLS;
    const half = this.uniforms.size.value / 2;
    const fromColumn = Math.max(0, Math.floor((x - radius + half) / cell));
    const toColumn = Math.min(CELLS - 1, Math.floor((x + radius + half) / cell));
    const fromRow = Math.max(0, Math.floor((z - radius + half) / cell));
    const toRow = Math.min(CELLS - 1, Math.floor((z + radius + half) / cell));
    for (let row = fromRow; row <= toRow; row++) {
      const dz = (row + 0.5) * cell - half - z;
      for (let column = fromColumn; column <= toColumn; column++) {
        const dx = (column + 0.5) * cell - half - x;
        const distance = Math.sqrt(dx * dx + dz * dz); // `Math.hypot` chậm hơn nhiều, mà chỗ này chạy hàng nghìn lần mỗi frame.
        if (distance >= radius || distance < 0.001 || (arc && !isInArc(arc, dx, dz))) continue;
        // Nửa trong rạp hết mức, rồi nhẹ dần ra mép.
        const strength = power * Math.min(1, (1 - distance / radius) * 2);
        const index = row * CELLS + column;
        if (bendX[index] * bendX[index] + bendZ[index] * bendZ[index] >= strength * strength) continue;
        bendX[index] = (dx / distance) * strength;
        bendZ[index] = (dz / distance) * strength;
        speedX[index] = speedZ[index] = 0;
        this.isResting = false;
      }
    }
  }

  update(dt: number): void {
    if (this.isResting) return;
    const { bendX, bendZ, speedX, speedZ, pixels } = this;
    const { stiffness, damping } = GRASS_BEND;
    let isMoving = false;
    for (let i = 0; i < bendX.length; i++) {
      if (bendX[i] === 0 && bendZ[i] === 0 && speedX[i] === 0 && speedZ[i] === 0) continue;
      speedX[i] -= (stiffness * bendX[i] + damping * speedX[i]) * dt;
      speedZ[i] -= (stiffness * bendZ[i] + damping * speedZ[i]) * dt;
      bendX[i] += speedX[i] * dt;
      bendZ[i] += speedZ[i] * dt;
      if (Math.abs(bendX[i]) + Math.abs(bendZ[i]) < REST && Math.abs(speedX[i]) + Math.abs(speedZ[i]) < REST * 6) {
        bendX[i] = bendZ[i] = speedX[i] = speedZ[i] = 0;
      } else isMoving = true;
      pixels[i * 2] = 127 + Math.round(bendX[i] * 127);
      pixels[i * 2 + 1] = 127 + Math.round(bendZ[i] * 127);
    }
    this.texture.needsUpdate = true;
    this.isResting = !isMoving;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

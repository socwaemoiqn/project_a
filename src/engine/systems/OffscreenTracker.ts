/**
 * @file Gom quái ngoài khung hình theo tám hướng quanh người chơi, và tìm hướng của tinh anh, rương gần nhất và sự kiện giữa trận.
 * `SandboxEngine` gọi theo nhịp telemetry và phát sự kiện `indicators`; `CombatOverlay` vẽ mũi tên.
 */
import * as THREE from 'three';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';

/** Số hướng quanh người chơi. Mỗi hướng có tối đa một mũi tên. */
export const INDICATOR_SECTORS = 8;
/** Quái ở ngoài mép màn hình quá mức này mới cần mũi tên. Mép là 1. */
const EDGE = 1.02;

/** Mảng được dùng lại giữa các lần phát, nên bên nhận phải đọc ngay và không giữ lại. */
export interface Indicators {
  /** Góc trên màn hình của từng hướng, radian: 0 là phải, dương là đi xuống. */
  readonly angles: Float32Array;
  /** Số quái ngoài khung hình ở từng hướng. Bằng 0 thì ẩn mũi tên. */
  readonly counts: Uint16Array;
  /** Góc tới tinh anh và rương gần nhất đang ở ngoài khung hình. NaN là không có. */
  championAngle: number;
  chestAngle: number;
  /** Góc tới sự kiện giữa trận đang ở ngoài khung hình. NaN là không có. */
  eventAngle: number;
}

/** Gom quái ngoài khung hình theo hướng, để UI vẽ mũi tên. Gọi theo nhịp telemetry, không phải mỗi frame. */
export class OffscreenTracker {
  readonly indicators: Indicators = {
    angles: new Float32Array(INDICATOR_SECTORS),
    counts: new Uint16Array(INDICATOR_SECTORS),
    championAngle: NaN,
    chestAngle: NaN,
    eventAngle: NaN,
  };
  private readonly probe = new THREE.Vector3();

  /**
   * @param chests các rương chưa mở
   * @param target chỗ của sự kiện đang chạy, null là không có
   */
  update(
    enemies: ObjectPool<Enemy>, chests: readonly { position: THREE.Vector3 }[], center: THREE.Vector3, camera: THREE.PerspectiveCamera, fogFar: number,
    target: THREE.Vector3 | null = null,
  ): Indicators {
    const { angles, counts } = this.indicators;
    const { active } = enemies;
    const width = (Math.PI * 2) / INDICATOR_SECTORS;
    angles.fill(0);
    counts.fill(0);
    let nearest = Infinity;
    this.indicators.championAngle = this.indicators.chestAngle = NaN;
    this.indicators.eventAngle = target && !this.isVisible(target, camera, fogFar) ? Math.atan2(target.z - center.z, target.x - center.x) : NaN;
    for (const { position } of chests) {
      const distance = position.distanceToSquared(center);
      if (distance >= nearest || this.isVisible(position, camera, fogFar)) continue;
      nearest = distance;
      this.indicators.chestAngle = Math.atan2(position.z - center.z, position.x - center.x);
    }
    nearest = Infinity;
    for (let i = 0; i < active.length; i++) {
      const { position, isAlive, championId } = active[i];
      if (!isAlive || this.isVisible(position, camera, fogFar)) continue;
      // Camera không xoay ngang, nên +x là bên phải và +z là phía dưới màn hình.
      const angle = Math.atan2(position.z - center.z, position.x - center.x);
      if (championId && position.distanceToSquared(center) < nearest) {
        nearest = position.distanceToSquared(center);
        this.indicators.championAngle = angle;
      }
      const sector = Math.round(angle / width);
      const index = (sector + INDICATOR_SECTORS) % INDICATOR_SECTORS;
      // Cộng độ lệch so với giữa hướng, để trung bình không sai ở chỗ góc nhảy từ PI sang -PI.
      angles[index] += angle - sector * width;
      counts[index]++;
    }
    for (let i = 0; i < INDICATOR_SECTORS; i++) angles[i] = i * width + (counts[i] > 0 ? angles[i] / counts[i] : 0);
    return this.indicators;
  }

  private isVisible({ x, z }: THREE.Vector3, camera: THREE.PerspectiveCamera, fogFar: number): boolean {
    const point = this.probe.set(x, 0.8, z).applyMatrix4(camera.matrixWorldInverse);
    if (-point.z < camera.near || -point.z > fogFar) return false;
    point.applyMatrix4(camera.projectionMatrix);
    return Math.abs(point.x) <= EDGE && Math.abs(point.y) <= EDGE;
  }
}

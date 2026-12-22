import * as THREE from 'three';
import type { CollisionWorld } from '../character/CharacterController';
import { configurePixelTexture } from '../core/AssetRegistry';

/** Hộp song song với trục toạ độ trên mặt sàn. */
interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Nửa cạnh của khu vực hình vuông có thể đi lại. */
export const ARENA_HALF_SIZE = 11;

const PILLARS: readonly (readonly [x: number, z: number, size: number, height: number])[] = [
  [-4.5, -3, 1.3, 2.5],
  [4.5, -3, 1.3, 2.5],
  [-4.5, 4, 1.3, 1.5],
  [4.5, 4, 1.3, 1.5],
  [0, -6.5, 1.8, 3],
  [-8.5, 0.5, 1.2, 2],
  [8.5, 0.5, 1.2, 2],
];

/** Dựng đấu trường thử nghiệm và trả lời các truy vấn va chạm với nó. */
export class ArenaBuilder implements CollisionWorld {
  readonly group = new THREE.Group();
  private readonly boxes: Aabb[] = [];

  constructor() {
    this.group.name = 'arena';
    this.addFloor();
    this.addWalls();
    this.addPillars();
  }

  /**
   * Va chạm hình tròn với AABB. Chỉ bỏ phần lún theo pháp tuyến tiếp xúc, nên chuyển động dọc
   * theo mặt cột được giữ lại và nhân vật trượt đi.
   */
  resolveCircle(position: THREE.Vector3, radius: number): void {
    for (const box of this.boxes) {
      const nearestX = Math.min(box.maxX, Math.max(box.minX, position.x));
      const nearestZ = Math.min(box.maxZ, Math.max(box.minZ, position.z));
      const dx = position.x - nearestX;
      const dz = position.z - nearestZ;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq >= radius * radius) continue;
      if (distanceSq > 1e-8) {
        const distance = Math.sqrt(distanceSq);
        const push = (radius - distance) / distance;
        position.x += dx * push;
        position.z += dz * push;
        continue;
      }
      // Tâm nằm bên trong hộp: thoát ra qua mặt gần nhất.
      const left = position.x - box.minX;
      const right = box.maxX - position.x;
      const back = position.z - box.minZ;
      const front = box.maxZ - position.z;
      const least = Math.min(left, right, back, front);
      if (least === left) position.x = box.minX - radius;
      else if (least === right) position.x = box.maxX + radius;
      else if (least === back) position.z = box.minZ - radius;
      else position.z = box.maxZ + radius;
    }
    const limit = ARENA_HALF_SIZE - radius;
    position.x = Math.min(limit, Math.max(-limit, position.x));
    position.z = Math.min(limit, Math.max(-limit, position.z));
  }

  private addFloor(): void {
    const texture = configurePixelTexture(new THREE.CanvasTexture(paintTiles()));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    const size = ARENA_HALF_SIZE * 2;
    texture.repeat.set(size / 4, size / 4);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: texture }),
    );
    floor.receiveShadow = true;
    this.group.add(floor);
  }

  private addWalls(): void {
    const material = new THREE.MeshLambertMaterial({ color: 0x4a5275 });
    const length = ARENA_HALF_SIZE * 2 + 1;
    const offset = ARENA_HALF_SIZE + 0.25;
    const alongX = new THREE.BoxGeometry(length, 0.5, 0.5);
    const alongZ = new THREE.BoxGeometry(0.5, 0.5, length - 1);
    const add = (geometry: THREE.BufferGeometry, x: number, z: number): void => {
      const wall = new THREE.Mesh(geometry, material);
      wall.position.set(x, 0.25, z);
      wall.castShadow = wall.receiveShadow = true;
      this.group.add(wall);
    };
    add(alongX, 0, -offset);
    add(alongX, 0, offset);
    add(alongZ, -offset, 0);
    add(alongZ, offset, 0);
  }

  private addPillars(): void {
    const stone = new THREE.MeshLambertMaterial({ color: 0x7d88ad });
    const trim = new THREE.MeshLambertMaterial({ color: 0xa9b3d1 });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const add = (material: THREE.Material, x: number, y: number, z: number, w: number, h: number): void => {
      const mesh = new THREE.Mesh(box, material);
      mesh.position.set(x, y + h / 2, z);
      mesh.scale.set(w, h, w);
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
    };
    for (const [x, z, size, height] of PILLARS) {
      add(trim, x, 0, z, size, 0.3);
      add(stone, x, 0.3, z, size * 0.78, height - 0.55);
      add(trim, x, height - 0.25, z, size * 0.94, 0.25);
      const half = size / 2;
      this.boxes.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half });
    }
  }
}

/** 4 x 4 ô gạch đá, mỗi ô 16 px, có vài đốm theo mẫu cố định. */
function paintTiles(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const shades = ['#515b80', '#4b5577', '#566188', '#4e587c'];
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 16;
    const y = Math.floor(i / 4) * 16;
    ctx.fillStyle = shades[(i * 7 + Math.floor(i / 4) * 3) % 4];
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = '#626d96';
    ctx.fillRect(x, y, 15, 1);
    ctx.fillRect(x, y, 1, 15);
    ctx.fillStyle = '#3b4362';
    ctx.fillRect(x + 15, y, 1, 16);
    ctx.fillRect(x, y + 15, 16, 1);
    ctx.fillStyle = '#434c6d';
    ctx.fillRect(x + ((i * 5) % 11) + 2, y + ((i * 3) % 10) + 3, 2, 1);
    ctx.fillRect(x + ((i * 9) % 12) + 2, y + ((i * 11) % 11) + 2, 1, 1);
  }
  return canvas;
}

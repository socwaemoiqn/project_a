/**
 * @file Mũi tên vàng trên mặt sàn, xoay quanh chân người chơi và chỉ về nơi cần tới trong thôn. Tới gần thì mờ dần.
 * `VillageScene` sở hữu và cập nhật. Số liệu ở `GOAL_ARROW` trong src/data/story.ts.
 */
import * as THREE from 'three';
import { GOAL_ARROW } from '../../data/story';

export class GoalArrow {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private time = 0;

  constructor() {
    const { size, height } = GOAL_ARROW;
    // Hình vẽ hướng lên trên, nằm xuống sàn thì hướng về -z.
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: paintArrow(), transparent: true, depthWrite: false, fog: false, toneMapped: false }),
    );
    this.mesh.name = 'goalArrow';
    this.mesh.position.y = height;
  }

  /** @param goal nơi cần tới, null thì ẩn */
  update(dt: number, player: Readonly<THREE.Vector3>, goal: Readonly<{ x: number; z: number }> | null): void {
    this.mesh.visible = goal !== null;
    if (!goal) return;
    this.time += dt;
    const { radius, bob, speed, fade, opacity } = GOAL_ARROW;
    const dx = goal.x - player.x;
    const dz = goal.z - player.z;
    const distance = Math.hypot(dx, dz);
    const strength = THREE.MathUtils.smoothstep(distance, fade.gone, fade.full);
    this.mesh.visible = strength > 0;
    if (!this.mesh.visible) return;
    const reach = radius + Math.sin(this.time * speed) * bob;
    this.mesh.position.x = player.x + (dx / distance) * reach;
    this.mesh.position.z = player.z + (dz / distance) * reach;
    this.mesh.rotation.y = Math.atan2(-dx, -dz);
    this.mesh.material.opacity = opacity * strength;
  }
}

/** Đầu mũi tên vàng thếp, viền sẫm để thấy được cả trên cỏ lẫn trên đường đất. */
function paintArrow(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 16);
    ctx.lineTo(108, 98);
    ctx.lineTo(64, 76);
    ctx.lineTo(20, 98);
    ctx.closePath();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#3a2408';
    ctx.stroke();
    ctx.fillStyle = '#ffcf4a';
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

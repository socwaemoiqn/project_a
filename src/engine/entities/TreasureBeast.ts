/**
 * @file Linh thú ôm bảo vật: một mục tiêu lẻ (`CombatTarget`), có hình pixel vẽ bằng code, chạy trốn người chơi.
 * `EncounterSystem` sở hữu, cho chạy và xét chết; mọi kỹ năng và chiêu đánh trúng nó qua `CombatSystem`. Geometry, material và texture nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import type { IncomingHit } from '../character/CharacterController';
import { configurePixelTexture } from '../core/AssetRegistry';
import type { CombatTarget } from '../systems/CombatSystem';
import { paintPixels } from './SpriteBatch';

/** Chuột tầm bảo lông vàng ôm túi ngọc, hai dáng chạy, quay mặt sang phải. */
const BODY = [
  '......jjj...........',
  '....ojjwjjo....oo...',
  '...ojjjjjjjo..oyyo..',
  '...ojjjjjjjooooyyyo.',
  '....ojjjjjoyyyyyyyyo',
  '.oo..ooooyyyyyyykyyo',
  'oyyo.oyyyyyyyyyyyyno',
  'oyyooyyyyyyyyyyyyyo.',
  '.oyyyyydyyyyyydyyo..',
  '..oooyddddyyddddo...',
];
const FEET = [
  ['.....odo..oo..odo...', '....oo...........oo.'],
  ['......odo....odo....', '......oo......oo....'],
];
const PALETTE = { o: '#4a2a08', y: '#f5c84a', d: '#c8891f', k: '#1a0e02', n: '#ff8fa0', j: '#4fe0b0', w: '#dcfff2' };
const SIZE = { width: 1.5, height: 0.9 } as const;
/** Đổi dáng chân chừng này lần mỗi giây. */
const STEP_RATE = 9;

export class TreasureBeast implements CombatTarget {
  readonly position = new THREE.Vector3();
  readonly group = new THREE.Group();
  radius = 0.5;
  private hp = 0;
  private fullHp = 1;
  private clock = 0;
  private flash = 0;
  private isOut = false;
  private readonly frames = FEET.map((feet) => configurePixelTexture(new THREE.CanvasTexture(paintPixels([...BODY, ...feet], PALETTE))));
  private readonly body = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE.width, SIZE.height).translate(0, SIZE.height / 2, 0),
    new THREE.MeshBasicMaterial({ map: this.frames[0], side: THREE.DoubleSide, alphaTest: 0.5 }),
  );
  private readonly shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
  );

  constructor() {
    this.group.name = 'treasureBeast';
    this.shadow.position.y = 0.03;
    this.group.add(this.body, this.shadow);
    this.group.visible = false;
  }

  get isTargetable(): boolean {
    return this.isOut && this.hp > 0;
  }
  get isDead(): boolean {
    return this.isOut && this.hp <= 0;
  }
  /** Phần máu còn lại, 0..1. */
  get health(): number {
    return Math.max(0, this.hp / this.fullHp);
  }

  spawn(x: number, z: number, hp: number, radius: number): void {
    this.position.set(x, 0, z);
    this.group.position.copy(this.position);
    this.hp = this.fullHp = hp;
    this.radius = radius;
    this.clock = this.flash = 0;
    this.isOut = this.group.visible = true;
  }

  hide(): void {
    this.isOut = this.group.visible = false;
  }

  receiveHit({ damage }: IncomingHit): boolean {
    if (!this.isTargetable) return false;
    this.hp -= damage;
    this.flash = 1;
    return true;
  }

  /** @param facing 1 là quay phải */
  draw(dt: number, facing: 1 | -1, billboard: THREE.Quaternion): void {
    this.clock += dt;
    this.flash = Math.max(0, this.flash - dt * 6);
    const frame = Math.floor(this.clock * STEP_RATE) % this.frames.length;
    this.body.material.map = this.frames[frame];
    // Trúng đòn thì ửng đỏ một nhịp.
    this.body.material.color.setRGB(1, 1 - this.flash * 0.6, 1 - this.flash * 0.6);
    this.body.quaternion.copy(billboard);
    this.body.scale.x = facing;
    this.body.position.y = Math.abs(Math.sin(this.clock * STEP_RATE * Math.PI)) * 0.08;
    this.group.position.copy(this.position);
  }

  /** Chỉ texture đang gắn vào material nằm trong scene, nên tấm còn lại phải tự giải phóng. */
  dispose(): void {
    for (const frame of this.frames) frame.dispose();
  }
}

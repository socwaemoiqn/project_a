/**
 * @file Vẽ vật nuôi trên sân: mỗi phần thân của mỗi loại một `InstancedMesh`, tự bước chân, mổ thóc, vẫy đuôi theo trạng thái, và lớp bóng dưới chân.
 * `CritterHerd` điều khiển, hình lấy từ critterArt.ts. Chỉ có hình, không có hành vi.
 */
import * as THREE from 'three';
import { CRITTERS, CRITTER_IDS, type CritterId } from '../../data/environment';
import { CRITTER_ART, type CritterPart } from './critterArt';
import { paintBlobShadow } from './PropRenderer';

/** Số con nhiều nhất của mỗi loại trên một sân. */
const MAX_CRITTERS = 16;
/** Trên mặt đường đất, dưới bóng của nhân vật. */
const SHADOW_HEIGHT = 0.03;

/** Phần của một con vật mà lớp này cần để vẽ. */
export interface CritterView {
  readonly id: CritterId;
  readonly position: Readonly<THREE.Vector3>;
  readonly yaw: number;
  readonly scale: number;
  readonly coat: number;
  /** Nhịp chân, tính bằng radian. */
  readonly stride: number;
  /** Bước dài bao nhiêu: 0 đứng yên, 1 chạy hết sức. */
  readonly gait: number;
  /** Đầu cúi xuống mổ hoặc ngửi đất, 0..1. */
  readonly peck: number;
  /** Đuôi vẫy, -1..1. */
  readonly wag: number;
}

export class CritterRenderer {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private readonly parts: Readonly<Record<CritterId, readonly { part: CritterPart; mesh: THREE.InstancedMesh }[]>>;
  private readonly shadows: THREE.InstancedMesh;
  private readonly root = new THREE.Matrix4();
  private readonly joint = new THREE.Matrix4();
  private readonly place = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly size = new THREE.Vector3();
  private readonly tint = new THREE.Color();

  constructor() {
    this.group.name = 'critters';
    this.group.visible = false;
    this.parts = Object.fromEntries(CRITTER_IDS.map((id) => [id, CRITTER_ART[id]().map((part) => {
      const mesh = this.add(new THREE.InstancedMesh(part.geometry, this.material, MAX_CRITTERS));
      // Tạo sẵn instanceColor, để shader không phải compile lại khi vào thôn.
      for (let i = 0; i < MAX_CRITTERS; i++) mesh.setColorAt(i, this.tint);
      return { part, mesh };
    })])) as unknown as typeof this.parts;
    this.shadows = this.add(new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: paintBlobShadow(), color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
      MAX_CRITTERS * CRITTER_IDS.length,
    ));
  }

  /** @param scenery màu nhân vào cảnh vật ban đêm, để con vật tối đi cùng sân */
  draw(critters: readonly CritterView[], scenery: number): void {
    this.group.visible = critters.length > 0;
    if (!this.group.visible) return;
    this.material.color.set(scenery);
    this.shadows.count = 0;
    for (const id of CRITTER_IDS) for (const { mesh } of this.parts[id]) mesh.count = 0;
    for (const critter of critters) {
      const { id, position, yaw, scale } = critter;
      if (this.parts[id][0].mesh.count >= MAX_CRITTERS) continue;
      const hop = Math.abs(Math.sin(critter.stride)) * critter.gait * 0.05;
      this.turn.setFromEuler(this.euler.set(0, yaw, 0));
      this.root.compose(this.place.set(position.x, hop, position.z), this.turn, this.size.setScalar(scale));
      this.tint.set(critter.coat);
      for (const { part, mesh } of this.parts[id]) {
        this.pose(part, critter);
        mesh.setColorAt(mesh.count, this.tint);
        mesh.setMatrixAt(mesh.count++, this.joint.premultiply(this.root));
      }
      const { length, radius } = CRITTERS[id];
      this.turn.setFromEuler(this.euler.set(0, yaw, 0));
      this.place.set(position.x, SHADOW_HEIGHT, position.z);
      this.shadows.setMatrixAt(this.shadows.count++, this.joint.compose(this.place, this.turn, this.size.set(length * 1.3 * scale, 1, radius * 2.2 * scale)));
    }
    this.shadows.instanceMatrix.needsUpdate = true;
    for (const id of CRITTER_IDS) {
      for (const { mesh } of this.parts[id]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  /** Góc của một phần thân quanh khớp, ghi vào `joint`. */
  private pose({ motion, pivot, phase }: CritterPart, { stride, gait, peck, wag }: CritterView): void {
    this.euler.set(0, 0, 0);
    if (motion === 'leg') this.euler.z = Math.sin(stride + phase) * 0.8 * Math.min(1, gait * 1.6);
    // Cúi xuống thì đầu xoay về phía trước, đang đi thì gật theo nhịp chân.
    else if (motion === 'head') this.euler.z = -peck * 1.5 + Math.sin(stride * 2) * 0.14 * gait;
    else if (motion === 'tail') this.euler.x = wag * 0.7;
    this.turn.setFromEuler(this.euler);
    this.joint.compose(this.place.set(...pivot), this.turn, this.size.setScalar(1));
  }

  /** Bóng riêng dưới chân thay cho bóng động, cùng lý do với `PropRenderer`. */
  private add(mesh: THREE.InstancedMesh): THREE.InstancedMesh {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    this.group.add(mesh);
    return mesh;
  }
}

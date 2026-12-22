import * as THREE from 'three';
import { ANIMATION_TIMING, CHARACTER_PRESETS, type PresetId } from '../../data/characterConfig';
import type { AssetRegistry } from '../core/AssetRegistry';
import {
  applyPartAsset,
  createPartMesh,
  PART_IDS,
  PART_Z,
  partKey,
  PIXEL,
  type PartId,
  type PartMesh,
} from './CharacterPartsFactory';

/**
 * Một tư thế toàn thân. Vị trí tính bằng pixel hình vẽ, góc xoay bằng radian (dương là ngả ra sau,
 * âm là nghiêng về hướng quay mặt). Vị trí tay và đầu tính tương đối so với eo.
 */
export interface Pose {
  hipsX: number;
  hipsY: number;
  /** Góc xoay cả người quanh bàn chân. */
  lean: number;
  /** Hệ số chiều dài chân. Dưới 1 thì hạ thấp người mà bàn chân vẫn ở trên sàn. */
  legLength: number;
  legLeft: number;
  legRight: number;
  torso: number;
  scaleX: number;
  scaleY: number;
  headY: number;
  head: number;
  cape: number;
  capeScale: number;
  weaponX: number;
  weaponY: number;
  weapon: number;
  shieldX: number;
  shieldY: number;
  shield: number;
  shieldScale: number;
}

export const REST_POSE: Readonly<Pose> = {
  hipsX: 0,
  hipsY: 0,
  lean: 0,
  legLength: 1,
  legLeft: 0.08,
  legRight: -0.08,
  torso: 0,
  scaleX: 1,
  scaleY: 1,
  headY: 0,
  head: 0,
  cape: -0.06,
  capeScale: 1,
  weaponX: 13,
  weaponY: 5,
  weapon: -0.4,
  shieldX: -9,
  shieldY: 7,
  shield: 0.06,
  shieldScale: 1,
};

export const POSE_KEYS = Object.keys(REST_POSE) as (keyof Pose)[];

const HIP_Y = 14;
const WAIST_Y = 12;
const NECK_Y = 18;
const SHOULDER = { x: 6, y: 15 };
/** Nút buộc mạt ngạch sau gáy, tính từ cổ. */
const HEADBAND_KNOT = { x: -7, y: 16 };
const SLEEVE_LENGTH = 10;
/** Khoảng cách từ tay cầm đến mũi vũ khí, dùng để đặt quầng sáng. */
const WEAPON_TIP = 30;
/** Mức sprite ngả ra sau về phía camera trên cao. 0 là thẳng đứng, 1 là billboard hoàn toàn. */
const PITCH_FACTOR = 0.45;
const MIN_FLIP = 0.06;
/** Dải lụa bay: `follow` là mức hất theo áo choàng, `lag` lớn hơn thì bám nhanh hơn, `sway` là biên độ phất phơ. */
const SILK = { follow: 1.5, lag: 9, sway: 0.13 };
/** Linh quang của khiên khi không đỡ: độ sáng nền và biên độ nhịp thở. */
const SHIELD_GLOW = { base: 0.16, pulse: 0.08 };

const FLASH_WHITE = new THREE.Color(1, 1, 1);
const FLASH_RED = new THREE.Color(1, 0.08, 0.05);

/**
 * Nhân vật kiểu búp bê giấy. Chỉ lo phần hiển thị: sở hữu các mesh và áp một {@link Pose}; không
 * biết gì về input, trạng thái hay chiến đấu, nên quái có thể dùng lại với animator riêng.
 *
 * Phân cấp: `root` (vị trí trên sàn) > `billboard` (hướng về camera) > `flip` (hướng mặt) > `hips` >
 * hai chân + `torso` (thân, đầu, áo choàng, tay). Dải mạt ngạch là con của đầu.
 */
export class ModularCharacterRig {
  readonly root = new THREE.Group();
  /** Góc xoay hướng về camera. VFX sao chép nó để nằm cùng mặt phẳng với nhân vật. */
  readonly billboard = new THREE.Group();

  private readonly flip = new THREE.Group();
  private readonly hips = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly weaponTip = new THREE.Object3D();
  private readonly shadowBlob: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly parts: Record<PartId, PartMesh>;
  /** Bản clone texture riêng của từng rig, chỉ cần cho sprite sheet để mỗi rig hiện frame riêng. */
  private readonly ownedTextures = new Map<PartId, THREE.Texture>();
  private readonly stopListening: () => void;
  private readonly cameraEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly emissive = new THREE.Color();
  private readonly glowColor = new THREE.Color();
  private readonly shieldColor = new THREE.Color();

  private flipValue = 1;
  private flipTarget: 1 | -1 = 1;
  private flashTime = 0;
  private glow = 0;
  private clock = 0;
  private capeAngle = REST_POSE.cape;
  private silkAngle = REST_POSE.cape;
  private isOriented = false;

  constructor(
    private readonly assets: AssetRegistry,
    private preset: PresetId,
  ) {
    this.parts = Object.fromEntries(PART_IDS.map((id) => [id, createPartMesh(id)])) as Record<PartId, PartMesh>;
    for (const id of PART_IDS) this.parts[id].position.z = PART_Z[id];

    this.shadowBlob = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.8).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: createBlobTexture(),
        color: 0x000000,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    );
    this.shadowBlob.name = 'shadowBlob';
    this.shadowBlob.position.y = 0.012;

    const { cape, legLeft, legRight, body, head, headband, shieldArm, sleeve, weaponArm } = this.parts;
    this.hips.add(legLeft, legRight, this.torso);
    this.torso.add(cape, body, head, shieldArm, sleeve, weaponArm);
    head.add(headband);
    weaponArm.add(this.weaponTip);
    this.weaponTip.position.y = WEAPON_TIP * PIXEL;
    this.flip.add(this.hips);
    this.billboard.rotation.order = 'YXZ';
    this.billboard.add(this.flip);
    this.root.add(this.shadowBlob, this.billboard);

    legLeft.position.x = -4 * PIXEL;
    legRight.position.x = 4 * PIXEL;
    cape.position.set(-1 * PIXEL, 17 * PIXEL, PART_Z.cape);
    // Z của headband tính theo đầu, để độ sâu cuối cùng vẫn đúng bằng PART_Z.
    headband.position.set(HEADBAND_KNOT.x * PIXEL, HEADBAND_KNOT.y * PIXEL, PART_Z.headband - PART_Z.head);
    sleeve.position.set(SHOULDER.x * PIXEL, SHOULDER.y * PIXEL, PART_Z.sleeve);

    this.setPreset(preset);
    this.applyPose(REST_POSE);
    this.stopListening = assets.onChange((key) => {
      for (const id of PART_IDS) if (partKey(this.preset, id) === key) this.loadPart(id);
    });
  }

  /** Hướng quay mặt đích; bản thân cú lật được chuyển động mượt. */
  get facing(): 1 | -1 {
    return this.flipTarget;
  }
  set facing(value: 1 | -1) {
    this.flipTarget = value;
  }

  setPreset(preset: PresetId): void {
    this.preset = preset;
    this.shieldColor.setHex(CHARACTER_PRESETS[preset].guardColor);
    for (const id of PART_IDS) this.loadPart(id);
  }

  /** Hiện một frame của part dùng sprite sheet (theo từng hàng, từ góc trên bên trái). */
  setPartFrame(part: PartId, frame: number): void {
    const { columns, rows } = this.assets.get(partKey(this.preset, part));
    const texture = this.ownedTextures.get(part);
    if (!texture) return;
    texture.offset.set((frame % columns) / columns, 1 - (Math.floor(frame / columns) + 1) / rows);
  }

  /** Bắt đầu nháy trúng đòn: trắng rồi đỏ. */
  flash(): void {
    this.flashTime = ANIMATION_TIMING.hitFlash;
  }

  /** Màu phủ thêm lên ánh sáng khi đang niệm chiêu, 0..1. */
  setGlow(amount: number, color: number): void {
    this.glow = amount;
    this.glowColor.setHex(color);
  }

  getWeaponTip(target: THREE.Vector3): THREE.Vector3 {
    return this.weaponTip.getWorldPosition(target);
  }

  applyPose(pose: Readonly<Pose>): void {
    const { cape, legLeft, legRight, head, shieldArm, sleeve, weaponArm } = this.parts;
    const drop = (1 - pose.legLength) * HIP_Y;
    this.hips.position.set(pose.hipsX * PIXEL, pose.hipsY * PIXEL, 0);
    this.hips.rotation.z = pose.lean;

    legLeft.position.y = legRight.position.y = (HIP_Y - drop) * PIXEL;
    legLeft.scale.y = legRight.scale.y = pose.legLength;
    legLeft.rotation.z = pose.legLeft;
    legRight.rotation.z = pose.legRight;

    this.torso.position.y = (WAIST_Y - drop) * PIXEL;
    this.torso.rotation.z = pose.torso;
    this.torso.scale.set(pose.scaleX, pose.scaleY, 1);

    head.position.set(1 * PIXEL, (NECK_Y + pose.headY) * PIXEL, PART_Z.head);
    head.rotation.z = pose.head;
    this.capeAngle = pose.cape;
    cape.rotation.z = pose.cape;
    cape.scale.y = pose.capeScale;

    shieldArm.position.set(pose.shieldX * PIXEL, pose.shieldY * PIXEL, PART_Z.shieldArm);
    shieldArm.rotation.z = pose.shield;
    shieldArm.scale.set(pose.shieldScale, pose.shieldScale, 1);

    weaponArm.position.set(pose.weaponX * PIXEL, pose.weaponY * PIXEL, PART_Z.weaponArm);
    weaponArm.rotation.z = pose.weapon;
    // Lúc nghỉ, tay áo buông theo -y: xoay nó về phía bàn tay và kéo giãn cho vừa.
    const dx = pose.weaponX - SHOULDER.x;
    const dy = pose.weaponY - SHOULDER.y;
    sleeve.rotation.z = Math.atan2(dx, -dy);
    sleeve.scale.y = Math.max(0.35, Math.hypot(dx, dy) / SLEEVE_LENGTH);
  }

  /** Cập nhật hướng, lật mặt, dải lụa và ánh sáng mỗi frame. Gọi sau `applyPose`. */
  update(dt: number, camera: THREE.Camera): void {
    // Dùng hướng nhìn của camera thay vì vị trí, để sprite không lắc khi camera
    // đang đuổi theo sau.
    this.cameraEuler.setFromQuaternion(camera.quaternion, 'YXZ');
    const yaw = this.cameraEuler.y;
    const pitch = this.cameraEuler.x * PITCH_FACTOR;
    const turn = this.isOriented ? 1 - Math.exp(-10 * dt) : 1;
    this.isOriented = true;
    const rotation = this.billboard.rotation;
    const yawDelta = Math.atan2(Math.sin(yaw - rotation.y), Math.cos(yaw - rotation.y));
    rotation.set(rotation.x + (pitch - rotation.x) * turn, rotation.y + yawDelta * turn, 0);

    this.flipValue += (this.flipTarget - this.flipValue) * (1 - Math.exp(-20 * dt));
    // Không bao giờ scale về đúng 0: ma trận sẽ bị suy biến.
    this.flip.scale.x = Math.abs(this.flipValue) < MIN_FLIP ? MIN_FLIP * this.flipTarget : this.flipValue;

    // Dải lụa đuổi theo áo choàng chậm một nhịp, nên vẫn còn bay khi nhân vật vừa dừng.
    this.clock += dt;
    this.silkAngle += (this.capeAngle * SILK.follow - this.silkAngle) * (1 - Math.exp(-SILK.lag * dt));
    this.parts.headband.rotation.z =
      this.silkAngle + Math.sin(this.clock * 5.2) * SILK.sway + Math.sin(this.clock * 8.7) * SILK.sway * 0.4;
    this.parts.cape.scale.x = 1 + Math.sin(this.clock * 2.6) * 0.05;

    this.emissive.copy(this.glowColor).multiplyScalar(this.glow * 0.35);
    const isFlashing = this.flashTime > 0;
    if (isFlashing) {
      const isWhite = this.flashTime > ANIMATION_TIMING.hitFlash * 0.5;
      this.emissive.copy(isWhite ? FLASH_WHITE : FLASH_RED);
      this.flashTime -= dt;
    }
    for (const id of PART_IDS) this.parts[id].material.emissive.copy(this.emissive);
    if (!isFlashing) {
      const level = SHIELD_GLOW.base + Math.sin(this.clock * 3) * SHIELD_GLOW.pulse;
      this.parts.shieldArm.material.emissive.add(this.emissive.copy(this.shieldColor).multiplyScalar(level));
    }
  }

  /** Giải phóng mọi thứ rig đã tạo. Texture của registry thì registry tự lo. */
  dispose(): void {
    this.stopListening();
    this.root.removeFromParent();
    for (const id of PART_IDS) {
      const mesh = this.parts[id];
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.customDepthMaterial.dispose();
    }
    this.ownedTextures.forEach((texture) => texture.dispose());
    this.ownedTextures.clear();
    this.shadowBlob.geometry.dispose();
    this.shadowBlob.material.map?.dispose();
    this.shadowBlob.material.dispose();
  }

  private loadPart(id: PartId): void {
    const asset = this.assets.get(partKey(this.preset, id));
    this.ownedTextures.get(id)?.dispose();
    this.ownedTextures.delete(id);
    let texture = asset.texture;
    if (asset.columns * asset.rows > 1) {
      texture = asset.texture.clone();
      texture.repeat.set(1 / asset.columns, 1 / asset.rows);
      this.ownedTextures.set(id, texture);
    }
    applyPartAsset(this.parts[id], asset, texture);
    this.setPartFrame(id, 0);
  }
}

function createBlobTexture(): THREE.CanvasTexture {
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

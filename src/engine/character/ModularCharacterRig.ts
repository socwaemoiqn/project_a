/**
 * @file Nhân vật kiểu búp bê giấy: ghép các part và áp `Pose` lên chúng. Chỉ lo hiển thị, không biết luật chơi.
 * Nhận tư thế từ `CharacterAnimator` qua `CharacterController`. Preset có `spriteSheet` thì chuyển sang `SpriteSheetRig`.
 * Vòng sáng dưới chân là một `FootRing`, kiểu và cỡ khai báo ở src/data/footRings.ts.
 */
import * as THREE from 'three';
import { ANIMATION_TIMING, CHARACTER_PRESETS, type PresetId, type SpriteSheetData } from '../../data/characterConfig';
import { PRESET_FOOT_RINGS } from '../../data/footRings';
import { lookOf, WHITE_HAIR } from '../../data/whiteHair';
import type { FoundationGrade } from '../../data/foundation';
import { FoundationAura } from '../entities/FoundationAura';
import { BodyAura, type BodyAuraTier } from '../entities/BodyAura';
import { GearAura } from '../entities/GearAura';
import type { SetTiers } from '../../data/gear';
import type { AssetRegistry } from '../core/AssetRegistry';
import { FootRing } from '../entities/FootRing';
import {
  applyPartAsset,
  createPartMesh,
  createSilhouette,
  placePartGeometry,
  setCellUv,
  syncSilhouette,
  PART_IDS,
  PART_Z,
  partKey,
  PIXEL,
  type Facing,
  type PartId,
  type PartMesh,
  type SilhouetteMesh,
} from './CharacterPartsFactory';
import { sheetKey, SpriteSheetRig, WHITE_SHEET_KEY } from './SpriteSheetRig';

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
/** Cú nhún khi đổi hướng mặt: bè ngang `squash` rồi trở lại bình thường trong `duration` giây. Hướng mặt đổi tức thì. */
const TURN_POP = { duration: 0.08, squash: 0.08 };
/** Chỗ gắn chân và áo choàng, tính bằng pixel. */
const LEG_X = 4;
const CAPE = { x: -1, y: 17 };
/** Dải lụa bay: `follow` là mức hất theo áo choàng, `lag` lớn hơn thì bám nhanh hơn, `sway` là biên độ phất phơ. */
const SILK = { follow: 1.5, lag: 9, sway: 0.13 };
/** Linh quang của khiên khi không đỡ: độ sáng nền và biên độ nhịp thở. */
const SHIELD_GLOW = { base: 0.16, pulse: 0.08 };

/** Tỉ lệ pha màu nháy trúng đòn vào sprite sheet, 0..1. Dưới 1 để vẫn thấy chi tiết hình vẽ. */
const SHEET_FLASH = 0.65;

const FLASH_WHITE = new THREE.Color(1, 1, 1);
const FLASH_RED = new THREE.Color(1, 0.08, 0.05);

/**
 * Nhân vật kiểu búp bê giấy. Chỉ lo phần hiển thị: sở hữu các mesh và áp một {@link Pose}; không
 * biết gì về input, trạng thái hay chiến đấu, nên quái có thể dùng lại với animator riêng.
 *
 * Phân cấp: `root` (vị trí trên sàn) > `billboard` (hướng về camera) > `turn` (cú nhún khi quay mặt) > `hips` >
 * hai chân + `torso` (thân, đầu, áo choàng, tay). Dải mạt ngạch là con của đầu.
 *
 * Quay trái không dùng scale âm: hình soi gương bằng UV, còn mọi vị trí x và góc xoay được nhân với hướng mặt.
 * {@link Pose} luôn viết cho hướng quay phải.
 *
 * Preset có `spriteSheet` thì {@link SpriteSheetRig} hiện thay cho `hips` ngay khi ảnh tải xong. Hướng về
 * camera, lật mặt, bóng tiếp xúc và ánh sáng dùng chung cho cả hai kiểu.
 */
export class ModularCharacterRig {
  readonly root = new THREE.Group();
  /** Góc xoay hướng về camera. VFX sao chép nó để nằm cùng mặt phẳng với nhân vật. */
  readonly billboard = new THREE.Group();

  private isWhiteHair = false;
  private readonly turn = new THREE.Group();
  private readonly hips = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly weaponTip = new THREE.Object3D();
  private readonly sheet = new SpriteSheetRig();
  private readonly shadowBlob: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly footRing: FootRing;
  private readonly aura = new FoundationAura();
  private readonly gearAura = new GearAura();
  private readonly bodyAura = new BodyAura();
  private readonly parts: Record<PartId, PartMesh>;
  /** Bóng của từng part, hiện khi bị quái che. */
  private readonly silhouettes: Record<PartId, SilhouetteMesh>;
  /** Bản clone texture riêng của từng rig, để mỗi rig có frame và hướng mặt riêng. Ảnh trên GPU vẫn dùng chung. */
  private readonly ownedTextures = new Map<PartId, THREE.Texture>();
  private readonly partFrames = Object.fromEntries(PART_IDS.map((id) => [id, 0])) as Record<PartId, number>;
  private readonly stopListening: () => void;
  private readonly cameraEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly emissive = new THREE.Color();
  private readonly glowColor = new THREE.Color();
  private readonly shieldColor = new THREE.Color();

  private side: Facing = 1;
  /** Số giây còn lại của cú nhún quay mặt. */
  private turnPop = 0;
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
    this.silhouettes = Object.fromEntries(
      PART_IDS.map((id) => [id, createSilhouette(this.parts[id])]),
    ) as Record<PartId, SilhouetteMesh>;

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

    this.footRing = new FootRing(PRESET_FOOT_RINGS[preset]);

    const { cape, legLeft, legRight, body, head, headband, shieldArm, sleeve, weaponArm } = this.parts;
    this.hips.add(legLeft, legRight, this.torso);
    this.torso.add(cape, body, head, shieldArm, sleeve, weaponArm);
    head.add(headband);
    weaponArm.add(this.weaponTip);
    this.weaponTip.position.y = WEAPON_TIP * PIXEL;
    this.turn.add(this.hips, this.sheet.body);
    this.billboard.rotation.order = 'YXZ';
    this.billboard.add(this.bodyAura.back, this.turn);
    this.root.add(this.shadowBlob, this.footRing.mesh, this.aura.group, this.gearAura.group, this.bodyAura.group, this.billboard);

    cape.position.y = CAPE.y * PIXEL;
    // Z của headband tính theo đầu, để độ sâu cuối cùng vẫn đúng bằng PART_Z.
    headband.position.set(0, HEADBAND_KNOT.y * PIXEL, PART_Z.headband - PART_Z.head);
    sleeve.position.y = SHOULDER.y * PIXEL;
    this.placeJoints();

    this.setPreset(preset);
    this.applyPose(REST_POSE);
    this.stopListening = assets.onChange((key) => {
      for (const id of PART_IDS) if (partKey(this.preset, id) === key) this.loadPart(id);
      if (sheetKey(this.preset) === key || key === WHITE_SHEET_KEY) this.loadSheet();
    });
  }

  /** Hướng quay mặt. Đổi hướng có tác dụng ngay, kèm một cú nhún ngắn; gọi `applyPose` sau đó trong cùng frame. */
  get facing(): Facing {
    return this.side;
  }
  set facing(value: Facing) {
    if (value === this.side) return;
    this.side = value;
    this.turnPop = TURN_POP.duration;
    this.placeJoints();
    for (const id of PART_IDS) this.mirrorPart(id);
    this.sheet.setFacing(value);
  }

  /** Đang hiện dạng Bạch phát. */
  get isWhiteLook(): boolean {
    return this.isWhiteHair && this.preset === WHITE_HAIR.preset;
  }

  /** Bạch phát: đổi sang bảng hình tóc bạc, chỉ skin Phàm Nhân có. */
  setWhiteHair(isWhite: boolean): void {
    if (isWhite === this.isWhiteHair) return;
    this.isWhiteHair = isWhite;
    this.loadSheet();
  }

  /** Hào quang theo phẩm Trúc Cơ, null là không có. */
  setAura(grade: FoundationGrade | null): void {
    this.aura.set(grade);
  }

  /** Hào quang kích hoạt bộ trang bị. */
  /** Bong bóng khiên quanh người. */
  setWard(isOn: boolean): void {
    this.gearAura.setWard(isOn);
  }

  setGearAura(tiers: SetTiers): void {
    this.gearAura.set(tiers);
  }

  /** Hào quang của cây Thể Tu, null là không có. */
  setBodyAura(tier: BodyAuraTier | null): void {
    this.bodyAura.set(tier);
  }

  setPreset(preset: PresetId): void {
    this.preset = preset;
    const { guardColor } = CHARACTER_PRESETS[preset];
    this.shieldColor.setHex(guardColor);
    this.footRing.setSpec(PRESET_FOOT_RINGS[preset]);
    this.sheet.setSilhouetteColor(guardColor);
    for (const id of PART_IDS) this.silhouettes[id].material.color.setHex(guardColor);
    for (const id of PART_IDS) this.loadPart(id);
    this.loadSheet();
  }

  /** Bố cục frame của sprite sheet đang hiện, hoặc null khi đang dùng búp bê giấy. */
  get sheetData(): SpriteSheetData | null {
    return this.sheet.data;
  }

  /** Tấm sprite đang hiện, hoặc null khi đang dùng búp bê giấy. */
  get sheetMesh(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> | null {
    return this.sheet.drawn;
  }

  /** Hiện một frame toàn thân của sprite sheet. Không có tác dụng với búp bê giấy. */
  setSheetFrame(frame: number): void {
    this.sheet.setFrame(frame);
  }

  /** Hiện một frame của part dùng sprite sheet (theo từng hàng, từ góc trên bên trái). */
  setPartFrame(part: PartId, frame: number): void {
    this.partFrames[part] = frame;
    this.mirrorPart(part);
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
    return (this.sheet.data ? this.sheet.castTip : this.weaponTip).getWorldPosition(target);
  }

  applyPose(pose: Readonly<Pose>): void {
    if (this.sheet.data) {
      this.sheet.applyPose(pose);
      return;
    }
    const { cape, legLeft, legRight, head, shieldArm, sleeve, weaponArm } = this.parts;
    const { side } = this;
    const drop = (1 - pose.legLength) * HIP_Y;
    this.hips.position.set(pose.hipsX * side * PIXEL, pose.hipsY * PIXEL, 0);
    this.hips.rotation.z = pose.lean * side;

    legLeft.position.y = legRight.position.y = (HIP_Y - drop) * PIXEL;
    legLeft.scale.y = legRight.scale.y = pose.legLength;
    legLeft.rotation.z = pose.legLeft * side;
    legRight.rotation.z = pose.legRight * side;

    this.torso.position.y = (WAIST_Y - drop) * PIXEL;
    this.torso.rotation.z = pose.torso * side;
    this.torso.scale.set(pose.scaleX, pose.scaleY, 1);

    head.position.set(side * PIXEL, (NECK_Y + pose.headY) * PIXEL, PART_Z.head);
    head.rotation.z = pose.head * side;
    this.capeAngle = pose.cape;
    cape.rotation.z = pose.cape * side;
    cape.scale.y = pose.capeScale;

    shieldArm.position.set(pose.shieldX * side * PIXEL, pose.shieldY * PIXEL, PART_Z.shieldArm);
    shieldArm.rotation.z = pose.shield * side;
    shieldArm.scale.set(pose.shieldScale, pose.shieldScale, 1);

    weaponArm.position.set(pose.weaponX * side * PIXEL, pose.weaponY * PIXEL, PART_Z.weaponArm);
    weaponArm.rotation.z = pose.weapon * side;
    // Lúc nghỉ, tay áo buông theo -y: xoay nó về phía bàn tay và kéo giãn cho vừa.
    const dx = pose.weaponX - SHOULDER.x;
    const dy = pose.weaponY - SHOULDER.y;
    sleeve.rotation.z = Math.atan2(dx, -dy) * side;
    sleeve.scale.y = Math.max(0.35, Math.hypot(dx, dy) / SLEEVE_LENGTH);
  }

  /** Cập nhật hướng về camera, cú nhún quay mặt, dải lụa và ánh sáng mỗi frame. Gọi sau `applyPose`. */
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

    // Đặt scale trước khi trừ giờ, để frame vừa quay mặt hiện đúng mức nhún lớn nhất.
    const pop = (this.turnPop / TURN_POP.duration) * TURN_POP.squash;
    this.turn.scale.set(1 + pop, 1 - pop, 1);
    this.turnPop = Math.max(0, this.turnPop - dt);

    // Dải lụa đuổi theo áo choàng chậm một nhịp, nên vẫn còn bay khi nhân vật vừa dừng.
    this.clock += dt;
    this.footRing.update(dt);
    this.aura.update(dt);
    this.gearAura.update(dt);
    this.bodyAura.update(dt);
    this.silkAngle += (this.capeAngle * SILK.follow - this.silkAngle) * (1 - Math.exp(-SILK.lag * dt));
    this.parts.headband.rotation.z =
      (this.silkAngle + Math.sin(this.clock * 5.2) * SILK.sway + Math.sin(this.clock * 8.7) * SILK.sway * 0.4) * this.side;
    this.parts.cape.scale.x = 1 + Math.sin(this.clock * 2.6) * 0.05;

    this.emissive.copy(this.glowColor).multiplyScalar(this.glow * 0.35);
    const isFlashing = this.flashTime > 0;
    if (isFlashing) {
      const isWhite = this.flashTime > ANIMATION_TIMING.hitFlash * 0.5;
      this.emissive.copy(isWhite ? FLASH_WHITE : FLASH_RED);
      if (this.sheet.data) this.emissive.multiplyScalar(SHEET_FLASH);
      this.flashTime -= dt;
    }
    if (this.sheet.data) {
      this.sheet.setLight(this.emissive, isFlashing ? SHEET_FLASH : 0);
      return;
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
      this.silhouettes[id].material.dispose();
    }
    this.ownedTextures.forEach((texture) => texture.dispose());
    this.ownedTextures.clear();
    this.sheet.dispose();
    this.footRing.dispose();
    this.gearAura.dispose();
    this.bodyAura.dispose();
    this.aura.dispose();
    this.shadowBlob.geometry.dispose();
    this.shadowBlob.material.map?.dispose();
    this.shadowBlob.material.dispose();
  }

  /** Đặt các khớp có vị trí x cố định theo hướng mặt. Các khớp khác do `applyPose` đặt mỗi frame. */
  private placeJoints(): void {
    const { cape, legLeft, legRight, headband, sleeve } = this.parts;
    const unit = this.side * PIXEL;
    legLeft.position.x = -LEG_X * unit;
    legRight.position.x = LEG_X * unit;
    cape.position.x = CAPE.x * unit;
    headband.position.x = HEADBAND_KNOT.x * unit;
    sleeve.position.x = SHOULDER.x * unit;
  }

  /** Áp frame và hướng mặt hiện tại lên UV và geometry của một part. */
  private mirrorPart(id: PartId): void {
    const asset = this.assets.get(partKey(this.preset, id));
    const texture = this.ownedTextures.get(id);
    if (texture) setCellUv(texture, asset.columns, asset.rows, this.partFrames[id], this.side);
    placePartGeometry(this.parts[id], asset, this.side);
  }

  private loadSheet(): void {
    const isWhite = this.isWhiteLook;
    this.sheet.setSheet(this.assets.getCharacterSheet(isWhite ? WHITE_SHEET_KEY : sheetKey(this.preset)), lookOf(this.preset, isWhite).spriteSheet);
    this.sheet.body.visible = this.sheet.data !== null;
    this.hips.visible = !this.sheet.body.visible;
  }

  private loadPart(id: PartId): void {
    const asset = this.assets.get(partKey(this.preset, id));
    this.ownedTextures.get(id)?.dispose();
    const texture = asset.texture.clone();
    this.ownedTextures.set(id, texture);
    applyPartAsset(this.parts[id], asset, texture);
    syncSilhouette(this.silhouettes[id], this.parts[id]);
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

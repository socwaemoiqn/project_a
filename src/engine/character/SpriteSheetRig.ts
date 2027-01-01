/**
 * @file Hiện nhân vật bằng một tấm phẳng, mỗi frame là một ô của sprite sheet, và tải sẵn sheet của mọi preset.
 * `ModularCharacterRig` bật nó thay cho búp bê giấy. Ảnh và JSON do build_spritesheet.py tạo
 * (các động tác vẽ riêng do scripts/build-action-sheet.mjs ghép), `AssetRegistry` tải.
 */
import * as THREE from 'three';
import {
  CHARACTER_PRESETS,
  type PresetId,
  type SpriteSheetData,
  type SpriteSheetPreset,
} from '../../data/characterConfig';
import type { AssetRegistry, CharacterSheetAsset } from '../core/AssetRegistry';
import type { LoadTask } from '../core/LoadTracker';
import { WHITE_HAIR } from '../../data/whiteHair';
import { createPartMesh, createSilhouette, PIXEL, setCellUv, syncSilhouette, type Facing } from './CharacterPartsFactory';
import type { Pose } from './ModularCharacterRig';

/** Phần góc xoay thân của tư thế được chuyển thành độ nghiêng cả hình. Nhỏ vì frame đã vẽ sẵn động tác. */
const TORSO_LEAN = 0.35;
/** Lề cắt vào trong mỗi ô (tỉ lệ của cả ảnh), để lọc linear không lấy nhầm màu của ô bên cạnh. */
const CELL_INSET = 0.001;

export const sheetKey = (preset: PresetId): string => `${preset}/spriteSheet`;

export const WHITE_SHEET_KEY = 'whiteHair/spriteSheet';

/** Việc tải sprite sheet của mọi preset có khai báo, kèm bảng tóc bạc. Rig tự chuyển sang sheet khi tải xong. */
export const characterSheetTasks = (assets: AssetRegistry): LoadTask[] =>
  Object.values(CHARACTER_PRESETS).flatMap(({ id, spriteSheet }) =>
    spriteSheet ? [(attempt: number) => assets.loadCharacterSheet(sheetKey(id), spriteSheet.image, spriteSheet.data, attempt)] : [])
    .concat((attempt) => assets.loadCharacterSheet(WHITE_SHEET_KEY, WHITE_HAIR.spriteSheet.image, WHITE_HAIR.spriteSheet.data, attempt));

/**
 * Nhân vật vẽ bằng một tấm phẳng duy nhất, mỗi frame là một ô của sprite sheet. Là phần thay thế cho búp bê
 * giấy bên trong `ModularCharacterRig`, nên không tự lo hướng camera, lật mặt hay bóng tiếp xúc.
 */
export class SpriteSheetRig {
  /** Gốc nằm ở bàn chân, nên co giãn và nghiêng đều xoay quanh mặt sàn. */
  readonly body = new THREE.Group();
  /** Điểm cao nhất của frame đang hiện, tức mũi vũ khí khi niệm chiêu. Chỉ dùng để đặt quầng sáng. */
  readonly castTip = new THREE.Object3D();

  private readonly mesh = createPartMesh('spriteSheet');
  private readonly silhouette = createSilhouette(this.mesh);
  /** Bản clone riêng của rig: mỗi nhân vật có `offset` riêng nhưng vẫn dùng chung ảnh trên GPU. */
  private texture: THREE.Texture | null = null;
  private sheet: CharacterSheetAsset | null = null;
  private frame = 0;
  private facing: Facing = 1;
  /** Hướng mặt của hình gốc trong ảnh. */
  private artFacing: Facing = 1;
  /** Kích thước world của một ô. */
  private width = 1;
  private height = 1;

  constructor() {
    this.mesh.geometry.translate(0, 0.5, 0);
    this.body.add(this.mesh, this.castTip);
    this.body.visible = false;
  }

  /** Tấm đang vẽ nhân vật, hoặc null khi chưa có sheet. Phân thân của thẻ Cơ Duyên mượn hình và khung từ đây. */
  get drawn(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> | null {
    return this.sheet ? this.mesh : null;
  }

  /** Bố cục frame của sheet đang gắn, hoặc null nếu chưa có. */
  get data(): SpriteSheetData | null {
    return this.sheet?.data ?? null;
  }

  /** Gắn sheet, hoặc gỡ ra khi thiếu một trong hai tham số. */
  setSheet(asset: CharacterSheetAsset | undefined, config: SpriteSheetPreset | undefined): void {
    this.texture?.dispose();
    this.texture = null;
    this.sheet = null;
    if (asset && config) {
      const { frameWidth, frameHeight, animations } = asset.data;
      this.sheet = asset;
      this.texture = asset.texture.clone();
      this.artFacing = config.flipDefault ? -1 : 1;
      this.height = config.scale;
      this.width = (config.scale * frameWidth) / frameHeight;
      this.mesh.scale.set(this.width, this.height, 1);
      this.mesh.position.y = -asset.ground * this.height;
      this.setFrame(animations.IDLE.frames[0]);
    }
    // Cùng một instance cho cả hai material, nên bóng đổ đổi theo từng frame.
    const { material, customDepthMaterial } = this.mesh;
    material.map = this.texture;
    customDepthMaterial.map = this.texture;
    material.needsUpdate = true;
    customDepthMaterial.needsUpdate = true;
    syncSilhouette(this.silhouette, this.mesh);
  }

  /** Màu bóng nhân vật khi bị quái che. */
  setSilhouetteColor(color: number): void {
    this.silhouette.material.color.setHex(color);
  }

  /** Hiện một ô, đánh số theo từng hàng từ góc trên bên trái. */
  setFrame(frame: number): void {
    this.frame = frame;
    if (!this.texture || !this.sheet) return;
    const { cols, rows } = this.sheet.data;
    const mirror: Facing = this.facing === this.artFacing ? 1 : -1;
    setCellUv(this.texture, cols, rows, frame, mirror, CELL_INSET);

    const { anchorX, topX, topY } = this.sheet.frames[frame];
    this.mesh.position.x = (0.5 - anchorX) * this.width * mirror;
    this.castTip.position.set((topX - anchorX) * this.width * mirror, (topY - this.sheet.ground) * this.height, 0);
  }

  /** Soi gương hình bằng UV. Scale của mesh luôn dương. */
  setFacing(facing: Facing): void {
    this.facing = facing;
    this.setFrame(this.frame);
  }

  /** Dùng phần toàn thân của tư thế: dời hông, nghiêng và co giãn. Tay chân đã có sẵn trong frame. */
  applyPose(pose: Readonly<Pose>): void {
    this.body.position.set(pose.hipsX * this.facing * PIXEL, pose.hipsY * PIXEL, 0);
    this.body.rotation.z = (pose.lean + pose.torso * TORSO_LEAN) * this.facing;
    this.body.scale.set(pose.scaleX, pose.scaleY, 1);
  }

  /**
   * @param emissive ánh sáng cộng thêm
   * @param cover phần màu gốc bị che, 0..1. Che bớt thì áo trắng khi nháy sáng vẫn còn nét chứ không cháy trắng.
   */
  setLight(emissive: THREE.Color, cover: number): void {
    this.mesh.material.emissive.copy(emissive);
    this.mesh.material.color.setScalar(1 - cover);
  }

  dispose(): void {
    this.texture?.dispose();
    this.texture = null;
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.customDepthMaterial.dispose();
    this.silhouette.material.dispose();
  }
}

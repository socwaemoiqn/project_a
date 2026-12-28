/**
 * @file Phát hiệu ứng từ sprite sheet bằng pool cố định: dựng đứng quay về camera, hoặc nằm phẳng trên sàn (`isFlat`). Đang thử nghiệm.
 * `VFXManager` sở hữu, và dùng hiệu ứng shader khi ảnh chưa tải xong. Khai báo ở src/data/spriteEffects.ts.
 */
import * as THREE from 'three';
import { SPRITE_EFFECTS, SPRITE_EFFECT_IDS, type SpriteEffectDefinition, type SpriteEffectId } from '../../data/spriteEffects';
import { configurePixelTexture, publicUrl } from '../core/AssetRegistry';

interface Slot {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** Điểm chạm sàn. */
  readonly origin: THREE.Vector3;
  time: number;
  frame: number;
}

interface Sheet {
  readonly definition: SpriteEffectDefinition;
  readonly texture: THREE.Texture;
  readonly slots: readonly Slot[];
  next: number;
  isRequested: boolean;
  isReady: boolean;
}

/**
 * Phát hiệu ứng từ sprite sheet, mỗi loại một pool cố định. Ảnh chỉ được tải khi gọi {@link load} hoặc {@link request};
 * trước đó {@link play} trả về false để bên gọi dùng hiệu ứng shader.
 */
export class SpriteEffects {
  readonly group = new THREE.Group();
  private readonly sheets: Readonly<Record<SpriteEffectId, Sheet>>;
  private readonly toCamera = new THREE.Vector3();
  private readonly loader = new THREE.ImageLoader();
  /** Có từ lúc gọi `load`. */
  private upload: ((texture: THREE.Texture) => void) | null = null;
  private isDisposed = false;

  constructor() {
    this.sheets = {
      lightning: this.createSheet(SPRITE_EFFECTS.lightning),
      groundSlam: this.createSheet(SPRITE_EFFECTS.groundSlam),
      dragonBlast: this.createSheet(SPRITE_EFFECTS.dragonBlast),
      soulBlast: this.createSheet(SPRITE_EFFECTS.soulBlast),
      soulCracks: this.createSheet(SPRITE_EFFECTS.soulCracks),
      earthBlast: this.createSheet(SPRITE_EFFECTS.earthBlast),
      earthScar: this.createSheet(SPRITE_EFFECTS.earthScar),
      fireBlast: this.createSheet(SPRITE_EFFECTS.fireBlast),
      fireScar: this.createSheet(SPRITE_EFFECTS.fireScar),
      woodBlast: this.createSheet(SPRITE_EFFECTS.woodBlast),
      woodScar: this.createSheet(SPRITE_EFFECTS.woodScar),
      metalBlast: this.createSheet(SPRITE_EFFECTS.metalBlast),
      metalScar: this.createSheet(SPRITE_EFFECTS.metalScar),
      waterBlast: this.createSheet(SPRITE_EFFECTS.waterBlast),
      waterScar: this.createSheet(SPRITE_EFFECTS.waterScar),
    };
  }

  /** Tải mọi ảnh trừ ảnh `isDeferred`, gọi nhiều lần vẫn chỉ tải một lần. `upload` đưa texture lên GPU ngay, để lần phát đầu không khựng. */
  load(upload: (texture: THREE.Texture) => void): void {
    if (this.upload || this.isDisposed) return;
    this.upload = upload;
    for (const id of SPRITE_EFFECT_IDS) {
      if (!this.sheets[id].definition.isDeferred) this.request(id);
    }
  }

  /** Tải một ảnh nếu chưa tải. Gọi trước {@link load} thì bỏ qua. */
  request(id: SpriteEffectId): void {
    const sheet = this.sheets[id];
    if (sheet.isRequested || !this.upload || this.isDisposed) return;
    sheet.isRequested = true;
    this.loader.loadAsync(publicUrl(sheet.definition.image)).then(
      (image) => {
        if (this.isDisposed) return;
        sheet.texture.image = image;
        sheet.texture.needsUpdate = true;
        this.upload?.(sheet.texture);
        sheet.isReady = true;
      },
      () => console.warn(`SpriteEffects: could not load "${sheet.definition.image}", keeping the shader effect`),
    );
  }

  /**
   * Phát hiệu ứng tại một điểm trên sàn.
   * @param isInstant bỏ phần tụ lực, bắt đầu từ frame ra đòn
   * @returns false nếu ảnh chưa tải xong. Ảnh hoãn tải thì lần gọi này bắt đầu tải.
   */
  play(id: SpriteEffectId, x: number, z: number, isInstant: boolean, scale = 1): boolean {
    const sheet = this.sheets[id];
    if (!sheet.isReady) {
      this.request(id);
      return false;
    }
    const slot = sheet.slots[sheet.next];
    sheet.next = (sheet.next + 1) % sheet.slots.length;
    slot.time = isInstant ? sheet.definition.impactFrame / sheet.definition.fps : 0;
    slot.frame = -1;
    slot.origin.set(x, 0.02, z);
    slot.mesh.scale.setScalar(sheet.definition.pixelSize * scale);
    slot.mesh.visible = true;
    return true;
  }

  update(dt: number, camera: THREE.Camera): void {
    this.toCamera.set(0, 0, 1).applyQuaternion(camera.quaternion);
    // Mặt phẳng nghiêng theo camera nên phần dưới điểm chạm sẽ chìm vào sàn. Kéo nó lại gần camera vừa đủ để nổi lên.
    const lift = Math.hypot(this.toCamera.x, this.toCamera.z) / Math.max(0.3, this.toCamera.y);
    for (const id of SPRITE_EFFECT_IDS) {
      const { definition, slots } = this.sheets[id];
      for (const slot of slots) {
        if (!slot.mesh.visible) continue;
        const frame = Math.floor(slot.time * definition.fps);
        slot.time += dt;
        if (frame >= definition.frames) {
          slot.mesh.visible = false;
          continue;
        }
        if (definition.isFlat) {
          slot.mesh.position.copy(slot.origin);
        } else {
          const below = (definition.frameHeight - definition.pivotY) * slot.mesh.scale.y;
          slot.mesh.position.copy(slot.origin).addScaledVector(this.toCamera, below * lift);
          slot.mesh.quaternion.copy(camera.quaternion);
        }
        if (frame === slot.frame) continue;
        slot.frame = frame;
        setFrameUv(slot.mesh.geometry, definition, frame);
      }
    }
  }

  /** Geometry, material và texture nằm trong scene nên được dọn cùng scene. Ở đây chỉ chặn ảnh tải về muộn. */
  dispose(): void {
    this.isDisposed = true;
  }

  private createSheet(definition: SpriteEffectDefinition): Sheet {
    const { frameWidth, frameHeight, pivotX, pivotY, pool } = definition;
    const texture = configurePixelTexture(new THREE.Texture());
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false });
    const slots = Array.from({ length: pool }, (): Slot => {
      const geometry = new THREE.PlaneGeometry(frameWidth, frameHeight);
      geometry.translate(frameWidth / 2 - pivotX, pivotY - frameHeight / 2, 0);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.visible = false;
      if (definition.isFlat) {
        mesh.rotation.x = -Math.PI / 2;
        // Như vết trên sàn (GroundMarks): vẽ trước, để vùng cảnh báo đè lên.
        mesh.renderOrder = -1;
      }
      this.group.add(mesh);
      return { mesh, origin: new THREE.Vector3(), time: 0, frame: -1 };
    });
    return { definition, texture, slots, next: 0, isRequested: false, isReady: false };
  }
}

/** Trỏ UV của mặt phẳng vào một frame. Đỉnh của PlaneGeometry đi theo hàng, từ góc trên bên trái. */
function setFrameUv(geometry: THREE.PlaneGeometry, definition: SpriteEffectDefinition, frame: number): void {
  const { columns, frames } = definition;
  const rows = Math.ceil(frames / columns);
  const left = (frame % columns) / columns;
  const right = left + 1 / columns;
  const top = 1 - Math.floor(frame / columns) / rows;
  const bottom = top - 1 / rows;
  const uv = geometry.attributes.uv;
  uv.setXY(0, left, top);
  uv.setXY(1, right, top);
  uv.setXY(2, left, bottom);
  uv.setXY(3, right, bottom);
  uv.needsUpdate = true;
}

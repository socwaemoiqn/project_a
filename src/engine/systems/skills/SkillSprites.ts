/**
 * @file Hình thanh kiếm, bánh xe lửa và hồn phách của kỹ năng thường, mỗi loại hình một `SpriteBatch` dùng chung.
 * `SkillSystem` sở hữu, các lớp `SkillBehavior` thêm tấm cần vẽ mỗi frame. `BoonAttacks` mượn hình phi kiếm cho Vạn Kiếm Giáng Thế.
 */
import * as THREE from 'three';
import type { SkillSprite } from '../../../data/skills';
import { paintPixels, SpriteBatch } from '../../entities/SpriteBatch';

/** Các hình tròn tự quay, radian mỗi giây. */
const WHEEL_SPIN = 16;

/** Phi kiếm trắng quay mũi sang phải, nhuộm màu theo kỹ năng bằng instance color. */
export const SWORD = [
  '...o..............',
  '..oho.oooooooooo..',
  'ooohhowwwwwwwwwwo.',
  'dddhhwggggggggggwo',
  'ooohhowwwwwwwwwwo.',
  '..oho.oooooooooo..',
  '...o..............',
];
export const SWORD_COLORS = { o: '#3b4a63', w: '#ffffff', g: '#d5e6ee', h: '#b9c7d6', d: '#8fa0b5' };

/** Bánh xe lửa có bốn lưỡi, cũng nhuộm màu bằng instance color. */
const WHEEL = [
  '....oww......',
  '...owwo......',
  '...owgooo..o.',
  '..oogggggooww',
  '.ogggooogggww',
  '.oggo...oggwo',
  'ooggo...oggoo',
  'owggo...oggo.',
  'wwgggooogggo.',
  'wwooggggooo..',
  '.o..ooogwo...',
  '......owwo...',
  '......wwo....',
];
const WHEEL_COLORS = { o: '#5a3a34', w: '#ffffff', g: '#dcd2cc' };

/** Hồn phách bay sang phải: đầu lâu nhỏ, đuôi khói kéo về sau. */
const SOUL = [
  '..........www...',
  '....g..ggwwwwww.',
  '..gg.gggwwwwwwww',
  'g..ggggwwwkkwkkw',
  '.gg.ggggwwkkwkkw',
  'g..gggggwwwwwkww',
  '..gg.gggwwwwwww.',
  '.g..g.ggwwkwkw..',
  '......g..wwww...',
];
const SOUL_COLORS = { w: '#ffffff', g: '#9fb8b4', k: '#12282a' };

interface SpriteArt {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
  /** Kích thước world khi `scale` bằng 1. */
  width: number;
  height: number;
  /** Tự quay tròn. Bỏ trống thì mũi chỉ theo hướng bay. */
  isSpinning?: boolean;
}

const ART: Readonly<Record<SkillSprite, SpriteArt>> = {
  sword: { rows: SWORD, palette: SWORD_COLORS, width: 1, height: SWORD.length / SWORD[0].length },
  // Tấm rộng 2, nên `scale` chính là bán kính.
  wheel: { rows: WHEEL, palette: WHEEL_COLORS, width: 2, height: 2, isSpinning: true },
  soul: { rows: SOUL, palette: SOUL_COLORS, width: 0.95, height: 0.95 * (SOUL.length / SOUL[0].length) },
};
const SPRITES = Object.keys(ART) as SkillSprite[];
const FORWARD = new THREE.Vector3(0, 0, 1);

/** Vẽ mọi thanh kiếm và bánh xe của kỹ năng thường, mỗi loại hình một batch dùng chung cho các kỹ năng. */
export class SkillSprites {
  readonly object = new THREE.Group();
  private readonly batches: Readonly<Record<SkillSprite, SpriteBatch>>;
  private clock = 0;
  private readonly camera = new THREE.Quaternion();
  private readonly inverseCamera = new THREE.Quaternion();
  private readonly spin = new THREE.Quaternion();
  private readonly roll = new THREE.Quaternion();
  private readonly rotation = new THREE.Quaternion();
  private readonly direction = new THREE.Vector3();

  /** @param capacity số tấm nhiều nhất cùng lúc của mỗi loại hình */
  constructor(capacity: Readonly<Record<SkillSprite, number>>) {
    this.object.name = 'autoSkills';
    this.batches = Object.fromEntries(SPRITES.map((id) => {
      const { rows, palette, width, height } = ART[id];
      const batch = new SpriteBatch(`skill-${id}`, paintPixels(rows, palette), width, height, Math.max(1, capacity[id]));
      this.object.add(batch.mesh);
      return [id, batch];
    })) as Record<SkillSprite, SpriteBatch>;
  }

  begin(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.camera.copy(camera.quaternion);
    this.inverseCamera.copy(this.camera).invert();
    this.roll.setFromAxisAngle(FORWARD, -this.clock * WHEEL_SPIN);
    this.spin.copy(this.camera).multiply(this.roll);
    for (const id of SPRITES) this.batches[id].begin();
  }

  /** Tấm phẳng luôn quay về camera, chỉ xoay trong mặt phẳng màn hình để mũi chỉ đúng hướng bay. */
  add(sprite: SkillSprite, position: THREE.Vector3, directionX: number, directionZ: number, scale: number, color: number): void {
    if (ART[sprite].isSpinning) {
      this.batches[sprite].add(position, this.spin, scale, color);
      return;
    }
    this.direction.set(directionX, 0, directionZ).applyQuaternion(this.inverseCamera);
    this.roll.setFromAxisAngle(FORWARD, Math.atan2(this.direction.y, this.direction.x));
    this.rotation.copy(this.camera).multiply(this.roll);
    this.batches[sprite].add(position, this.rotation, scale, color);
  }

  end(): void {
    for (const id of SPRITES) this.batches[id].end();
  }
}

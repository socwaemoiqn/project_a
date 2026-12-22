import * as THREE from 'three';
import type { PresetId } from '../../data/characterConfig';
import { configurePixelTexture, type AssetRegistry, type PartAsset } from '../core/AssetRegistry';

/** Kích thước world của một pixel hình vẽ. Nhân vật cao khoảng 54 px, tức 1.9 đơn vị. */
export const PIXEL = 0.035;

export const PART_IDS = ['cape', 'legLeft', 'legRight', 'body', 'head', 'shieldArm', 'sleeve', 'weaponArm'] as const;
export type PartId = (typeof PART_IDS)[number];

/** Độ sâu từng lớp trong rig. Số lớn hơn thì gần camera hơn. */
export const PART_Z: Readonly<Record<PartId, number>> = {
  cape: -0.04,
  legLeft: -0.02,
  legRight: -0.01,
  body: 0,
  head: 0.02,
  /** Lớp phụ: nối vai với tay cầm vũ khí. Nằm sau khiên để tư thế BLOCK dễ nhận ra. */
  sleeve: 0.025,
  shieldArm: 0.03,
  weaponArm: 0.05,
};

export const partKey = (preset: PresetId, part: PartId): string => `${preset}/${part}`;

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

interface PartArt {
  w: number;
  h: number;
  /** Pivot tính bằng pixel từ góc trên bên trái. */
  pivot: readonly [x: number, y: number];
  /** Hình vẽ quay mặt sang phải (+x). Chừa viền trống 1 px cho nét viền tự động. */
  draw: (rect: Rect) => void;
}

const OUTLINE = [22, 22, 38] as const;

const STEEL = '#9fb0c8';
const STEEL_LIGHT = '#dbe4f0';
const STEEL_DARK = '#62728f';
const NAVY = '#2c3a66';
const RED = '#cc3f36';
const RED_DARK = '#8f2734';
const GOLD = '#edbb4e';
const LEATHER = '#6e4630';

const ROBE = '#6547b5';
const ROBE_LIGHT = '#8a6ce0';
const ROBE_DARK = '#432f82';
const TEAL = '#35a9b8';
const TEAL_DARK = '#1f6d80';
const SKIN = '#f3c89d';
const HAIR = '#eef0fa';
const WOOD = '#94633b';
const CRYSTAL = '#74e6ff';

function cape(main: string, dark: string, trim: string): PartArt {
  return {
    w: 26,
    h: 27,
    pivot: [15, 2],
    draw: (rect) => {
      for (let y = 1; y < 25; y++) {
        const spread = Math.floor(y / 4);
        rect(9 - spread, y, 12 + spread, 1, main);
      }
      rect(6, 10, 2, 15, dark);
      rect(12, 6, 2, 19, dark);
      rect(18, 12, 2, 13, dark);
      rect(3, 24, 18, 1, trim);
      rect(9, 1, 12, 2, trim);
    },
  };
}

function leg(cloth: string, clothDark: string, boot: string, bootLight: string): PartArt {
  return {
    w: 12,
    h: 18,
    pivot: [5, 2],
    draw: (rect) => {
      rect(2, 1, 6, 10, cloth);
      rect(2, 1, 2, 10, clothDark);
      rect(2, 10, 6, 6, boot);
      rect(2, 13, 9, 3, boot);
      rect(2, 10, 6, 1, bootLight);
    },
  };
}

function sleeve(main: string, dark: string): PartArt {
  return {
    w: 9,
    h: 15,
    pivot: [4, 2],
    draw: (rect) => {
      rect(2, 1, 5, 12, main);
      rect(2, 1, 2, 12, dark);
    },
  };
}

const KNIGHT: Record<PartId, PartArt> = {
  cape: cape(RED, RED_DARK, GOLD),
  legLeft: leg(STEEL_DARK, '#46536e', '#46536e', STEEL),
  legRight: leg(STEEL, STEEL_DARK, STEEL_DARK, STEEL_LIGHT),
  body: {
    w: 24,
    h: 23,
    pivot: [12, 21],
    draw: (rect) => {
      rect(4, 2, 16, 19, STEEL);
      rect(4, 2, 4, 19, STEEL_DARK);
      rect(10, 4, 9, 14, NAVY); // áo choàng ngực, lệch về phía trước
      rect(13, 7, 3, 7, GOLD);
      rect(11, 9, 7, 3, GOLD);
      rect(4, 16, 16, 2, LEATHER);
      rect(14, 16, 3, 2, GOLD);
      rect(2, 2, 6, 6, STEEL_LIGHT);
      rect(2, 6, 6, 2, STEEL_DARK);
      rect(17, 2, 5, 5, STEEL_LIGHT);
    },
  },
  head: {
    w: 30,
    h: 29,
    pivot: [15, 26],
    draw: (rect) => {
      rect(9, 5, 15, 2, STEEL_LIGHT);
      rect(7, 7, 19, 18, STEEL);
      rect(7, 7, 4, 18, STEEL_DARK);
      rect(12, 7, 9, 2, STEEL_LIGHT);
      rect(14, 11, 13, 7, '#141729'); // khe mũ giáp ở phía trước
      rect(17, 12, 3, 4, '#ffe88a');
      rect(23, 12, 3, 4, '#ffe88a');
      rect(26, 8, 1, 3, GOLD);
      rect(13, 10, 14, 1, GOLD);
      rect(15, 20, 1, 3, STEEL_DARK);
      rect(18, 20, 1, 3, STEEL_DARK);
      rect(21, 20, 1, 3, STEEL_DARK);
      rect(8, 2, 13, 3, RED); // chùm lông mũ hất ra sau
      rect(3, 3, 7, 5, RED);
      rect(1, 6, 5, 8, RED);
      rect(3, 7, 2, 6, RED_DARK);
    },
  },
  shieldArm: {
    w: 20,
    h: 25,
    pivot: [10, 12],
    draw: (rect) => {
      const kite = (inset: number, color: string): void => {
        for (let y = 1 + inset; y < 23 - inset; y++) {
          const taper = y > 12 ? Math.floor((y - 12) * 0.7) : 0;
          const width = 16 - inset * 2 - taper * 2;
          if (width > 0) rect(2 + inset + taper, y, width, 1, color);
        }
      };
      kite(0, GOLD);
      kite(2, NAVY);
      rect(9, 4, 2, 13, STEEL_LIGHT);
      rect(5, 8, 10, 2, STEEL_LIGHT);
    },
  },
  sleeve: sleeve(STEEL, STEEL_DARK),
  weaponArm: {
    w: 15,
    h: 46,
    pivot: [7, 36],
    draw: (rect) => {
      rect(6, 2, 3, 2, STEEL_LIGHT);
      rect(5, 4, 5, 27, STEEL_LIGHT);
      rect(5, 4, 2, 27, STEEL);
      rect(7, 6, 1, 23, '#ffffff');
      rect(2, 31, 11, 3, GOLD);
      rect(6, 34, 3, 8, LEATHER);
      rect(4, 34, 7, 5, STEEL_DARK);
      rect(5, 34, 5, 2, STEEL_LIGHT);
      rect(5, 42, 5, 2, GOLD);
    },
  },
};

const MAGE: Record<PartId, PartArt> = {
  cape: cape(TEAL, TEAL_DARK, GOLD),
  legLeft: leg(ROBE_DARK, '#2f215f', '#4b3226', LEATHER),
  legRight: leg(ROBE_DARK, '#38276e', LEATHER, WOOD),
  body: {
    w: 26,
    h: 29,
    pivot: [13, 21],
    draw: (rect) => {
      for (let y = 2; y < 27; y++) {
        const spread = Math.floor(y / 7);
        rect(6 - spread, y, 14 + spread * 2, 1, ROBE);
        rect(6 - spread, y, 4, 1, ROBE_DARK);
      }
      rect(14, 4, 4, 22, ROBE_LIGHT);
      rect(15, 4, 1, 22, GOLD);
      rect(5, 15, 16, 2, GOLD);
      rect(3, 26, 20, 1, GOLD);
      rect(4, 2, 6, 5, ROBE_LIGHT);
      rect(17, 2, 5, 5, ROBE_LIGHT);
    },
  },
  head: {
    w: 34,
    h: 37,
    pivot: [16, 34],
    draw: (rect) => {
      rect(8, 19, 17, 13, SKIN);
      rect(6, 19, 6, 14, HAIR);
      rect(14, 28, 12, 5, HAIR); // râu ở phía trước
      rect(25, 24, 2, 3, SKIN);
      rect(17, 21, 3, 5, '#1c1c33');
      rect(23, 21, 2, 5, '#1c1c33');
      rect(18, 21, 1, 2, '#ffffff');
      rect(2, 17, 30, 3, ROBE_DARK); // vành mũ
      rect(2, 17, 30, 1, ROBE_LIGHT);
      rect(8, 11, 17, 6, ROBE);
      rect(8, 14, 17, 3, GOLD);
      rect(8, 7, 13, 4, ROBE);
      rect(6, 4, 11, 3, ROBE);
      rect(3, 3, 8, 3, ROBE_LIGHT); // chóp mũ cong ra sau
      rect(1, 5, 4, 3, ROBE_LIGHT);
      rect(8, 7, 3, 7, ROBE_DARK);
    },
  },
  shieldArm: {
    w: 19,
    h: 22,
    pivot: [9, 11],
    draw: (rect) => {
      rect(2, 1, 15, 19, '#8a3146');
      rect(2, 1, 3, 19, '#5c1f31');
      rect(6, 18, 11, 2, HAIR);
      rect(15, 2, 2, 17, HAIR);
      rect(8, 5, 5, 8, GOLD);
      rect(9, 6, 3, 6, CRYSTAL);
      rect(5, 1, 2, 2, GOLD);
      rect(13, 1, 2, 2, GOLD);
    },
  },
  sleeve: sleeve(ROBE_LIGHT, ROBE),
  weaponArm: {
    w: 17,
    h: 58,
    pivot: [8, 37],
    draw: (rect) => {
      rect(7, 13, 3, 43, WOOD);
      rect(7, 13, 1, 43, LEATHER);
      rect(3, 5, 2, 9, GOLD);
      rect(12, 5, 2, 9, GOLD);
      rect(4, 13, 9, 2, GOLD);
      rect(6, 3, 5, 9, CRYSTAL);
      rect(7, 2, 3, 11, CRYSTAL);
      rect(7, 4, 2, 4, '#ffffff');
      rect(5, 35, 7, 5, SKIN);
      rect(5, 38, 7, 3, ROBE_LIGHT);
    },
  },
};

const ART: Readonly<Record<PresetId, Record<PartId, PartArt>>> = { knight: KNIGHT, mage: MAGE };

/** Các part của hình nộm: đế gỗ đứng yên, thân rơm lắc được, tay cầm chuỳ. */
export const DUMMY_PART_IDS = ['post', 'trunk', 'arm'] as const;
export type DummyPartId = (typeof DUMMY_PART_IDS)[number];
export const dummyPartKey = (part: DummyPartId): string => `dummy/${part}`;

const STRAW = '#d9ab58';
const STRAW_DARK = '#ab7b38';
const STRAW_LIGHT = '#f0cf86';

const DUMMY_ART: Readonly<Record<DummyPartId, PartArt>> = {
  post: {
    w: 26,
    h: 14,
    pivot: [13, 13],
    draw: (rect) => {
      rect(11, 1, 4, 10, WOOD);
      rect(11, 1, 1, 10, LEATHER);
      rect(3, 9, 20, 4, WOOD);
      rect(3, 12, 20, 1, LEATHER);
    },
  },
  trunk: {
    w: 36,
    h: 46,
    pivot: [18, 45],
    draw: (rect) => {
      rect(2, 19, 32, 4, WOOD); // xà ngang làm vai
      rect(2, 22, 32, 1, LEATHER);
      rect(9, 17, 18, 26, STRAW);
      rect(9, 17, 4, 26, STRAW_DARK);
      rect(11, 43, 3, 2, STRAW_LIGHT);
      rect(18, 43, 4, 2, STRAW_LIGHT);
      rect(9, 34, 18, 2, LEATHER);
      rect(14, 22, 11, 11, HAIR); // bia ngắm trên ngực
      rect(16, 24, 7, 7, RED);
      rect(18, 26, 3, 3, HAIR);
      rect(10, 2, 17, 15, STRAW_LIGHT); // đầu bao tải
      rect(10, 2, 4, 15, STRAW);
      rect(10, 15, 17, 2, LEATHER);
      rect(17, 7, 3, 3, '#1c1c33');
      rect(23, 7, 3, 3, '#1c1c33');
      rect(17, 12, 9, 1, '#1c1c33');
    },
  },
  arm: {
    w: 16,
    h: 32,
    pivot: [8, 28],
    draw: (rect) => {
      rect(7, 10, 3, 21, WOOD);
      rect(7, 10, 1, 21, LEATHER);
      rect(3, 3, 11, 9, STEEL_DARK);
      rect(4, 3, 9, 3, STEEL);
      rect(7, 1, 3, 2, STEEL_LIGHT);
      rect(1, 6, 2, 3, STEEL_LIGHT);
      rect(14, 6, 1, 3, STEEL_LIGHT);
    },
  },
};

/** Bao mọi pixel đặc bằng nét viền tối để các part vẫn dễ phân biệt khi chồng lên nhau. */
function addOutline(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const image = ctx.getImageData(0, 0, w, h);
  const source = image.data.slice();
  const isOpaque = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < w && y < h && source[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(x, y)) continue;
      if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
        image.data.set([...OUTLINE, 255], (y * w + x) * 4);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

function paint(art: PartArt): PartAsset {
  const canvas = document.createElement('canvas');
  canvas.width = art.w;
  canvas.height = art.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas is not available');
  art.draw((x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  });
  addOutline(ctx, art.w, art.h);
  return {
    texture: configurePixelTexture(new THREE.CanvasTexture(canvas)),
    width: art.w * PIXEL,
    height: art.h * PIXEL,
    pivotX: art.pivot[0] / art.w,
    pivotY: 1 - art.pivot[1] / art.h,
    columns: 1,
    rows: 1,
  };
}

/** Vẽ mọi part procedural của mọi preset và của hình nộm, rồi đưa vào registry. */
export function registerProceduralParts(assets: AssetRegistry): void {
  for (const preset of Object.keys(ART) as PresetId[]) {
    for (const part of PART_IDS) assets.register(partKey(preset, part), paint(ART[preset][part]));
  }
  for (const part of DUMMY_PART_IDS) assets.register(dummyPartKey(part), paint(DUMMY_ART[part]));
}

export type PartMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial> & {
  customDepthMaterial: THREE.MeshDepthMaterial;
};

/**
 * Tạo mesh cho một part. Dùng alpha test và không trong suốt nên thứ tự độ sâu luôn chính xác.
 * Depth material riêng dùng cùng map, nên bóng đổ theo đúng nét hình vẽ chứ không phải ô chữ nhật.
 */
export function createPartMesh(part: string): PartMesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, transparent: false }),
  ) as PartMesh;
  mesh.name = part;
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  return mesh;
}

/** Gắn asset vào mesh của part, dời geometry để pivot nằm đúng gốc toạ độ. */
export function applyPartAsset(mesh: PartMesh, asset: PartAsset, texture: THREE.Texture): void {
  mesh.geometry.dispose();
  mesh.geometry = new THREE.PlaneGeometry(asset.width, asset.height).translate(
    (0.5 - asset.pivotX) * asset.width,
    (0.5 - asset.pivotY) * asset.height,
    0,
  );
  const needsCompile = !mesh.material.map;
  mesh.material.map = texture;
  mesh.customDepthMaterial.map = texture;
  if (needsCompile) {
    mesh.material.needsUpdate = true;
    mesh.customDepthMaterial.needsUpdate = true;
  }
}

/**
 * @file Vẽ pixel art từng bộ phận của nhân vật và hình nộm bằng code, rồi tạo mesh, material, depth material và bóng khi bị quái che.
 * Đưa hình vào `AssetRegistry`. Dùng bởi các rig và `TrainingDummy`; `EnemyRenderer` và enemyArt.ts dùng lại vài hàm và hằng số.
 */
import * as THREE from 'three';
import type { PresetId } from '../../data/characterConfig';
import { configurePixelTexture, type AssetRegistry, type PartAsset } from '../core/AssetRegistry';
import { TRIGRAMS } from '../core/bagua';

/** Kích thước world của một pixel hình vẽ. Nhân vật cao khoảng 63 px tính cả búi tóc, tức 2.2 đơn vị. */
export const PIXEL = 0.035;

export const PART_IDS = [
  'cape', 'legLeft', 'legRight', 'body', 'head', 'headband', 'shieldArm', 'sleeve', 'weaponArm',
] as const;
export type PartId = (typeof PART_IDS)[number];

/** Độ sâu từng lớp trong rig. Số lớn hơn thì gần camera hơn. */
export const PART_Z: Readonly<Record<PartId, number>> = {
  cape: -0.04,
  legLeft: -0.02,
  legRight: -0.01,
  body: 0,
  head: 0.02,
  /** Lớp phụ: hai dải buộc tóc, gắn vào đầu và bay theo chuyển động. */
  headband: 0.0225,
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

const OUTLINE = [22, 26, 40] as const;

const SKIN = '#f7d3ae';
const SKIN_SHADE = '#dba883';
const INK = '#1c1c33';
const WHITE = '#ffffff';
const GOLD = '#edbb4e';
const GOLD_LIGHT = '#ffe59a';
const GOLD_DARK = '#a8742a';
const JADE = '#3fbf8a';
const JADE_LIGHT = '#a5f2cf';

/** Bảng màu y phục của một tu sĩ. */
interface RobePalette {
  main: string;
  dark: string;
  light: string;
  /** Viền cổ áo và gấu áo. */
  trim: string;
  belt: string;
  beltLight: string;
  capeMain: string;
  capeDark: string;
  ribbon: string;
  ribbonDark: string;
  hair: string;
  hairLight: string;
  /** Vòng quan giữ búi tóc. */
  crown: string;
  boot: string;
}

/** Kiếm Tu: bạch ngọc và thanh lam. */
const JADE_ROBE: RobePalette = {
  main: '#e6f5ef',
  dark: '#a9d0cc',
  light: WHITE,
  trim: '#2fb6c4',
  belt: '#1d8499',
  beltLight: '#63dbe3',
  capeMain: '#b5e4e2',
  capeDark: '#7cbcc2',
  ribbon: '#4fd3de',
  ribbonDark: '#2792a6',
  hair: '#262a45',
  hairLight: '#4d5683',
  crown: '#d7e6ee',
  boot: '#2b5566',
};

/** Pháp Tu: tử sắc và hoàng kim. */
const VIOLET_ROBE: RobePalette = {
  main: '#6f45bd',
  dark: '#472a86',
  light: '#9a70e2',
  trim: GOLD,
  belt: '#c4902f',
  beltLight: GOLD_LIGHT,
  capeMain: '#54329a',
  capeDark: '#39206f',
  ribbon: '#f0c65a',
  ribbonDark: '#b98630',
  hair: '#dcd8f2',
  hairLight: WHITE,
  crown: GOLD,
  boot: '#3a2360',
};

/** Phàm Nhân: áo vải thô nâu xám, đai gai. */
const HEMP_ROBE: RobePalette = {
  main: '#8d7b69',
  dark: '#66584b',
  light: '#a99784',
  trim: '#56606f',
  belt: '#a8957b',
  beltLight: '#cbb999',
  capeMain: '#75675a',
  capeDark: '#574c43',
  ribbon: '#d3c6ae',
  ribbonDark: '#a39579',
  hair: '#2b2724',
  hairLight: '#4c443e',
  crown: '#a39579',
  boot: '#8a6a4b',
};

/** Tay áo choàng sau lưng, kèm hai dải lụa dài bay phía sau. */
function silkCape(c: RobePalette): PartArt {
  return {
    w: 30,
    h: 29,
    pivot: [18, 2],
    draw: (rect) => {
      for (let y = 1; y < 22; y++) {
        const spread = Math.floor(y / 4);
        rect(11 - spread, y, 12 + spread, 1, c.capeMain);
      }
      rect(9, 8, 2, 14, c.capeDark);
      rect(14, 5, 2, 17, c.capeDark);
      rect(20, 9, 2, 13, c.capeDark);
      rect(6, 21, 17, 1, c.trim);
      for (let y = 2; y < 27; y++) {
        const near = 8 - Math.floor(y / 5) + Math.round(Math.sin(y * 0.45) * 1.4);
        const far = 17 + Math.round(Math.sin(y * 0.4 + 2) * 1.6);
        rect(near, y, 3, 1, c.ribbon);
        rect(near, y, 1, 1, c.ribbonDark);
        rect(far, y, 3, 1, c.ribbon);
        rect(far, y, 1, 1, c.ribbonDark);
      }
    },
  };
}

function leg(cloth: string, clothDark: string, boot: string): PartArt {
  return {
    w: 12,
    h: 18,
    pivot: [5, 2],
    draw: (rect) => {
      rect(2, 1, 6, 9, cloth);
      rect(2, 1, 2, 9, clothDark);
      rect(2, 9, 6, 6, boot);
      rect(2, 12, 9, 3, boot);
      rect(2, 15, 9, 1, WHITE); // đế giày vải
    },
  };
}

/** Đạo bào vạt chéo, thắt đai, tà áo xoè xuống dưới eo và che nửa trên của chân. */
function robe(c: RobePalette): PartArt {
  return {
    w: 30,
    h: 31,
    pivot: [15, 21],
    draw: (rect) => {
      rect(6, 2, 18, 1, c.main);
      rect(5, 3, 20, 4, c.main);
      rect(7, 7, 16, 8, c.main);
      rect(5, 3, 3, 4, c.light);
      rect(22, 3, 3, 4, c.light);
      rect(7, 7, 4, 8, c.dark);
      for (let y = 17; y < 29; y++) {
        const spread = Math.floor((y - 16) / 3);
        rect(7 - spread, y, 16 + spread * 2, 1, c.main);
        rect(7 - spread, y, 4, 1, c.dark);
        if (y > 26) rect(7 - spread, y, 16 + spread * 2, 1, c.trim);
      }
      rect(14, 17, 5, 10, c.light);
      rect(21, 19, 1, 8, c.dark);
      rect(13, 2, 8, 3, WHITE); // áo trong
      rect(15, 5, 4, 3, WHITE);
      for (let i = 0; i < 12; i++) rect(11 + Math.floor(i * 0.55), 2 + i, 2, 1, c.trim);
      for (let i = 0; i < 7; i++) rect(20 - Math.floor(i * 0.6), 2 + i, 2, 1, c.trim);
      rect(7, 14, 16, 3, c.belt);
      rect(7, 14, 16, 1, c.beltLight);
      rect(16, 13, 4, 5, c.beltLight);
      rect(17, 18, 2, 8, c.belt);
      rect(11, 17, 1, 3, GOLD); // ngọc bội
      rect(10, 20, 3, 3, JADE);
      rect(11, 23, 1, 3, JADE_LIGHT);
    },
  };
}

/** Tóc búi cài trâm ngọc, tóc dài sau gáy và mạt ngạch. Hai dải buộc nằm ở part `headband`. */
function cultivatorHead(c: RobePalette): PartArt {
  return {
    w: 32,
    h: 41,
    pivot: [15, 36],
    draw: (rect) => {
      rect(5, 18, 8, 20, c.hair);
      rect(4, 22, 6, 13, c.hair);
      rect(6, 38, 5, 1, c.hair);
      rect(6, 24, 1, 12, c.hairLight);
      rect(8, 14, 17, 8, c.hair);
      rect(10, 12, 13, 2, c.hair);
      rect(10, 21, 15, 14, SKIN);
      rect(12, 35, 11, 1, SKIN_SHADE);
      rect(10, 21, 4, 10, c.hair); // tóc mai
      rect(11, 31, 2, 4, c.hair);
      rect(23, 21, 2, 3, c.hair);
      rect(14, 14, 7, 1, c.hairLight);
      rect(8, 18, 18, 3, c.trim);
      rect(8, 20, 18, 1, c.ribbonDark);
      rect(18, 17, 4, 4, JADE);
      rect(19, 18, 1, 1, JADE_LIGHT);
      rect(15, 23, 4, 1, c.hair);
      rect(21, 23, 3, 1, c.hair);
      rect(16, 25, 3, 5, INK);
      rect(22, 25, 2, 5, INK);
      rect(17, 25, 1, 2, WHITE);
      rect(20, 32, 3, 1, '#b5655a');
      rect(12, 5, 9, 7, c.hair);
      rect(14, 3, 6, 2, c.hair);
      rect(14, 4, 4, 1, c.hairLight);
      rect(12, 10, 9, 3, c.crown);
      rect(8, 7, 16, 2, JADE); // trâm ngọc xuyên qua búi tóc
      rect(8, 7, 16, 1, JADE_LIGHT);
      rect(23, 6, 3, 4, JADE);
      rect(24, 7, 1, 1, JADE_LIGHT);
    },
  };
}

/** Hai dải mạt ngạch buộc sau gáy. Pivot ở nút buộc. */
function headbandTails(c: RobePalette): PartArt {
  return {
    w: 17,
    h: 22,
    pivot: [14, 2],
    draw: (rect) => {
      for (let y = 1; y < 14; y++) rect(12 - Math.floor(y * 0.75), y, 3, 1, c.ribbonDark);
      for (let y = 1; y < 21; y++) {
        rect(12 - Math.floor(y * 0.35) + Math.round(Math.sin(y * 0.5) * 1.2), y, 3, 1, c.trim);
      }
      rect(12, 1, 4, 3, c.trim);
    },
  };
}

/** Tay áo rộng: hẹp ở vai, xoè ở cổ tay. */
function wideSleeve(c: RobePalette): PartArt {
  return {
    w: 15,
    h: 17,
    pivot: [7, 2],
    draw: (rect) => {
      for (let y = 1; y < 15; y++) {
        const half = 3 + Math.floor(y / 5);
        rect(7 - half, y, half * 2 + 1, 1, y > 12 ? c.trim : c.main);
        if (y <= 12) rect(7 - half, y, 2, 1, c.dark);
      }
      rect(9, 3, 1, 10, c.light);
    },
  };
}

/** Thái Cực đồ ở mức pixel: true là nửa dương. */
function isYang(x: number, y: number, radius: number): boolean {
  const half = radius / 2;
  const upper = Math.hypot(x, y + half);
  const lower = Math.hypot(x, y - half);
  if (upper < half) return upper < radius / 5;
  if (lower < half) return lower >= radius / 5;
  return x > 0;
}

const SWORD_CULTIVATOR: Record<PartId, PartArt> = {
  cape: silkCape(JADE_ROBE),
  legLeft: leg('#86aeb2', '#648c94', '#20424f'),
  legRight: leg('#b9d6d6', '#86aeb2', JADE_ROBE.boot),
  body: robe(JADE_ROBE),
  head: cultivatorHead(JADE_ROBE),
  headband: headbandTails(JADE_ROBE),
  shieldArm: {
    // Khiên Bát Quái: bát giác, vòng quẻ và Thái Cực ở tâm.
    w: 23,
    h: 23,
    pivot: [11, 11],
    draw: (rect) => {
      for (let y = -10; y <= 10; y++) {
        for (let x = -10; x <= 10; x++) {
          const edge = Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.7071);
          if (edge > 10) continue;
          let color = '#0f5566';
          if (edge > 9) color = '#8ff6ff';
          else if (edge > 8.2) color = '#2aa6b8';
          else if (Math.hypot(x, y) < 4.3) color = isYang(x, y, 4.3) ? WHITE : '#0a2c3a';
          else if (Math.hypot(x, y) < 5.2) color = '#4fd3de';
          rect(x + 11, y + 11, 1, 1, color);
        }
      }
      TRIGRAMS.forEach((trigram, i) => {
        const angle = (-i * Math.PI) / 4 - Math.PI / 2;
        // Khiên quá nhỏ cho đủ ba hào, nên mỗi quẻ chỉ vẽ hào ngoài cùng.
        for (let t = -1; t <= 1; t++) {
          if (t === 0 && !(trigram & 1)) continue;
          const x = Math.cos(angle) * 7 - Math.sin(angle) * t;
          const y = Math.sin(angle) * 7 + Math.cos(angle) * t;
          rect(Math.round(x) + 11, Math.round(y) + 11, 1, 1, '#c9fffb');
        }
      });
    },
  },
  sleeve: wideSleeve(JADE_ROBE),
  weaponArm: {
    // Linh kiếm: lưỡi mảnh, chắn tay bằng ngọc, tua kiếm ở chuôi.
    w: 17,
    h: 54,
    pivot: [8, 37],
    draw: (rect) => {
      rect(8, 1, 1, 2, WHITE);
      rect(7, 3, 3, 2, '#dffcff');
      rect(6, 5, 5, 25, '#dffcff');
      rect(6, 5, 2, 25, '#7fd6e6');
      rect(8, 4, 1, 25, WHITE);
      for (const y of [11, 17, 23]) rect(8, y, 1, 3, '#1fb4cc');
      rect(3, 30, 11, 2, JADE);
      rect(2, 28, 2, 3, JADE_LIGHT);
      rect(13, 28, 2, 3, JADE_LIGHT);
      rect(7, 29, 3, 3, GOLD);
      rect(7, 32, 3, 9, '#27505c');
      rect(5, 35, 7, 4, SKIN);
      rect(5, 38, 7, 1, SKIN_SHADE);
      rect(6, 41, 5, 2, GOLD);
      rect(8, 43, 1, 3, '#2792a6');
      rect(7, 46, 3, 7, '#4fd3de');
    },
  },
};

const SPELL_CULTIVATOR: Record<PartId, PartArt> = {
  cape: silkCape(VIOLET_ROBE),
  legLeft: leg('#3b2470', '#2c1956', '#25143f'),
  legRight: leg('#4b2f8c', '#3b2470', VIOLET_ROBE.boot),
  body: robe(VIOLET_ROBE),
  head: cultivatorHead(VIOLET_ROBE),
  headband: headbandTails(VIOLET_ROBE),
  shieldArm: {
    // Cổ kính: gương đồng mạ vàng, tua tím phía dưới.
    w: 21,
    h: 31,
    pivot: [10, 12],
    draw: (rect) => {
      rect(8, 1, 5, 3, GOLD);
      rect(9, 2, 3, 1, VIOLET_ROBE.light);
      for (let y = -9; y <= 9; y++) {
        for (let x = -9; x <= 9; x++) {
          const r = Math.hypot(x, y);
          if (r > 9.4) continue;
          let color = '#ffeeb0';
          if (r > 8.3) color = GOLD_LIGHT;
          else if (r > 6.5) color = Math.cos(Math.atan2(y, x) * 8) > 0.3 ? GOLD : GOLD_DARK;
          else if (r > 5.7) color = GOLD_DARK;
          else if (Math.abs(x + y + 2) < 2) color = WHITE;
          else if (x + y > 4) color = '#e9bd62';
          rect(x + 10, y + 12, 1, 1, color);
        }
      }
      rect(8, 21, 5, 2, GOLD);
      rect(9, 23, 3, 7, VIOLET_ROBE.light);
      rect(9, 23, 1, 7, VIOLET_ROBE.dark);
    },
  },
  sleeve: wideSleeve(VIOLET_ROBE),
  weaponArm: {
    // Phất trần: linh trượng đài sen đỡ tinh thạch, chùm lông trắng rủ về phía trước. Chùm lông
    // phải nằm sát trượng, nếu không nó chìm xuống sàn khi trượng hạ ngang ở cuối đòn.
    w: 22,
    h: 60,
    pivot: [8, 38],
    draw: (rect) => {
      for (let y = 10; y < 34; y++) {
        const x = 11 + Math.round(3 * Math.sin(Math.min(1, (y - 9) / 9) * (Math.PI / 2)));
        const width = y < 28 ? 6 : 6 - Math.floor((y - 26) / 2);
        rect(x, y, width, 1, '#f6f2ff');
        rect(x + 1, y, 1, 1, '#bfb2e2');
        if (width > 4) rect(x + 4, y, 1, 1, '#d5cbf0');
      }
      rect(7, 11, 3, 47, '#7a4a35');
      rect(7, 11, 1, 47, '#4f2d28');
      for (const y of [22, 30, 48, 56]) rect(6, y, 5, 2, GOLD);
      rect(6, 3, 5, 7, '#c48bff');
      rect(7, 1, 3, 10, '#c48bff');
      rect(7, 3, 2, 4, WHITE);
      rect(3, 7, 2, 4, GOLD_LIGHT); // đài sen
      rect(12, 7, 2, 4, GOLD_LIGHT);
      rect(4, 9, 9, 3, GOLD);
      rect(6, 12, 5, 1, GOLD_DARK);
      rect(5, 36, 7, 4, SKIN);
      rect(5, 39, 7, 1, SKIN_SHADE);
    },
  },
};

/** Hình dự phòng của Phàm Nhân, chỉ hiện khi sprite sheet chưa tải xong hoặc bị thiếu. */
const PHAM_NHAN: Record<PartId, PartArt> = {
  cape: silkCape(HEMP_ROBE),
  legLeft: leg('#4a5160', '#383e4b', '#6b5038'),
  legRight: leg('#5d6576', '#4a5160', HEMP_ROBE.boot),
  body: robe(HEMP_ROBE),
  head: cultivatorHead(HEMP_ROBE),
  headband: headbandTails(HEMP_ROBE),
  shieldArm: {
    // Khiên gỗ tròn viền sắt.
    w: 21,
    h: 21,
    pivot: [10, 10],
    draw: (rect) => {
      for (let y = -9; y <= 9; y++) {
        for (let x = -9; x <= 9; x++) {
          const r = Math.hypot(x, y);
          if (r > 9.4) continue;
          let color = x % 4 === 0 ? '#6b4a2f' : '#94683f';
          if (r > 7.8) color = '#8c95a3';
          else if (r < 2.6) color = '#c3cad4';
          rect(x + 10, y + 10, 1, 1, color);
        }
      }
    },
  },
  sleeve: wideSleeve(HEMP_ROBE),
  weaponArm: {
    // Kiếm sắt thường.
    w: 17,
    h: 48,
    pivot: [8, 37],
    draw: (rect) => {
      rect(7, 2, 3, 3, '#d6dce4');
      rect(6, 5, 5, 25, '#d6dce4');
      rect(6, 5, 2, 25, '#8f99a8');
      rect(3, 30, 11, 2, '#6d7684');
      rect(7, 32, 3, 11, '#5a3f2a');
      rect(5, 35, 7, 4, SKIN);
      rect(5, 38, 7, 1, SKIN_SHADE);
      rect(6, 43, 5, 3, '#6d7684');
    },
  },
};

const ART: Readonly<Record<PresetId, Record<PartId, PartArt>>> = {
  swordCultivator: SWORD_CULTIVATOR,
  spellCultivator: SPELL_CULTIVATOR,
  phamNhan: PHAM_NHAN,
  // Bạch Bào cũng chỉ cần hình dự phòng; Kiếm Tu áo trắng là gần giống nhất.
  bachBao: SWORD_CULTIVATOR,
  // Hắc Bào là skin của Phàm Nhân nên dùng chung hình dự phòng.
  hacBao: PHAM_NHAN,
};

/** Các part của hình nộm: đế gỗ đứng yên, thân rơm lắc được, tay cầm chuỳ. */
export const DUMMY_PART_IDS = ['post', 'trunk', 'arm'] as const;
export type DummyPartId = (typeof DUMMY_PART_IDS)[number];
export const dummyPartKey = (part: DummyPartId): string => `dummy/${part}`;

const WOOD = '#94633b';
const LEATHER = '#6e4630';
const STEEL = '#9fb0c8';
const STEEL_LIGHT = '#dbe4f0';
const STEEL_DARK = '#62728f';
const TARGET_RED = '#cc3f36';
const TARGET_WHITE = '#eef0fa';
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
      rect(14, 22, 11, 11, TARGET_WHITE); // bia ngắm trên ngực
      rect(16, 24, 7, 7, TARGET_RED);
      rect(18, 26, 3, 3, TARGET_WHITE);
      rect(10, 2, 17, 15, STRAW_LIGHT); // đầu bao tải
      rect(10, 2, 4, 15, STRAW);
      rect(10, 15, 17, 2, LEATHER);
      rect(17, 7, 3, 3, INK);
      rect(23, 7, 3, 3, INK);
      rect(17, 12, 9, 1, INK);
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
export function addOutline(ctx: CanvasRenderingContext2D, w: number, h: number): void {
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
    new THREE.MeshLambertMaterial({
      side: THREE.DoubleSide, alphaTest: 0.5, transparent: false,
      // Xoá dấu của quái ở những điểm ảnh mà part này nằm trước. Xem createSilhouette.
      stencilWrite: true, stencilRef: 0, stencilZPass: THREE.ReplaceStencilOp,
    }),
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

/** Giá trị stencil mà `EnemyRenderer` ghi vào các điểm ảnh đang thấy quái. */
export const ENEMY_STENCIL = 1;
/** Độ đậm của bóng nhân vật hiện xuyên qua quái, và phần giữ lại từ hình gốc. */
const SILHOUETTE = { opacity: 0.72, detail: 0.45 };

export type SilhouetteMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

/**
 * Bản vẽ thứ hai của một part, chỉ hiện ở chỗ part bị quái che: sâu hơn điểm đang thấy, và điểm đó mang dấu
 * {@link ENEMY_STENCIL}. Nhờ dấu này mà các part không tự hiện xuyên qua nhau. Mỗi điểm ảnh chỉ vẽ một lần vì
 * vẽ xong thì xoá dấu. Gắn làm con của part nên đi theo mọi chuyển động; geometry và map dùng chung với part.
 */
export function createSilhouette(part: PartMesh): SilhouetteMesh {
  const material = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, transparent: true, opacity: SILHOUETTE.opacity, alphaTest: 0.35, fog: false,
    depthWrite: false, depthFunc: THREE.GreaterDepth,
    stencilWrite: true, stencilRef: ENEMY_STENCIL, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.ZeroStencilOp,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec4 texel = texture2D(map, vMapUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, texel.rgb, ${SILHOUETTE.detail});
        diffuseColor.a *= texel.a;
      #endif`,
    );
  };
  const mesh = new THREE.Mesh(part.geometry, material);
  mesh.name = `${part.name}Silhouette`;
  part.add(mesh);
  return mesh;
}

/** Đồng bộ geometry và map với part. Gọi mỗi khi part đổi asset. */
export function syncSilhouette(silhouette: SilhouetteMesh, part: PartMesh): void {
  silhouette.geometry = part.geometry;
  silhouette.material.map = part.material.map;
  silhouette.material.needsUpdate = true;
  silhouette.visible = part.material.map !== null;
}

/** Hướng quay mặt: 1 là bên phải (hướng của hình gốc), -1 là bên trái. */
export type Facing = 1 | -1;

/**
 * Chọn một ô của lưới (theo từng hàng, từ góc trên bên trái) và soi gương nó bằng UV khi quay trái. Lật bằng
 * UV giữ mesh có scale dương, nên chiều tam giác và normal không đổi theo hướng mặt.
 * @param inset lề cắt vào mỗi cạnh ô, theo tỉ lệ của cả ảnh
 */
export function setCellUv(
  texture: THREE.Texture, columns: number, rows: number, frame: number, facing: Facing, inset = 0,
): void {
  const width = 1 / columns - inset * 2;
  // V của texture đi từ dưới lên, còn hàng đếm từ trên xuống.
  const left = (frame % columns) / columns + inset;
  const bottom = 1 - (Math.floor(frame / columns) + 1) / rows + inset;
  texture.repeat.set(width * facing, 1 / rows - inset * 2);
  // Repeat âm đọc ô từ phải sang trái, nên offset phải bắt đầu ở mép phải.
  texture.offset.set(facing === 1 ? left : left + width, bottom);
}

/** Soi gương tấm phẳng quanh pivot mà không đảo thứ tự đỉnh. Đi kèm {@link setCellUv} cùng hướng. */
export function placePartGeometry(mesh: PartMesh, asset: PartAsset, facing: Facing): void {
  const { position } = mesh.geometry.attributes;
  const center = (0.5 - asset.pivotX) * asset.width * facing;
  // PlaneGeometry 1 x 1 xếp đỉnh theo hàng: trái, phải, trái, phải.
  for (let i = 0; i < position.count; i++) position.setX(i, center + (i % 2 === 0 ? -0.5 : 0.5) * asset.width);
  position.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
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

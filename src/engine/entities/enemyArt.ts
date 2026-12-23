import * as THREE from 'three';
import type { EnemyId } from '../../data/enemies';
import { addOutline, PIXEL } from '../character/CharacterPartsFactory';
import { configurePixelTexture, type AssetRegistry } from '../core/AssetRegistry';

/** Số frame của vòng di chuyển vẽ bằng code. */
const FRAMES = 4;

export const enemyKey = (id: EnemyId): string => `enemy/${id}`;

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

interface EnemyArt {
  /** Kích thước một frame, tính bằng pixel. Trục giữa của frame là trục lật mặt. */
  w: number;
  h: number;
  /** Hàng pixel của bàn chân, tính từ trên xuống. */
  foot: number;
  /** Hình vẽ quay mặt sang phải. Chừa viền trống 1 px cho nét viền tự động. */
  draw: (rect: Rect, frame: number) => void;
}

/** Âm Hồn: u hồn tím trùm khăn, đuôi khói lượn, mắt lục. */
const AM_HON: EnemyArt = {
  w: 32,
  h: 38,
  foot: 37,
  draw: (rect, frame) => {
    const turn = (frame / FRAMES) * Math.PI * 2;
    // Thân thon dần thành đuôi khói, càng xuống dưới càng lượn và lệch về phía sau.
    for (let y = 14; y < 36; y++) {
      const t = (y - 14) / 22;
      const half = Math.round(8 * (1 - t) ** 0.7);
      if (half < 1) continue;
      const x = Math.round(17 - t * t * 7 + Math.sin(turn + y * 0.42) * 2.4 * t);
      rect(x - half, y, half * 2, 1, '#7a45c9');
      rect(x - half, y, Math.max(1, Math.round(half * 0.7)), 1, '#4d2790');
      if (half > 3) rect(x + half - 2, y, 2, 1, '#a873f0');
    }
    // Khăn trùm
    rect(12, 2, 9, 1, '#a873f0');
    rect(10, 3, 13, 2, '#8d57de');
    rect(9, 5, 15, 9, '#7a45c9');
    rect(8, 7, 3, 9, '#4d2790');
    rect(9, 14, 14, 2, '#4d2790');
    rect(13, 6, 10, 8, '#170c2e'); // khoảng tối trong khăn
    rect(14, 8, 3, 3, '#7dffcf');
    rect(20, 8, 3, 3, '#7dffcf');
    rect(15, 9, 1, 1, '#ffffff');
    rect(21, 9, 1, 1, '#ffffff');
    rect(16, 12, 5, 1, '#7dffcf');
    // Hai tay vuốt chìa ra trước, nhấp nhô so le.
    const reach = Math.round(Math.sin(turn) * 1.4);
    rect(20, 18 + reach, 7, 3, '#8d57de');
    rect(26, 17 + reach, 3, 1, '#e4d0ff');
    rect(26, 19 + reach, 4, 1, '#e4d0ff');
    rect(26, 21 + reach, 3, 1, '#e4d0ff');
    rect(17, 23 - reach, 6, 2, '#5d33a8');
    rect(22, 22 - reach, 3, 1, '#c9a5ff');
    rect(22, 24 - reach, 3, 1, '#c9a5ff');
  },
};

/** Yêu Lang: sói đen bờm dựng, mắt và vệt yêu khí đỏ. */
const YEU_LANG: EnemyArt = {
  w: 52,
  h: 34,
  foot: 33,
  draw: (rect, frame) => {
    const turn = (frame / FRAMES) * Math.PI * 2;
    const bob = Math.round(Math.sin(turn) * 1.2);
    const leg = (x: number, phase: number, color: string): void => {
      const swing = Math.round(Math.sin(turn + phase) * 4);
      const raise = Math.max(0, Math.round(Math.cos(turn + phase) * 2));
      rect(x, 20 + bob, 5, 6, color);
      rect(x + Math.round(swing / 2), 25, 4, 5 - raise, color);
      rect(x + swing, 29 - raise, 5, 3, color);
      rect(x + swing + 3, 31 - raise, 3, 1, '#d8c7b8');
    };
    leg(14, Math.PI, '#1a1622');
    leg(32, 0.6, '#1a1622');
    // Đuôi
    for (let i = 0; i < 9; i++) {
      const y = 15 + bob - Math.round(Math.sin(i * 0.35 + turn * 0.5) * 3) - Math.floor(i / 3);
      rect(11 - i, y, 2, i < 6 ? 4 : 2, i > 6 ? '#b3262b' : '#2b2436');
    }
    // Thân và ngực
    rect(10, 13 + bob, 28, 9, '#352d44');
    rect(12, 21 + bob, 22, 2, '#231d2f');
    rect(27, 11 + bob, 13, 13, '#3d3450');
    rect(10, 12 + bob, 18, 2, '#4a3f60');
    // Bờm gai
    for (let i = 0; i < 7; i++) rect(13 + i * 3, 9 + bob - (i % 2) * 2 - Math.floor(i / 3), 2, 5, i % 2 ? '#8f1f2c' : '#1f1929');
    // Yêu văn
    rect(16, 16 + bob, 5, 1, '#e8372f');
    rect(20, 17 + bob, 1, 3, '#e8372f');
    rect(24, 15 + bob, 1, 4, '#e8372f');
    leg(11, 0, '#2f283d');
    leg(30, Math.PI + 0.6, '#2f283d');
    // Đầu, mõm há
    rect(33, 5 + bob, 11, 11, '#40364f');
    rect(33, 2 + bob, 3, 5, '#2b2436');
    rect(38, 1 + bob, 3, 5, '#40364f');
    rect(43, 8 + bob, 7, 4, '#40364f');
    rect(48, 8 + bob, 2, 2, '#120e19');
    rect(41, 12 + bob, 8, 2, '#7a1420');
    rect(43, 12 + bob, 1, 2, '#f6eadb');
    rect(47, 12 + bob, 1, 2, '#f6eadb');
    rect(39, 14 + bob, 8, 2, '#2b2436');
    rect(39, 6 + bob, 4, 2, '#ff3a2c');
    rect(41, 6 + bob, 1, 1, '#ffe08a');
  },
};

/** Thạch Ma: khối đá lớn khoác giáp, khe nứt dung nham, hai nắm đấm chạm gối. */
const THACH_MA: EnemyArt = {
  w: 60,
  h: 62,
  foot: 61,
  draw: (rect, frame) => {
    const turn = (frame / FRAMES) * Math.PI * 2;
    const sway = Math.round(Math.sin(turn));
    const bob = frame % 2;
    const STONE = '#6d7480';
    const STONE_DARK = '#474d59';
    const STONE_LIGHT = '#949dab';
    const LAVA = '#ff8a2b';
    const LAVA_LIGHT = '#ffe07a';
    const fist = (x: number, y: number, base: string, light: string): void => {
      rect(x, y, 9, 15, base);
      rect(x - 2, y + 14, 13, 11, base);
      rect(x - 2, y + 14, 13, 2, light);
      rect(x + 1, y + 23, 2, 2, '#30343d');
      rect(x + 5, y + 23, 2, 2, '#30343d');
    };
    fist(6, 23 + sway, STONE_DARK, STONE);
    // Chân
    const lift = Math.max(0, sway) * 2;
    const liftOther = Math.max(0, -sway) * 2;
    rect(18, 46, 10, 12 - lift, STONE_DARK);
    rect(16, 56 - lift, 13, 4, STONE_DARK);
    rect(32, 46, 10, 12 - liftOther, STONE);
    rect(31, 56 - liftOther, 14, 4, STONE);
    // Thân
    rect(13, 18 + bob, 34, 22, STONE);
    rect(16, 40 + bob, 28, 8, STONE_DARK);
    rect(13, 18 + bob, 6, 22, STONE_DARK);
    rect(19, 18 + bob, 26, 2, STONE_LIGHT);
    // Dung nham trong khe nứt
    rect(29, 25 + bob, 9, 9, '#5a2410');
    rect(30, 26 + bob, 7, 7, LAVA);
    rect(32, 28 + bob, 3, 3, LAVA_LIGHT);
    rect(24, 29 + bob, 5, 1, LAVA);
    rect(24, 30 + bob, 1, 6, LAVA);
    rect(38, 31 + bob, 5, 1, LAVA);
    rect(42, 32 + bob, 1, 6, LAVA);
    rect(33, 34 + bob, 1, 8, LAVA);
    // Giáp vai và đai
    for (const [x, w] of [[7, 15], [38, 16]] as const) {
      rect(x, 14 + bob, w, 9, '#3d5a55');
      rect(x + 1, 13 + bob, w - 2, 2, '#6f9a8e');
      rect(x, 21 + bob, w, 2, '#c9963c');
      rect(x + Math.floor(w / 2) - 1, 9 + bob, 3, 5, STONE_LIGHT);
    }
    rect(16, 41 + bob, 28, 3, '#3d5a55');
    rect(28, 40 + bob, 6, 5, '#c9963c');
    // Đầu thấp giữa hai vai
    rect(24, 5 + bob, 17, 14, STONE);
    rect(24, 5 + bob, 4, 14, STONE_DARK);
    rect(27, 4 + bob, 13, 2, STONE_LIGHT);
    rect(28, 9 + bob, 14, 2, STONE_DARK);
    rect(30, 11 + bob, 4, 3, LAVA);
    rect(37, 11 + bob, 4, 3, LAVA);
    rect(31, 11 + bob, 2, 1, LAVA_LIGHT);
    rect(38, 11 + bob, 2, 1, LAVA_LIGHT);
    rect(31, 16 + bob, 9, 1, '#30343d');
    rect(26, 1 + bob, 3, 4, STONE_DARK);
    rect(37, 1 + bob, 3, 4, STONE_LIGHT);
    fist(45, 23 - sway, STONE, STONE_LIGHT);
  },
};

const ART: Readonly<Record<EnemyId, EnemyArt>> = { am_hon: AM_HON, yeu_lang: YEU_LANG, thach_ma: THACH_MA };

/**
 * Vẽ sprite sheet một hàng cho mỗi loại quái rồi đưa vào registry với key `enemy/<id>`. Có thể thay bằng PNG qua
 * `AssetRegistry.loadSpriteSheet`, miễn là ảnh chỉ có một hàng và quay mặt sang phải.
 */
export function registerEnemyArt(assets: AssetRegistry): void {
  for (const id of Object.keys(ART) as EnemyId[]) {
    const { w, h, foot, draw } = ART[id];
    const canvas = document.createElement('canvas');
    canvas.width = w * FRAMES;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('2D canvas is not available');
    for (let frame = 0; frame < FRAMES; frame++) {
      draw((x, y, width, height, color) => {
        // Cắt theo ô, để nét vẽ quá tay không lem sang frame bên cạnh.
        const left = Math.max(1, x);
        const right = Math.min(w - 1, x + width);
        if (right <= left || height <= 0) return;
        ctx.fillStyle = color;
        ctx.fillRect(frame * w + left, y, right - left, height);
      }, frame);
    }
    addOutline(ctx, canvas.width, h);
    assets.register(enemyKey(id), {
      texture: configurePixelTexture(new THREE.CanvasTexture(canvas)),
      width: w * PIXEL,
      height: h * PIXEL,
      pivotX: 0.5,
      pivotY: 1 - foot / h,
      columns: FRAMES,
      rows: 1,
    });
  }
}

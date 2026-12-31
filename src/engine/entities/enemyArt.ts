/**
 * @file Vẽ pixel art các frame di chuyển cho từng loại quái và boss, rồi đưa vào `AssetRegistry` với key `enemy/<id>`.
 * Tinh anh mượn hình của con gốc, trừ khi có hình riêng ở `CHAMPION_ART` hoặc enemySprites.ts.
 * `EnemyRenderer` lấy hình từ đó. Thêm quái mới trong enemies.json thì thêm hình ở đây. Con có ảnh vẽ trong enemySprites.ts thì hình ở đây là dự phòng.
 */
import * as THREE from 'three';
import { CHAMPION_IDS, CHAMPIONS, type ChampionId, type EnemyLook } from '../../data/champions';
import { ENEMY_IDS, type EnemyId } from '../../data/enemies';
import { ENEMY_SPRITES } from '../../data/enemySprites';
import { addOutline, PIXEL } from '../character/CharacterPartsFactory';
import { configurePixelTexture, type AssetRegistry } from '../core/AssetRegistry';
import type { LoadTask } from '../core/LoadTracker';

/** Số frame của vòng di chuyển vẽ bằng code. */
const FRAMES = 4;

export const enemyKey = (id: EnemyLook): string => `enemy/${id}`;

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

interface EnemyArt {
  /** Kích thước một frame, tính bằng pixel. Trục giữa của frame là trục lật mặt. */
  w: number;
  h: number;
  /** Hàng pixel của bàn chân, tính từ trên xuống. */
  foot: number;
  /** Phóng to cả hình bao nhiêu lần. Bỏ trống là 1. */
  scale?: number;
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

/** Quỷ Hỏa và Thủy Linh mượn dáng Âm Hồn, đổi bảng màu và thêm phần trên đầu. */
const recolor = (palette: Readonly<Record<string, string>>, rect: Rect): Rect => (x, y, w, h, color) => rect(x, y, w, h, palette[color] ?? color);

/** Quỷ Hỏa: u hồn lửa cam, trên đầu bốc ba ngọn lửa. */
const QUY_HOA: EnemyArt = {
  w: 32,
  h: 40,
  foot: 39,
  draw: (rect, frame) => {
    const down: Rect = (x, y, w, h, color) => rect(x, y + 2, w, h, color);
    AM_HON.draw(recolor({
      '#7a45c9': '#e0561f', '#4d2790': '#98260f', '#a873f0': '#ff9a3a', '#8d57de': '#f0702a', '#5d33a8': '#b83a12',
      '#c9a5ff': '#ffd27a', '#e4d0ff': '#ffe9a8', '#170c2e': '#2e0c06', '#7dffcf': '#fff27a',
    }, down), frame);
    for (const [x, height] of [[11, 3], [15, 5], [20, 4]] as const) {
      const flick = (frame + x) % 2;
      rect(x, 6 - height - flick, 3, height + flick, '#ff7a1a');
      rect(x + 1, 7 - height, 1, height - 2, '#ffe07a');
    }
  },
};

/** Thủy Linh: linh thể nước xanh lam, có giọt nước lượn quanh. */
const THUY_LINH: EnemyArt = {
  w: 32,
  h: 38,
  foot: 37,
  draw: (rect, frame) => {
    AM_HON.draw(recolor({
      '#7a45c9': '#2a7fc9', '#4d2790': '#144a86', '#a873f0': '#6fd0ff', '#8d57de': '#3c9ade', '#5d33a8': '#1d62a8',
      '#c9a5ff': '#b8ecff', '#e4d0ff': '#e4faff', '#170c2e': '#062038', '#7dffcf': '#ffffff',
    }, rect), frame);
    const turn = (frame / FRAMES) * Math.PI * 2;
    for (const offset of [0, Math.PI]) {
      const x = Math.round(15 + Math.cos(turn + offset) * 11);
      const y = Math.round(24 + Math.sin(turn + offset) * 4);
      rect(x, y, 3, 3, '#6fd0ff');
      rect(x + 1, y - 1, 1, 1, '#e4faff');
    }
  },
};

/** Màu của một con sói. Yêu Lang và Yêu Lang Vương dùng chung hình, khác bảng màu. */
interface WolfColors {
  /** Chân và lông ở phía khuất. */
  shade: string;
  leg: string;
  tail: string;
  tailTip: string;
  belly: string;
  body: string;
  chest: string;
  back: string;
  head: string;
  maneDark: string;
  maneLight: string;
  /** Yêu văn trên thân và tròng mắt. */
  rune: string;
  eye: string;
}

const YEU_LANG_COLORS: WolfColors = {
  shade: '#1a1622', leg: '#2f283d', tail: '#2b2436', tailTip: '#b3262b', belly: '#231d2f', body: '#352d44', chest: '#3d3450', back: '#4a3f60',
  head: '#40364f', maneDark: '#1f1929', maneLight: '#8f1f2c', rune: '#e8372f', eye: '#ff3a2c',
};

const LANG_VUONG_COLORS: WolfColors = {
  shade: '#4a4552', leg: '#8d8794', tail: '#a59fae', tailTip: '#e8e2ee', belly: '#6f6978', body: '#a8a2b2', chest: '#c4beca', back: '#dcd6e2',
  head: '#bdb7c5', maneDark: '#efeaf4', maneLight: '#c22a35', rune: '#d4212c', eye: '#ffb52e',
};

const HUYET_LANG_COLORS: WolfColors = {
  shade: '#2a0d12', leg: '#4a141b', tail: '#6b1820', tailTip: '#ff5a3c', belly: '#35101a', body: '#8a1f28', chest: '#9f2830', back: '#bb3a3a',
  head: '#a12a31', maneDark: '#1c0f16', maneLight: '#ff4a35', rune: '#1c0f16', eye: '#ffb52e',
};

/** Sói bờm dựng, có vệt yêu khí. */
function drawWolf(rect: Rect, frame: number, colors: WolfColors): void {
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
  leg(14, Math.PI, colors.shade);
  leg(32, 0.6, colors.shade);
  // Đuôi
  for (let i = 0; i < 9; i++) {
    const y = 15 + bob - Math.round(Math.sin(i * 0.35 + turn * 0.5) * 3) - Math.floor(i / 3);
    rect(11 - i, y, 2, i < 6 ? 4 : 2, i > 6 ? colors.tailTip : colors.tail);
  }
  // Thân và ngực
  rect(10, 13 + bob, 28, 9, colors.body);
  rect(12, 21 + bob, 22, 2, colors.belly);
  rect(27, 11 + bob, 13, 13, colors.chest);
  rect(10, 12 + bob, 18, 2, colors.back);
  // Bờm gai
  for (let i = 0; i < 7; i++) rect(13 + i * 3, 9 + bob - (i % 2) * 2 - Math.floor(i / 3), 2, 5, i % 2 ? colors.maneLight : colors.maneDark);
  // Yêu văn
  rect(16, 16 + bob, 5, 1, colors.rune);
  rect(20, 17 + bob, 1, 3, colors.rune);
  rect(24, 15 + bob, 1, 4, colors.rune);
  leg(11, 0, colors.leg);
  leg(30, Math.PI + 0.6, colors.leg);
  // Đầu, mõm há
  rect(33, 5 + bob, 11, 11, colors.head);
  rect(33, 2 + bob, 3, 5, colors.tail);
  rect(38, 1 + bob, 3, 5, colors.head);
  rect(43, 8 + bob, 7, 4, colors.head);
  rect(48, 8 + bob, 2, 2, '#120e19');
  rect(41, 12 + bob, 8, 2, '#7a1420');
  rect(43, 12 + bob, 1, 2, '#f6eadb');
  rect(47, 12 + bob, 1, 2, '#f6eadb');
  rect(39, 14 + bob, 8, 2, colors.tail);
  rect(39, 6 + bob, 4, 2, colors.eye);
  rect(41, 6 + bob, 1, 1, '#ffe08a');
}

/** Yêu Lang: sói đen, mắt và yêu văn đỏ. */
const YEU_LANG: EnemyArt = { w: 52, h: 34, foot: 33, draw: (rect, frame) => drawWolf(rect, frame, YEU_LANG_COLORS) };

/** Yêu Lang Vương: sói bạc khổng lồ, mắt hổ phách, bờm nhuốm máu, nanh dài và sẹo ngang mặt. */
const YEU_LANG_VUONG: EnemyArt = {
  w: 52,
  h: 34,
  foot: 33,
  scale: 2.1,
  draw: (rect, frame) => {
    drawWolf(rect, frame, LANG_VUONG_COLORS);
    const bob = Math.round(Math.sin((frame / FRAMES) * Math.PI * 2) * 1.2);
    // Bờm dày quanh cổ, sẹo và nanh.
    for (let i = 0; i < 5; i++) rect(28 + i, 5 + bob + i * 4, 3, 4, i % 2 ? '#c22a35' : '#efeaf4');
    rect(37, 4 + bob, 1, 8, '#7a1420');
    rect(44, 14 + bob, 1, 3, '#fff6e4');
    rect(47, 14 + bob, 1, 2, '#fff6e4');
  },
};

/** Độc Chu: nhện rừng, bụng tròn tím mang túi độc xanh, tám chân mảnh gấp khúc toả ra hai phía. */
const DOC_CHU: EnemyArt = {
  w: 58,
  h: 40,
  foot: 39,
  draw: (rect, frame) => {
    const turn = (frame / FRAMES) * Math.PI * 2;
    const bob = Math.round(Math.sin(turn * 2) * 0.8);
    const line = (x0: number, y0: number, x1: number, y1: number, color: string): void => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= steps; i++) rect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), 2, 2, color);
    };
    /** Chân gấp khúc: từ ngực vươn lên đầu gối rồi cắm xuống đất. */
    const leg = (hip: number, knee: number, height: number, foot: number, phase: number, color: string): void => {
      const swing = Math.round(Math.sin(turn + phase) * 2);
      const raise = Math.max(0, Math.round(Math.cos(turn + phase) * 2));
      line(hip, 24 + bob, knee + swing, height + bob, color);
      line(knee + swing, height + bob, foot + swing, 36 - raise, color);
    };
    const ball = (cx: number, cy: number, rx: number, ry: number, light: string, base: string, dark: string): void => {
      for (let y = -ry; y <= ry; y++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2)));
        rect(cx - half, cy + y + bob, half * 2, 1, y < -ry * 0.45 ? light : y < ry * 0.4 ? base : dark);
      }
    };
    // Chân phía khuất
    leg(27, 13, 12, 5, 0.8, '#2c1f3a');
    leg(29, 24, 9, 17, 2.4, '#2c1f3a');
    leg(32, 40, 9, 45, 4, '#2c1f3a');
    leg(34, 47, 13, 54, 5.6, '#2c1f3a');
    // Bụng, túi độc
    ball(18, 18, 12, 10, '#9468b8', '#6f4794', '#4a2d68');
    rect(12, 12 + bob, 5, 5, '#8fd23c');
    rect(13, 12 + bob, 3, 3, '#e6ffb0');
    rect(20, 14 + bob, 4, 4, '#8fd23c');
    rect(21, 14 + bob, 2, 2, '#e6ffb0');
    rect(14, 21 + bob, 3, 3, '#6fae2c');
    // Đầu
    ball(35, 22, 7, 6, '#9468b8', '#7d53a3', '#54367a');
    rect(36, 18 + bob, 3, 4, '#ff4a3a');
    rect(37, 18 + bob, 1, 2, '#ffe08a');
    rect(40, 20 + bob, 2, 3, '#ff4a3a');
    rect(33, 18 + bob, 2, 2, '#ff4a3a');
    // Nanh nhỏ độc
    rect(37, 27 + bob, 2, 4, '#f3e6cf');
    rect(41, 26 + bob, 2, 4, '#f3e6cf');
    rect(37, 31 + bob, 1, 2, '#a6e04a');
    // Chân phía gần
    leg(27, 9, 25, 2, 0, '#5b3c7c');
    leg(29, 21, 28, 14, 1.6, '#5b3c7c');
    leg(32, 44, 20, 40, 3.2, '#5b3c7c');
    leg(34, 50, 18, 55, 4.8, '#5b3c7c');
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

/** Cửu U Yêu Vương: ma vương sừng cong, giáp huyền thiết viền huyết, áo choàng rách và hai vuốt lớn. */
const CUU_U_YEU_VUONG: EnemyArt = {
  w: 104,
  h: 108,
  foot: 107,
  draw: (rect, frame) => {
    const turn = (frame / FRAMES) * Math.PI * 2;
    const bob = Math.round(Math.sin(turn));
    const sway = Math.round(Math.sin(turn + 0.8) * 2);
    const ARMOR = '#3a2233';
    const ARMOR_DARK = '#241523';
    const ARMOR_LIGHT = '#62384a';
    const TRIM = '#c98a3a';
    const TRIM_LIGHT = '#ffd98a';
    const BLOOD = '#d41f38';
    const BLOOD_LIGHT = '#ff6a5a';
    const SKIN = '#8c2f3f';
    const SKIN_LIGHT = '#b84a50';
    const BONE = '#e9d6bd';
    const BONE_DARK = '#a5836f';

    // Áo choàng: toả rộng dần xuống dưới và bay về phía sau, gấu rách thành từng dải.
    for (let x = 6; x < 74; x++) {
      const back = (74 - x) / 68;
      const wave = Math.sin(x * 0.28 + turn) * 2 * back;
      const top = 36 + Math.round(back ** 1.6 * 34) + bob;
      const tatter = (x * 7) % 11 < 4 ? 9 : (x * 5) % 7;
      const bottom = 103 - tatter - Math.round(back * 8 + wave);
      const fold = Math.sin(x * 0.55 + turn * 0.5);
      rect(x, top, 1, bottom - top, fold > 0.35 ? '#7c1430' : fold < -0.45 ? '#3a0a1c' : '#5a0e25');
    }

    // Tay xa: đưa vuốt ra phía trước mặt.
    const claw = (x: number, y: number, base: string): void => {
      rect(x, y, 11, 9, base);
      rect(x + 1, y, 9, 2, SKIN_LIGHT);
      for (let i = 0; i < 4; i++) {
        rect(x + 1 + i * 3, y + 8, 2, 4, base);
        rect(x + 2 + i * 3, y + 11, 2, 4, BONE);
        rect(x + 3 + i * 3, y + 14, 1, 3, BONE_DARK);
      }
    };
    rect(70, 44 + bob, 11, 12, ARMOR_DARK);
    rect(75, 54 + bob + sway, 10, 11, ARMOR_DARK);
    rect(75, 62 + bob + sway, 11, 3, TRIM);
    claw(77, 65 + bob + sway, SKIN);

    // Chân và giày giáp
    const step = Math.round(Math.sin(turn) * 3);
    for (const [x, lift, color] of [[56, Math.max(0, step), ARMOR_DARK], [36, Math.max(0, -step), ARMOR]] as const) {
      rect(x, 76, 13, 26 - lift, color);
      rect(x + 2, 86 - lift, 9, 3, TRIM);
      rect(x - 1, 100 - lift, 19, 7, color);
      rect(x + 12, 103 - lift, 7, 2, BONE);
      rect(x - 1, 100 - lift, 14, 1, ARMOR_LIGHT);
    }

    // Vạt áo giáp trước
    for (let y = 66; y < 92; y++) {
      const flare = Math.round((y - 66) * 0.32);
      rect(37 - flare, y + bob, 32 + flare * 2, 1, ARMOR_DARK);
    }
    for (let y = 68; y < 98; y++) {
      const half = y < 90 ? 7 : 7 - Math.floor((y - 90) * 0.9);
      const shift = Math.round(((y - 68) / 30) * sway);
      rect(54 - half + shift, y + bob, half * 2, 1, '#8f1530');
      rect(54 - half + shift, y + bob, 1, 1, TRIM);
      rect(53 + half + shift, y + bob, 1, 1, TRIM);
    }
    rect(52, 74 + bob, 4, 4, TRIM_LIGHT);
    rect(53, 80 + bob, 2, 6, BLOOD_LIGHT);

    // Thân giáp thon ở eo
    for (let y = 38; y < 66; y++) {
      const half = Math.round(21 - Math.max(0, y - 46) * 0.32);
      rect(53 - half, y + bob, half * 2, 1, ARMOR);
      rect(53 - half, y + bob, Math.round(half * 0.55), 1, ARMOR_DARK);
      rect(53 + half - 3, y + bob, 2, 1, ARMOR_LIGHT);
    }
    // Yêu hạch đỏ rực giữa ngực, vết nứt toả ra
    rect(51, 45 + bob, 12, 12, ARMOR_DARK);
    rect(53, 44 + bob, 8, 14, TRIM);
    rect(51, 47 + bob, 12, 8, TRIM);
    rect(53, 47 + bob, 8, 8, BLOOD);
    rect(55, 48 + bob, 4, 5, BLOOD_LIGHT);
    rect(56, 49 + bob, 2, 2, '#fff0c8');
    for (const [x, y, w, h] of [[44, 50, 7, 1], [44, 51, 1, 6], [63, 50, 6, 1], [68, 46, 1, 5], [56, 58, 1, 6]] as const) {
      rect(x, y + bob, w, h, BLOOD);
    }
    // Đai đầu quỷ
    rect(36, 63 + bob, 34, 5, TRIM);
    rect(36, 67 + bob, 34, 1, '#7a4a1e');
    rect(49, 61 + bob, 10, 9, BONE);
    rect(51, 64 + bob, 2, 3, ARMOR_DARK);
    rect(55, 64 + bob, 2, 3, ARMOR_DARK);

    // Bờm tóc trắng xoã sau lưng
    for (let i = 0; i < 9; i++) {
      const length = 26 - Math.abs(i - 4) * 3;
      const x = 34 + i * 2 - Math.round(Math.sin(turn + i * 0.6));
      rect(x, 18 + bob + (i % 3), 2, length, i % 2 ? '#cfc3cf' : '#8f8296');
    }

    // Đầu: mặt quỷ đỏ, răng nanh, mắt rực
    rect(44, 16 + bob, 21, 19, SKIN);
    rect(44, 16 + bob, 6, 19, '#5f1f30');
    rect(47, 33 + bob, 17, 4, SKIN);
    rect(50, 37 + bob, 11, 2, '#5f1f30');
    rect(51, 21 + bob, 15, 3, '#3a0f1c');
    rect(53, 24 + bob, 4, 3, '#ffef9a');
    rect(61, 24 + bob, 4, 3, '#ffef9a');
    rect(55, 24 + bob, 2, 3, '#ff5a2a');
    rect(63, 24 + bob, 2, 3, '#ff5a2a');
    rect(58, 26 + bob, 3, 4, SKIN_LIGHT);
    rect(53, 32 + bob, 12, 3, '#2a0812');
    rect(54, 31 + bob, 2, 4, BONE);
    rect(62, 31 + bob, 2, 4, BONE);
    rect(58, 32 + bob, 1, 2, BONE);
    // Mão miện vàng và ấn đỏ giữa trán
    rect(43, 13 + bob, 23, 4, TRIM);
    rect(43, 13 + bob, 23, 1, TRIM_LIGHT);
    for (const x of [46, 51, 57, 62]) rect(x, 10 + bob, 2, 4, TRIM);
    rect(56, 14 + bob, 4, 5, BLOOD);
    rect(57, 15 + bob, 2, 2, BLOOD_LIGHT);

    // Cặp sừng lớn cong vút lên, có ngấn
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const size = Math.max(1, Math.round(7 * (1 - t) + 0.6));
      const rise = Math.round(t ** 1.7 * 17);
      const color = i % 5 === 4 ? BONE_DARK : BONE;
      const reach = Math.round(Math.sin(t * Math.PI * 0.62) * 17);
      rect(43 - reach - size + 3, 15 - rise + bob, size, size, i % 5 === 4 ? '#6f5550' : BONE_DARK);
      rect(64 + reach, 15 - rise + bob, size, size, color);
    }

    // Giáp vai chồng lớp có gai
    for (const [x, base, light] of [[66, ARMOR_DARK, ARMOR], [21, ARMOR, ARMOR_LIGHT]] as const) {
      rect(x + 3, 34 + bob, 16, 3, light);
      rect(x, 37 + bob, 22, 9, base);
      rect(x - 2, 44 + bob, 26, 4, base);
      rect(x - 2, 47 + bob, 26, 2, TRIM);
      rect(x + 1, 38 + bob, 20, 1, light);
      for (let i = 0; i < 3; i++) {
        rect(x + 2 + i * 7, 30 + bob - (i === 1 ? 3 : 0), 3, i === 1 ? 8 : 6, BONE_DARK);
        rect(x + 3 + i * 7, 27 + bob - (i === 1 ? 3 : 0), 1, 4, BONE);
      }
      rect(x + 9, 40 + bob, 4, 4, BLOOD);
    }

    // Tay gần: vuốt buông bên hông, vung ngược nhịp với tay kia
    rect(22, 49 + bob, 13, 13, ARMOR);
    rect(22, 49 + bob, 4, 13, ARMOR_DARK);
    rect(19, 60 + bob - sway, 13, 12, ARMOR);
    rect(28, 60 + bob - sway, 3, 12, ARMOR_LIGHT);
    rect(18, 69 + bob - sway, 15, 3, TRIM);
    claw(19, 72 + bob - sway, SKIN);
  },
};

/** Thanh Mộc Giao Long lúc thiếu ảnh: thân rắn xanh ngọc cuộn khúc, đầu có sừng. */
const THANH_MOC_GIAO_LONG: EnemyArt = {
  w: 56,
  h: 44,
  foot: 42,
  scale: 1.5,
  draw: (rect, frame) => {
    // Thân uốn sóng từ đuôi bên trái lên cổ bên phải.
    for (let i = 0; i < 34; i++) {
      const size = 3 + Math.round((i / 33) * 7);
      const y = 34 - Math.round(i * 0.45 + Math.sin(i * 0.35 + (frame * Math.PI) / 2) * 3);
      rect(3 + i, y - size / 2, 3, size, i % 4 === 0 ? '#1d7f6c' : '#2aa58a');
      rect(3 + i, y + size / 2 - 2, 3, 2, '#d9c07a');
      if (i % 5 === 0) rect(3 + i, y - size / 2 - 3, 2, 3, '#7af0c8');
    }
    // Đầu, mõm, răng, mắt và sừng.
    rect(34, 11, 13, 11, '#2aa58a');
    rect(45, 15, 8, 6, '#35bd9d');
    rect(46, 21, 6, 2, '#f4efd8');
    rect(44, 14, 3, 2, '#fff27a');
    rect(33, 7, 3, 6, '#d9c07a');
    rect(30, 4, 3, 5, '#d9c07a');
  },
};

/** Tâm Ma lúc thiếu ảnh: bóng người áo đen, mắt tím, cầm kiếm. */
const TAM_MA: EnemyArt = {
  w: 28,
  h: 40,
  foot: 38,
  draw: (rect, frame) => {
    const step = frame % 2;
    rect(9, 30, 4, 8 - step, '#1c1430');
    rect(15, 30, 4, 7 + step, '#1c1430');
    rect(8, 17, 12, 14, '#2a1d45');
    rect(9, 7, 10, 10, '#1c1430');
    rect(15, 11, 3, 2, '#d9b8ff');
    rect(19, 22, 8, 2, '#a77bff');
  },
};

/** Màu của một người cầm kiếm trong sơn môn. */
interface DiscipleColors { robe: string; robeDark: string; trim: string; sash: string; hair: string }

/** Hình dự phòng của đệ tử ngoại môn và Triệu Khôi khi không tải được ảnh vẽ: người mặc đạo bào, búi tóc, cầm kiếm. */
function drawDisciple(rect: Rect, frame: number, { robe, robeDark, trim, sash, hair }: DiscipleColors): void {
  const turn = (frame / FRAMES) * Math.PI * 2;
  const step = Math.round(Math.sin(turn) * 3);
  const bob = Math.abs(Math.round(Math.cos(turn)));
  rect(11 - step, 36, 4, 9, '#20222c');
  rect(17 + step, 36, 4, 9, '#2c2f3c');
  rect(10 - step, 43, 6, 2, '#14151c');
  rect(17 + step, 43, 6, 2, '#14151c');
  rect(9, 17 + bob, 15, 13, robe);
  rect(8, 29 + bob, 17, 10, robe);
  rect(8, 17 + bob, 5, 22, robeDark);
  rect(16, 17 + bob, 3, 9, trim);
  rect(9, 28 + bob, 15, 3, sash);
  rect(12, 6 + bob, 10, 10, '#e8b98f');
  rect(11, 4 + bob, 12, 5, hair);
  rect(11, 8 + bob, 4, 8, hair);
  rect(14, 1 + bob, 5, 4, hair);
  rect(14, 4 + bob, 6, 1, trim);
  rect(19, 10 + bob, 2, 2, '#1c1420');
  // Tay cầm kiếm chúc xuống phía trước.
  rect(19, 20 + bob, 6, 4, robe);
  rect(24, 22 + bob, 3, 3, '#e8b98f');
  rect(26, 23 + bob, 2, 4, '#6b4a28');
  rect(28, 25 + bob, 9, 2, '#dfe8f4');
  rect(35, 27 + bob, 5, 1, '#dfe8f4');
}

const DE_TU: EnemyArt = {
  w: 42, h: 46, foot: 45,
  draw: (rect, frame) => drawDisciple(rect, frame, { robe: '#7488a8', robeDark: '#55668a', trim: '#e8ecf4', sash: '#2c3348', hair: '#1f1a22' }),
};

const TRIEU_KHOI: EnemyArt = {
  w: 42, h: 46, foot: 45, scale: 1.45,
  draw: (rect, frame) => drawDisciple(rect, frame, { robe: '#34327a', robeDark: '#23214f', trim: '#c9a552', sash: '#8c2530', hair: '#15121a' }),
};

/** Khôi lỗi gỗ: khối gỗ ghép, đai sắt, bùa vàng trên trán, hai tay chuỳ. */
const KHOI_LOI: EnemyArt = {
  w: 40, h: 42, foot: 41,
  draw: (rect, frame) => {
    const step = Math.round(Math.sin((frame / FRAMES) * Math.PI * 2) * 2);
    rect(12, 31 - Math.max(0, step), 6, 10, '#6a4526');
    rect(22, 31 - Math.max(0, -step), 6, 10, '#7d5430');
    rect(10, 16, 20, 16, '#9a6a3a');
    rect(10, 16, 6, 16, '#74502c');
    rect(10, 22, 20, 2, '#4a4a52');
    rect(10, 29, 20, 2, '#4a4a52');
    rect(13, 4, 14, 12, '#a8773f');
    rect(13, 4, 4, 12, '#7d5430');
    rect(18, 4, 5, 9, '#f0d060');
    rect(20, 6, 1, 5, '#b03020');
    rect(16, 11, 2, 2, '#ffcf40');
    rect(24, 11, 2, 2, '#ffcf40');
    rect(3, 18 + step, 7, 14, '#86592f');
    rect(30, 18 - step, 7, 14, '#9a6a3a');
    rect(2, 29 + step, 9, 6, '#5c3c20');
    rect(29, 29 - step, 9, 6, '#6a4526');
  },
};

/** Cùng dáng với `art`, pha mọi màu về phía `tint`: hình tạm của quái Chương 2 khi chưa có ảnh vẽ. */
function tinted(art: EnemyArt, tint: string, amount = 0.45): EnemyArt {
  const target = new THREE.Color(tint);
  const mix = (color: string): string => `#${new THREE.Color(color).lerp(target, amount).getHexString()}`;
  return { ...art, draw: (rect, frame) => art.draw((x, y, w, h, color) => rect(x, y, w, h, mix(color)), frame) };
}

const ART: Readonly<Record<EnemyId, EnemyArt>> = {
  am_hon: AM_HON, yeu_lang: YEU_LANG, thach_ma: THACH_MA, doc_chu: DOC_CHU, yeu_lang_vuong: YEU_LANG_VUONG, cuu_u_yeu_vuong: CUU_U_YEU_VUONG,
  thanh_moc_giao_long: THANH_MOC_GIAO_LONG,
  tam_ma: TAM_MA,
  de_tu: DE_TU,
  khoi_loi: KHOI_LOI,
  quy_hoa: QUY_HOA,
  thuy_linh: THUY_LINH,
  // Hình dự phòng khi ảnh mượn không tải được.
  no_khoi: KHOI_LOI,
  phu_de_tu: DE_TU,
  hon_no: tinted(AM_HON, '#9fd4e8', 0.6),
  tan_tu_cuop: tinted(DE_TU, '#8a6a3a'),
  gia_tuong: tinted(DE_TU, '#2a1c48'),
  phu_su: tinted(DE_TU, '#3a2050'),
  no_thu: tinted(KHOI_LOI, '#3a2a5a'),
  thiet_khoi: tinted(KHOI_LOI, '#5a6272', 0.6),
  huyet_lang: tinted(YEU_LANG, '#8a0f1c', 0.6),
  chuong_thiem: tinted(DOC_CHU, '#7a4a80', 0.6),
  vu_xa: tinted(THUY_LINH, '#e8f4ff', 0.55),
  oan_hoa: tinted(QUY_HOA, '#2f6aff', 0.65),
  cot_ma: tinted(THACH_MA, '#e8dcc0', 0.6),
  trieu_khoi: TRIEU_KHOI,
  // Boss mượn đòn (`BORROWED_BOSSES`) mượn luôn hình.
  dang_le: TRIEU_KHOI,
  thon_hon_thu: CUU_U_YEU_VUONG,
  dang_hoa_nguyen: CUU_U_YEU_VUONG,
};

/** Hình riêng của tinh anh. Không có ở đây thì dùng hình của con gốc. */
const CHAMPION_ART: Readonly<Partial<Record<ChampionId, EnemyArt>>> = {
  // Huyết Lang Vương: cùng dáng Yêu Lang, lông đỏ máu, vằn đen, mắt hổ phách.
  lang_vuong: { ...YEU_LANG, draw: (rect, frame) => drawWolf(rect, frame, HUYET_LANG_COLORS) },
};

/** Mọi bộ hình phải vẽ: từng loại quái, rồi những tinh anh có hình riêng. */
export const ENEMY_LOOKS: readonly EnemyLook[] = [
  ...ENEMY_IDS, ...CHAMPION_IDS.filter((id) => CHAMPION_ART[id] || ENEMY_SPRITES[id]),
];

/** Loại quái đứng sau một bộ hình: chính nó, hoặc con gốc của tinh anh. */
export const baseOfLook = (look: EnemyLook): EnemyId => (isChampionLook(look) ? CHAMPIONS[look].base : look);

const isChampionLook = (look: EnemyLook): look is ChampionId => look in CHAMPIONS;

const artOf = (look: EnemyLook): EnemyArt => (isChampionLook(look) ? CHAMPION_ART[look] : undefined) ?? ART[baseOfLook(look)];

/** Việc tải ảnh vẽ của những con có khai báo. Hình pixel hiện cho tới khi tải xong, và ở lại nếu không tải được. */
export const enemySpriteTasks = (assets: AssetRegistry): LoadTask[] =>
  Object.entries(ENEMY_SPRITES).map(([id, sprite]) => (attempt) => assets.loadEnemySprite(enemyKey(id as EnemyLook), sprite, attempt));

/** Vẽ sprite sheet một hàng cho mỗi bộ hình rồi đưa vào registry với key `enemy/<id>`. Hình phải quay mặt sang phải. */
export function registerEnemyArt(assets: AssetRegistry): void {
  for (const id of ENEMY_LOOKS) {
    const { w, h, foot, scale = 1, draw } = artOf(id);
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
      width: w * PIXEL * scale,
      height: h * PIXEL * scale,
      pivotX: 0.5,
      pivotY: 1 - foot / h,
      columns: FRAMES,
      rows: 1,
    });
  }
}

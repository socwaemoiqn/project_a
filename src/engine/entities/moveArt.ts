/**
 * @file Pixel art của đòn quái con: đạn riêng (giọt nước, kiếm khí, mũi tên) và đồ vẽ kèm đòn (cầu lửa, lá bùa, chuỳ gỗ, đá, mảnh gỗ, tàn lửa).
 * `EnemyBulletSystem` và `MoveEffects` dùng. Đòn chọn hình bằng trường `art` trong enemies.json. Hình có hướng thì vẽ quay sang phải.
 */
import * as THREE from 'three';

export interface PixelArt {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
  /** Kích thước world khi `scale` bằng 1. */
  width: number;
  height: number;
}

export type BulletArtId = 'water' | 'swordQi' | 'arrow' | 'soul';

const ARROW: PixelArt = {
  rows: [
    'ff...........t..',
    '.ff..........tt.',
    '..sssssssssssttt',
    '.ff..........tt.',
    'ff...........t..',
  ],
  palette: { f: '#8fbf5a', s: '#8a5a2b', t: '#e8eef2' },
  width: 4.4,
  height: 1.4,
};

/** Đạn riêng. `scale` lúc vẽ là bán kính viên đạn; `trail` là màu vệt bay và tia lửa lúc chạm. */
export const BULLET_ART: Readonly<Record<BulletArtId, PixelArt & { trail: number }>> = {
  water: {
    rows: [
      '......oooo..',
      '...ooobbbbo.',
      '.oobbbbllwbo',
      'obbbbbllwwbo',
      '.oobbbbllbbo',
      '...ooobbbbo.',
      '......oooo..',
    ],
    palette: { o: '#0b3a78', b: '#2f8fe8', l: '#7fd0ff', w: '#eafaff' },
    width: 3,
    height: 1.75,
    trail: 0x4ab8ff,
  },
  swordQi: {
    rows: [
      'ooo.....',
      '.obbo...',
      '..oblbo.',
      '...oblwo',
      '...oblwo',
      '...oblwo',
      '..oblbo.',
      '.obbo...',
      'ooo.....',
    ],
    palette: { o: '#24407a', b: '#5f8fff', l: '#b4d0ff', w: '#ffffff' },
    width: 2.4,
    height: 2.7,
    trail: 0x7fa8ff,
  },
  arrow: { ...ARROW, trail: 0xd8e6b0 },
  // Đầu lâu hồn lửa, đuôi khói tím về phía sau (mũi bay là bên phải).
  soul: {
    rows: [
      '......pppp...',
      '..p.pplllllp.',
      '....plwwwwwlp',
      '.pplllwkwwklp',
      '....plwwwwwlp',
      '..p.pplwkwklp',
      '......ppllpp.',
    ],
    palette: { p: '#5a1fa0', l: '#a866f5', w: '#f1e2ff', k: '#2a0d52' },
    width: 2.8,
    height: 1.5,
    trail: 0xa45cff,
  },
};

export type MoveSpriteId = 'fire' | 'talisman' | 'mace' | 'nocked' | 'rock' | 'splinter' | 'ember' | 'claw' | 'venom' | 'soul';

/** Đồ vẽ kèm đòn. */
export const MOVE_SPRITES: Readonly<Record<MoveSpriteId, PixelArt>> = {
  fire: {
    rows: [
      '...r....',
      '..rr.r..',
      '..ror...',
      '.roorr..',
      '.royyor.',
      'royyyyor',
      'roywwyor',
      'roywwyor',
      '.royyor.',
      '..rrrr..',
    ],
    palette: { r: '#c2300c', o: '#ff7a1a', y: '#ffc23a', w: '#fff3c4' },
    width: 1.6,
    height: 2,
  },
  talisman: {
    rows: [
      'oooooo',
      'oyyyyo',
      'oyrryo',
      'oryyro',
      'oyrryo',
      'oyrryo',
      'oryyro',
      'oyrryo',
      'oyyyyo',
      'oooooo',
    ],
    palette: { o: '#7a4a10', y: '#ffe07a', r: '#c42a1a' },
    width: 0.9,
    height: 1.5,
  },
  mace: {
    rows: [
      '..........o.o.',
      '.........oiiio',
      'sssssssssibbbi',
      'hhhhhhhhhibbbi',
      '.........oiiio',
      '..........o.o.',
    ],
    palette: { o: '#3a2a18', i: '#8a8f99', b: '#b9793a', s: '#a9713c', h: '#6e4520' },
    width: 2.4,
    height: 1,
  },
  nocked: ARROW,
  rock: {
    rows: ['..oooo..', '.ollggo.', 'olllgggo', 'ollggggo', 'oggggddo', '.oggddo.', '..oooo..'],
    palette: { o: '#2e2620', l: '#c9b79a', g: '#8f7d68', d: '#5e5044' },
    width: 1,
    height: 0.9,
  },
  splinter: {
    rows: ['oo....', 'obboo.', '.oobbo', '...ooo'],
    palette: { o: '#4a2f16', b: '#c98d4c' },
    width: 0.9,
    height: 0.6,
  },
  claw: {
    rows: ['w...w...w', '.w...w...w', '..r...r...r', '...r...r...r'],
    palette: { w: '#fff0e0', r: '#ff5a3a' },
    width: 1.5,
    height: 0.7,
  },
  venom: {
    rows: ['..oooo..', '.oggggo.', 'oggllggo', 'oglwlggo', 'ogglgggo', '.oggggo.', '..oooo..'],
    palette: { o: '#1f4a12', g: '#5fbf2a', l: '#a6e04a', w: '#eaffc0' },
    width: 1,
    height: 0.9,
  },
  soul: {
    rows: ['..pp..', '.plwp.', 'plwwlp', 'pllwlp', '.pllp.', '..pp..'],
    palette: { p: '#6a2ab0', l: '#b06bff', w: '#f0dcff' },
    width: 0.8,
    height: 0.8,
  },
  ember: {
    rows: ['.rr.', 'royr', 'ryor', '.rr.'],
    palette: { r: '#d83a0a', o: '#ff8a1f', y: '#ffe28a' },
    width: 0.7,
    height: 0.7,
  },
};

const AXIS = new THREE.Vector3(0, 0, 1);
const spin = new THREE.Quaternion();
/** Camera nhìn chéo xuống nên hướng theo chiều sâu bị nén lại chừng này trên màn hình. */
const DEPTH_SQUASH = 0.75;

/** Xoay tấm billboard cho đầu bên phải chỉ theo hướng (x, z) trên sàn. Ghi vào `out`. */
export function screenTurn(out: THREE.Quaternion, billboard: THREE.Quaternion, x: number, z: number): THREE.Quaternion {
  return out.copy(billboard).multiply(spin.setFromAxisAngle(AXIS, Math.atan2(-z * DEPTH_SQUASH, x)));
}

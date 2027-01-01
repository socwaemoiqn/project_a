/**
 * @file Cảnh sống của Phường thị: bồ câu, vịt, hạc, cá nhảy, thuyền bập bềnh, dây đèn lồng, cờ phướn, hơi nước và tu sĩ ngự kiếm.
 * Chỉ để ngắm, không chặn đường và không ảnh hưởng trận đánh. `MarketLife` (engine) vẽ theo các số ở đây.
 * Người đi dạo và người bán hàng (`WALKERS`, `VENDORS`) do `MarketPeople` vẽ.
 * Mèo và chó đi trên sân nằm ở `critters` của phuong_thi trong arenas.ts; đồ đứng yên dựng trong scripts/blender/phuong_thi.py.
 */

/** Đàn bồ câu mổ thóc: người lại gần hơn `shy` thì bay vút lên, vắng `away` giây mới đáp lại. */
export const PIGEONS = {
  flocks: [{ x: -3.5, z: 9.5, count: 6 }, { x: 5, z: -5.5, count: 5 }],
  spread: 1.5, shy: 2.6, calm: 5, away: [4, 7], walk: 0.5, flight: 6.5, height: 7,
} as const;

/** Vịt bơi vòng trên sông phía tây: tâm vòng, bán kính, số con, và vận tốc góc (radian mỗi giây). */
export const DUCKS = [
  { x: -21.5, z: -2.5, radius: 2.2, count: 4, speed: 0.22 },
  { x: -21, z: 11.5, radius: 1.6, count: 3, speed: -0.28 },
] as const;

/** Hạc đứng: trên đầu bến gỗ và trên kè đá. `y` là độ cao chỗ đứng. */
export const CRANES = [
  { x: -23.4, y: 0.26, z: 3.2, yaw: 0.4 },
  { x: -24.3, y: 0.26, z: 4.8, yaw: 2.6 },
  { x: -17.25, y: 1.13, z: 9, yaw: 2.9 },
] as const;

/** Cá nhảy khỏi mặt sông: vùng xuất hiện, nhịp chờ (giây), thời gian một cú nhảy và độ cao. */
export const FISH = { x: [-24, -18.6], z: [-9, 1.5], wait: [1.5, 4.5], leap: 0.9, height: 1.1, reach: 1.1 } as const;

/** Thuyền mui neo ở bến, nhấp nhô và lắc nhẹ. */
export const BOATS = [{ x: -21.5, z: 6.6, phase: 0 }, { x: -25.5, z: -7, phase: 2.1 }] as const;

/** Dây đèn lồng: mỗi dây nối hai đầu cột cao `height`, võng xuống `sag`, treo `count` đèn. Cột đứng ở pillars của phuong_thi. */
export const LANTERN_STRINGS = {
  height: 3.6, sag: 0.55, count: 5, sway: 0.09, color: 0xe8482c, glow: 0xffa050,
  spans: [
    [[-12.5, -13], [-4.2, -13]],
    [[4.2, -13], [12.5, -13]],
    [[-15.9, -11], [-15.9, -3]],
  ],
} as const;

/** Cờ phướn treo cột: chỗ đứng, chữ trên cờ và màu vải. */
export const BANNERS = [
  { x: -4.2, z: -13, text: '坊市', color: '#8f3a2a' },
  { x: 4.2, z: -13, text: '丹藥', color: '#2f5a52' },
  { x: -11, z: 8, text: '靈茶', color: '#3d5c34' },
  { x: 13.6, z: 1.6, text: '包子', color: '#8a5a22' },
] as const;

/** Hơi nóng bốc lên từ ấm trà và lồng bánh. Chỗ đặt trùng quán trà và lò bánh trong phuong_thi.py. */
export const STEAM = {
  spots: [[-8.8, 0.95, 9.4], [-6.3, 0.95, 10.4], [12.4, 1.55, 3.6]],
  puffs: 7, rise: 1.3, seconds: 2.6, size: [0.22, 0.75], strength: 0.4,
} as const;

/** Thỉnh thoảng một tu sĩ ngự kiếm bay ngang chợ, phía trên người chơi. */
export const SWORD_FLIGHT = { first: 6, wait: [16, 28], speed: 11, span: 22, height: 4.6, behind: 3.5, trail: 0x8fe8ff } as const;

/**
 * Người đi dạo: ảnh `public/assets/npcs/<mã>.webp` gồm `frames` khung bước (vẽ quay phải, đi sang trái thì lật).
 * `route` là vòng khép kín các điểm (x, z) tránh nhà, cột và người của chợ; `stride` là quãng đường mỗi khung.
 * Gặp người chơi chắn trước mặt trong `PEOPLE.yield` thì đứng lại chờ.
 */
export const WALKERS = [
  { id: 'tu_si_nam', frames: 4, height: 1.95, speed: 1.1, stride: 0.3, start: 0, route: [[-4.5, -7], [4.5, -7], [4.5, 7.4], [-4.5, 7.4]] },
  { id: 'tu_si_nu', frames: 4, height: 1.85, speed: 0.75, stride: 0.22, start: 0, route: [[-10, -8.6], [-3.2, -8], [-3.4, -5], [-10, -4.4]] },
  { id: 'phu_khuan', frames: 4, height: 1.75, speed: 0.95, stride: 0.26, start: 2, route: [[6.8, -6.5], [11, -4], [9.4, 1.5], [9.2, 6.4], [6.5, 6.8], [4.8, 2], [4.9, -4.8]] },
  { id: 'tre_con', frames: 4, height: 1.35, speed: 2, stride: 0.34, start: 1, route: [[-11, 5.4], [-3, 6], [-2.5, 13], [-4.4, 8]] },
] as const;

/** Người bán hàng đứng yên: khung 0 đứng chờ, khung 1 đưa tay mời. `facing` 1 là quay phải, -1 là quay trái. */
export const VENDORS = [
  { id: 'ba_ban_tra', height: 1.8, x: -10.6, z: 11.7, facing: 1 },
  { id: 'ong_ban_banh', height: 1.85, x: 11, z: 4.5, facing: -1 },
] as const;

/**
 * `greet`: người chơi tới gần chừng này thì người bán mời; vắng thì cứ `every` giây mời một lần, mỗi lần `invite` giây.
 * `radius` là khoảng người chơi không chen vào được chỗ người bán.
 */
export const PEOPLE = { yield: 1.3, greet: 3.2, every: 7, invite: 1.6, radius: 0.45, breath: 0.018, breathSpeed: 2.1 } as const;

export type MarketPersonId = (typeof WALKERS)[number]['id'] | (typeof VENDORS)[number]['id'];

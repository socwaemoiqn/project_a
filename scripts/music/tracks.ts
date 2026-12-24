/**
 * @file Ba bản nhạc nền viết bằng nốt: menu, trong màn và boss (`MUSIC_TRACKS`).
 * Dùng nhạc cụ của synth.ts, được render.ts tính thành file. Sửa xong thì chạy `npm run music`; độ dài phải khớp src/data/music.ts.
 */
import type { MusicId } from '../../src/data/music';
import type { MusicSynth } from './synth';

/** Dàn nhạc cụ, cùng nguồn số ngẫu nhiên luôn ra một dãy, để tiếng đàn không đều như máy mà lần nào tạo cũng giống nhau. */
export type Orchestra = Pick<MusicSynth, keyof MusicSynth> & { random(): number };

export interface MusicTrack {
  bpm: number;
  /** Số ô nhịp 4/4 của một vòng lặp. */
  bars: number;
  /** Xếp mọi nốt vào `synth`. `at` đổi ô nhịp và phách sang giây, `beat` là số giây của một phách. */
  compose(synth: Orchestra, at: (bar: number, beat?: number) => number, beat: number): void;
}

/** Phách tính từ đầu câu, cao độ, số phách ngân. */
type Note = readonly [beat: number, note: number, length: number];

/** Thang ngũ cung thứ: D F G A C, tính bằng nửa cung. */
const PENTATONIC = [0, 3, 5, 7, 10];
/** Đổi bậc của thang ngũ cung sang nửa cung. */
const degree = (n: number): number => PENTATONIC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

const MENU_ROOTS = [0, 0, -2, -1, 0, 3, -2, 0];
/** Câu hỏi và câu đáp, ghi theo bậc. */
const MENU_ASK: readonly Note[] = [
  [0, 8, 1.5], [1.5, 9, 0.5], [2, 10, 2], [4, 9, 1], [5, 8, 1], [6, 7, 2], [8, 8, 1.5], [9.5, 7, 0.5], [10, 6, 1], [11, 5, 1], [12, 7, 3],
];
const MENU_REPLY: readonly Note[] = [
  [0, 10, 1.5], [1.5, 11, 0.5], [2, 12, 2], [4, 11, 1], [5, 10, 1], [6, 8, 2], [8, 9, 1], [9, 8, 0.5], [9.5, 7, 0.5], [10, 6, 1],
  [11, 7, 1], [12, 5, 3.5],
];

/** Từ đây trở xuống ghi thẳng bằng nửa cung: 12 là D4, 24 là D5. */
const STAGE_ROOTS = [0, 0, -4, -2, 0, 3, -2, -5];
const STAGE_RISE_ROOTS = [-4, -2, 0, 0, -4, -2, 3, -5];
const STAGE_THEME: readonly Note[] = [
  [0, 12, 1], [1, 19, 2], [3, 17, 0.5], [3.5, 19, 0.5], [4, 22, 1.5], [5.5, 19, 0.5], [6, 17, 1], [7, 15, 1],
  [8, 17, 1], [9, 19, 1], [10, 22, 1], [11, 24, 1], [12, 22, 3], [15, 19, 1],
  [16, 24, 1.5], [17.5, 22, 0.5], [18, 24, 1], [19, 27, 1], [20, 24, 2], [22, 22, 1], [23, 19, 1],
  [24, 22, 1.5], [25.5, 19, 0.5], [26, 17, 1], [27, 15, 1], [28, 19, 3.5],
];
const STAGE_RISE: readonly Note[] = [
  [0, 24, 2], [2, 27, 1], [3, 29, 1], [4, 29, 1.5], [5.5, 27, 0.5], [6, 24, 2], [8, 31, 3], [11, 29, 1],
  [12, 27, 1], [13, 24, 1], [14, 22, 1], [15, 24, 1], [16, 24, 1.5], [17.5, 27, 0.5], [18, 29, 2],
  [20, 31, 1], [21, 29, 1], [22, 27, 1], [23, 29, 1], [24, 27, 2], [26, 24, 2], [28, 31, 3], [31, 29, 1],
];

const BOSS_ROOTS = [0, 0, 1, 1, 0, 0, -2, 1];
const BOSS_THEME: readonly Note[] = [
  [0, 12, 1.5], [1.5, 13, 0.5], [2, 12, 2], [4, 15, 1], [5, 13, 1], [6, 12, 2], [8, 13, 1.5], [9.5, 17, 0.5], [10, 20, 2],
  [12, 19, 1], [13, 17, 1], [14, 13, 2], [16, 12, 1], [17, 19, 1.5], [18.5, 18, 0.5], [19, 19, 1], [20, 24, 2], [22, 19, 1], [23, 18, 1],
  [24, 22, 1.5], [25.5, 20, 0.5], [26, 17, 2], [28, 13, 3.5],
];

/** Các tiếng trống trận trong một ô nhịp: phách, độ to, cao độ. */
const WAR_BEAT = [[0, 1, 56], [0.75, 0.5, 72], [1.5, 0.7, 72], [2, 0.95, 56], [2.75, 0.45, 72], [3, 0.7, 84], [3.5, 0.6, 72]] as const;
const BOSS_BEAT = [[0, 1, 50], [0.5, 0.55, 66], [1, 0.8, 50], [1.75, 0.5, 66], [2, 1, 50], [2.5, 0.6, 66], [3, 0.8, 58], [3.25, 0.5, 66], [3.5, 0.65, 66]] as const;

/** Mỗi bản được lặp vô hạn, nên ô nhịp cuối phải dẫn lại về ô đầu. */
export const MUSIC_TRACKS: Readonly<Record<MusicId, MusicTrack>> = {
  /** Đàn tranh và sáo trúc, thong thả. */
  menu: {
    bpm: 104,
    bars: 20,
    compose(synth, at, beat) {
      for (let bar = 0; bar < 20; bar++) {
        const root = MENU_ROOTS[bar % 8];
        synth.bass(at(bar), degree(root), 0.5);
        if (bar === 19) {
          [0, 2, 3, 5, 7, 10].forEach((step, i) => synth.pluck(at(bar) + i * 0.05, degree(step), 0.34));
          synth.drum(at(bar), 0.8);
          break;
        }
        synth.bass(at(bar, 2.5), degree(root), 0.32);
        [0, 2, 3, 5, 3, 2, 5, 3].forEach((step, i) => {
          const time = at(bar, i / 2) + synth.random() * 0.012;
          synth.pluck(time, degree(root + 5 + step), (i % 4 === 0 ? 0.3 : 0.19) * (0.85 + synth.random() * 0.3));
        });
        if (bar >= 2) {
          for (const [q, level] of [[0, 0.85], [1.5, 0.45], [2, 0.6], [3.5, 0.4]]) synth.drum(at(bar, q), level, q === 2 ? 120 : 88);
          for (let i = 0; i < 8; i++) synth.tick(at(bar, i / 2), i % 2 ? 0.07 : 0.035);
        }
        if (bar % 4 === 3) for (let i = 0; i < 4; i++) synth.drum(at(bar, 3 + i / 4), 0.3 + i * 0.1, 130 - i * 8);
      }
      const sing = (bar: number, notes: readonly Note[]): void => {
        for (const [q, step, length] of notes) synth.flute(at(bar, q), degree(step), length * beat, 0.17);
      };
      sing(4, MENU_ASK);
      sing(8, MENU_REPLY);
      for (const [q, step, length] of MENU_ASK) {
        const time = at(12, q);
        synth.pluck(time, degree(step), 0.5, 0.15, 2);
        // Nốt dài thì vê dây.
        if (length > 1.8) for (let k = 1; k < 6; k++) synth.pluck(time + beat + k * 0.075, degree(step), 0.16 + k * 0.02, 0.15);
      }
      sing(16, MENU_REPLY.filter(([q]) => q < 12));
    },
  },

  /** Trống trận, dàn dây phi ngựa và kèn đồng. Vào đề, chủ đề, cao trào, đoạn trống, rồi chủ đề lần cuối. */
  stage: {
    bpm: 138,
    bars: 32,
    compose(synth, at, beat) {
      for (let bar = 0; bar < 32; bar++) {
        const isRise = bar >= 12 && bar < 20;
        const isBreak = bar >= 20 && bar < 24;
        const root = isRise ? STAGE_RISE_ROOTS[bar - 12] : STAGE_ROOTS[(bar + 4) % 8];
        for (const [q, level, pitch] of WAR_BEAT) synth.warDrum(at(bar, q), level * 0.75, pitch);
        for (let i = 0; i < 8; i++) synth.tick(at(bar, i / 2), i % 2 ? 0.12 : 0.06);
        // Nhịp phi ngựa: một dài, hai ngắn.
        for (let q = 0; q < 4; q++) {
          for (const [offset, length, level] of [[0, 0.45, 0.4], [0.5, 0.22, 0.26], [0.75, 0.22, 0.3]]) {
            synth.chug(at(bar, q + offset), root - 12, length * beat, level);
            synth.chug(at(bar, q + offset), root, length * beat, level * 0.6);
          }
        }
        if (bar % 4 === 3) for (let i = 0; i < 8; i++) synth.warDrum(at(bar, 2 + i / 4), 0.35 + i * 0.07, 96 - i * 4);
        if (bar % 4 === 0) synth.cymbal(at(bar), bar % 8 === 4 ? 0.22 : 0.14);
        if (bar >= 4 && !isBreak) {
          // Hợp âm quãng năm, không có quãng ba nên giữ được màu ngũ cung.
          for (const step of [0, 7]) synth.brass(at(bar), root + step, 3.6 * beat, 0.07, step ? 0.35 : -0.35);
          if (isRise || bar >= 24) for (const step of [12, 19]) synth.choir(at(bar), root + step, 3.8 * beat, 0.2);
        }
        if (bar < 4 || isBreak) {
          [0, 7, 12, 7, 15, 12, 19, 12].forEach((step, i) => synth.pluck(at(bar, i / 2), root + 12 + step, i % 4 === 0 ? 0.42 : 0.3, 0.3));
          for (const q of [0, 1.5, 3]) synth.brass(at(bar, q), root, 0.4 * beat, 0.13);
        }
      }
      const blow = (bar: number, notes: readonly Note[], level: number, isDoubled: boolean): void => {
        for (const [q, note, length] of notes) {
          synth.brass(at(bar, q), note, length * beat * 0.94, level, -0.1);
          synth.brass(at(bar, q), note - 12, length * beat * 0.94, level * 0.7, 0.15);
          if (isDoubled) synth.pluck(at(bar, q), note + 12, 0.3, 0.3);
        }
      };
      blow(4, STAGE_THEME, 0.2, false);
      blow(12, STAGE_RISE, 0.2, true);
      blow(24, STAGE_THEME, 0.24, true);
    },
  },

  /** Nhanh và tối hơn: bậc hai thứ, quãng ba cung và hợp xướng trầm. */
  boss: {
    bpm: 152,
    bars: 32,
    compose(synth, at, beat) {
      for (let bar = 0; bar < 32; bar++) {
        const root = BOSS_ROOTS[bar % 8];
        const isBreak = bar >= 16 && bar < 20;
        for (const [q, level, pitch] of BOSS_BEAT) synth.warDrum(at(bar, q), level * 0.75, pitch);
        for (let i = 0; i < 8; i++) synth.tick(at(bar, i / 2), i % 2 ? 0.12 : 0.05);
        for (let i = 0; i < 16; i++) {
          // Nốt thứ bảy và mười lăm nhích lên nửa cung, tạo cảm giác bất an.
          const step = i % 8 === 6 ? 1 : 0;
          synth.chug(at(bar, i / 4), root - 12 + step, 0.23 * beat, i % 4 === 0 ? 0.42 : 0.26);
          if (i % 2 === 0) synth.chug(at(bar, i / 4), root + step, 0.23 * beat, 0.2);
        }
        if (bar % 4 === 3) for (let i = 0; i < 8; i++) synth.warDrum(at(bar, 2 + i / 4), 0.4 + i * 0.07, 88 - i * 4);
        if (bar % 4 === 0) synth.cymbal(at(bar), 0.18);
        if (bar >= 4) for (const step of [0, 7, 12]) synth.choir(at(bar), root + step, 3.8 * beat, step ? 0.17 : 0.26);
        if (bar < 4 || isBreak) for (const q of [0, 0.75, 1.5]) synth.brass(at(bar, q), root, 0.5 * beat, 0.2);
      }
      const roar = (bar: number, lift: number): void => {
        for (const [q, note, length] of BOSS_THEME) {
          synth.brass(at(bar, q), note + lift, length * beat * 0.94, 0.2, -0.15);
          synth.brass(at(bar, q), note + lift - 12, length * beat * 0.94, 0.2, 0.15);
        }
      };
      roar(4, 0);
      roar(20, 0);
      // Lần hai chỉ lấy nửa đầu và đẩy lên một quãng tám.
      for (const [q, note, length] of BOSS_THEME) if (q < 16) synth.brass(at(12, q), note + 12, length * beat * 0.94, 0.15);
      for (const [q, note, length] of BOSS_THEME) if (q < 16) synth.brass(at(28, q), note + 12, length * beat * 0.94, 0.15);
    },
  },
};

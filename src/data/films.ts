/**
 * @file Các đoạn phim có lồng tiếng: phim mở đầu và phim giới thiệu của ải có boss. Đọc và kiểm tra films.json (hình, lời dẫn hai thứ tiếng, độ dài giọng đọc),
 * phim nào chiếu trước ải nào (`STAGE_FILMS`), phim chiếu khi về nơi nghỉ (`PEARL_FILM`, `ENDING_FILM`), và nhịp chung (`FILM_TIMING`).
 * `FilmPlayer` chiếu, `SandboxEngine` phát giọng đọc, `StoryFlow` quyết khi nào chiếu. File tiếng do scripts/voice/generate_film_voices.py tạo từ chính films.json.
 */
import { listOf, loadData, object, oneOf, optional, positive, ratio, text, type Field } from '../schema/dataSchema';
import raw from './films.json';
import type { StageId } from './stages';
import type { StoryFlag } from './story';

export type FilmId = keyof typeof raw.films;

export interface FilmScene {
  /** Tên file trong `assets/story/`, không có đuôi. */
  image: string;
  /** Đường dẫn trong `assets/audio/`, không có đuôi. */
  sound: string;
  /** `rate`, `pitch` chỉ dùng khi tạo file tiếng. `seconds` là độ dài file, do script tự ghi; chưa có file thì là độ dài ước chừng. */
  voice: { rate: string; pitch: string; seconds: number };
  /** Hình phóng to dần hay thu nhỏ dần quanh điểm này, tính theo phần của khung hình. */
  zoom: 'in' | 'out';
  focusX: number;
  focusY: number;
  /** Hình trượt dọc trong lúc chiếu: đầu cảnh và cuối cảnh được kéo lên bao nhiêu phần chiều cao, để thứ nằm sát đáy tranh hiện ra trên phụ đề. Tối đa 0.18, vì dải phụ đề chỉ che được chừng đó phần hở ở đáy. */
  lift?: { from: number; to: number };
  /** Lời dẫn, mỗi câu một dòng phụ đề. */
  vi: [string, ...string[]];
  en: [string, ...string[]];
}

interface Film {
  scenes: [FilmScene, ...FilmScene[]];
}

const FILM: Field<Film> = object<Film>({
  scenes: listOf(object<FilmScene>({
    image: text,
    sound: text,
    voice: object({ rate: text, pitch: text, seconds: positive }),
    zoom: oneOf('in', 'out'),
    focusX: ratio,
    focusY: ratio,
    lift: optional(object({ from: ratio, to: ratio })),
    vi: listOf(text),
    en: listOf(text),
  })),
});

/** Các cảnh của từng phim theo thứ tự chiếu. Hình hoặc tiếng thiếu file thì phim vẫn chạy với phần còn lại. */
export const FILMS: Readonly<Record<FilmId, Film>> = loadData('films.json', raw, 1, 'films', FILM);

export const FILM_IDS = Object.keys(FILMS) as FilmId[];

/** Đánh dấu trong ô lưu là đã xem phim nào. */
export const FILM_FLAGS: Readonly<Record<FilmId, StoryFlag>> = { prologue: 'prologue', thien_chau: 'film_thien_chau', co_dam: 'film_co_dam', ngoai_mon: 'film_ngoai_mon',
  chuong2_mo: 'film_chuong2_mo', no_cu: 'film_no_cu', dang_le: 'film_dang_le', quyet_minh: 'film_quyet_minh', huyet_cuu: 'film_huyet_cuu', chuong2_ket: 'film_chuong2_ket',
};

/** Phim chiếu lúc về thôn lần đầu sau khi thắng Rừng gần thôn: Vương Lâm nhặt được Thiên Nghịch Châu. Trước phim này, viên châu chưa có trong sân. */
export const PEARL_FILM: FilmId = 'thien_chau';

/** Phim kết Chương 2, chiếu lúc về nơi nghỉ lần đầu sau khi thắng ải cuối. */
export const ENDING_FILM: FilmId = 'chuong2_ket';

/** Phim chiếu lúc đang ở nơi nghỉ, không dẫn vào trận. */
export const HUB_FILMS: readonly FilmId[] = [PEARL_FILM, ENDING_FILM];

/** Phim chiếu trước khi vào ải lần đầu. Mọi ải thật có boss phải có một phim, xem skill boss-cutscene. */
export const STAGE_FILMS: Readonly<Partial<Record<StageId, FilmId>>> = {
  ngoai_mon: 'ngoai_mon', co_dam: 'co_dam',
  // Ải 1 Chương 2 không có boss; phim của nó là phim mở chương.
  ha_son: 'chuong2_mo', no_cu: 'no_cu', dang_le: 'dang_le', quyet_minh: 'quyet_minh', huyet_cuu: 'huyet_cuu',
};

export const filmImage = ({ image }: FilmScene): string => `assets/story/${image}.webp`;
export const filmSound = ({ sound }: FilmScene): string => `assets/audio/${sound}.mp3`;

/** Nhịp phim, tính bằng giây. Mỗi cảnh dài bằng giọng đọc cộng `lead` trước đó và `tail` sau đó. */
export const FILM_TIMING = {
  lead: 0.4,
  tail: 0.8,
  /** Tối hẳn sau cảnh cuối, rồi sáng dần khi đã vào thôn, hoặc vào trận. Vào trận phải nhanh vì quái đang tới. */
  dusk: 0.9,
  dawn: { village: 2.4, stage: 0.9 },
} as const;

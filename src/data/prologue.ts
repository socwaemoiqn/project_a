/**
 * @file Phim mở đầu: đọc và kiểm tra prologue.json (lời dẫn hai thứ tiếng, độ dài giọng đọc, hướng trôi của hình), và nhịp chung (`PROLOGUE_TIMING`).
 * `Prologue` chiếu phim, `SandboxEngine` phát giọng đọc. File tiếng do scripts/voice/generate_intro_voices.py tạo từ chính prologue.json.
 */
import { listOf, loadData, object, oneOf, positive, ratio, text, type Field } from '../schema/dataSchema';
import raw from './prologue.json';

export interface PrologueScene {
  /** `rate`, `pitch` chỉ dùng khi tạo file tiếng. `seconds` là độ dài file, do script tự ghi. */
  voice: { rate: string; pitch: string; seconds: number };
  /** Hình phóng to dần hay thu nhỏ dần quanh điểm này, tính theo phần của khung hình. */
  zoom: 'in' | 'out';
  focusX: number;
  focusY: number;
  /** Lời dẫn, mỗi câu một dòng phụ đề. */
  vi: [string, ...string[]];
  en: [string, ...string[]];
}

const SCENE: Field<PrologueScene> = object<PrologueScene>({
  voice: object({ rate: text, pitch: text, seconds: positive }),
  zoom: oneOf('in', 'out'),
  focusX: ratio,
  focusY: ratio,
  vi: listOf(text),
  en: listOf(text),
});

/** Các cảnh theo thứ tự chiếu. */
export const PROLOGUE = Object.entries(loadData('prologue.json', raw, 1, 'scenes', SCENE)).map(([id, scene], index) => ({
  ...scene, image: `assets/story/${id}.webp`, sound: `assets/audio/intro/intro_${index + 1}.mp3`,
}));

/** Nhịp phim, tính bằng giây. Mỗi cảnh dài bằng giọng đọc cộng `lead` trước đó và `tail` sau đó. */
export const PROLOGUE_TIMING = {
  lead: 0.4,
  tail: 0.8,
  /** Tối hẳn sau cảnh cuối, rồi trời sáng dần khi đã vào thôn. */
  dusk: 0.9,
  dawn: 2.4,
} as const;

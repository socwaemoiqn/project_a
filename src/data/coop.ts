/**
 * @file Số liệu của chơi chung 2 người: mã phòng, nhịp gửi vị trí, hạn chờ khi nối máy và máy chủ STUN dự phòng.
 * `engine/net/` dùng để nối máy, `engine/sandbox/CoopFlow.ts` dùng trong trận, `components/CoopDialog.tsx` đọc độ dài mã.
 */
import { STAGES, type StageId } from './stages';

export const COOP = {
  /** Bỏ các ký tự dễ nhầm (0 O, 1 I L). */
  codeAlphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  codeLength: 5,
  /** Giây giữa hai lần gửi vị trí. */
  sendInterval: 1 / 20,
  /** Giây. Khách gõ cửa lại sau mỗi `knockEvery`, quá `knockTimeout` không ai đáp thì coi như sai mã. */
  knockEvery: 1,
  knockTimeout: 8,
  /** Giây chờ hai máy nối được đường truyền. */
  connectTimeout: 20,
  /** Kéo bạn chơi về vị trí máy kia báo: càng lớn càng bám sát. Lệch quá `snapDistance` thì nhảy thẳng tới. */
  followRate: 8,
  /** Giây không nghe tin thì coi như bạn chơi đang đứng yên (họ ẩn cửa sổ hoặc mạng nghẽn). */
  silence: 0.5,
  snapDistance: 3,
  /** Hai người đứng cách giữa sân chừng này lúc vào trận. */
  spawnGap: 1.2,
  /** Dùng khi không lấy được máy chủ chuyển tiếp: chỉ nối được đường trực tiếp. */
  fallbackIce: [{ urls: 'stun:stun.l.google.com:19302' }] as RTCIceServer[],
} as const;

/** Chơi chung chỉ áp dụng cho ải trong các chương, không có Luyện tập. */
export const isCoopStage = (stage: StageId): boolean => !STAGES[stage].isPractice;

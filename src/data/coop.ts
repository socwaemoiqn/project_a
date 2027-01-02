/**
 * @file Số liệu của chơi chung 2 người: mã phòng, nhịp đồng bộ trận, hạn chờ khi nối máy và máy chủ STUN dự phòng.
 * `engine/net/` dùng để nối máy, `engine/sandbox/CoopFlow.ts` dùng trong trận, `components/CoopDialog.tsx` đọc độ dài mã.
 */
import { STAGES, type StageId } from './stages';

export const COOP = {
  /** Bỏ các ký tự dễ nhầm (0 O, 1 I L). */
  codeAlphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  codeLength: 5,
  /** Giây của một nhịp tính trận. Hai máy phải giống hệt nhau. */
  /** Giây để chọn thẻ lúc lên cấp; hết giờ thì lấy thẻ đầu. */
  chooseSeconds: 15,
  /** Đứng trong bán kính này đủ số giây thì cứu được người gục; đứng dậy với phần máu `reviveHp` và bất tử `reviveGuard` giây. */
  reviveRadius: 2,
  reviveSeconds: 3,
  reviveHp: 0.3,
  reviveGuard: 2,
  reviveColor: 0x6fe3c0,
  step: 1 / 60,
  /** Nút bấm bây giờ có hiệu lực sau chừng này nhịp, để kịp tới máy kia. Tăng thì đỡ khựng, giảm thì nhạy tay. */
  inputDelay: 6,
  /** Cứ chừng này nhịp thì hai máy đối chiếu trạng thái một lần. */
  checkEvery: 30,
  /** Giây. Máy chậm được chạy bù tối đa chừng này. */
  maxBacklog: 0.1,
  /** Giây đứng chờ máy kia thì báo lên màn hình. */
  waitNotice: 0.4,
  /** Quái ra cách mọi người chơi ít nhất chừng này, vì mỗi máy có một khung hình riêng. */
  spawnDistance: 15,
  /** Giây. Khách gõ cửa lại sau mỗi `knockEvery`, quá `knockTimeout` không ai đáp thì coi như sai mã. */
  knockEvery: 1,
  knockTimeout: 8,
  /** Giây chờ hai máy nối được đường truyền. */
  connectTimeout: 20,
  /** Hai người đứng cách giữa sân chừng này lúc vào trận. */
  spawnGap: 1.2,
  /** Dùng khi không lấy được máy chủ chuyển tiếp: chỉ nối được đường trực tiếp. */
  fallbackIce: [{ urls: 'stun:stun.l.google.com:19302' }] as RTCIceServer[],
} as const;

/** Chơi chung chỉ áp dụng cho ải trong các chương, không có Luyện tập. */
export const isCoopStage = (stage: StageId): boolean => !STAGES[stage].isPractice;

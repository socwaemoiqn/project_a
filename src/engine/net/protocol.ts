/**
 * @file Các gói tin giữa hai máy chơi chung: tin bắt tay đi qua kênh tìm nhau (`signaling.ts`), tin trong trận đi qua kênh dữ liệu WebRTC.
 * `CoopLink` gửi và nhận; `CoopFlow` đọc `PeerMessage`. Đổi cấu trúc thì bản cũ và mới bị chặn bởi kiểm tra version.
 */
import type { PresetId } from '../../data/characterConfig';
import type { StageId } from '../../data/stages';

/** Tin bắt tay. `to` trống là gửi cho chủ phòng. */
export type Signal =
  | { kind: 'knock'; from: string; version: string }
  | { kind: 'offer'; from: string; to: string; sdp: string }
  | { kind: 'answer'; from: string; to: string; sdp: string }
  | { kind: 'ice'; from: string; to: string; candidate: RTCIceCandidateInit }
  | { kind: 'full'; from: string; to: string }
  | { kind: 'version'; from: string; to: string };

/** Trạng thái của người chơi ở một máy, gửi theo nhịp `COOP.sendInterval`. */
export interface PlayerSnapshot {
  x: number;
  z: number;
  moveX: number;
  moveZ: number;
  attackHeld: boolean;
  blockHeld: boolean;
  dashHeld: boolean;
  /** Số lần đã chém và đã lướt từ đầu trận, để gói rơi không làm mất cú nhấn. */
  attacks: number;
  dashes: number;
}

export type PeerMessage =
  | { type: 'hello'; preset: PresetId }
  | { type: 'start'; stage: StageId }
  | { type: 'state'; player: PlayerSnapshot }
  | { type: 'bye' };

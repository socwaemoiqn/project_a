/**
 * @file Các gói tin giữa hai máy chơi chung: tin bắt tay đi qua kênh tìm nhau (`signaling.ts`), tin trong trận đi qua kênh dữ liệu WebRTC.
 * `CoopLink` gửi và nhận; `CoopFlow` đọc `PeerMessage`. Đổi cấu trúc thì bản cũ và mới bị chặn bởi kiểm tra version.
 */
import type { PresetId } from '../../data/characterConfig';
import type { StageId } from '../../data/stages';
import type { InputFrame } from '../core/TickIntent';
import type { CoopBag } from '../sandbox/CoopCards';

/** Tin bắt tay. `to` trống là gửi cho chủ phòng. */
export type Signal =
  | { kind: 'knock'; from: string; version: string }
  | { kind: 'offer'; from: string; to: string; sdp: string }
  | { kind: 'answer'; from: string; to: string; sdp: string }
  | { kind: 'ice'; from: string; to: string; candidate: RTCIceCandidateInit }
  | { kind: 'full'; from: string; to: string }
  | { kind: 'version'; from: string; to: string };

export type PeerMessage =
  | { type: 'hello'; preset: PresetId; kit: CoopBag }
  | { type: 'start'; stage: StageId; seed: number }
  /** Nút bấm của người gửi ở nhịp `tick`, và mã băm trạng thái sau `tick` nhịp để phát hiện hai máy lệch nhau. */
  | { type: 'input'; tick: number; frame: InputFrame }
  | { type: 'check'; tick: number; hash: number }
  | { type: 'desync' }
  | { type: 'bye' };

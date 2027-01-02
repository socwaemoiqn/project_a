/**
 * @file Lấy danh sách máy chủ STUN/TURN cho WebRTC từ hàm `/api/turn` (api/turn.js trên Vercel, giữ khoá bí mật của Open Relay).
 * Không gọi được (chạy trên máy, chưa cấu hình, lỗi mạng) thì chỉ dùng STUN: hai máy vẫn nối được nếu mạng cho đường trực tiếp. `CoopLink` gọi.
 */
import { COOP } from '../../data/coop';

/** `ok` có đường chuyển tiếp, `exhausted` hết 20GB của tháng, `off` không có. */
export type RelayState = 'ok' | 'exhausted' | 'off';

export async function fetchIceServers(token: string | null): Promise<{ iceServers: RTCIceServer[]; relay: RelayState }> {
  const fallback = { iceServers: COOP.fallbackIce, relay: 'off' as RelayState };
  try {
    const response = await fetch('/api/turn', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return fallback;
    const body = (await response.json()) as { relay?: RelayState; iceServers?: RTCIceServer[] };
    return {
      iceServers: body.iceServers?.length ? body.iceServers : COOP.fallbackIce,
      relay: body.relay ?? 'off',
    };
  } catch {
    return fallback;
  }
}

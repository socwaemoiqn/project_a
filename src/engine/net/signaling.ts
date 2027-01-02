/**
 * @file Kênh để hai máy tìm thấy nhau trước khi nối thẳng: Supabase Realtime (broadcast công khai, không ghi gì vào cơ sở dữ liệu).
 * Bản chạy trên máy chưa khai báo Supabase thì chuyển tin qua dev server (plugin `coop-dev-signal` trong vite.config.ts), nên hai trình duyệt khác nhau trên máy vẫn thấy nhau. `CoopLink` là nơi gọi duy nhất.
 */
import type { Signal } from './protocol';

const URL_BASE = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
/** Supabase ngắt kết nối im lặng quá lâu. */
const HEARTBEAT_MS = 20_000;
const JOIN_TIMEOUT_MS = 10_000;

export interface SignalChannel {
  send(signal: Signal): void;
  close(): void;
}

/** Vào kênh của một phòng. Trả về khi đã nghe được tin, lỗi mạng thì reject. */
export function openSignalChannel(code: string, receive: (signal: Signal) => void): Promise<SignalChannel> {
  if (URL_BASE && KEY) return openRealtime(`realtime:coop-${code}`, receive);
  if (import.meta.hot) return Promise.resolve(openLocal(code, receive));
  return Promise.reject(new Error('Supabase is not configured'));
}

/** Dev server phát lại cho mọi trang, kể cả trang gửi: `CoopLink` tự bỏ tin không dành cho mình. */
function openLocal(code: string, receive: (signal: Signal) => void): SignalChannel {
  const hot = import.meta.hot!;
  const listen = (data: { code: string; signal: Signal }): void => {
    if (data.code === code) receive(data.signal);
  };
  hot.on('coop:signal', listen);
  return { send: (signal) => hot.send('coop:signal', { code, signal }), close: () => hot.off('coop:signal', listen) };
}

interface RealtimeMessage {
  topic: string;
  event: string;
  payload: { status?: string; payload?: Signal };
}

function openRealtime(topic: string, receive: (signal: Signal) => void): Promise<SignalChannel> {
  const socket = new WebSocket(`${URL_BASE.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(KEY)}&vsn=1.0.0`);
  let ref = 0;
  let heartbeat = 0;
  const push = (to: string, event: string, payload: unknown): void => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref), join_ref: '1' }));
  };
  const close = (): void => {
    window.clearInterval(heartbeat);
    socket.close();
  };
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      close();
      reject(new Error('Signaling channel timed out'));
    }, JOIN_TIMEOUT_MS);
    const fail = (): void => {
      window.clearTimeout(timeout);
      window.clearInterval(heartbeat);
      reject(new Error('Signaling channel closed'));
    };
    socket.onerror = fail;
    socket.onclose = fail;
    socket.onopen = () => {
      push(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } });
      heartbeat = window.setInterval(() => push('phoenix', 'heartbeat', {}), HEARTBEAT_MS);
    };
    socket.onmessage = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as RealtimeMessage;
      if (message.topic !== topic) return;
      if (message.event === 'broadcast' && message.payload.payload) receive(message.payload.payload);
      else if (message.event === 'phx_reply') {
        window.clearTimeout(timeout);
        if (message.payload.status === 'ok') resolve({ send: (signal) => push(topic, 'broadcast', { type: 'broadcast', event: 'signal', payload: signal }), close });
        else {
          close();
          reject(new Error('Signaling channel refused'));
        }
      }
    };
  });
}

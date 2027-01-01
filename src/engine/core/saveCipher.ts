/**
 * @file Mã hoá ô lưu nằm trong `localStorage`: chuỗi không đọc được, kèm chữ ký nên sửa một ký tự là bị nhận ra.
 * Chạy đồng bộ vì `SaveStore` đọc ghi đồng bộ, khác file `.tysave` ở `saveFile.ts` (AES-GCM, bất đồng bộ).
 * Khoá nằm trong mã của game, nên chỉ chặn được việc sửa tay, không chống được người đọc mã.
 */

/** Đầu chuỗi, để phân biệt với bản lưu JSON của các bản game cũ. */
const MAGIC = 'TYS1.';
const SECRET = 'tram-yeu.save-slot.v1';
const NONCE_BYTES = 4;
const SIGNATURE_CHARS = 16;
/** `String.fromCharCode` nhận số đối số có hạn, nên ghép theo từng khúc. */
const CHUNK = 0x8000;

/** FNV-1a 32 bit. Mỗi bước là song ánh, nên đổi đúng một ký tự thì kết quả chắc chắn đổi. */
function hash(text: string, seed: number): number {
  let value = seed;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  return value >>> 0;
}

const sign = (body: string): string =>
  [0x811c9dc5, 0x2b992ddf].map((seed) => hash(body, hash(SECRET, seed)).toString(16).padStart(8, '0')).join('');

/** Trộn hoặc gỡ dòng khoá (xorshift32) gieo từ nonce. Sửa thẳng vào mảng. */
function scramble(bytes: Uint8Array, nonce: Uint8Array): void {
  let state = hash(`${SECRET}:${nonce.join(',')}`, 0x811c9dc5) || 1;
  for (let i = 0; i < bytes.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    bytes[i] ^= state >>> 24;
  }
}

export function sealText(text: string): string {
  // Nonce suy từ nội dung: cùng dữ liệu cho cùng chuỗi, nên đọc rồi ghi lại không làm ô lưu "đổi".
  const nonce = new Uint8Array(NONCE_BYTES);
  new DataView(nonce.buffer).setUint32(0, hash(text, 0x811c9dc5));
  const data = new TextEncoder().encode(text);
  scramble(data, nonce);
  const packed = new Uint8Array(NONCE_BYTES + data.length);
  packed.set(nonce);
  packed.set(data, NONCE_BYTES);
  let binary = '';
  for (let at = 0; at < packed.length; at += CHUNK) binary += String.fromCharCode(...packed.subarray(at, at + CHUNK));
  const body = btoa(binary);
  return `${MAGIC}${sign(body)}.${body}`;
}

/** @returns null nếu chuỗi không phải do `sealText` tạo, hoặc đã bị sửa */
export function openText(stored: string): string | null {
  const bodyAt = MAGIC.length + SIGNATURE_CHARS + 1;
  if (!stored.startsWith(MAGIC) || stored[bodyAt - 1] !== '.') return null;
  const body = stored.slice(bodyAt);
  if (stored.slice(MAGIC.length, bodyAt - 1) !== sign(body)) return null;
  const binary = atob(body);
  // Vòng lặp thường: nhanh hơn hẳn `Uint8Array.from` kèm hàm đổi.
  const packed = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) packed[i] = binary.charCodeAt(i);
  const data = packed.slice(NONCE_BYTES);
  scramble(data, packed.subarray(0, NONCE_BYTES));
  return new TextDecoder().decode(data);
}

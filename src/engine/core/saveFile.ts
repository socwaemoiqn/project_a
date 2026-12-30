/**
 * @file Đóng và mở file lưu của một ô: mã hoá AES-GCM, nên mở file bằng trình soạn thảo không đọc được và sửa một byte là bị từ chối.
 * Khoá nằm trong mã của game, nên chỉ chặn được việc sửa tay, không chống được người đọc mã. `SandboxEngine` gọi; nội dung do `SaveStore` đưa ra và kiểm lại.
 */

/** Đầu file, để nhận ra file của game và phiên bản cách đóng gói. */
const MAGIC = new TextEncoder().encode('TYSAVE01');
const IV_BYTES = 12;
const SECRET = 'tram-yeu.save-file.v1';
/** File của một ô chỉ vài chục KB; lớn hơn hẳn thì không phải file lưu. */
const MAX_BYTES = 2 * 1024 * 1024;

export const SAVE_EXTENSION = '.tysave';

async function createKey(): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SECRET));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function sealSave(text: string): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await createKey(), new TextEncoder().encode(text)));
  const file = new Uint8Array(MAGIC.length + IV_BYTES + sealed.length);
  file.set(MAGIC);
  file.set(iv, MAGIC.length);
  file.set(sealed, MAGIC.length + IV_BYTES);
  return file;
}

/** @returns null nếu không phải file lưu của game, hoặc file đã bị sửa */
export async function openSave(data: ArrayBuffer): Promise<string | null> {
  if (data.byteLength > MAX_BYTES) return null;
  const file = new Uint8Array(data);
  if (file.length <= MAGIC.length + IV_BYTES || MAGIC.some((byte, i) => file[i] !== byte)) return null;
  const iv = file.subarray(MAGIC.length, MAGIC.length + IV_BYTES);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await createKey(), file.subarray(MAGIC.length + IV_BYTES));
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

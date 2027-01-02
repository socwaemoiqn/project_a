/**
 * @file Gọi Supabase bằng `fetch`: đăng ký, đăng nhập bằng tên, làm mới phiên, đọc ghi dòng ô lưu của tài khoản (bảng ở docs/supabase/saves.sql) và bảng xếp hạng (docs/supabase/leaderboard.sql).
 * Chỉ dùng publishable key, lấy từ biến môi trường lúc build. Thiếu biến thì `isCloudConfigured` là false và game không hiện phần tài khoản. `CloudSync` là nơi gọi duy nhất.
 */
import { LEADERBOARD, type LeaderboardId } from '../../data/leaderboard';
import type { Standing } from '../systems/Ranking';

const URL_BASE = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
/** Supabase đăng nhập bằng email, nên tên được ghép thành một địa chỉ không nhận thư. Đổi miền này thì tài khoản cũ không vào được nữa. */
const EMAIL_DOMAIN = 'players.nghichtrangioi.vercel.app';
const TIMEOUT_MS = 15_000;

export const isCloudConfigured = URL_BASE !== '' && KEY !== '';
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
export const MIN_PASSWORD = 8;

export type CloudError = 'taken' | 'credentials' | 'weak' | 'rate' | 'session' | 'offline' | 'unknown';

export class CloudFailure extends Error {
  constructor(readonly code: CloudError, message: string = code) {
    super(message);
  }
}

export interface CloudSession {
  userId: string;
  username: string;
  accessToken: string;
  refreshToken: string;
  /** Mili giây như `Date.now()`. */
  expiresAt: number;
}

export interface CloudRow {
  data: unknown;
  revision: number;
}

interface AuthResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id: string };
}

async function request(path: string, init: RequestInit & { token?: string }): Promise<unknown> {
  const { token, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(`${URL_BASE}${path}`, {
      ...rest,
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new CloudFailure('offline');
  }
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // Trang lỗi của máy chủ trung gian không phải JSON: xét theo mã trạng thái.
  }
  if (response.ok) return body;
  const { error_code: code = '', msg = '', message = '' } = (body ?? {}) as { error_code?: string; msg?: string; message?: string };
  const detail = `${response.status} ${code} ${msg || message}`;
  console.warn(`Cloud request failed: ${path}: ${detail}`);
  if (code === 'user_already_exists' || code === 'email_exists') throw new CloudFailure('taken', detail);
  if (code === 'invalid_credentials') throw new CloudFailure('credentials', detail);
  if (code === 'weak_password') throw new CloudFailure('weak', detail);
  if (response.status === 429) throw new CloudFailure('rate', detail);
  if (response.status === 401 || code.startsWith('refresh_token') || code.startsWith('session_')) throw new CloudFailure('session', detail);
  // 5xx, kể cả dự án miễn phí đang tạm dừng: thử lại sau.
  if (response.status >= 500) throw new CloudFailure('offline', detail);
  throw new CloudFailure('unknown', detail);
}

function toSession(body: unknown, username: string): CloudSession {
  const { access_token: accessToken, refresh_token: refreshToken, expires_in: seconds, user } = (body ?? {}) as AuthResponse;
  // Đăng ký mà không có phiên nghĩa là dự án Supabase còn bật xác nhận email.
  if (!accessToken || !refreshToken || !user) throw new CloudFailure('unknown', 'No session returned. Turn off "Confirm email" in Supabase.');
  return { userId: user.id, username, accessToken, refreshToken, expiresAt: Date.now() + (seconds ?? 3600) * 1000 };
}

const credentials = (username: string, password: string): string => JSON.stringify({ email: `${username}@${EMAIL_DOMAIN}`, password });

export async function signUp(username: string, password: string): Promise<CloudSession> {
  return toSession(await request('/auth/v1/signup', { method: 'POST', body: credentials(username, password) }), username);
}

export async function signIn(username: string, password: string): Promise<CloudSession> {
  return toSession(await request('/auth/v1/token?grant_type=password', { method: 'POST', body: credentials(username, password) }), username);
}

export async function refreshSession(session: CloudSession): Promise<CloudSession> {
  try {
    const body = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: session.refreshToken }) });
    return toSession(body, session.username);
  } catch (error) {
    // Token làm mới bị từ chối (400) cũng là hết phiên.
    if (error instanceof CloudFailure && error.code === 'unknown') throw new CloudFailure('session', error.message);
    throw error;
  }
}

/** Thu hồi phiên trên máy chủ. Mất mạng thì thôi, vì máy này vẫn xoá phiên. */
export async function signOut(session: CloudSession): Promise<void> {
  await request('/auth/v1/logout?scope=local', { method: 'POST', token: session.accessToken }).catch(() => undefined);
}

/** Null là tài khoản chưa có dòng nào. */
export async function fetchRow(session: CloudSession): Promise<CloudRow | null> {
  const rows = await request(`/rest/v1/saves?select=data,revision&user_id=eq.${session.userId}`, { method: 'GET', token: session.accessToken });
  return (rows as CloudRow[])[0] ?? null;
}

/**
 * Ghi dòng của tài khoản, chỉ khi nó vẫn đúng số lần sửa đã đọc.
 * @param revision số lần sửa đã đọc, null là chưa có dòng
 * @returns false nếu máy khác vừa ghi trước
 */
export async function writeRow(session: CloudSession, data: unknown, revision: number | null): Promise<boolean> {
  const headers = { Prefer: 'return=representation' };
  const token = session.accessToken;
  if (revision === null) {
    try {
      await request('/rest/v1/saves', { method: 'POST', token, headers, body: JSON.stringify({ data, revision: 1 }) });
      return true;
    } catch (error) {
      if (error instanceof CloudFailure && error.message.startsWith('409')) return false;
      throw error;
    }
  }
  const rows = await request(`/rest/v1/saves?user_id=eq.${session.userId}&revision=eq.${revision}`, {
    method: 'PATCH', token, headers, body: JSON.stringify({ data, revision: revision + 1, updated_at: new Date().toISOString() }),
  });
  return (rows as unknown[]).length > 0;
}

/** Một dòng của bảng xếp hạng, kèm thứ hạng do máy chủ tính cho cả hai bảng. */
export interface RankRow {
  userId: string;
  name: string;
  standing: Standing;
  realmRank: number;
  powerRank: number;
}

interface RankRecord {
  user_id: string;
  name: string;
  realm: number;
  cultivation: number;
  foundation: Standing['foundation'];
  foundation_step: number;
  power: number;
  realm_rank: number;
  power_rank: number;
}

const toRankRow = (row: RankRecord): RankRow => ({
  userId: row.user_id,
  name: row.name,
  standing: { realm: row.realm, cultivation: row.cultivation, foundation: row.foundation, foundationStep: row.foundation_step, power: row.power },
  realmRank: row.realm_rank,
  powerRank: row.power_rank,
});

/** Ghi thành tích của tài khoản. Tên và giờ do máy chủ tự điền, nên không giả tên người khác được. */
export async function writeStanding(session: CloudSession, { realm, cultivation, foundation, foundationStep, power }: Standing): Promise<void> {
  await request('/rest/v1/leaderboard?on_conflict=user_id', {
    method: 'POST', token: session.accessToken, headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ user_id: session.userId, realm, cultivation, foundation, foundation_step: foundationStep, power }),
  });
}

/** Những người đứng đầu một bảng, và dòng của chính mình (null là chưa có). */
export async function fetchRanking(session: CloudSession, board: LeaderboardId): Promise<{ rows: RankRow[]; me: RankRow | null }> {
  const view = '/rest/v1/leaderboard_ranked?select=*';
  const init = { method: 'GET', token: session.accessToken };
  const [top, mine] = await Promise.all([
    request(`${view}&order=${board}_rank.asc,updated_at.asc&limit=${LEADERBOARD.size}`, init),
    request(`${view}&user_id=eq.${session.userId}`, init),
  ]);
  const me = (mine as RankRecord[])[0];
  return { rows: (top as RankRecord[]).map(toRankRow), me: me ? toRankRow(me) : null };
}

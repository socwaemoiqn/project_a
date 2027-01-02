/**
 * @file Hàm Vercel trả máy chủ STUN/TURN của Open Relay (metered.ca) cho chơi chung 2 người, để khoá không nằm trong mã của game.
 * Gọi từ `src/engine/net/iceServers.ts`. Biến môi trường trên Vercel: METERED_APP (tên app), METERED_API_KEY (khoá lấy credential),
 * METERED_SECRET_KEY (không bắt buộc, để biết đã hết lượt của tháng chưa). Có Supabase thì chỉ người đã đăng nhập mới lấy được.
 */
const {
  METERED_APP,
  METERED_API_KEY,
  METERED_SECRET_KEY,
  VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY,
} = process.env;

async function isSignedIn(authorization) {
  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_PUBLISHABLE_KEY) return true;
  if (!authorization) return false;
  const response = await fetch(`${VITE_SUPABASE_URL.replace(/\/+$/, '')}/auth/v1/user`, {
    headers: { apikey: VITE_SUPABASE_PUBLISHABLE_KEY, Authorization: authorization },
  });
  return response.ok;
}

async function isExhausted(base) {
  if (!METERED_SECRET_KEY) return false;
  const response = await fetch(`${base}/current_usage?secretKey=${encodeURIComponent(METERED_SECRET_KEY)}`);
  if (!response.ok) return false;
  const { usageInGB, quotaInGB } = await response.json();
  return quotaInGB > 0 && usageInGB >= quotaInGB;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  try {
    if (!(await isSignedIn(request.headers.authorization))) return response.status(401).json({ relay: 'off' });
    if (!METERED_APP || !METERED_API_KEY) return response.status(200).json({ relay: 'off' });
    const base = `https://${METERED_APP}.metered.live/api/v1/turn`;
    if (await isExhausted(base)) return response.status(200).json({ relay: 'exhausted' });
    const credentials = await fetch(`${base}/credentials?apiKey=${encodeURIComponent(METERED_API_KEY)}`);
    if (!credentials.ok) return response.status(200).json({ relay: 'off' });
    return response.status(200).json({ relay: 'ok', iceServers: await credentials.json() });
  } catch (error) {
    console.error(error);
    return response.status(200).json({ relay: 'off' });
  }
}

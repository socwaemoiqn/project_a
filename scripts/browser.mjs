// Mở dev server tạm và Edge hoặc Chrome có sẵn trên máy, và trả về hàm đóng cả hai.
// Dùng chung cho các lệnh cần trình duyệt: playtest.mjs, battle-trace.mjs và render-music.mjs.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/** Trình duyệt được thử lần lượt. */
const BROWSERS = ['msedge', 'chrome'];

async function launch(args) {
  for (const channel of BROWSERS) {
    try {
      return await chromium.launch({ channel, args });
    } catch (error) {
      console.warn(`Không mở được ${channel}: ${error.message.split('\n')[0]}`);
    }
  }
  throw new Error('No supported browser found. Install Microsoft Edge or Google Chrome.');
}

/** @returns trình duyệt, địa chỉ của game, và hàm đóng cả hai */
export async function openBrowser(args = []) {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)), logLevel: 'error',
    // Không theo dõi file: sửa code lúc đang chạy sẽ làm trang tự tải lại giữa chừng.
    server: { port: 0, host: '127.0.0.1', watch: null, hmr: false },
  });
  await server.listen();
  const browser = await launch(args);
  const close = async () => {
    await browser.close();
    await server.close();
  };
  return { browser, address: `http://127.0.0.1:${server.httpServer.address().port}/`, close };
}

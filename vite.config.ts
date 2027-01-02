/**
 * @file Cấu hình Vite: plugin React, đường dẫn tương đối và thư mục build.
 * Plugin `coop-dev-signal` chuyển tin tìm phòng của chơi 2 người giữa các trình duyệt khi chạy dev server.
 * Plugin `check-game-data` chạy khuôn trong src/schema/dataSchema.ts trên các file JSON của src/data/, sai thì dừng build.
 */
import react from '@vitejs/plugin-react';
import { defineConfig, runnerImport, type Plugin } from 'vite';

/**
 * Chạy khuôn kiểm tra trên file số liệu mỗi khi Vite đọc nó. Số liệu sai thì build dừng, còn dev server hiện lỗi đè lên
 * trang, thay vì một trang trắng.
 */
const checkGameData = (): Plugin => ({
  name: 'check-game-data',
  async transform(_code, id) {
    if (!/\/src\/data\/\w+\.json$/.test(id)) return;
    try {
      // `skills.json` được đọc và kiểm tra bởi `skills.ts` nằm cạnh nó.
      await runnerImport(id.replace(/json$/, 'ts'));
    } catch (error) {
      this.error(error instanceof Error ? error.message : String(error));
    }
  },
});

/** Chỉ ở dev server: nhận tin tìm phòng của một trang rồi phát cho các trang còn lại (src/engine/net/signaling.ts). */
const coopDevSignal = (): Plugin => ({
  name: 'coop-dev-signal',
  apply: 'serve',
  configureServer(server) {
    server.ws.on('coop:signal', (data: unknown) => server.ws.send('coop:signal', data));
  },
});

export default defineConfig({
  // Dùng URL tương đối để dist/ chạy được cả trong WebView2 (virtual host) và Capacitor.
  base: './',
  plugins: [checkGameData(), coopDevSignal(), react()],
  // Hai module này chỉ được nạp lúc chạy (sân đấu). Không khai báo thì lần mở dev server đầu tiên phải tải lại giữa chừng.
  optimizeDeps: {
    include: ['three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js'],
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1000 },
});

/**
 * @file Điểm vào của ứng dụng: mở game (`App`), hoặc trang dev khi địa chỉ bắt đầu bằng `#/dev`.
 * Bọc mọi thứ trong StrictMode, nạp font tự host (Philosopher, Be Vietnam Pro, chỉ latin và vietnamese) và global.css. Trang dev (src/dev/DevPage.tsx) được nạp riêng khi mở.
 */
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@fontsource/philosopher/latin-400.css';
import '@fontsource/philosopher/vietnamese-400.css';
import '@fontsource/philosopher/latin-400-italic.css';
import '@fontsource/philosopher/vietnamese-400-italic.css';
import '@fontsource/philosopher/latin-700.css';
import '@fontsource/philosopher/vietnamese-700.css';
import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/latin-700.css';
import '@fontsource/be-vietnam-pro/vietnamese-700.css';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const render = (page: ReactNode): void => createRoot(root).render(<StrictMode>{page}</StrictMode>);

// Trang dev #/dev có cả trên host. Nó được nạp riêng khi mở, nên người chơi không phải tải theo.
const isDevRoute = (): boolean => /^#\/dev(\/|$)/.test(window.location.hash);
const isDevPage = isDevRoute();
// Tải lại khi chuyển giữa game và trang dev, để không bao giờ có cả hai cùng lúc.
window.addEventListener('hashchange', () => {
  if (isDevRoute() !== isDevPage) window.location.reload();
});
if (isDevPage) void import('./dev/DevPage').then(({ DevPage }) => render(<DevPage />));
else render(<App />);

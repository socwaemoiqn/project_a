import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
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

/**
 * @file Hook lo việc cuộn của trang dev: giữ chỗ đang đọc khi bấm Back, và tới đúng dòng khi mở link.
 * Dùng bởi `DevPage`; địa chỉ đọc qua links.ts.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { Location } from './links';

interface Position {
  main: number;
  page: number;
}

/** Cuộn tới dòng đang được trỏ tới. Trả về `false` nếu trang không có dòng nào như vậy. */
function scrollToMarked(main: HTMLElement | null): boolean {
  const marked = main?.querySelector('[aria-current]:not(a)');
  marked?.scrollIntoView({ block: 'center' });
  return Boolean(marked);
}

/** Mã của mục lịch sử đang mở. Mục mới chưa có mã thì được gán một mã. */
function entryKey(): string {
  const state = window.history.state as { devKey?: string } | null;
  if (state?.devKey) return state.devKey;
  const devKey = crypto.randomUUID();
  window.history.replaceState({ devKey }, '');
  return devKey;
}

/**
 * Lo mọi việc cuộn của trang dev: bấm Back hoặc Forward thì về đúng chỗ đang đọc, mở trang mới thì lên
 * đầu hoặc tới dòng trong địa chỉ. Ở màn hình rộng chỉ phần nội dung cuộn, ở màn hình hẹp cả trang cuộn.
 */
export function useScrollMemory(location: Location, page: RefObject<HTMLElement | null>, main: RefObject<HTMLElement | null>): void {
  const positions = useRef(new Map<string, Position>());
  const key = useRef('');

  useEffect(() => {
    const root = page.current;
    const content = main.current;
    if (!root || !content) return;
    const save = (): void => {
      positions.current.set(key.current, { main: content.scrollTop, page: root.scrollTop });
    };
    // Bấm lại link của dòng đang mở không đổi địa chỉ, nên phải tự cuộn.
    const reveal = (event: MouseEvent): void => {
      const link = (event.target as Element).closest('a');
      if (link?.getAttribute('href') === window.location.hash) scrollToMarked(content);
    };
    root.addEventListener('scroll', save);
    content.addEventListener('scroll', save);
    root.addEventListener('click', reveal);
    return () => {
      root.removeEventListener('scroll', save);
      content.removeEventListener('scroll', save);
      root.removeEventListener('click', reveal);
    };
  }, [page, main]);

  useLayoutEffect(() => {
    key.current = entryKey();
    const saved = positions.current.get(key.current);
    if (!saved && location.line && scrollToMarked(main.current)) return;
    main.current?.scrollTo(0, saved?.main ?? 0);
    page.current?.scrollTo(0, saved?.page ?? 0);
  }, [location, page, main]);
}

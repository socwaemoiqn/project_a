/**
 * @file Mảnh dùng chung của trang Cẩm Nang: khung một mục (hiện dần khi cuộn tới), lớp che tiết lộ nội dung và hàng thẻ chữ.
 * Dùng bởi các file Wiki*.tsx cùng thư mục. Dáng và chuyển động ở wiki.css.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Strings } from '../../data/locale';
import type { WikiSectionId } from '../../data/wikiText';

export const sectionId = (id: WikiSectionId): string => `wiki-${id}`;

/** Gắn `data-shown` khi phần tử lọt vào khung nhìn, một lần. */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      node.setAttribute('data-shown', '');
      observer.disconnect();
    }, { rootMargin: '0px 0px -6% 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={element} className={`wiki-reveal ${className}`} style={{ '--delay': `${delay}ms` } as CSSProperties}>{children}</div>;
}

export function Section({ id, index, strings, children }: { id: WikiSectionId; index: number; strings: Strings; children: ReactNode }) {
  const { name, lead } = strings.wiki.sections[id];
  return (
    <section id={sectionId(id)} data-section={id} className="wiki-section" aria-labelledby={`${sectionId(id)}-title`}>
      <Reveal className="wiki-heading">
        <span className="wiki-number" aria-hidden="true"><b>{index + 1}</b></span>
        <h2 id={`${sectionId(id)}-title`}>{name}</h2>
        <p>{lead}</p>
      </Reveal>
      {children}
    </section>
  );
}

export function CardRow({ cards, numbered = false }: { cards: readonly { title: string; text: string }[]; numbered?: boolean }) {
  return (
    <div className="wiki-grid">
      {cards.map(({ title, text }, index) => (
        <Reveal key={title} delay={index * 80}>
          <article className="wiki-card">
            {numbered && <span className="wiki-step" aria-hidden="true">{index + 1}</span>}
            <h4>{title}</h4>
            <p>{text}</p>
          </article>
        </Reveal>
      ))}
    </div>
  );
}

/** Che mờ phần tiết lộ cốt truyện cho tới khi người đọc bấm. */
export function Spoiler({ strings, children }: { strings: Strings; children: ReactNode }) {
  const [isShown, setShown] = useState(false);
  return (
    <div className="wiki-spoiler" data-shown={isShown || undefined}>
      <div className="wiki-spoiler-content" inert={!isShown}>{children}</div>
      {!isShown && (
        <button type="button" className="wiki-spoiler-cover" onClick={() => setShown(true)}>
          <small>{strings.wiki.spoiler}</small>{strings.wiki.spoilerShow}
        </button>
      )}
    </div>
  );
}

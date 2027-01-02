/**
 * @file Trang Cẩm Nang kín màn hình, mở từ menu chính: mục lục bên trái, chín mục bên phải, hai trục cuộn thư mở ra lúc vào.
 * Được `MenuScreens` nạp khi bấm nút. Nội dung ở các file Wiki*.tsx cùng thư mục, chữ ở src/data/wikiText.ts, dáng ở wiki.css.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CHARACTER_PRESETS } from '../../data/characterConfig';
import type { Strings } from '../../data/locale';
import type { WikiSectionId } from '../../data/wikiText';
import type { EventBus } from '../../engine/core/EventBus';
import type { EnemyPortraits } from '../../engine/entities/enemyPortraits';
import { Dialog } from '../Dialog';
import { IdleSprite } from '../IdleSprite';
import { WikiBattle, WikiControls, WikiStart } from './WikiBasics';
import { sectionId } from './WikiParts';
import { WikiFoes } from './WikiFoes';
import { WikiSkills } from './WikiSkills';
import { WikiVillage } from './WikiVillage';
import { WikiElements, WikiGrowth, WikiTips } from './WikiWorld';
import './wiki.css';

const SECTIONS: readonly WikiSectionId[] = ['start', 'controls', 'battle', 'skills', 'elements', 'foes', 'growth', 'village', 'tips'];
/** Số hạt linh khí bay ở đầu trang. */
const MOTES = 14;

const smooth = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

export default function WikiDialog({ bus, strings, onClose }: { bus: EventBus; strings: Strings; onClose: () => void }) {
  const { wiki } = strings;
  const scroller = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<WikiSectionId>('start');
  const [portraits, setPortraits] = useState<EnemyPortraits | null>(null);
  const sheet = CHARACTER_PRESETS.phamNhan.spriteSheet;

  useEffect(() => bus.on('portraits:change', setPortraits, { replay: true }), [bus]);

  useEffect(() => scroller.current?.focus(), []);

  const onScroll = (): void => {
    const view = scroller.current;
    if (!view) return;
    const end = view.scrollHeight - view.clientHeight;
    if (progress.current) progress.current.style.transform = `scaleX(${end > 0 ? view.scrollTop / end : 0})`;
    // Mục đang đọc là mục cuối cùng đã vượt qua một phần ba trên của khung. Cuộn kịch đáy thì là mục cuối.
    const line = view.getBoundingClientRect().top + view.clientHeight / 3;
    const passed = SECTIONS.filter((id) => (view.querySelector(`#${sectionId(id)}`)?.getBoundingClientRect().top ?? Infinity) <= line);
    setActive(view.scrollTop >= end - 2 ? SECTIONS[SECTIONS.length - 1] : passed.at(-1) ?? 'start');
  };

  const go = (id: WikiSectionId): void => {
    scroller.current?.querySelector(`#${sectionId(id)}`)?.scrollIntoView({ behavior: smooth(), block: 'start' });
  };

  return (
    <Dialog title={wiki.title} closeLabel={strings.close} isFull onClose={onClose}>
      <div className="wiki">
        <span ref={progress} className="wiki-progress" aria-hidden="true" />
        <nav className="wiki-toc" aria-label={wiki.contents}>
          <h2>{wiki.contents}</h2>
          {SECTIONS.map((id, index) => (
            <button key={id} type="button" style={{ '--order': index } as CSSProperties} aria-current={id === active || undefined} onClick={() => go(id)}>
              <span aria-hidden="true"><b>{index + 1}</b></span>{wiki.sections[id].name}
            </button>
          ))}
        </nav>
        <div ref={scroller} className="wiki-page" tabIndex={0} onScroll={onScroll}>
          <div className="wiki-hero">
            <span className="wiki-motes" aria-hidden="true">
              {Array.from({ length: MOTES }, (_, index) => <i key={index} style={{ '--i': index } as CSSProperties} />)}
            </span>
            <div className="wiki-hero-text">
              <small>{strings.title}</small>
              <p className="wiki-hero-title">{wiki.heroLine}</p>
              <p>{wiki.heroText}</p>
              <button type="button" onClick={() => go('start')}>{wiki.heroStart} ↓</button>
            </div>
            <div className="wiki-hero-figure">
              <span className="wiki-array" aria-hidden="true" />
              {sheet && <IdleSprite sheet={sheet} className="wiki-sprite" />}
            </div>
          </div>
          <WikiStart strings={strings} />
          <WikiControls strings={strings} />
          <WikiBattle strings={strings} />
          <WikiSkills strings={strings} />
          <WikiElements strings={strings} />
          <WikiFoes strings={strings} portraits={portraits} />
          <WikiGrowth strings={strings} />
          <WikiVillage strings={strings} />
          <WikiTips strings={strings} />
        </div>
        <span className="wiki-rod" data-side="left" aria-hidden="true" />
        <span className="wiki-rod" data-side="right" aria-hidden="true" />
      </div>
    </Dialog>
  );
}

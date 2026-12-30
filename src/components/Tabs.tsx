/**
 * @file Hàng tab dùng chung cho các bảng, có vạch vàng trượt dưới tab đang mở. Phím mũi tên trái, phải đổi tab.
 * Dùng ở `LoadoutDialog` và `CharacterDialog`. Phần nội dung do nơi gọi vẽ, gắn `role="tabpanel"` và `id` bằng `panelId`. Dáng ở `.tabs` trong global.css.
 */
import type { CSSProperties, KeyboardEvent } from 'react';

interface TabsProps<T extends string> {
  /** `hasDot` hiện chấm nhắc cạnh tên tab. */
  tabs: readonly { id: T; label: string; hasDot?: boolean }[];
  active: T;
  label: string;
  /** `id` của phần nội dung mà hàng tab này điều khiển. */
  panelId: string;
  onChange: (id: T) => void;
}

export function Tabs<T extends string>({ tabs, active, label, panelId, onChange }: TabsProps<T>) {
  const index = tabs.findIndex(({ id }) => id === active);

  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    event.currentTarget.querySelectorAll('button')[next]?.focus();
  };

  return (
    <div
      className="tabs"
      role="tablist"
      aria-label={label}
      style={{ '--tab-count': tabs.length, '--tab-index': index } as CSSProperties}
      onKeyDown={move}
    >
      {tabs.map(({ id, label: name, hasDot }) => (
        <button
          key={id}
          type="button"
          role="tab"
          data-tab={id}
          aria-selected={id === active}
          aria-controls={panelId}
          tabIndex={id === active ? 0 : -1}
          onClick={() => onChange(id)}
        >
          {name}
          {hasDot && <i className="tab-dot" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

/**
 * @file Khung kín màn hình dùng chung cho Túi đồ và Thương Các: tranh nền, tiêu đề kèm số Linh Thạch, vùng món bên trái và khung chi tiết bên phải.
 * `InventoryDialog` và `ShopDialog` đưa nội dung vào; khung này không biết đang là túi hay quầy hàng. Dáng ở `.goods` trong global.css.
 */
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { CHARACTER_SCREEN } from '../data/characterScreen';
import type { GradeRank } from '../data/grades';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import { Dialog } from './Dialog';
import { gradeProps } from './gradeProps';
import { StoneIcon } from './TitleAssets';

interface GoodsScreenProps {
  title: string;
  strings: Strings;
  stones: number;
  onClose: () => void;
  hint?: string;
  closeKey?: string;
  /** Vùng chọn món. Mỗi món là một nút mang `data-item`, món đang xem mang thêm `aria-pressed`. */
  children: ReactNode;
  /** Nội dung khung bên phải của món đang xem. */
  detail: ReactNode;
  /** Nút chính ở đáy khung bên phải. */
  action?: ReactNode;
  /** Số lần số dư vừa tăng: đổi là số dư loé vàng một nhịp. */
  flash?: number;
  /** Bỏ khung bên phải, vùng nội dung chiếm trọn bề ngang (trang Luyện đan). */
  isWide?: boolean;
  /** Đang chọn nhiều món: phím mũi tên chỉ dời focus, Enter mới chọn hoặc bỏ. */
  isMulti?: boolean;
  /** Hàng tab đứng cạnh tiêu đề, cho màn có nhiều trang. */
  tabs?: ReactNode;
  /** Đang ở một chế độ phụ: nút lui ở góc trái, Esc lui thay vì đóng. */
  back?: { label: string; onBack: () => void };
}

export function GoodsScreen({ title, strings, stones, onClose, hint, closeKey, children, detail, action, flash, isWide, isMulti, back, tabs }: GoodsScreenProps) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => body.current?.querySelector<HTMLElement>('[data-item][aria-pressed="true"]')?.focus(), []);

  /** Phím mũi tên đi giữa các món như bấm chuột. */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-item]')];
    const index = items.indexOf(event.target as HTMLButtonElement);
    if (step === 0 || index < 0) return;
    event.preventDefault();
    const next = items[(index + step + items.length) % items.length];
    next.focus();
    if (!isMulti) next.click();
  };

  const wallet = (
    <p key={flash ?? 0} className="goods-wallet" title={strings.stonesTotal} data-flash={flash ? true : undefined}>
      <StoneIcon /><b>{formatNumber(stones, strings)}</b> {strings.stones}
    </p>
  );
  return (
    <Dialog title={title} closeLabel={strings.close} onClose={onClose} isFull headerTabs={tabs ? <>{tabs}{wallet}</> : wallet} hint={hint} closeKey={closeKey} back={back}>
      <div ref={body} className={isWide ? 'goods goods-wide' : 'goods'} onKeyDown={onKeyDown}>
        <img className="goods-art" src={CHARACTER_SCREEN.art} alt="" draggable={false} />
        <div className="goods-main">{children}</div>
        {!isWide && (
          <aside className="stage-panel goods-panel">
            <div className="stage-info">{detail}</div>
            {action}
          </aside>
        )}
      </div>
    </Dialog>
  );
}

/** Một ô chọn món. `rank` là phẩm cấp, tô viền, hình và chữ của ô; không có thì ô trung tính. Món đang chọn được đánh dấu bằng bốn góc móc trắng. */
export function GoodsSlot({ label, icon, count, rank, isActive, isDisabled, onPick, onUse, children }: {
  label: string;
  icon: ReactNode;
  count?: number;
  rank?: GradeRank;
  isActive: boolean;
  /** Không chọn được, vẫn focus được để đọc tên. */
  isDisabled?: boolean;
  onPick: () => void;
  /** Nhấp đúp: làm luôn việc chính của món. */
  onUse?: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button" className="goods-slot" data-item data-empty={count === 0 || undefined}
      aria-pressed={isActive} aria-disabled={isDisabled || undefined} aria-label={count === undefined ? label : `${label} × ${count}`} title={label}
      {...gradeProps(rank)}
      onClick={onPick} onDoubleClick={onUse}
    >
      {icon}
      {count !== undefined && <b>{count}</b>}
      {children}
    </button>
  );
}

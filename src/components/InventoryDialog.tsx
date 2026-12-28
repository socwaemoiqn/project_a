/**
 * @file Túi đồ ở thôn (phím B), kín màn hình: tab lọc và lưới ô bên trái, chi tiết món đang chọn bên phải (tỉ lệ boss rơi, nút ghép linh dược).
 * Tab Trang bị để trống cho tới khi có Phase 9B. `VillageHUD` mở, khung ở `GoodsScreen`. Ghép gửi `cmd:herb-fuse`; số liệu ở src/data/herbs.ts, luật ở src/engine/systems/Inventory.ts.
 */
import { useState } from 'react';
import { HERB_GRADES, HERBS, type HerbGrade } from '../data/herbs';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { nextGrade } from '../engine/systems/Inventory';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { gradeProps, herbRank } from './gradeProps';
import { HerbIcon, PillIcon } from './HerbIcon';
import { Tabs } from './Tabs';

interface InventoryDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ô lưu đang dùng, null là ô trống. */
  save: SaveData | null;
  onClose: () => void;
}

/** Số ô của lưới. Chỉ để bày, chưa phải giới hạn sức chứa. */
const SLOTS = 40;
const TABS = ['all', 'equipment', 'herbs', 'pills'] as const;
type BagTab = (typeof TABS)[number];
type Item = HerbGrade | 'pill';
const ITEMS: Readonly<Record<BagTab, readonly Item[]>> = {
  all: [...HERB_GRADES, 'pill'],
  equipment: [],
  herbs: HERB_GRADES,
  pills: ['pill'],
};

export function InventoryDialog({ bus, strings, save, onClose }: InventoryDialogProps) {
  const text = strings.herbs;
  const [tab, setTab] = useState<BagTab>('all');
  const [picked, setPicked] = useState<Item>(HERB_GRADES[0]);
  const items = ITEMS[tab];
  const item = items.includes(picked) ? picked : items[0];
  const countOf = (id: Item): number => (id === 'pill' ? save?.foundationPills ?? 0 : save?.herbs[id] ?? 0);
  const nameOf = (id: Item): string => (id === 'pill' ? text.pill : text.names[id]);
  const iconOf = (id: Item) => (id === 'pill' ? <PillIcon /> : <HerbIcon grade={id} />);
  const rankOf = (id: Item) => (id === 'pill' ? undefined : herbRank(id));
  const next = item && item !== 'pill' ? nextGrade(item) : null;

  const detail = item ? (
    <>
      <div className="goods-graded" data-empty={countOf(item) === 0 || undefined} {...gradeProps(rankOf(item))}>
        <div className="goods-hero">{iconOf(item)}</div>
        <h2>{nameOf(item)}</h2>
      </div>
      <p>{item === 'pill' ? text.pillText : text.herbText}</p>
      <p>{text.owned.replace('{count}', String(countOf(item)))}</p>
      {item !== 'pill' && <p>{text.rate.replace('{percent}', String(HERBS.drop[item]))}</p>}
      {next && <p>{text.fuseInfo.replace('{count}', String(HERBS.fuse)).replace('{name}', text.names[next])}</p>}
      {item !== 'pill' && !next && <p>{text.highest}</p>}
    </>
  ) : (
    <p>{text.equipmentSoon}</p>
  );

  return (
    <GoodsScreen
      title={text.bag} strings={strings} stones={save?.stones ?? 0} onClose={onClose} hint="B / Esc" closeKey="KeyB"
      detail={detail}
      action={next && item !== 'pill' && (
        // `aria-disabled` chứ không `disabled`: nút tắt hẳn thì mất focus và phím B không đóng được bảng. Cửa giao dịch tự từ chối khi thiếu.
        <button type="button" className="stage-enter" aria-disabled={countOf(item) < HERBS.fuse} onClick={() => bus.emit('cmd:herb-fuse', { grade: item })}>
          {text.fuse.replace('{count}', String(HERBS.fuse))}
        </button>
      )}
    >
      <Tabs tabs={TABS.map((id) => ({ id, label: text.tabs[id] }))} active={tab} label={text.bag} panelId="bag-slots" onChange={setTab} />
      <div id="bag-slots" role="tabpanel" className="goods-grid">
        {items.map((id) => (
          <GoodsSlot
            key={id} label={nameOf(id)} icon={iconOf(id)} count={countOf(id)} isActive={id === item}
            rank={rankOf(id)} onPick={() => setPicked(id)}
          />
        ))}
        {Array.from({ length: SLOTS - items.length }, (_, index) => <span key={index} className="goods-empty" aria-hidden="true" />)}
      </div>
      <p className="goods-note">{tab === 'equipment' ? text.equipmentSoon : text.note}</p>
    </GoodsScreen>
  );
}

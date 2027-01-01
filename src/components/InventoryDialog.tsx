/**
 * @file Túi đồ ở thôn (phím B), kín màn hình: tab lọc và lưới ô bên trái, chi tiết món đang chọn bên phải (tỉ lệ boss rơi, nút ghép linh dược).
 * Tab Trang bị là `GearGrid`, chi tiết là `GearDetail`. `VillageHUD` mở, khung ở `GoodsScreen`. Ghép gửi `cmd:herb-fuse`; số liệu ở src/data/herbs.ts, luật ở src/engine/systems/Inventory.ts.
 */
import { useEffect, useState } from 'react';
import { HERB_GRADES, HERBS, type HerbGrade } from '../data/herbs';
import { CRYSTAL_LEVELS, CRYSTAL_REALMS } from '../data/enhance';
import { emptyGearBag, slotOf } from '../data/gear';
import type { Strings } from '../data/locale';
import { useSettings } from './useSettings';
import { viewGear } from './GearFilter';
import { equippedItems } from '../engine/systems/Gear';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { nextGrade } from '../engine/systems/Inventory';
import { GearActions, GearGrid } from './GearBag';
import { GearDetail } from './GearDetail';
import { CrystalIcon } from './CrystalIcon';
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
  /** Mở màn Chế tạo, kèm món đang chọn nếu có. */
  onCraft: (uid?: number) => void;
}

/** Số ô của lưới. Chỉ để bày, chưa phải giới hạn sức chứa. */
const SLOTS = 40;
const TABS = ['all', 'equipment', 'herbs', 'pills', 'crystals'] as const;
type BagTab = (typeof TABS)[number];
type Item = HerbGrade | 'pill';
const ITEMS: Readonly<Record<BagTab, readonly Item[]>> = {
  all: [...HERB_GRADES, 'pill'],
  equipment: [],
  herbs: HERB_GRADES,
  pills: ['pill'],
  crystals: [],
};

export function InventoryDialog({ bus, strings, save, onClose, onCraft }: InventoryDialogProps) {
  const text = strings.herbs;
  const [tab, setTab] = useState<BagTab>('all');
  const [picked, setPicked] = useState<Item>(HERB_GRADES[0]);
  const [pickedGear, setPickedGear] = useState<number>();
  const { gearFilter, gearSort } = useSettings(bus);
  const [values, setValues] = useState<EngineEvents['progress:change']['stats']['values'] | null>(null);
  useEffect(() => bus.on('progress:change', ({ stats }) => setValues(stats.values), { replay: true }), [bus]);
  const bag = save?.gear ?? emptyGearBag();
  const isGear = tab === 'equipment';
  // Món đang xem phải là món còn thấy: đang mặc, hoặc qua được bộ lọc.
  const stored = bag.items.filter((each) => bag.equipped[slotOf(each.id)] !== each.uid);
  const shown = viewGear(bag, stored, gearFilter, gearSort, values);
  const visible = [...equippedItems(bag), ...shown];
  const gear = visible.find((each) => each.uid === pickedGear) ?? visible[0];
  const worn = gear && bag.items.find((each) => each.uid === bag.equipped[slotOf(gear.id)]);
  const items = ITEMS[tab];
  const item = items.includes(picked) ? picked : items[0];
  const countOf = (id: Item): number => (id === 'pill' ? save?.foundationPills ?? 0 : save?.herbs[id] ?? 0);
  const nameOf = (id: Item): string => (id === 'pill' ? text.pill : text.names[id]);
  const iconOf = (id: Item) => (id === 'pill' ? <PillIcon /> : <HerbIcon grade={id} />);
  const rankOf = (id: Item) => (id === 'pill' ? undefined : herbRank(id));
  const next = item && item !== 'pill' ? nextGrade(item) : null;

  const isCrystal = tab === 'crystals';
  const detail = isCrystal ? <p>{strings.craft.realmRule}</p> : isGear ? (
    gear ? <GearDetail strings={strings} item={gear} worn={worn?.uid === gear.uid ? undefined : worn} bag={bag} /> : <p>{strings.gear.empty}</p>
  ) : item ? (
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
  ) : null;

  return (
    <GoodsScreen
      title={text.bag} strings={strings} stones={save?.stones ?? 0} onClose={onClose} hint="B / Esc" closeKey="KeyB"
      detail={detail}
      action={isCrystal ? <button type="button" className="stage-enter" onClick={() => onCraft()}>{strings.craft.title}</button> : isGear ? gear && <GearActions bus={bus} strings={strings} bag={bag} item={gear} stones={save?.stones ?? 0} isFoundation={(save?.foundation ?? null) !== null} onCraft={() => onCraft(gear.uid)} /> : next && item !== 'pill' && (
        // `aria-disabled` chứ không `disabled`: nút tắt hẳn thì mất focus và phím B không đóng được bảng. Cửa giao dịch tự từ chối khi thiếu.
        <button type="button" className="stage-enter" aria-disabled={countOf(item) < HERBS.fuse} onClick={() => bus.emit('cmd:herb-fuse', { grade: item })}>
          {text.fuse.replace('{count}', String(HERBS.fuse))}
        </button>
      )}
    >
      <Tabs tabs={TABS.map((id) => ({ id, label: id === 'crystals' ? strings.craft.crystals : text.tabs[id] }))} active={tab} label={text.bag} panelId="bag-slots" onChange={setTab} />
      {isCrystal ? (
        <div id="bag-slots" role="tabpanel" className="craft-body">
          {CRYSTAL_REALMS.map((realm) => (
            <div key={realm} className="craft-rack">
              <span>{strings.craft.realms[realm]}</span>
              {Array.from({ length: CRYSTAL_LEVELS }, (_, index) => {
                const count = save?.crystals[realm - 1][index] ?? 0;
                return (
                  <span key={index} className="craft-cell" data-empty={count === 0 || undefined} title={strings.craft.crystal.replace('{level}', String(index + 1))}>
                    <CrystalIcon level={index + 1} realm={realm} /><b>{count}</b>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      ) : isGear ? <GearGrid bus={bus} strings={strings} bag={bag} stored={stored} shown={shown} filter={gearFilter} sort={gearSort} picked={gear?.uid} onPick={setPickedGear} /> : (
      <>
      <div id="bag-slots" role="tabpanel" className="goods-grid">
        {items.map((id) => (
          <GoodsSlot
            key={id} label={nameOf(id)} icon={iconOf(id)} count={countOf(id)} isActive={id === item}
            rank={rankOf(id)} onPick={() => setPicked(id)}
          />
        ))}
        {Array.from({ length: SLOTS - items.length }, (_, index) => <span key={index} className="goods-empty" aria-hidden="true" />)}
      </div>
      <p className="goods-note">{text.note}</p>
      </>
      )}
    </GoodsScreen>
  );
}

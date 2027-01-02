/**
 * @file Túi đồ ở thôn (phím B), kín màn hình: tab lọc và lưới món đang có bên trái, chi tiết kèm nguồn thu thập bên phải.
 * Tab Trang bị là `GearGrid`, chi tiết là `GearDetail`; đang Bán nhiều thì khung phải là `GearSell`. Ghép và luyện làm ở màn Chế tạo, túi chỉ dẫn sang; riêng ghép linh dược Hậu sơn (`cmd:herb-fuse`) làm ngay ở đây.
 * `VillageHUD` mở, khung ở `GoodsScreen`; số liệu ở src/data/herbs.ts, alchemy.ts, enhance.ts.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { ALCHEMY, MATERIAL_COLORS, MATERIAL_IDS, PILL_IDS, PILLS, YAO_CORE, type MaterialId, type PillId } from '../data/alchemy';
import { CRYSTAL_DROP, CRYSTAL_FUSE, CRYSTAL_LEVELS, CRYSTAL_REALMS, CRYSTAL_SHOP, noCrystals } from '../data/enhance';
import { emptyGearBag, slotOf } from '../data/gear';
import { HERB_GRADES, HERB_STAGES, HERBS, type HerbGrade } from '../data/herbs';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { equippedItems, isSellable } from '../engine/systems/Gear';
import { nextGrade } from '../engine/systems/Inventory';
import { ElixirIcon, MaterialIcon, YaoCoreIcon } from './AlchemyIcons';
import type { CraftTarget } from './CraftDialog';
import { CrystalInfo, CrystalRacks, type CrystalPick } from './CrystalForge';
import { GearActions, GearGrid } from './GearBag';
import { GearDetail } from './GearDetail';
import { GearSellActions, GearSellSummary } from './GearSell';
import { viewGear } from './GearFilter';
import { formatNumber } from './formatNumber';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { gradeProps, herbRank } from './gradeProps';
import { HerbIcon, PillIcon } from './HerbIcon';
import { PreviewBox } from './PreviewBox';
import { Tabs } from './Tabs';
import { useSettings } from './useSettings';

interface InventoryDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ô lưu đang dùng, null là ô trống. */
  save: SaveData | null;
  onClose: () => void;
  /** Mở màn Chế tạo, đúng trang và món đang xem. */
  onCraft: (target: CraftTarget) => void;
  /** Mở bảng Chọn Ải. */
  onStages: () => void;
}

const TABS = ['all', 'equipment', 'herbs', 'pills', 'crystals'] as const;
type BagTab = (typeof TABS)[number];
type Item = HerbGrade | 'foundation' | 'yaoCore' | MaterialId | PillId;
const ITEMS: Readonly<Record<BagTab, readonly Item[]>> = {
  all: ['yaoCore', ...HERB_GRADES, ...MATERIAL_IDS, 'foundation', ...PILL_IDS],
  equipment: [],
  herbs: ['yaoCore', ...HERB_GRADES, ...MATERIAL_IDS],
  pills: ['foundation', ...PILL_IDS],
  crystals: [],
};
/** Lưới luôn đủ chừng này ô, thiếu món thì bày ô trống mờ. */
const SLOTS = 30;
const isHerb = (id: Item): id is HerbGrade => (HERB_GRADES as readonly string[]).includes(id);
const isMaterial = (id: Item): id is MaterialId => (MATERIAL_IDS as readonly string[]).includes(id);

/** Những nơi ra một viên Huyền Tinh, đọc từ đúng số liệu rơi, ghép, tách và giá bán. */
function crystalSources({ realm, level }: CrystalPick, strings: Strings): string[] {
  const text = strings.bagView.from;
  const { minion, champion, boss, hardStage } = CRYSTAL_DROP;
  const within = ([low, high]: readonly number[], bonus = 0): boolean => level >= low && level <= high + bonus;
  const chapter = text.chapter.replace('{chapter}', String(realm));
  return [
    within(minion.level) && `${text.minion} (${chapter})`,
    within(champion.level) && `${text.champion} (${chapter})`,
    within(boss.level, hardStage.bonus) && `${text.boss} (${chapter})`,
    text.extract,
    level > 1 && text.fuse.replace('{count}', String(CRYSTAL_FUSE)).replace('{level}', String(level - 1)),
    level < CRYSTAL_LEVELS && text.split.replace('{level}', String(level + 1)),
    realm === CRYSTAL_SHOP.realm && level === CRYSTAL_SHOP.level && text.shop,
  ].filter((line): line is string => typeof line === 'string');
}

function itemSources(id: Item, strings: Strings): string[] {
  const text = strings.bagView.from;
  if (id === 'foundation') return [text.shop];
  if (id === 'yaoCore') return [text.yaoBoss];
  if (isMaterial(id)) return dropStages(id, strings);
  if (isHerb(id)) {
    const grade = HERB_GRADES.indexOf(id);
    return [
      ...HERB_STAGES.map((stage) => text.herbBoss.replace('{stage}', strings.stages[stage]).replace('{percent}', String(HERBS.drops[stage][id]))),
      ...(grade > 0 ? [text.fuse.replace('{count}', String(HERBS.fuse)).replace('{level}', strings.herbs.names[HERB_GRADES[grade - 1]])] : []),
    ];
  }
  const recipe = ALCHEMY.earlyRecipe.recipes.includes(id) ? text.recipeEarly : PILLS[id].price === null ? text.recipeDrop : text.recipeShop;
  return [text.brew, recipe];
}

/** Tên các ải rơi một loại linh dược, mỗi ải một thẻ. */
const dropStages = (id: MaterialId, strings: Strings): string[] => Object.entries(ALCHEMY.stageMaterial)
  .filter(([, material]) => material === id).map(([stage]) => strings.stages[stage as keyof Strings['stages']]);

const SORTS = ['grade', 'count', 'name'] as const;

/** Mục "Dùng cho" hoặc "Công dụng" của món đang xem. */
function Usage({ item, strings, save }: { item: Item; strings: Strings; save: SaveData | null }) {
  const view = strings.bagView;
  const alchemy = strings.alchemy;
  let body: ReactNode;
  if (isMaterial(item)) {
    body = (
      <ul className="bag-chips">
        {PILL_IDS.filter((pill) => PILLS[pill].materials[item]).map((pill) => {
          const isKnown = save?.recipes.includes(pill) ?? false;
          return <li key={pill} data-off={!isKnown || undefined}><ElixirIcon id={pill} />{alchemy.pills[pill]}<small>{isKnown ? view.learned : view.unlearned}</small></li>;
        })}
      </ul>
    );
  } else if (item === 'yaoCore') {
    body = (
      <>
        <p>{view.yaoText}</p>
        <ul className="bag-chips"><li>{view.yaoUse}</li></ul>
      </>
    );
  } else if (item === 'foundation' || isHerb(item)) {
    body = (
      <>
        <p>{item === 'foundation' ? strings.herbs.pillText : strings.herbs.herbText}</p>
        <ul className="bag-chips"><li>{view.breakUse}</li></ul>
      </>
    );
  } else {
    const slot = save?.carried.indexOf(item) ?? -1;
    body = (
      <>
        <p>{alchemy.effects[item]}</p>
        <p className="craft-small">{!PILLS[item].use ? view.notBattle : slot < 0 ? view.notCarried : view.inSlot.replaceAll('{key}', String(slot + 1))}</p>
      </>
    );
  }
  return (
    <section className="bag-usage">
      <h3 className="gear-group">{isMaterial(item) || item === 'foundation' || item === 'yaoCore' || isHerb(item) ? view.usedFor : view.effect}</h3>
      {body}
    </section>
  );
}

function Sources({ strings, lines }: { strings: Strings; lines: readonly string[] }) {
  return (
    <section className="bag-sources">
      <h3 className="gear-group">{strings.bagView.sources}</h3>
      <ul className="bag-chips">{lines.map((line) => <li key={line}>{line}</li>)}</ul>
    </section>
  );
}

/** Tab không có gì: hình, câu nói rõ, cách kiếm và một nút đi thẳng tới đó. */
function EmptyBag({ title, hint, action, onAction }: { title: string; hint: string; action: string; onAction: () => void }) {
  return (
    <div className="bag-empty">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M22 18c-9 8-14 16-14 26 0 10 10 15 24 15s24-5 24-15c0-10-5-18-14-26z" />
        <path d="M22 18l-5-10c6 3 9 0 15 0s9 3 15 0l-5 10z" />
        <circle cx="32" cy="40" r="7" />
      </svg>
      <h2>{title}</h2>
      <p>{hint}</p>
      <button type="button" className="stage-enter" onClick={onAction}>{action}</button>
    </div>
  );
}

export function InventoryDialog({ bus, strings, save, onClose, onCraft, onStages }: InventoryDialogProps) {
  const text = strings.herbs;
  const view = strings.bagView;
  const [tab, setTab] = useState<BagTab>('all');
  const [picked, setPicked] = useState<Item>(HERB_GRADES[0]);
  const [pickedGear, setPickedGear] = useState<number>();
  /** Chế độ Bán nhiều: các món đang tích, và câu hỏi xác nhận có đang mở không. */
  const [selling, setSelling] = useState<ReadonlySet<number> | null>(null);
  const [isAsking, setAsking] = useState(false);
  const [soldTimes, setSoldTimes] = useState(0);
  const isSelling = selling !== null;
  // Nút vừa bấm biến mất khi đổi chế độ: trả focus vào lưới, không thì phím lọt xuống game.
  useEffect(() => {
    if (!document.activeElement?.closest('dialog')) document.querySelector<HTMLElement>('.goods [data-item]:not([aria-disabled])')?.focus();
  }, [isSelling, isAsking, soldTimes]);
  const stopSelling = () => { setSelling(null); setAsking(false); };
  const [crystal, setCrystal] = useState<CrystalPick>({ realm: 2, level: 1 });
  const [showEmpty, setShowEmpty] = useState(false);
  const crystals = save?.crystals ?? noCrystals();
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

  const countOf = (id: Item): number => (id === 'foundation' ? save?.foundationPills ?? 0
    : id === 'yaoCore' ? save?.yaoCores ?? 0 : isHerb(id) ? save?.herbs[id] ?? 0 : isMaterial(id) ? save?.materials[id] ?? 0 : save?.elixirs[id] ?? 0);
  const nameOf = (id: Item): string => (id === 'foundation' ? text.pill
    : id === 'yaoCore' ? strings.alchemy.yaoCore : isHerb(id) ? text.names[id] : isMaterial(id) ? strings.alchemy.materials[id] : strings.alchemy.pills[id]);
  const iconOf = (id: Item): ReactNode => (id === 'foundation' ? <PillIcon />
    : id === 'yaoCore' ? <YaoCoreIcon /> : isHerb(id) ? <HerbIcon grade={id} /> : isMaterial(id) ? <MaterialIcon id={id} /> : <ElixirIcon id={id} />);
  const rankOf = (id: Item) => (isHerb(id) ? herbRank(id) : undefined);
  const [sort, setSort] = useState<(typeof SORTS)[number]>('grade');
  const items = ITEMS[tab].filter((id) => countOf(id) > 0).sort((a, b) => (sort === 'count' ? countOf(b) - countOf(a)
    : sort === 'name' ? nameOf(a).localeCompare(nameOf(b), strings.numberLocale) : (rankOf(b) ?? 0) - (rankOf(a) ?? 0)));
  const item = items.includes(picked) ? picked : items[0];

  const isCrystal = tab === 'crystals';
  // Viên đang xem: viên đang chọn, hoặc viên đầu tiên còn có khi viên đó đã hết và đang ẩn.
  const firstOwned = CRYSTAL_REALMS.flatMap((realm) => crystals[realm - 1].map((count, index) => ({ realm, level: index + 1, count }))).find(({ count }) => count > 0);
  const stone = showEmpty || crystals[crystal.realm - 1][crystal.level - 1] > 0 || !firstOwned ? crystal : firstOwned;

  const empty = (kind: 'crystals' | 'herbs' | 'pills' | 'all') => {
    const toAlchemy = kind === 'pills';
    return (
      <EmptyBag
        title={view.empty[kind]} hint={view.hint[kind]}
        action={toAlchemy ? view.toAlchemy : view.toStages}
        onAction={toAlchemy ? () => onCraft({ tab: 'alchemy' }) : onStages}
      />
    );
  };

  /** Món đang tích còn trong túi và còn bán được. */
  const chosen = selling ? stored.filter((each) => selling.has(each.uid) && isSellable(bag, each)) : [];

  let detail: ReactNode = null;
  let action: ReactNode = null;
  if (isGear && selling) {
    detail = <GearSellSummary strings={strings} items={chosen} />;
    action = (
      <GearSellActions
        strings={strings} items={chosen} isAsking={isAsking} onAsk={setAsking} onCancel={stopSelling}
        onSell={() => {
          bus.emit('cmd:gear-sell-many', { uids: chosen.map((each) => each.uid) });
          stopSelling();
          setSoldTimes(soldTimes + 1);
        }}
      />
    );
  } else if (isCrystal) {
    // Túi trống vẫn bày viên đang chọn, để khung phải chỉ được chỗ kiếm.
    detail = <><CrystalInfo strings={strings} owned={crystals} picked={stone} /><Sources strings={strings} lines={crystalSources(stone, strings)} /></>;
    if (firstOwned || showEmpty) action = <button type="button" className="stage-enter gear-main" onClick={() => onCraft({ tab: 'fuse', crystal: stone })}>{view.toFuse}</button>;
  } else if (isGear) {
    detail = gear ? <GearDetail strings={strings} item={gear} worn={worn?.uid === gear.uid ? undefined : worn} bag={bag} /> : <p>{strings.gear.empty}</p>;
    action = gear && <GearActions bus={bus} strings={strings} bag={bag} item={gear} stones={save?.stones ?? 0} isFoundation={(save?.foundation ?? null) !== null} onCraft={() => onCraft({ item: gear.uid })} onSellMany={() => setSelling(new Set())} />;
  } else if (!item) {
    detail = <p className="craft-small">{view.nothing}</p>;
  } else {
    const next = isHerb(item) ? nextGrade(item) : null;
    const tint = isMaterial(item) ? MATERIAL_COLORS[item] : item === 'yaoCore' ? YAO_CORE.color : item === 'foundation' || isHerb(item) ? undefined : PILLS[item].color;
    detail = (
      <>
        <div className="goods-graded" {...gradeProps(rankOf(item))}>
          <PreviewBox tint={tint}>{iconOf(item)}</PreviewBox>
          <h2>{nameOf(item)}</h2>
        </div>
        <p className="bag-lore">{view.lore[item]}</p>
        <p className="bag-have">{view.have.replace('{count}', formatNumber(countOf(item), strings))}</p>
        <Usage item={item} strings={strings} save={save} />
        {next && <p>{text.fuseInfo.replace('{count}', String(HERBS.fuse)).replace('{name}', text.names[next])}</p>}
        {isHerb(item) && !next && <p>{text.highest}</p>}
        <Sources strings={strings} lines={itemSources(item, strings)} />
      </>
    );
    if (isHerb(item)) {
      // `aria-disabled` chứ không `disabled`: nút tắt hẳn thì mất focus và phím B không đóng được bảng. Cửa giao dịch tự từ chối khi thiếu.
      action = next && (
        <button type="button" className="stage-enter" aria-disabled={countOf(item) < HERBS.fuse} onClick={() => bus.emit('cmd:herb-fuse', { grade: item })}>
          {text.fuse.replace('{count}', String(HERBS.fuse))}
        </button>
      );
    } else if (isMaterial(item)) {
      const recipe = PILL_IDS.find((id) => PILLS[id].materials[item]);
      action = <button type="button" className="stage-enter gear-main" onClick={() => onCraft({ tab: 'alchemy', pill: recipe })}>{view.toAlchemy}</button>;
    } else if (item !== 'foundation' && item !== 'yaoCore') {
      const isCarried = save?.carried.includes(item) ?? false;
      const isFull = !isCarried && !(save?.carried.includes(null) ?? true);
      action = (
        <div className="gear-actions alchemy-actions">
          {PILLS[item].use && (
            <button type="button" className="stage-enter gear-main" aria-disabled={isFull} aria-pressed={isCarried} onClick={() => !isFull && bus.emit('cmd:alchemy-carry', { id: item })}>
              {isCarried ? strings.alchemy.carrying : isFull ? strings.alchemy.carryFull : strings.alchemy.carry}
            </button>
          )}
          <button type="button" onClick={() => onCraft({ tab: 'alchemy', pill: item })}>{view.toAlchemy}</button>
        </div>
      );
    }
  }

  return (
    <GoodsScreen title={text.bag} strings={strings} stones={save?.stones ?? 0} onClose={onClose} hint="B / Esc" closeKey="KeyB" detail={detail} action={action}
      flash={soldTimes} isMulti={isGear && isSelling} back={isGear && isSelling ? { label: strings.gear.sellStop, onBack: () => (isAsking ? setAsking(false) : stopSelling()) } : undefined}
    >
      <div className="bag-bar">
        <Tabs tabs={TABS.map((id) => ({ id, label: id === 'crystals' ? strings.craft.crystals : text.tabs[id] }))} active={tab} label={text.bag} panelId="bag-slots" onChange={(next) => { stopSelling(); setTab(next); }} />
        <span className="bag-count" data-hidden={isGear || isCrystal || undefined}>{view.kinds.replace('{count}', String(items.length))}</span>
        <button type="button" className="bag-sort" data-hidden={isGear || isCrystal || undefined} onClick={() => setSort(SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length])}>{view.sort}: {view.sorts[sort]}</button>
      </div>
      {isCrystal ? (
        <div id="bag-slots" role="tabpanel" className="craft-body bag-body">
          <label className="bag-toggle">
            <input type="checkbox" checked={showEmpty} onChange={(event) => setShowEmpty(event.target.checked)} />
            {view.showEmpty}
          </label>
          {firstOwned || showEmpty ? <CrystalRacks strings={strings} owned={crystals} picked={stone} onPick={setCrystal} hideEmpty={!showEmpty} /> : empty('crystals')}
        </div>
      ) : isGear ? <GearGrid bus={bus} strings={strings} bag={bag} stored={stored} shown={shown} filter={gearFilter} sort={gearSort} picked={gear?.uid} onPick={setPickedGear} selling={selling} onSelling={(next) => { setSelling(next); setAsking(false); }} />
        : items.length === 0 ? <div id="bag-slots" role="tabpanel" className="craft-body bag-body">{empty(tab as 'herbs' | 'pills' | 'all')}</div> : (
          <>
            <div id="bag-slots" role="tabpanel" className="goods-grid bag-grid">
              {items.map((id) => (
                <GoodsSlot key={id} label={nameOf(id)} icon={iconOf(id)} count={countOf(id)} isActive={id === item} rank={rankOf(id)} onPick={() => setPicked(id)}>
                  <i className="bag-accent" style={{ background: isHerb(id) ? undefined : isMaterial(id) ? MATERIAL_COLORS[id] : id === 'yaoCore' ? YAO_CORE.color : id === 'foundation' ? undefined : PILLS[id].color }} />
                </GoodsSlot>
              ))}
              {Array.from({ length: Math.max(0, SLOTS - items.length) }, (_, index) => <span key={index} className="goods-empty" aria-hidden="true" />)}
            </div>
          </>
        )}
    </GoodsScreen>
  );
}

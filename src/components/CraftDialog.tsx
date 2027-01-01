/**
 * @file Màn Chế tạo ở thôn và Phường thị (phím H), kín màn hình: Cường hoá, Chuyển cường hoá, Tách Huyền Tinh, Ghép Huyền Tinh;
 * Luyện đan (`AlchemyForge`); Luyện pháp bảo còn khoá. `VillageHUD` mở (cả từ nút Cường hoá ở Túi đồ), khung ở `GoodsScreen`.
 * Gửi `cmd:gear-enhance`, `cmd:gear-transfer`, `cmd:gear-extract`, `cmd:crystal-fuse`; luật ở src/engine/systems/Enhance.ts.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { activationsOf, CRYSTAL_LEVELS, CRYSTAL_REALMS, ENHANCE, ENHANCE_MAX, crystalPoints, enhanceScale, noCrystals, shareFor } from '../data/enhance';
import { PILL_IDS, type PillId } from '../data/alchemy';
import { CRYSTAL_COLORS } from '../data/crystalColors';
import { emptyGearBag, GEAR_SLOTS, lineValue, slotOf, type GearBag, type GearItem, type GearSlot } from '../data/gear';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { extractFee, extractYield, fillBet, quoteEnhance, transferFee, transferLevel } from '../engine/systems/Enhance';
import { equippedItems } from '../engine/systems/Gear';
import { AlchemyActions, AlchemyDetail, AlchemyShelf } from './AlchemyForge';
import { CrystalActions, CrystalInfo, CrystalRacks, FusionAltar, modeFor, type CrystalPick, type ForgeBatch, type ForgeBurst, type ForgeMode } from './CrystalForge';
import { CrystalIcon } from './CrystalIcon';
import { formatNumber } from './formatNumber';
import { GearActivations } from './GearActivations';
import { GearIcon, gearRank } from './GearIcon';
import { GearStars } from './GearStars';
import { formatGearValue, GearStat } from './GearStat';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { gradeProps } from './gradeProps';
import { StoneIcon } from './TitleAssets';
import { Tabs } from './Tabs';

const TABS = ['enhance', 'transfer', 'extract', 'fuse', 'alchemy', 'relic'] as const;
type CraftTab = (typeof TABS)[number];

/** Chỗ mở sẵn khi vào màn Chế tạo từ Túi đồ. */
export interface CraftTarget {
  /** Món trang bị chọn sẵn ở trang Cường hóa. */
  item?: number;
  tab?: CraftTab;
  crystal?: CrystalPick;
  pill?: PillId;
}

interface CraftDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ô lưu đang dùng, null là ô trống. */
  save: SaveData | null;
  /** Chỗ mở sẵn khi vào từ Túi đồ. */
  initial?: CraftTarget;
  onClose: () => void;
}

export function CraftDialog({ bus, strings, save, initial, onClose }: CraftDialogProps) {
  const text = strings.craft;
  const [tab, setTab] = useState<CraftTab>(initial?.tab ?? 'enhance');
  const [picked, setPicked] = useState(initial?.item);
  const [target, setTarget] = useState<number>();
  const [bet, setBet] = useState(noCrystals);
  const [result, setResult] = useState<{ turn: number; isSuccess: boolean; refund: number }>();
  /** Bậc Huyền Tinh đang bày; chưa chọn thì theo bậc của món. */
  const [rackRealm, setRackRealm] = useState<number>();
  const [isAsking, setAsking] = useState(false);
  /** Lần tách vừa xong: Huyền Tinh đã về túi, bày lại ở khung phải cho loé một nhịp. */
  const [extracted, setExtracted] = useState<number[][]>();
  useEffect(() => {
    if (!extracted) return;
    const timer = window.setTimeout(() => setExtracted(undefined), 1800);
    return () => window.clearTimeout(timer);
  }, [extracted]);
  /** Lần chuyển vừa xong, giữ hai món trước khi chuyển để chạy hiệu ứng ở khung phải. */
  const [moved, setMoved] = useState<{ from: GearItem; to: GearItem; level: number }>();
  useEffect(() => {
    if (!moved) return;
    const timer = window.setTimeout(() => setMoved(undefined), 1600);
    return () => window.clearTimeout(timer);
  }, [moved]);
  const [pill, setPill] = useState<PillId>(initial?.pill ?? PILL_IDS[0]);
  const [crystal, setCrystal] = useState<CrystalPick>(initial?.crystal ?? { realm: 2, level: 1 });
  const [forgeMode, setForgeMode] = useState<ForgeMode>('fuse');
  const [batch, setBatch] = useState<ForgeBatch>(1);
  const [burst, setBurst] = useState<ForgeBurst>();
  const [slotFilter, setSlotFilter] = useState<GearSlot | 'all'>('all');
  /** Lọc theo bậc, chỉ cho khối Trong túi; 0 là tất cả. */
  const [realmFilter, setRealmFilter] = useState<0 | 1 | 2>(0);
  // Câu hỏi xác nhận thay nút chính: đưa focus theo, không thì focus rơi ra ngoài bảng và phím H, Esc không đóng được.
  const wasAsking = useRef(false);
  useEffect(() => {
    if (isAsking || wasAsking.current) document.querySelector<HTMLElement>('.goods-panel .stage-enter')?.focus();
    wasAsking.current = isAsking;
  }, [isAsking]);
  useEffect(() => {
    let turn = 0;
    return bus.on('enhance:result', ({ isSuccess, refund }) => {
      setResult({ turn: ++turn, isSuccess, refund });
      setBet(noCrystals());
      setAsking(false);
    });
  }, [bus]);

  const bag: GearBag = save?.gear ?? emptyGearBag();
  const owned = save?.crystals ?? noCrystals();
  const stones = save?.stones ?? 0;
  const worn = equippedItems(bag);
  const all = [...worn, ...bag.items.filter((item) => !worn.includes(item)).sort((a, b) => b.level - a.level || gearRank(b.grade) - gearRank(a.grade))];
  // Tách và chuyển chỉ bày món đã có cấp.
  const usable = tab === 'enhance' ? all : all.filter((item) => item.level > 0);
  const listed = usable.filter((each) => (slotFilter === 'all' || slotOf(each.id) === slotFilter)
    && (realmFilter === 0 || worn.includes(each) || each.realm === realmFilter));
  const item = listed.find((each) => each.uid === picked) ?? listed[0];
  const targets = item && tab === 'transfer' ? all.filter((each) => transferLevel(item, each) > 0) : [];
  const into = targets.find((each) => each.uid === target) ?? targets[0];

  const choose = (uid: number): void => {
    setPicked(uid);
    setMoved(undefined);
    setExtracted(undefined);
    setRackRealm(undefined);
    setBet(noCrystals());
    setResult(undefined);
    setAsking(false);
  };
  const changeTab = (next: CraftTab): void => {
    setTab(next);
    setMoved(undefined);
    setExtracted(undefined);
    setBet(noCrystals());
    setResult(undefined);
    setAsking(false);
  };
  const nameOf = (each: GearItem): string => `${strings.gear.names[each.id]}${each.level > 0 ? ` +${each.level}` : ''}`;
  const slot = (each: GearItem, active: number | undefined, onPick: () => void) => (
    <GoodsSlot key={each.uid} label={nameOf(each)} icon={<GearIcon id={each.id} grade={each.grade} level={each.level} />} rank={gearRank(each.grade)} isActive={each.uid === active} onPick={onPick}>
      {worn.includes(each) && <i className="craft-worn">{text.wornMark}</i>}
    </GoodsSlot>
  );
  /** Danh sách chia hai hàng: đang mặc và trong túi. Chiều cao cố định để phần dưới không xê khi đổi bộ lọc. */
  const rows = (items: readonly GearItem[], active: number | undefined, onPick: (uid: number) => void) => (
    <>
      {[[text.worn, items.filter((each) => worn.includes(each))], [text.stored, items.filter((each) => !worn.includes(each))]].map(([label, group], index) => (
        <div key={index} className="craft-list" data-worn={index === 0 || undefined}>
          {index === 1 && (
            <div className="craft-filter craft-realms" role="group" aria-label={text.stored}>
              {([0, ...CRYSTAL_REALMS] as const).map((realm) => (
                <button key={realm} type="button" aria-pressed={realmFilter === realm} onClick={() => { setRealmFilter(realm); choose(-1); }}>
                  {realm === 0 ? strings.gear.all : text.realms[realm]}
                </button>
              ))}
            </div>
          )}
          <span>{label as string}</span>
          <div className="goods-grid craft-items">
            {(group as readonly GearItem[]).map((each) => slot(each, active, () => onPick(each.uid)))}
            {(group as readonly GearItem[]).length === 0 && <p className="craft-none">{tab === 'extract' && index === 1 ? text.noneToExtract : text.noneHere}</p>}
          </div>
        </div>
      ))}
    </>
  );

  const quote = item && tab === 'enhance' ? quoteEnhance(item, bet) : null;
  /** Bỏ thêm hoặc bớt viên trong lò; giữ Shift thì mỗi lần mười viên. Đủ 100% rồi thì không nhận thêm. */
  const put = (realm: number, level: number, amount: number): void => {
    if (!item || !quote) return;
    let left = Math.abs(amount);
    const next = bet.map((row) => [...row]);
    let points = quote.points;
    while (left-- > 0) {
      if (amount > 0) {
        if (next[realm - 1][level - 1] >= owned[realm - 1][level - 1] || points >= quote.need) break;
        next[realm - 1][level - 1]++;
        points += crystalPoints(level);
      } else if (next[realm - 1][level - 1] > 0) next[realm - 1][level - 1]--;
    }
    setBet(next);
    setResult(undefined);
    setAsking(false);
  };
  const inFurnace = CRYSTAL_REALMS.flatMap((realm) => bet[realm - 1].map((count, index) => ({ realm, level: index + 1, count }))).filter(({ count }) => count > 0);
  const hasCrystal = owned.some((row) => row.some((count) => count > 0));
  // Chưa bấm chọn thì mở khay bậc đầu tiên dùng được mà đang có viên.
  const stoneRealm = rackRealm ?? CRYSTAL_REALMS.find((realm) => realm >= (item?.realm ?? 1) && owned[realm - 1].some((count) => count > 0)) ?? item?.realm ?? 2;
  /** Tự bỏ viên cho tới khi đạt tỉ lệ `rate`, dư ít điểm nhất; `from` là số viên đang có trong lò muốn giữ. */
  const fillTo = (rate: number, from: number[][]): void => {
    if (!item || !quote) return;
    setBet(fillBet(owned, from, item.realm, Math.min(quote.need, Math.ceil(quote.need * shareFor(rate) - 1e-9))));
    setResult(undefined);
    setAsking(false);
  };
  const isFull = quote !== null && quote.points >= quote.need;

  const stats = (each: GearItem, from: number, to: number) => (
    <dl className="craft-stats">
      {each.lines.map((line) => (
        <div key={line[0]}>
          <dt><GearStat strings={strings} stat={line[0]} /></dt>
          <dd>{formatGearValue(line[0], lineValue(line) * enhanceScale(from), strings)}</dd>
          <dd data-next>{formatGearValue(line[0], lineValue(line) * enhanceScale(to), strings)}</dd>
        </div>
      ))}
    </dl>
  );
  const hero = (each: GearItem, to?: number) => (
    <div className="goods-graded" {...gradeProps(gearRank(each.grade))}>
      <div className="goods-hero craft-hero-box"><GearIcon id={each.id} grade={each.grade} level={each.level} /></div>
      <h2>{strings.gear.names[each.id]}</h2>
      <GearStars level={each.level} />
      <p className="craft-level"><b>+{each.level}</b>{to !== undefined && <> → <b data-next>+{to}</b></>} · {text.realms[each.realm === 1 ? 1 : 2]}</p>
    </div>
  );
  /** Hai món đứng cạnh nhau: nguồn bên trái, đích bên phải; `isDone` là lúc năng lượng đang chảy sang. */
  const move = (from: GearItem, to: GearItem, level: number, isDone: boolean) => {
    const side = (each: GearItem, shown: number, note: ReactNode) => (
      <figure {...gradeProps(gearRank(each.grade))}>
        <GearIcon id={each.id} grade={each.grade} level={shown} />
        <figcaption><b className="grade-text">{strings.gear.names[each.id]}</b><span>{note}</span></figcaption>
      </figure>
    );
    return (
      <div className="craft-move" data-done={isDone || undefined}>
        {side(from, isDone ? 0 : from.level, <><b>+{from.level}</b> → +0</>)}
        <span className="craft-move-arrow" aria-hidden="true">➔</span>
        {side(to, isDone ? level : 0, <>+0 → <b data-next>+{level}</b></>)}
        {isDone && <span className="craft-burst" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <i key={index} style={{ '--ray': index } as CSSProperties}>★</i>)}</span>}
      </div>
    );
  };
  /** Nội dung so sánh của một lần chuyển. */
  const transferView = (from: GearItem, to: GearItem, level: number, isDone: boolean) => {
    const lost = activationsOf(slotOf(from.id), from.realm, from.level).filter(({ isOn }) => isOn).length;
    return (
      <>
        {move(from, to, level, isDone)}
        {isDone && <p className="craft-moved" role="status">{text.moveDone}</p>}
        {stats(to, 0, level)}
        <GearActivations strings={strings} item={{ id: to.id, realm: to.realm, level }} />
        <p className="craft-warn">{fill(text.moveLose, { name: strings.gear.names[from.id] })}{lost > 0 && ` ${fill(text.moveLoseLines, { count: lost })}`}</p>
      </>
    );
  };
  /** Huyền Tinh nhận lại, mỗi cấp một ô vuông: nhãn cấp góc trên trái, số viên góc dưới phải. */
  const yields = (back: readonly (readonly number[])[], isNew: boolean) => (
    <div className="craft-yield" data-new={isNew || undefined}>
      {CRYSTAL_REALMS.flatMap((realm) => back[realm - 1].map((count, index) => {
        const name = `${fill(text.crystal, { level: index + 1 })} · ${text.realms[realm]} × ${count}`;
        return count > 0 && (
          <span key={`${realm}-${index}`} title={name} aria-label={name} style={{ '--tier': `#${CRYSTAL_COLORS[index].toString(16).padStart(6, '0')}` } as CSSProperties}>
            <CrystalIcon level={index + 1} realm={realm} /><b>×{count}</b>
          </span>
        );
      }))}
    </div>
  );
  const fill = (key: string, values: Record<string, string | number>): string =>
    Object.entries(values).reduce((out, [name, value]) => out.replace(`{${name}}`, typeof value === 'number' ? formatNumber(value, strings) : value), key);

  /** Phí ghi thành một dòng riêng để nút chính chỉ còn tên việc. */
  const price = (fee: number) => <p className="goods-price" data-short={stones < fee || undefined}><StoneIcon />{fill(text.fee, { fee })}</p>;

  let detail = null;
  let action = null;
  if (tab === 'relic') {
    detail = <p>{text.soon}</p>;
  } else if (tab === 'alchemy') {
    detail = <AlchemyDetail bus={bus} strings={strings} save={save} picked={pill} />;
    action = <AlchemyActions bus={bus} strings={strings} save={save} picked={pill} />;
  } else if (tab === 'transfer' && moved) {
    detail = transferView(moved.from, moved.to, moved.level, true);
    // Giữ một nút ở đáy trong lúc hiệu ứng chạy, để focus không rơi ra ngoài bảng.
    action = <button type="button" className="stage-enter" aria-disabled>{text.transfer}</button>;
  } else if (tab === 'extract' && extracted) {
    detail = (
      <>
        <p className="craft-moved" role="status">{text.extractDone}</p>
        {yields(extracted, true)}
      </>
    );
    action = <button type="button" className="stage-enter" aria-disabled>{text.extract}</button>;
  } else if (tab === 'fuse') {
    detail = <><CrystalInfo strings={strings} owned={owned} picked={crystal} /><p className="craft-small">{text.fuseNote}</p></>;
    action = (
      <CrystalActions
        bus={bus} strings={strings} owned={owned} picked={crystal} mode={modeFor(forgeMode, crystal.level)} batch={batch} onMode={setForgeMode} onBatch={setBatch}
        onForged={(target) => setBurst((last) => ({ turn: (last?.turn ?? 0) + 1, target }))}
      />
    );
  } else if (!item) {
    detail = <p>{tab === 'enhance' ? strings.gear.empty : text.noneEnhanced}</p>;
  } else if (tab === 'enhance') {
    const canRun = quote !== null && quote.isEnough && stones >= quote.fee;
    detail = (
      <>
        {hero(item, quote?.level)}
        {result && (
          <p key={result.turn} className="craft-result" data-success={result.isSuccess} role="status">
            {result.isSuccess ? text.success : fill(text.fail, { value: Math.round(result.refund * 100) })}
          </p>
        )}
        {quote ? (
          <>
            {stats(item, item.level, quote.level)}
            <div className="craft-rate" data-enough={quote.isEnough} data-tone={quote.rate >= 1 ? 'full' : quote.rate >= 0.5 ? 'good' : 'low'} role="meter" aria-label={text.rate} aria-valuenow={Math.floor(quote.rate * 100)} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ transform: `scaleX(${quote.rate})` }} />
              <b>{text.rate} {Math.floor(quote.rate * 100)}%</b>
            </div>
            <p className="craft-small">
              {fill(text.points, { points: quote.points, need: quote.need })}
              {quote.points > 0 && quote.rate < 1 && <b className="craft-refund"> · {fill(text.refundOn, { value: Math.round(quote.refund * 100) })}</b>}
            </p>
            <GearActivations strings={strings} item={item} next={quote.level} />
            {price(quote.fee)}
            <p className="craft-small">{text.rule}</p>
          </>
        ) : (
          <>
            <p className="craft-small">{text.maxedStats}</p>
            {stats(item, 0, item.level)}
            <GearActivations strings={strings} item={item} />
            <p>{fill(text.maxed, { level: ENHANCE_MAX })}</p>
          </>
        )}
      </>
    );
    const over = quote ? Math.max(0, quote.points - quote.need) : 0;
    const strike = (): void => {
      setAsking(false);
      bus.emit('cmd:gear-enhance', { uid: item.uid, bet });
    };
    action = quote && (isAsking && canRun ? (
      <div className="gear-actions gear-confirm" role="group">
        <p>{fill(text.overAsk, { points: over })}</p>
        <button type="button" className="stage-enter gear-main" onClick={strike}>{text.overYes}</button>
        <button type="button" onClick={() => setAsking(false)}>{text.no}</button>
      </div>
    ) : (
      <button type="button" className="stage-enter" aria-disabled={!canRun} onClick={() => canRun && (over > 0 ? setAsking(true) : strike())}>
        {!quote.isEnough ? fill(text.needMore, { value: ENHANCE.minRate * 100 }) : text.enhance}
      </button>
    ));
  } else if (tab === 'transfer') {
    const level = into ? transferLevel(item, into) : 0;
    const fee = transferFee(level);
    const canRun = into !== undefined && stones >= fee;
    detail = into ? (
      <>
        {transferView(item, into, level, false)}
        {price(fee)}
        <p className="craft-small">{text.transferNote}</p>
      </>
    ) : (
      <>
        {hero(item)}
        <p>{text.noTarget}</p>
        <p className="craft-small">{text.transferNote}</p>
      </>
    );
    const run = (): void => {
      if (!into) return;
      setAsking(false);
      bus.emit('cmd:gear-transfer', { from: item.uid, to: into.uid });
      setMoved({ from: item, to: into, level });
    };
    action = into && (isAsking && canRun ? (
      <div className="gear-actions gear-confirm" role="group">
        <p>{fill(text.moveAsk, { level: item.level, from: strings.gear.names[item.id], to: strings.gear.names[into.id], next: level, fee })}</p>
        <button type="button" className="stage-enter gear-main" onClick={run}>{text.moveYes}</button>
        <button type="button" onClick={() => setAsking(false)}>{text.no}</button>
      </div>
    ) : (
      <button type="button" className="stage-enter" aria-disabled={!canRun} onClick={() => canRun && setAsking(true)}>{text.transfer}</button>
    ));
  } else {
    const fee = extractFee(item.level);
    const back = extractYield(item);
    const canRun = stones >= fee;
    // Món đang mặc hoặc cường hoá cao thì cảnh báo đỏ và gọi đúng tên việc trên nút, để không lỡ tay.
    const isWorn = worn.includes(item);
    const isPrized = isWorn || item.level >= 5;
    detail = (
      <>
        {hero(item, 0)}
        <h3 className="gear-group">{text.extractGet}</h3>
        {yields(back, false)}
        {price(fee)}
        <p className="craft-small">{text.extractNote}</p>
      </>
    );
    action = isAsking ? (
      <div className="gear-actions gear-confirm" role="group">
        <p className={isPrized ? 'craft-warn' : undefined}>
          {isPrized && `${isWorn ? text.extractWorn : fill(text.extractHigh, { level: item.level })} `}{fill(text.extractAsk, { name: nameOf(item), fee })}
        </p>
        <button type="button" className="stage-enter gear-main" onClick={() => {
          setAsking(false);
          bus.emit('cmd:gear-extract', { uid: item.uid });
          setExtracted(back);
        }}>{!isPrized ? text.yes : isWorn ? text.yesWorn : fill(text.yesHigh, { level: item.level })}</button>
        <button type="button" onClick={() => setAsking(false)}>{text.no}</button>
      </div>
    ) : (
      <button type="button" className="stage-enter" aria-disabled={!canRun} onClick={() => canRun && setAsking(true)}>{text.extract}</button>
    );
  }

  const filters = (
    <div className="craft-filter" role="group" aria-label={strings.gear.filter}>
      {(['all', ...GEAR_SLOTS] as const).map((id) => (
        <button key={id} type="button" aria-pressed={slotFilter === id} onClick={() => { setSlotFilter(id); choose(-1); }}>{id === 'all' ? strings.gear.all : strings.gear.slots[id]}</button>
      ))}
    </div>
  );

  return (
    <GoodsScreen title={text.title} strings={strings} stones={stones} onClose={onClose} hint="H / Esc" closeKey="KeyH" detail={detail} action={action}>
      <Tabs tabs={TABS.map((id) => ({ id, label: id === 'relic' ? `🔒 ${text.tabs[id]}` : text.tabs[id] }))} active={tab} label={text.title} panelId="craft-body" onChange={changeTab} />
      <div id="craft-body" role="tabpanel" className="craft-body" data-tab={tab}>
        {tab === 'enhance' && (
          <div className="craft-columns">
            <section className="craft-left">
              {filters}
              {rows(listed, item?.uid, choose)}
            </section>
            <section className="craft-right">
              <header className="craft-head">
                <h3 className="gear-group">{text.furnace}</h3>
                <button type="button" aria-disabled={!quote || isFull || !hasCrystal} onClick={() => quote && !isFull && fillTo(Math.min(1, quote.rate + 0.25), bet)}>+25%</button>
                <button type="button" aria-disabled={!quote || !hasCrystal} onClick={() => fillTo(1, noCrystals())}>100%</button>
                <button type="button" aria-disabled={inFurnace.length === 0} onClick={() => { setBet(noCrystals()); setAsking(false); }}>{text.clear}</button>
              </header>
              <div className="craft-furnace">
                {inFurnace.map(({ realm, level, count }) => (
                  <button key={`${realm}-${level}`} type="button" aria-label={fill(text.takeBack, { level })} onClick={(event) => put(realm, level, event.shiftKey ? -10 : -1)}>
                    <CrystalIcon level={level} realm={realm} /><b key={count}>×{count}</b>
                  </button>
                ))}
                {inFurnace.length === 0 && <p>{item && !quote ? fill(text.maxed, { level: ENHANCE_MAX }) : text.furnaceEmpty}</p>}
              </div>
              <div className="craft-filter craft-switch" role="group" aria-label={text.crystals}>
                {CRYSTAL_REALMS.map((realm) => (
                  <button key={realm} type="button" aria-pressed={stoneRealm === realm} onClick={() => setRackRealm(realm)}>{text.realms[realm]}</button>
                ))}
              </div>
              <div className="craft-stones">
                {Array.from({ length: CRYSTAL_LEVELS }, (_, index) => {
                  const left = owned[stoneRealm - 1][index] - bet[stoneRealm - 1][index];
                  // Viên thấp bậc hơn món thì không bỏ được.
                  const isOff = left === 0 || !quote || stoneRealm < (item?.realm ?? 1);
                  return (
                    <button key={index} type="button" data-empty={isOff || undefined} aria-disabled={isOff} title={`${fill(text.crystal, { level: index + 1 })} · ${fill(text.worth, { points: crystalPoints(index + 1) })}`}
                      aria-label={`${fill(text.crystal, { level: index + 1 })} × ${left}`} onClick={(event) => !isOff && put(stoneRealm, index + 1, event.shiftKey ? 10 : 1)}>
                      <CrystalIcon level={index + 1} realm={stoneRealm} /><b>{formatNumber(left, strings)}</b>
                    </button>
                  );
                })}
              </div>
              <p className="goods-note">{hasCrystal ? text.hint : text.noCrystal}</p>
            </section>
          </div>
        )}
        {tab === 'transfer' && (
          <div className="craft-columns">
            <section className="craft-left">
              <h3 className="gear-group">{text.pickSource}</h3>
              {filters}
              {rows(listed, item?.uid, choose)}
            </section>
            <section className="craft-right">
              <h3 className="gear-group">{text.pickTarget}</h3>
              <div className="goods-grid craft-items craft-targets">
                {targets.map((each) => slot(each, into?.uid, () => { setTarget(each.uid); setMoved(undefined); setAsking(false); }))}
                {targets.length === 0 && <p className="craft-none">{text.noTarget}</p>}
              </div>
            </section>
          </div>
        )}
        {tab === 'extract' && (
          <section className="craft-left craft-wide">
            <p className="craft-small">{text.extractIntro}</p>
            {filters}
            {rows(listed, item?.uid, choose)}
          </section>
        )}
        {tab === 'fuse' && (
          <>
            <CrystalRacks strings={strings} owned={owned} picked={crystal} onPick={(pick) => { setCrystal(pick); setBurst(undefined); }} burst={burst} />
            <FusionAltar strings={strings} owned={owned} picked={crystal} mode={modeFor(forgeMode, crystal.level)} batch={batch} burst={burst} />
            <p className="goods-note">{text.realmRule}</p>
          </>
        )}
        {tab === 'alchemy' && <AlchemyShelf strings={strings} save={save} picked={pill} onPick={setPill} />}
        {tab === 'relic' && <p className="goods-note">🔒 {text.soon}</p>}
      </div>
    </GoodsScreen>
  );
}

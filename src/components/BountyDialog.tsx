/**
 * @file Bảng treo thưởng ở Phường thị, kín màn hình: ba lệnh săn dạng bia treo bên trái; hình, trạng thái, tiến độ, phần thưởng,
 * số lần đã lĩnh và nút lĩnh bên phải. Lĩnh xong thì Linh Thạch bay lên số dư, số dư chạy tăng, thẻ lật lại thành lệnh mới.
 * `VillageHUD` mở khi bấm F cạnh bảng, khung ở `GoodsScreen`, lĩnh thưởng gửi `cmd:bounty-claim`. Số liệu ở src/data/bounties.ts, hình ở `BountyIcons`.
 */
import { useEffect, useRef, useState } from 'react';
import { BOUNTY_IDS, bountyGoal, bountyStones, bountyTier, type BountyId } from '../data/bounties';
import type { Strings } from '../data/locale';
import { MANUAL_ELEMENTS, MANUALS, type ManualElement } from '../data/manuals';
import { ElementSign } from './ElementBadge';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { BountyIcon } from './BountyIcons';
import { formatNumber } from './formatNumber';
import { GoodsScreen } from './GoodsScreen';
import { StoneIcon } from './TitleAssets';

interface BountyDialogProps {
  bus: EventBus;
  strings: Strings;
  save: SaveData | null;
  onClose: () => void;
}

/** Số Linh Thạch bay, thời gian bay của một viên, và thời gian số dư chạy tăng (mili giây). */
const FLIGHT = { stones: 8, ms: 750, gap: 45, count: 900, fresh: 1800 } as const;

const isCalm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Số hiển thị chạy dần tới `value` khi nó tăng; giảm thì đổi ngay. Chỉ chạy trong lúc đang đổi. */
function useCountUp(value: number): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (value <= start || isCalm()) {
      from.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const begin = performance.now();
    const tick = (now: number): void => {
      // Đợi viên đầu tiên bay tới rồi số mới bắt đầu chạy.
      const t = Math.min(1, Math.max(0, (now - begin - FLIGHT.ms * 0.8) / FLIGHT.count));
      from.current = Math.round(start + (value - start) * (1 - (1 - t) ** 3));
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Thả các viên Linh Thạch bay theo đường vòng cung từ `source` lên số dư. */
function flyStones(source: HTMLElement): void {
  const dialog = source.closest('dialog');
  const wallet = dialog?.querySelector('.goods-wallet');
  const icon = dialog?.querySelector('.bounty-reward svg');
  if (!dialog || !wallet || !icon || isCalm()) return;
  const from = source.getBoundingClientRect();
  const to = wallet.getBoundingClientRect();
  for (let i = 0; i < FLIGHT.stones; i++) {
    const stone = document.createElement('span');
    stone.className = 'bounty-stone';
    stone.append(icon.cloneNode(true));
    dialog.append(stone);
    const x = from.left + from.width * (0.25 + Math.random() * 0.5);
    const y = from.top + from.height / 2;
    const dx = to.left + 28 - x;
    const dy = to.top + to.height / 2 - y;
    // Điểm giữa lệch sang một bên và cao hơn đường thẳng, mỗi viên một khác.
    const bend = (Math.random() - 0.5) * 220;
    stone.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(0.6)`, opacity: 0 },
        { transform: `translate(${x + dx * 0.35 + bend}px, ${y + dy * 0.6}px) scale(1.25)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${x + dx}px, ${y + dy}px) scale(0.7)`, opacity: 0.9 },
      ],
      { duration: FLIGHT.ms, delay: i * FLIGHT.gap, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'both' },
    ).onfinish = () => stone.remove();
  }
}

export function BountyDialog({ bus, strings, save, onClose }: BountyDialogProps) {
  const text = strings.bounties;
  const progressOf = (id: BountyId): number => save?.bounties[id] ?? 0;
  const claimsOf = (id: BountyId): number => save?.bountyClaims[id] ?? 0;
  const goalOf = (id: BountyId): number => bountyGoal(id, claimsOf(id));
  const stonesOf = (id: BountyId): string => formatNumber(bountyStones(id, claimsOf(id)), strings);
  const isDone = (id: BountyId): boolean => progressOf(id) >= goalOf(id);
  /** Số thứ tự của lệnh đang treo, kèm bậc độ khó nó đòi. */
  const orderOf = (id: BountyId): string => {
    const tier = bountyTier(claimsOf(id));
    const order = text.order.replace('{count}', String(claimsOf(id) + 1));
    return tier === 'normal' ? order : `${order} · ${text.tierOnly.replace('{tier}', strings.tiers.names[tier])}`;
  };
  const artOf = (id: BountyId): string => `${import.meta.env.BASE_URL}assets/bounties/${id}.webp`;
  // Mở bảng là thấy ngay việc đã xong.
  const [picked, setPicked] = useState<BountyId>(() => BOUNTY_IDS.find(isDone) ?? BOUNTY_IDS[0]);
  const stones = useCountUp(save?.stones ?? 0);
  /** Lệnh săn vừa được treo lại, để thẻ lật một lần. */
  const [fresh, setFresh] = useState<BountyId | null>(null);
  const [flash, setFlash] = useState(0);
  /** Hệ Mảnh công pháp nhận cùng thưởng của lệnh săn tinh anh. */
  const [element, setElement] = useState<ManualElement>('fire');
  useEffect(() => {
    if (fresh === null) return;
    const timer = window.setTimeout(() => setFresh(null), FLIGHT.fresh);
    return () => window.clearTimeout(timer);
  }, [fresh, flash]);

  const claim = (button: HTMLButtonElement): void => {
    if (!isDone(picked)) return;
    flyStones(button);
    bus.emit('cmd:bounty-claim', { id: picked, element: picked === 'champions' ? element : undefined });
    setFresh(picked);
    setFlash((count) => count + 1);
  };
  const countOf = (id: BountyId): string => `${formatNumber(progressOf(id), strings)}/${formatNumber(goalOf(id), strings)}`;
  const bar = (id: BountyId) => (
    <div className="bounty-bar" role="progressbar" aria-label={text.progress} aria-valuemin={0} aria-valuemax={goalOf(id)} aria-valuenow={progressOf(id)}>
      <div style={{ transform: `scaleX(${progressOf(id) / goalOf(id)})` }} />
    </div>
  );
  return (
    <GoodsScreen
      title={text.title} strings={strings} stones={stones} onClose={onClose} hint="Esc" flash={flash}
      detail={(
        <>
          <div className="goods-hero bounty-hero">
            <img src={artOf(picked)} alt="" draggable={false} />
            <span className="bounty-status" data-done={isDone(picked) || undefined} role="status">{isDone(picked) ? text.ready : text.running}</span>
          </div>
          <h2>{text.names[picked]}</h2>
          <p className="bounty-order">{orderOf(picked)}</p>
          <p>{text.tasks[picked].replace('{count}', formatNumber(goalOf(picked), strings))}</p>
          {bar(picked)}
          <p>{text.progress}: <b>{countOf(picked)}</b></p>
          <p className="goods-price bounty-reward"><StoneIcon />{text.reward.replace('{count}', stonesOf(picked))}</p>
          {picked === 'champions' && (
            <fieldset className="manual-pick">
              <legend>{strings.manuals.pick.replace('{count}', String(MANUALS.bounty))}</legend>
              {MANUAL_ELEMENTS.map((each) => (
                <button key={each} type="button" data-element={each} aria-pressed={each === element} onClick={() => setElement(each)}>
                  <ElementSign element={each} strings={strings} />
                  <small>{save?.manuals[each] ?? 0}</small>
                </button>
              ))}
            </fieldset>
          )}
          <div className="bounty-info">
            <p>{text.claimed.replace('{count}', formatNumber(claimsOf(picked), strings))}</p>
            <p>{text.repost}</p>
          </div>
        </>
      )}
      action={(
        <button type="button" className="stage-enter" aria-disabled={!isDone(picked)} onClick={(event) => claim(event.currentTarget)}>
          {isDone(picked) ? text.claim : text.unfinished}
        </button>
      )}
    >
      <p className="goods-note">{text.note}</p>
      <div className="bounty-board">
        {BOUNTY_IDS.map((id) => (
          <button
            key={id} type="button" className="bounty-card" data-item
            data-done={isDone(id) || undefined} data-fresh={fresh === id || undefined}
            aria-pressed={id === picked} onClick={() => setPicked(id)}
          >
            <img className="bounty-art" src={artOf(id)} alt="" draggable={false} />
            <span className="bounty-emblem"><BountyIcon id={id} /></span>
            <strong>{text.names[id]}</strong>
            <small className="bounty-order">{orderOf(id)}</small>
            {bar(id)}
            <span className="bounty-count">{countOf(id)}</span>
            <span className="bounty-pill"><StoneIcon />{stonesOf(id)}</span>
            <span className="bounty-foot">
              {fresh === id ? <em>{text.reposted}</em> : isDone(id) ? <span className="bounty-badge">{text.claimNow}</span> : null}
            </span>
          </button>
        ))}
      </div>
    </GoodsScreen>
  );
}

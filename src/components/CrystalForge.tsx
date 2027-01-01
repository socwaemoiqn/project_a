/**
 * @file Ghép và tách Huyền Tinh: hai khung lưới viên theo bậc, Tụ Tinh Trận hiện công thức, khung xem trước và bộ nút ghép, tách.
 * Trang Ghép tinh của màn Chế tạo dùng đủ; tab Huyền Tinh của Túi đồ chỉ dùng lưới và phần mô tả. Gửi `cmd:crystal-fuse`, `cmd:crystal-split`.
 */
import { useEffect, useRef, useState } from 'react';
import { CRYSTAL_COLORS } from '../data/crystalColors';
import { CRYSTAL_FUSE, CRYSTAL_LEVELS, CRYSTAL_REALMS, crystalPoints, type CrystalBag } from '../data/enhance';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { CrystalIcon } from './CrystalIcon';
import { formatNumber } from './formatNumber';
import { PreviewBox } from './PreviewBox';

export interface CrystalPick {
  realm: number;
  level: number;
}

export type ForgeMode = 'fuse' | 'split';
/** Số lượt mỗi lần bấm; 0 là tối đa. */
export type ForgeBatch = 1 | 10 | 0;

/** Một lần ghép hoặc tách vừa xong: `turn` đổi thì hiệu ứng chạy lại, `target` là viên nhận được. */
export interface ForgeBurst {
  turn: number;
  target: CrystalPick;
}

export const crystalTint = (level: number): string => `#${CRYSTAL_COLORS[level - 1].toString(16).padStart(6, '0')}`;

/** Số đếm chạy mượt tới giá trị mới. */
function CountUp({ value, strings }: { value: number; strings: Strings }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const step = (now: number): void => {
      const part = Math.min(1, (now - began) / 400);
      from.current = Math.round(start + (value - start) * part);
      setShown(from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <b>{formatNumber(shown, strings)}</b>;
}

interface RackProps {
  strings: Strings;
  owned: CrystalBag;
  picked: CrystalPick;
  onPick: (pick: CrystalPick) => void;
  /** Chỉ bày cấp đang có viên, như trong Túi đồ. */
  hideEmpty?: boolean;
  burst?: ForgeBurst;
}

export function CrystalRacks({ strings, owned, picked, onPick, hideEmpty, burst }: RackProps) {
  const text = strings.craft;
  return (
    <div className="crystal-panels">
      {CRYSTAL_REALMS.map((realm) => {
        const levels = Array.from({ length: CRYSTAL_LEVELS }, (_, index) => index + 1).filter((level) => !hideEmpty || owned[realm - 1][level - 1] > 0);
        return (
          <section key={realm} className="crystal-panel">
            <h3 className="gear-group">{text.realms[realm]}</h3>
            <div className="crystal-grid">
              {levels.map((level) => {
                const count = owned[realm - 1][level - 1];
                const isBurst = burst?.target.realm === realm && burst.target.level === level;
                return (
                  <button
                    key={level} type="button" data-item data-empty={count === 0 || undefined} data-burst={isBurst ? burst.turn % 2 : undefined}
                    aria-pressed={picked.realm === realm && picked.level === level}
                    aria-label={`${text.crystal.replace('{level}', String(level))} × ${count}`} onClick={() => onPick({ realm, level })}
                  >
                    <CrystalIcon level={level} realm={realm} /><CountUp value={count} strings={strings} />
                  </button>
                );
              })}
              {levels.length === 0 && <p className="craft-none">{text.noneHere}</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Đổi chế độ không dùng được ở hai đầu: cấp 1 không tách được, cấp cao nhất không ghép được. */
export const modeFor = (mode: ForgeMode, level: number): ForgeMode => (level === 1 ? 'fuse' : level === CRYSTAL_LEVELS ? 'split' : mode);

/** Số lượt sẽ làm và số lượt tối đa của lựa chọn hiện tại. */
function plan(owned: CrystalBag, { realm, level }: CrystalPick, mode: ForgeMode, batch: ForgeBatch) {
  const count = owned[realm - 1][level - 1];
  const most = mode === 'fuse' ? Math.floor(count / CRYSTAL_FUSE) : count;
  const times = batch || most;
  return { most, times, isReady: times > 0 && times <= most, target: { realm, level: mode === 'fuse' ? level + 1 : level - 1 } };
}

interface ForgeProps {
  strings: Strings;
  owned: CrystalBag;
  picked: CrystalPick;
  mode: ForgeMode;
  batch: ForgeBatch;
}

export function FusionAltar({ strings, owned, picked, mode, batch, burst }: ForgeProps & { burst?: ForgeBurst }) {
  const text = strings.craft;
  const { times, isReady, target } = plan(owned, picked, mode, batch);
  const shown = Math.max(1, times);
  const side = (pick: CrystalPick, amount: number) => (
    <figure>
      <CrystalIcon level={pick.level} realm={pick.realm} />
      <figcaption><b>{formatNumber(amount, strings)} ×</b> {text.levelShort.replace('{level}', String(pick.level))}</figcaption>
    </figure>
  );
  return (
    <div className="fusion-altar" data-ready={isReady || undefined}>
      <svg className="fusion-ring" viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="96" />
        <circle cx="100" cy="100" r="78" />
        {/* Tám quẻ quanh vành: ba vạch, vạch đứt là hào âm. */}
        {Array.from({ length: 8 }, (_, index) => (
          <g key={index} transform={`rotate(${index * 45} 100 100)`}>
            {[0, 1, 2].map((line) => <path key={line} d={(index >> line) & 1 ? `M91 ${7 + line * 5}h18` : `M91 ${7 + line * 5}h7m4 0h7`} />)}
          </g>
        ))}
      </svg>
      {burst && <span key={burst.turn} className="fusion-burst" />}
      <div className="fusion-formula">
        {side(picked, mode === 'fuse' ? shown * CRYSTAL_FUSE : shown)}
        <i aria-hidden="true">➔</i>
        {side(target, mode === 'fuse' ? shown : shown * CRYSTAL_FUSE)}
      </div>
      <p>{text.keepPoints.replace('{points}', formatNumber(crystalPoints(picked.level) * (mode === 'fuse' ? shown * CRYSTAL_FUSE : shown), strings))}</p>
    </div>
  );
}

export function CrystalInfo({ strings, owned, picked }: { strings: Strings; owned: CrystalBag; picked: CrystalPick }) {
  const text = strings.craft;
  const { realm, level } = picked;
  const realmName = text.realms[realm === 1 ? 1 : 2];
  return (
    <>
      <PreviewBox tint={crystalTint(level)} badge={`${text.levelShort.replace('{level}', String(level))} · ${realmName}`}>
        <CrystalIcon level={level} realm={realm} />
      </PreviewBox>
      <h2>{text.crystal.replace('{level}', String(level))}</h2>
      <p>{text.worth.replace('{points}', formatNumber(crystalPoints(level), strings))}</p>
      <p>{text.owned.replace('{count}', formatNumber(owned[realm - 1][level - 1], strings))}</p>
    </>
  );
}

interface ActionsProps extends ForgeProps {
  bus: EventBus;
  onMode: (mode: ForgeMode) => void;
  onBatch: (batch: ForgeBatch) => void;
  onForged: (target: CrystalPick) => void;
}

export function CrystalActions({ bus, strings, owned, picked, mode, batch, onMode, onBatch, onForged }: ActionsProps) {
  const text = strings.craft;
  const { most, times, isReady, target } = plan(owned, picked, mode, batch);
  const made = mode === 'fuse' ? Math.max(1, times) : Math.max(1, times) * CRYSTAL_FUSE;
  const run = (): void => {
    if (!isReady) return;
    bus.emit(mode === 'fuse' ? 'cmd:crystal-fuse' : 'cmd:crystal-split', { ...picked, times });
    onForged(target);
  };
  return (
    <div className="crystal-actions">
      <div className="forge-modes" role="group" aria-label={text.tabs.fuse}>
        {(['fuse', 'split'] as const).map((id) => {
          const isOff = modeFor(id, picked.level) !== id;
          return (
            <button key={id} type="button" aria-pressed={mode === id} aria-disabled={isOff} onClick={() => !isOff && onMode(id)}>
              {id === 'fuse' ? text.modeFuse : text.modeSplit}
            </button>
          );
        })}
      </div>
      <div className="forge-batches" role="group">
        {([1, 10, 0] as const).map((amount) => (
          <button key={amount} type="button" aria-pressed={batch === amount} onClick={() => onBatch(amount)}>
            {amount ? `×${amount}` : text.most.replace('{count}', formatNumber(most, strings))}
          </button>
        ))}
      </div>
      {/* `aria-disabled` để nút tắt vẫn giữ focus, phím tắt đóng bảng vẫn chạy. */}
      <button type="button" className="stage-enter gear-main" aria-disabled={!isReady} onClick={run}>
        {(mode === 'fuse' ? text.ctaFuse : text.ctaSplit).replace('{count}', formatNumber(made, strings)).replace('{level}', String(target.level))}
      </button>
    </div>
  );
}

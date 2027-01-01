/**
 * @file Ghép và tách Huyền Tinh: lưới viên bấm chọn được, mô tả viên đang chọn và các nút ghép, tách (1, 10, tối đa).
 * Tab Huyền Tinh của Túi đồ (`InventoryDialog`) và tab Ghép tinh của màn Chế tạo (`CraftDialog`) dùng chung. Gửi `cmd:crystal-fuse`, `cmd:crystal-split`.
 */
import { CRYSTAL_FUSE, CRYSTAL_LEVELS, CRYSTAL_REALMS, crystalPoints, type CrystalBag } from '../data/enhance';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { CrystalIcon } from './CrystalIcon';
import { formatNumber } from './formatNumber';

export interface CrystalPick {
  realm: number;
  level: number;
}

export function CrystalRacks({ strings, owned, picked, onPick }: { strings: Strings; owned: CrystalBag; picked: CrystalPick; onPick: (pick: CrystalPick) => void }) {
  const text = strings.craft;
  return (
    <>
      {CRYSTAL_REALMS.map((realm) => (
        <div key={realm} className="craft-rack">
          <span>{text.realms[realm]}</span>
          {Array.from({ length: CRYSTAL_LEVELS }, (_, index) => {
            const count = owned[realm - 1][index];
            return (
              <button key={index} type="button" data-empty={count === 0 || undefined} aria-pressed={picked.realm === realm && picked.level === index + 1}
                aria-label={`${text.crystal.replace('{level}', String(index + 1))} × ${count}`} onClick={() => onPick({ realm, level: index + 1 })}>
                <CrystalIcon level={index + 1} realm={realm} /><b>{formatNumber(count, strings)}</b>
              </button>
            );
          })}
        </div>
      ))}
    </>
  );
}

export function CrystalInfo({ strings, owned, picked }: { strings: Strings; owned: CrystalBag; picked: CrystalPick }) {
  const text = strings.craft;
  const { realm, level } = picked;
  return (
    <>
      <div className="craft-recipe"><CrystalIcon level={level} realm={realm} /></div>
      <h2>{text.crystal.replace('{level}', String(level))}</h2>
      <p>{text.worth.replace('{points}', formatNumber(crystalPoints(level), strings))} · {text.realms[realm === 1 ? 1 : 2]}</p>
      <p>{text.owned.replace('{count}', formatNumber(owned[realm - 1][level - 1], strings))}</p>
      <p className="craft-small">{text.fuseNote}</p>
    </>
  );
}

export function CrystalActions({ bus, strings, owned, picked }: { bus: EventBus; strings: Strings; owned: CrystalBag; picked: CrystalPick }) {
  const text = strings.craft;
  const { realm, level } = picked;
  const count = owned[realm - 1][level - 1];
  const group = (title: string, most: number, command: 'cmd:crystal-fuse' | 'cmd:crystal-split', main: boolean) => (
    <div className="crystal-forge" role="group" aria-label={title}>
      <p>{title}</p>
      {[1, 10, 0].map((amount) => {
        // 0 là nút Tối đa.
        const times = amount || most;
        const isOff = times === 0 || times > most;
        // `aria-disabled` để nút tắt vẫn giữ focus, phím tắt đóng bảng vẫn chạy.
        return (
          <button key={amount} type="button" className={main && amount === 1 ? 'primary' : undefined} aria-disabled={isOff}
            onClick={() => !isOff && bus.emit(command, { realm, level, times })}>
            {amount ? `×${amount}` : text.most.replace('{count}', formatNumber(most, strings))}
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="crystal-actions">
      {level < CRYSTAL_LEVELS && group(text.fuse.replace('{count}', String(CRYSTAL_FUSE)).replace('{level}', String(level + 1)), Math.floor(count / CRYSTAL_FUSE), 'cmd:crystal-fuse', true)}
      {level > 1 && group(text.split.replace('{count}', String(CRYSTAL_FUSE)).replace('{level}', String(level - 1)), count, 'cmd:crystal-split', false)}
    </div>
  );
}

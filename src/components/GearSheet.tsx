/**
 * @file Trang Trang bị của bảng Nhân vật: nhân vật đứng giữa vân mây, ba ô mỗi bên, dưới là tổng chỉ số so với trần và tiến độ bộ; khung bên phải liệt kê các món của ô đang chọn, so với món đang mặc.
 * Nằm trong `CharacterDialog`. Mặc, tháo, khoá gửi `cmd:gear-*`; bán vẫn ở Túi đồ.
 */
import { useState } from 'react';
import type { CharacterPreset } from '../data/characterConfig';
import { emptyGearBag, gearCap, GEAR_SETS, SET_REALM, slotOf, type GearSetId, type GearSlot, GEAR_SLOTS, slotStats } from '../data/gear';
import type { Strings } from '../data/locale';
import { combatPower } from '../data/power';
import { STAT_IDS, type StatId, STAT_GROUPS } from '../data/stats';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { bonusStats, equippedItems, gearTotals, setTiers } from '../engine/systems/Gear';
import { formatNumber } from './formatNumber';
import { GearActions } from './GearBag';
import { GearDetail } from './GearDetail';
import { GearFilter, powerWith, viewGear } from './GearFilter';
import { GearIcon, gearRank } from './GearIcon';
import { GearSetProgress } from './GearSetProgress';
import type { CraftTarget } from './CraftDialog';
import { ElixirChoices, ElixirRow } from './ElixirPicker';
import { formatGearRegen, formatGearValue, GearStat } from './GearStat';
import { GoodsSlot } from './GoodsScreen';
import { gradeProps } from './gradeProps';
import { IdleSprite } from './IdleSprite';
import { useSettings } from './useSettings';

/** Ô bên trái và bên phải nhân vật. */
const SIDES: readonly (readonly GearSlot[])[] = [['sword', 'bracer', 'pendant'], ['crown', 'robe', 'boots']];

interface GearSheetProps {
  bus: EventBus;
  strings: Strings;
  character: CharacterPreset;
  save: SaveData | null;
  /** Chỉ số cuối của người chơi, để tính lực chiến. */
  values: Readonly<Record<StatId, number>> | null;
  shown: GearSlot;
  onShow: (slot: GearSlot) => void;
  /** Sang màn Chế tạo, đúng món hoặc đúng trang. */
  onCraft: (target: CraftTarget) => void;
}

/** Mọi chỉ số mà đồ có thể cho: khối chỉ số luôn chừa đủ chỗ cho chừng này dòng nên không đổi chiều cao. */
const GEAR_STATS: readonly StatId[] = [...new Set(GEAR_SLOTS.flatMap((slot) => slotStats(slot, 2)))];

/** Các bộ đang có món mặc; chưa mặc gì thì hai bộ Ngưng Khí. */
const shownSets = (worn: readonly { set: GearSetId }[]): readonly GearSetId[] => {
  const sets = GEAR_SETS.filter((set) => worn.some((item) => item.set === set));
  return sets.length > 0 ? sets : GEAR_SETS.filter((set) => SET_REALM[set] === 1);
};

export function GearSheet({ bus, strings, character, save, values, shown, onShow, onCraft }: GearSheetProps) {
  const text = strings.gear;
  const bag = save?.gear ?? emptyGearBag();
  const worn = equippedItems(bag);
  const wornAt = (slot: GearSlot) => worn.find((item) => slotOf(item.id) === slot);
  const { gearFilter, gearSort } = useSettings(bus);
  const ofSlot = bag.items.filter((item) => slotOf(item.id) === shown);
  const others = ofSlot.filter((item) => bag.equipped[shown] !== item.uid);
  // Món đang mặc luôn đứng đầu, bộ lọc không giấu nó.
  const list = [...ofSlot.filter((item) => bag.equipped[shown] === item.uid), ...viewGear(bag, others, gearFilter, gearSort, values)];
  const [picked, setPicked] = useState<number>();
  /** Ô đan đang mở ở khung phải; chọn ô trang bị thì đóng. */
  const [pillSlot, setPillSlot] = useState<number | null>(null);
  const item = list.find((each) => each.uid === picked) ?? list[0];
  const current = wornAt(shown);

  const tiers = setTiers(bag);
  const power = values && combatPower(values, tiers);
  /** Lực chiến nếu mặc món đang xem, trừ lực chiến hiện tại. Bỏ qua các hệ số nhân nên chỉ để so sánh. */
  let gain = 0;
  if (values && item && item.uid !== current?.uid) gain = powerWith(bag, values, item) - combatPower(values, tiers);

  const column = (side: number) => (
    <div className="gear-column">
      {SIDES[side].map((slot) => {
        const equipped = wornAt(slot);
        return (
          <button
            key={slot} type="button" className="gear-slot" data-slot={slot} aria-pressed={pillSlot === null && slot === shown}
            {...gradeProps(equipped && gearRank(equipped.grade))} onClick={() => { setPillSlot(null); onShow(slot); }}
          >
            <GearIcon slot={slot} id={equipped?.id} grade={equipped?.grade} />
            <span>
              <small>{text.slots[slot]}</small>
              <b className={equipped && 'grade-text'}>{equipped ? text.names[equipped.id] : text.bare}</b>
              {equipped && (
                <span className="gear-tags">
                  <em data-level={equipped.level}>+{equipped.level}</em>
                  <em>{text.realmTags[equipped.realm === 2 ? 2 : 1]}</em>
                  <em data-set={equipped.set}><i aria-hidden="true" />{text.sets[equipped.set]}</em>
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );

  const sums = gearTotals(bag);
  /** `value` là phần cộng thật (đã cắt trần của món, kèm mốc bộ và dòng kích hoạt). */
  const extra = bonusStats(bag);
  const totals = STAT_IDS.map((stat) => {
    const { points = 0, value = 0 } = sums.get(stat) ?? {};
    const bonus = extra.get(stat) ?? 0;
    return { stat, points, cap: gearCap(stat, equippedItems(bag)), value: Math.min(gearCap(stat, equippedItems(bag)), value) + bonus, isCapped: value >= gearCap(stat, equippedItems(bag)) - 1e-9 };
  }).filter(({ value }) => value > 0);

  const sets = shownSets(worn);
  const setBlock = (set: GearSetId) => <GearSetProgress key={set} strings={strings} set={set} count={worn.filter((each) => each.set === set).length} />;

  return (
    <>
      <div className="character-sheet gear-sheet">
        {column(0)}
        <figure className="sheet-hero">
          <span className="sheet-ring" aria-hidden="true" />
          {character.figure ? <img src={character.figure} alt="" draggable={false} /> : character.spriteSheet && <IdleSprite sheet={character.spriteSheet} />}
          <ElixirRow strings={strings} save={save} shown={pillSlot} onShow={setPillSlot} />
        </figure>
        {column(1)}
        <div className="gear-totals">
          {power !== null && <p className="gear-power">{text.power} <strong>{formatNumber(power, strings)}</strong></p>}
          <section>
            <h3>{text.totals} <small>✦ {text.capped}</small></h3>
            {totals.length === 0 && <p className="gear-none">{text.noTotals}</p>}
            <div className="gear-cols">
              {STAT_GROUPS.map(({ id, stats }) => {
                const rows = totals.filter(({ stat }) => stats.includes(stat));
                return (
                  <div key={id} data-group={id}>
                    <h4>{strings.statGroups[id]}</h4>
                    <ul>
                      {rows.map(({ stat, points, value, cap, isCapped }) => (
                        <li key={stat} data-gear-stat={stat}>
                          <GearStat strings={strings} stat={stat} />
                          <b title={isCapped ? text.capped : undefined} data-capped={isCapped || undefined}>{points > 0 && <small>{text.points.replace('{points}', String(points))}</small>} {formatGearValue(stat, value, strings)}{stat === 'regen' && ` · ${formatGearRegen(value, strings)}`}{isCapped && <em className="gear-cap" title={text.capped} aria-label={text.capped}> ✦</em>}</b>
                          <i aria-hidden="true"><i style={{ width: `${Math.min(1, value / cap) * 100}%` }} /></i>
                        </li>
                      ))}
                      {/* Dòng giữ chỗ vô hình cho các chỉ số cùng nhóm chưa có, để khối không đổi chiều cao. */}
                      {GEAR_STATS.filter((stat) => stats.includes(stat)).slice(rows.length).map((stat) => (
                        <li key={stat} className="gear-spare" aria-hidden="true">
                          <GearStat strings={strings} stat={stat} />
                          <b>0</b>
                          <i />
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="gear-sets">
            <h3>{text.setProgress}</h3>
            <div className="gear-set-row">
              {sets.map(setBlock)}
              {/* Bộ chưa mặc vẫn chiếm chỗ vô hình, để khối cao bằng lúc mặc lẫn cả bốn bộ. */}
              {GEAR_SETS.filter((set) => !sets.includes(set)).map((set) => <div key={set} className="gear-spare" aria-hidden="true">{setBlock(set)}</div>)}
            </div>
          </section>
        </div>
      </div>
      {pillSlot !== null ? (
        <aside className="stage-panel gear-panel" aria-label={strings.alchemy.slot.replace('{key}', String(pillSlot + 1))}>
          <ElixirChoices bus={bus} strings={strings} save={save} shown={pillSlot} />
          <button type="button" className="screen-jump" onClick={() => onCraft({ tab: 'alchemy' })}>{strings.gear.toBrew}</button>
        </aside>
      ) : (
      <aside className="stage-panel gear-panel" aria-label={text.slots[shown]}>
        <div key={shown} className="stage-info goods-panel-body">
          <h3>{text.slots[shown]}</h3>
          {ofSlot.length > 0 && <GearFilter bus={bus} strings={strings} items={others} filter={gearFilter} sort={gearSort} />}
          {list.length > 0 && (
            <div className="gear-choices">
              {list.map((each) => (
                <GoodsSlot
                  key={each.uid} label={`${text.names[each.id]} (${text.grades[each.grade]})`} icon={<GearIcon id={each.id} grade={each.grade} />}
                  rank={gearRank(each.grade)} isActive={each.uid === item?.uid} onPick={() => setPicked(each.uid)}
                  onUse={current?.uid === each.uid ? undefined : () => bus.emit('cmd:gear-equip', { uid: each.uid })}
                >
                  {current?.uid === each.uid && <i className="gear-worn-mark" aria-hidden="true">✓</i>}
                </GoodsSlot>
              ))}
            </div>
          )}
          {item
            ? <GearDetail strings={strings} item={item} worn={current && current.uid !== item.uid ? current : undefined} bag={bag} />
            : <p>{gearFilter !== 'all' && ofSlot.length > 0 ? text.noneOfGrade.replace('{grade}', text.grades[gearFilter]) : text.noneForSlot.replace('{slot}', text.slots[shown])}</p>}
          {gain !== 0 && <p className="gear-gain" data-tone={gain > 0 ? 'gain' : 'loss'}>{text.power} {gain > 0 ? '▲' : '▼'} {formatNumber(Math.abs(gain), strings)}</p>}
        </div>
        {item && <GearActions bus={bus} strings={strings} bag={bag} item={item} canSell={false} isFoundation={(save?.foundation ?? null) !== null} />}
        {item && <button type="button" className="screen-jump" onClick={() => onCraft({ item: item.uid, tab: 'enhance' })}>{text.toForge}</button>}
      </aside>
      )}
    </>
  );
}

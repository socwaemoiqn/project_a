/**
 * @file Trang Chỉ số của bảng Nhân vật: nhân vật đứng giữa, chỉ số chia nhóm hai bên, khung bên phải cho biết chỉ số đang chọn đến từ đâu.
 * Nằm trong `CharacterDialog`. Các nhóm khai báo ở `STAT_GROUPS` (stats.ts), nên chỉ số mới tự có chỗ. Cách ghi số dùng chung với bảng Tab ở StatsDialog.tsx.
 */
import type { ReactNode } from 'react';
import type { CharacterPreset } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import type { SetTiers } from '../data/gear';
import { combatPower } from '../data/power';
import { formatNumber } from './formatNumber';
import { STAT_BASE, STAT_GROUPS, type StatId } from '../data/stats';
import type { EngineEvents } from '../engine/core/EventBus';
import { IdleSprite } from './IdleSprite';
import { toneOf } from './SkillInfo';
import { formatStat, nameOfOrigin } from './StatsDialog';
import { formatStatChange, isGain } from './UpgradeCardBody';
import { StatIcon } from './upgradeIcons';

interface CharacterSheetProps {
  strings: Strings;
  character: CharacterPreset;
  progress: EngineEvents['progress:change'];
  /** Cảnh giới đang ở, hiện dưới tên. */
  realm: ReactNode;
  shown: StatId;
  onShow: (stat: StatId) => void;
  onCultivate: () => void;
  onChangeSkin: () => void;
  /** Nút đổi tóc, chỉ có khi đã mở Bạch phát. */
  hair?: { isWhite: boolean; onToggle: () => void };
  /** Mốc kích hoạt bộ đang có, để lực chiến tính cả điểm bộ. */
  sets?: SetTiers;
}

/** Tu luyện tăng các chỉ số này, khớp với `cultivationModifiers`. */
const CULTIVATED: readonly StatId[] = ['damage', 'maxHp', 'magnet'];
/** Chưa có nguồn nào tăng, chờ trang bị và cảnh giới sau. */
const UNRAISED: readonly StatId[] = ['bodyShield', 'penetration'];
/** Chỉ số không có thẻ tu vi trong trận, chỉ đến từ đồ mặc và cảnh giới. */
const FROM_GEAR: readonly StatId[] = ['bossReduce', 'healing'];

export function CharacterSheet({ strings, character, progress, realm, shown, onShow, onCultivate, onChangeSkin, hair, sets }: CharacterSheetProps) {
  const { values, modifiers } = progress.stats;
  const show = (stat: StatId, ratio: number): string => formatStat(stat, ratio, character);
  const toneAt = (stat: StatId): string | undefined => (show(stat, values[stat]) === show(stat, STAT_BASE[stat]) ? undefined : toneOf(stat, values[stat]));
  const lines = modifiers.filter((line) => line.stat === shown);

  const column = (side: 'left' | 'right') => (
    <div className="sheet-column" data-side={side}>
      {STAT_GROUPS.filter((group) => group.side === side).map(({ id, stats }) => (
        <section key={id}>
          <h2>{strings.statGroups[id]}</h2>
          {stats.map((stat) => (
            <button key={stat} type="button" className="sheet-stat" data-stat={stat} aria-pressed={stat === shown} onClick={() => onShow(stat)}>
              <i aria-hidden="true"><StatIcon id={stat} /></i>
              <span>{strings.passiveStats[stat]}</span>
              <b data-tone={toneAt(stat)}>{show(stat, values[stat])}</b>
            </button>
          ))}
        </section>
      ))}
    </div>
  );

  return (
    <>
      <div className="character-sheet">
        {column('left')}
        <figure className="sheet-hero">
          <figcaption>
            <b>{strings.heroName}</b>{realm}
            <span className="sheet-power">{strings.gear.power} <strong>{formatNumber(combatPower(values, sets), strings)}</strong></span>
            <div>
              <button type="button" className="sheet-skins" onClick={onChangeSkin}>{strings.presets[character.id]} · {strings.skin.change}</button>
              {hair && <button type="button" className="sheet-skins" onClick={hair.onToggle}>{hair.isWhite ? strings.skin.blackHair : strings.skin.whiteHair}</button>}
            </div>
          </figcaption>
          <span className="sheet-ring" aria-hidden="true" />
          {character.figure ? <img src={character.figure} alt="" draggable={false} /> : character.spriteSheet && <IdleSprite sheet={character.spriteSheet} />}
        </figure>
        {column('right')}
      </div>
      <aside className="stage-panel" aria-label={strings.passiveStats[shown]}>
        <div key={shown} className="stage-info">
          <figure className="stage-hero sheet-icon"><StatIcon id={shown} /></figure>
          <div>
            <h2>{strings.passiveStats[shown]}</h2>
            <p className="stage-lore">{strings.statLines[shown]}</p>
          </div>
          <dl className="stage-facts">
            <div><dt>{strings.statOriginal}</dt><dd>{show(shown, STAT_BASE[shown])}</dd></div>
            <div><dt>{strings.statNow}</dt><dd data-tone={toneAt(shown)}>{show(shown, values[shown])}</dd></div>
          </dl>
          <section>
            <h3>{strings.statSources}</h3>
            <ul className="realm-steps">
              {lines.map(({ from, add = 0, multiply = 1 }) => {
                const change = add || multiply - 1;
                return (
                  <li key={from} data-reached>
                    <u aria-hidden="true" /><span>{nameOfOrigin(from, strings)}</span>
                    <b data-tone={isGain(shown, change) ? 'gain' : 'loss'}>{formatStatChange(shown, change)}</b>
                  </li>
                );
              })}
              {lines.length === 0 && <li><u aria-hidden="true" /><span>{strings.statNoSource}</span></li>}
            </ul>
          </section>
          <p className="stage-note">{CULTIVATED.includes(shown) ? strings.statRaisedByRealm : UNRAISED.includes(shown) ? strings.statNotRaisedYet : FROM_GEAR.includes(shown) ? strings.statRaisedByGear : strings.statRaisedByPassive}</p>
        </div>
        {CULTIVATED.includes(shown) && <button type="button" className="stage-enter" onClick={onCultivate}>{strings.toCultivation}</button>}
      </aside>
    </>
  );
}

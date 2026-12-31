/**
 * @file Trang bị có thể rơi của một ải ở khung thông tin bảng Chọn Ải: tỉ lệ từng phẩm theo bậc độ khó, ai rơi, và danh sách mười hai món.
 * `StageDialog` hiện. Tỉ lệ đọc thẳng từ `GEAR_DROP` (src/data/gear.ts), không viết tay.
 */
import { GEAR_DROP, GEAR_GRADES, GEAR_IDS, GEAR_SETS, SET_REALM, setOf } from '../data/gear';
import type { Strings } from '../data/locale';
import { STAGES, type StageId } from '../data/stages';
import type { StageTier } from '../data/tiers';
import { gearRank } from './GearIcon';
import { gradeProps } from './gradeProps';

export function StageGear({ strings, stage, tier }: { strings: Strings; stage: StageId; tier: StageTier }) {
  const text = strings.gear;
  const chance = String(Math.round(GEAR_DROP.championChance * 100));
  const isFinale = Boolean(STAGES[stage].finale);
  const who = isFinale ? text.dropsFinale : text.dropsBoss;
  const max = String((isFinale ? GEAR_DROP.finaleCounts : GEAR_DROP.bossCounts).length);
  return (
    <div className="stage-gear">
      <h3>{text.drops}</h3>
      <ul>
        {GEAR_GRADES.map((grade, index) => GEAR_DROP.odds[tier][index] > 0 && (
          <li key={grade} {...gradeProps(gearRank(grade))}>
            <span className="grade-text">{text.grades[grade]}</span> {GEAR_DROP.odds[tier][index]}%
          </li>
        ))}
      </ul>
      <p tabIndex={0}>
        {who.replace('{max}', max).replace('{chance}', chance)}
        <span className="hint" role="note">
          {GEAR_SETS.filter((set) => SET_REALM[set] === (STAGES[stage].gearRealm ?? 1)).map((set) => (
            <span key={set}><b>{text.sets[set]}:</b> {GEAR_IDS.filter((id) => setOf(id) === set).map((id) => text.names[id]).join(', ')}</span>
          ))}
        </span>
      </p>
    </div>
  );
}

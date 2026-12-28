/**
 * @file Hai khối phần thưởng của bảng tổng kết: Chiến lợi phẩm (Linh Thạch, linh dược dưới dạng ô vật phẩm có lời chú) và Thành tựu & Mở khóa (kỷ lục mới, kỹ năng và ải vừa mở).
 * `SummaryScreen` trong `MenuScreens` dùng cho cả thắng lẫn thua; ải Luyện tập không hiện. Ván dùng Thiên Nghịch Châu có thêm một dòng ghi cái giá. Màu phẩm qua `gradeProps`, dáng ở `.rewards` trong global.css.
 */
import type { Strings } from '../data/locale';
import type { RunSummary } from '../engine/core/EventBus';
import { gradeProps, herbRank } from './gradeProps';
import { HerbIcon } from './HerbIcon';
import { nameOfSkill } from './SkillInspector';
import { StoneIcon } from './TitleAssets';

export function SummaryRewards({ strings, summary, isVictory }: { strings: Strings; summary: RunSummary; isVictory: boolean }) {
  const { stones, herb, newRecords, unlocked, openedStages } = summary;
  const earned = summary.isAssisted ? 0 : stones.earned;
  const hasAchievements = summary.pearlAwakened || newRecords.length > 0 || unlocked.length > 0 || openedStages.length > 0;
  return (
    <>
      <section className="rewards">
        <h2>{strings.loot}</h2>
        {(earned > 0 || herb) && (
          <ul className="loot">
            {earned > 0 && (
              <li tabIndex={0}>
                <StoneIcon />
                <b>+{earned}</b>
                <span>{strings.stones}</span>
                <span className="hint" role="note">{strings.stonesHow}</span>
              </li>
            )}
            {herb && (
              <li tabIndex={0} {...gradeProps(herbRank(herb))}>
                <HerbIcon grade={herb} />
                <b>+1</b>
                <span className="grade-text">{strings.herbs.names[herb]}</span>
                <span className="hint" role="note">{strings.herbs.herbText}</span>
              </li>
            )}
          </ul>
        )}
        {summary.usedPearl && <p className="pearl-used">{strings.pearl.usedNote}{isVictory && !herb && !summary.isAssisted && ` ${strings.pearl.noHerb}`}</p>}
        <p className="stones-total"><StoneIcon />{strings.stonesTotal}: <b>{stones.total}</b> {strings.stones}</p>
      </section>
      {hasAchievements && (
        <section className="rewards achievements">
          <h2>{strings.achievements}</h2>
          {summary.pearlAwakened && <p className="pearl-awakened">{strings.pearl.awakened}</p>}
          {newRecords.length > 0 && (
            <p>{strings.newRecord} {newRecords.map((kind) => <span key={kind} className="record-badge">{strings.recordKinds[kind]}</span>)}</p>
          )}
          {unlocked.length > 0 && <p>{strings.newSkills} <b>{unlocked.map((id) => nameOfSkill(id, strings)).join(', ')}</b></p>}
          {openedStages.length > 0 && <p>{strings.newStages} <b>{openedStages.map((id) => strings.stages[id]).join(', ')}</b></p>}
        </section>
      )}
    </>
  );
}

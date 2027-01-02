/**
 * @file Hai khối phần thưởng của bảng tổng kết: Chiến lợi phẩm (Linh Thạch, linh dược dưới dạng ô vật phẩm có lời chú, trang bị ở `GearLoot`) và Thành tựu & Mở khóa (kỷ lục mới, thử thách vừa đạt, kỹ năng, ô kỹ năng và ải vừa mở).
 * Thắng lần đầu có thêm ô thưởng Linh Thạch; dưới tổng số là mục tiêu tu luyện gần nhất (`NextGoal`).
 * `SummaryScreen` trong `MenuScreens` dùng cho cả thắng lẫn thua; ải Luyện tập không hiện. Ván dùng Thiên Nghịch Châu có thêm một dòng ghi cái giá. Màu phẩm qua `gradeProps`, dáng ở `.rewards` trong global.css.
 */
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import { CrystalIcon } from './CrystalIcon';
import { MATERIAL_IDS } from '../data/alchemy';
import { MANUAL_ELEMENTS } from '../data/manuals';
import { ElementSign } from './ElementBadge';
import { RecipeIcon, MaterialIcon, YaoCoreIcon } from './AlchemyIcons';
import type { EventBus, RunSummary } from '../engine/core/EventBus';
import { GearLoot } from './GearLoot';
import { ChallengeNotice } from './ChallengeNotice';
import { gradeProps, herbRank } from './gradeProps';
import { HerbIcon } from './HerbIcon';
import { NextGoal } from './NextGoal';
import { nameOfSkill } from './SkillInspector';
import { StoneIcon } from './TitleAssets';

/** @param dropsHerb ải này có rơi linh dược không (`HERBS.stage`). */
export function SummaryRewards({ bus, strings, summary, isVictory, dropsHerb }: { bus: EventBus; strings: Strings; summary: RunSummary; isVictory: boolean; dropsHerb: boolean }) {
  const { stones, herb, firstClear, newRecords, unlocked, openedStages, newSkillSlots } = summary;
  const earned = summary.isAssisted ? 0 : stones.earned;
  const hasAchievements = summary.pearlAwakened || newRecords.length > 0 || unlocked.length > 0 || openedStages.length > 0 || newSkillSlots !== null || summary.challenges.length > 0;
  return (
    <>
      <section className="rewards">
        <h2>{strings.loot}</h2>
        {/* Ô Linh Thạch, linh dược và trang bị chung một hàng, tự xuống dòng. */}
        <div className="loot-row">
        {(earned > 0 || herb || firstClear > 0 || summary.crystals.some((count) => count > 0) || summary.recipes.length > 0 || summary.yaoCores > 0 || MATERIAL_IDS.some((id) => summary.materials[id] > 0) || MANUAL_ELEMENTS.some((element) => summary.manuals[element] > 0)) && (
          <ul className="loot">
            {earned > 0 && (
              <li tabIndex={0}>
                <StoneIcon />
                <b>+{formatNumber(earned, strings)}</b>
                <span>{strings.stones}</span>
                <span className="hint" role="note">{strings.stonesHow}</span>
              </li>
            )}
            {firstClear > 0 && (
              <li className="first-clear" tabIndex={0}>
                <StoneIcon />
                <b>+{formatNumber(firstClear, strings)}</b>
                <span>{strings.firstClear}</span>
              </li>
            )}
            {/* Yêu Hạch đứng trước để khỏi bị đẩy xuống hàng dưới khi nhiều đồ rơi. */}
            {summary.yaoCores > 0 && (
              <li tabIndex={0}>
                <YaoCoreIcon />
                <b>+{summary.yaoCores}</b>
                <span>{strings.alchemy.yaoCore}</span>
              </li>
            )}
            {MANUAL_ELEMENTS.filter((element) => summary.manuals[element] > 0).map((element) => (
              <li key={element} tabIndex={0} data-element={element}>
                <ElementSign element={element} strings={strings} />
                <b>+{summary.manuals[element]}</b>
                <span>{strings.manuals.fragments.replace('{element}', strings.elements[element])}</span>
              </li>
            ))}
            {MATERIAL_IDS.filter((id) => summary.materials[id] > 0).map((id) => (
              <li key={id} tabIndex={0}>
                <MaterialIcon id={id} />
                <b>+{summary.materials[id]}</b>
                <span>{strings.alchemy.materials[id]}</span>
              </li>
            ))}
            {summary.recipes.map((id) => (
              <li key={id} tabIndex={0}>
                <RecipeIcon id={id} />
                <b>{strings.alchemy.newRecipe}</b>
                <span>{strings.alchemy.pills[id]}</span>
              </li>
            ))}
            {herb && (
              <li tabIndex={0} {...gradeProps(herbRank(herb))}>
                <HerbIcon grade={herb} />
                <b>+1</b>
                <span className="grade-text">{strings.herbs.names[herb]}</span>
                <span className="hint" role="note">{strings.herbs.herbText}</span>
              </li>
            )}
            {summary.crystals.map((count, index) => count > 0 && (
              <li key={index} tabIndex={0}>
                <CrystalIcon level={index + 1} realm={summary.crystalRealm} />
                <b>+{count}</b>
                <span>{strings.craft.crystal.replace('{level}', String(index + 1))}</span>
              </li>
            ))}
          </ul>
        )}
        <GearLoot bus={bus} strings={strings} drops={summary.gear} autoFuse={summary.autoFuse} />
        </div>
        {summary.usedPearl && <p className="pearl-used">{strings.pearl.usedNote}{isVictory && dropsHerb && !herb && !summary.isAssisted && ` ${strings.pearl.noHerb}`}</p>}
        <p className="stones-total"><StoneIcon />{strings.stonesTotal}: <b>{formatNumber(stones.total, strings)}</b> {strings.stones}</p>
        <NextGoal strings={strings} step={summary.cultivation} stones={stones.total} />
      </section>
      {hasAchievements && (
        <section className="rewards achievements">
          <h2>{strings.achievements}</h2>
          {summary.pearlAwakened && <p className="pearl-awakened">{strings.pearl.awakened}</p>}
          {newRecords.length > 0 && (
            <p>{strings.newRecord} {newRecords.map((kind) => <span key={kind} className="record-badge">{strings.recordKinds[kind]}</span>)}</p>
          )}
          <ChallengeNotice strings={strings} challenges={summary.challenges} />
          {unlocked.length > 0 && <p>{strings.newSkills} <b>{unlocked.map((id) => nameOfSkill(id, strings)).join(', ')}</b></p>}
          {newSkillSlots !== null && <p><b>{strings.newSkillSlot.replace('{slot}', String(newSkillSlots))}</b></p>}
          {openedStages.length > 0 && <p>{strings.newStages} <b>{openedStages.map((id) => strings.stages[id]).join(', ')}</b></p>}
        </section>
      )}
    </>
  );
}

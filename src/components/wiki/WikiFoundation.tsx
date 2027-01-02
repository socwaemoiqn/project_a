/**
 * @file Phần Trúc Cơ của mục Tu luyện trong Cẩm Nang: linh dược, Thương Các, độ kiếp và đột phá bốn phẩm.
 * Tỉ lệ rơi, giá đan, mốc đòn của Tâm ma và chỉ số từng phẩm lấy từ src/data/, nên đổi số là trang tự đúng theo. `WikiGrowth` dùng.
 */
import { FOUNDATION, FOUNDATION_GRADES } from '../../data/foundation';
import { FOUNDATION_PILL_PRICE, HERB_GRADES, HERB_STAGES, HERBS } from '../../data/herbs';
import type { Strings } from '../../data/locale';
import { tamMaMaxHits } from '../../data/tamMa';
import { formatBonus, STAT_ROWS } from '../FoundationStats';
import { formatNumber } from '../formatNumber';
import { CardRow, Reveal } from './WikiParts';

export function WikiFoundation({ strings }: { strings: Strings }) {
  const { wiki, herbs, foundation, duel } = strings;
  const cards = wiki.foundationCards.map(({ title, text }) => ({
    title,
    text: text.replace('{fuse}', String(HERBS.fuse)).replace('{price}', formatNumber(FOUNDATION_PILL_PRICE, strings)).replace('{realm}', strings.rite.requiredValue),
  }));
  return (
    <>
      <h3>{wiki.foundationTitle}</h3>
      <CardRow cards={cards} numbered />
      <h3>{wiki.gradesTitle}</h3>
      <Reveal>
        <div className="wiki-table">
          <table>
            <thead>
              <tr>
                <th />
                {FOUNDATION_GRADES.map((grade) => <th key={grade}>{duel.grades[grade]}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>{wiki.gradeHits}</th>
                {FOUNDATION_GRADES.map((grade) => {
                  const hits = tamMaMaxHits(grade);
                  return <td key={grade}>{hits === null ? wiki.gradeWinOnly : wiki.gradeMaxHits.replace('{count}', String(hits))}</td>;
                })}
              </tr>
              <tr>
                <th>{wiki.gradeHerb}</th>
                {FOUNDATION_GRADES.map((grade) => <td key={grade}>{herbs.names[FOUNDATION[grade].herb]}</td>)}
              </tr>
              {STAT_ROWS.map((stat) => (
                <tr key={stat}>
                  <th>{foundation.stats[stat]}</th>
                  {FOUNDATION_GRADES.map((grade) => <td key={grade}>{formatBonus(grade, stat)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>
      <h3>{wiki.herbsTitle}</h3>
      <div className="wiki-grid wiki-stones">
        {HERB_GRADES.map((grade, index) => (
          <Reveal key={grade} delay={index * 80}>
            <article className="wiki-card"><b>{HERB_STAGES.map((stage) => `${HERBS.drops[stage][grade]}%`).join(' / ')}</b><h4>{herbs.names[grade]}</h4></article>
          </Reveal>
        ))}
      </div>
    </>
  );
}

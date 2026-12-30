/**
 * @file Tranh của trang Tu luyện khi đã đột phá Trúc Cơ: nội thị đan điền với chín tầng đạo đài, mỗi bậc tu đắp thêm một tầng.
 * `CharacterDialog` đặt nó thay cho đường leo núi (`RealmRoute`). Tầng chưa tu hiện mờ, bậc kế nhấp nháy, vừa tu xong thì tầng mới hạ xuống kèm vòng sáng.
 * Ảnh ở public/assets/story/dao_dai/ (nền: scripts/build-dao-dai-art.mjs, tầng đài: scripts/blender/dao_dai.py), dáng ở các class `dao-` trong global.css.
 */
import { type CSSProperties, useState } from 'react';
import { CULTIVATION_PHASES } from '../data/cultivation';
import type { SpriteSheetPreset } from '../data/characterConfig';
import { FOUNDATION_TRAINING, foundationPhase, type FoundationGrade } from '../data/foundation';
import type { Strings } from '../data/locale';
import { foundationRank, gradeProps } from './gradeProps';
import { IdleSprite } from './IdleSprite';
import { LockIcon } from './TitleAssets';

const art = (name: string): string => `${import.meta.env.BASE_URL}assets/story/dao_dai/${name}.webp`;

/** Mép trái của một tầng, theo pixel của khung 1080x960. */
const leftOf = (tier: number): number => 540 - (4.25 - tier * 0.31) * 117.4;
/** Khung ảnh tầng đài là 1080x960. Mặt trên tầng đầu ở y=669, mỗi tầng cao thêm 54. */
const topOf = (tier: number): number => ((669 - tier * 54) / 960) * 100;

const MOTES = Array.from({ length: 28 }, (_, index) => ({
  '--x': `${8 + ((index * 37) % 84)}%`,
  '--delay': `${-((index * 53) % 70) / 10}s`,
  '--time': `${5 + ((index * 29) % 40) / 10}s`,
  '--size': `${3 + (index % 4)}px`,
}) as CSSProperties);

export function FoundationDais({ strings, grade, step, sheet, meditate }: { strings: Strings; grade: FoundationGrade; step: number; sheet: SpriteSheetPreset | undefined; meditate: string | undefined }) {
  // Số bậc lúc mở bảng. Tầng nào đắp sau đó thì có hiệu ứng hạ xuống.
  const [opened] = useState(step);
  const { steps, perPhase } = FOUNDATION_TRAINING;
  const fresh = step > opened ? step - 1 : null;
  const seat = Math.max(0, step - 1);
  const current = foundationPhase(step);
  return (
    <div className="dao-dai" style={gradeProps(foundationRank(grade)).style} data-done={step >= steps || undefined}>
      <img className="dao-sky" src={art('bg')} alt="" draggable={false} />
      <div className="dao-stage" aria-hidden="true">
        <div className="dao-ring"><i /></div>
        <div className="dao-ring" data-outer><i /></div>
        <div className="dao-float">
          <div className="dao-halo" />
          {Array.from({ length: steps }, (_, tier) => (
            <img
              key={tier} className="dao-tier" src={art(`tier_${tier + 1}`)} alt="" draggable={false} style={{ '--i': tier } as CSSProperties}
              data-state={tier < step ? 'built' : tier === step ? 'next' : 'locked'} data-fresh={tier === fresh || undefined}
            />
          ))}
          <div className="dao-self" style={{ top: `${topOf(seat)}%` }}>
            {meditate
              ? <img src={`${import.meta.env.BASE_URL}${meditate.replace(/^\//, '')}`} alt="" draggable={false} />
              : sheet && <IdleSprite sheet={sheet} />}
          </div>
          {fresh !== null && <div key={step} className="dao-burst" style={{ top: `${topOf(fresh)}%` }}><i /><i /><u /></div>}
        </div>
        <div className="dao-motes">{MOTES.map((style, index) => <i key={index} style={style} />)}</div>
      </div>
      <div className="dao-phases" aria-hidden="true">
        {/* Mỗi kì một móc dọc, ba vạch nối tới mép trái của ba tầng thuộc kì đó. */}
        <svg viewBox="0 0 1080 960" preserveAspectRatio="none">
          {CULTIVATION_PHASES.map((phase, index) => {
            const tiers = Array.from({ length: perPhase }, (_, offset) => index * perPhase + offset);
            const spine = leftOf(tiers[0]) - 22;
            const y = (tier: number) => (topOf(tier) / 100) * 960;
            return (
              <path
                key={phase} data-current={phase === current || undefined}
                d={`M${spine},${y(tiers[perPhase - 1])}V${y(tiers[0])}${tiers.map((tier) => `M${spine},${y(tier)}H${leftOf(tier) - 4}`).join('')}`}
              />
            );
          })}
        </svg>
        {CULTIVATION_PHASES.map((phase, index) => (
          <span
            key={phase} data-current={phase === current || undefined} data-reached={step >= (index + 1) * perPhase || undefined}
            style={{ top: `${topOf(index * perPhase + 1)}%`, right: `${100 - ((leftOf(index * perPhase) - 22) / 1080) * 100}%`, '--i': index } as CSSProperties}
          >
            {strings.cultivationPhases[phase]}
          </span>
        ))}
      </div>
      <div className="dao-core"><span><LockIcon label={strings.locked} /></span><b>{strings.foundation.core}</b></div>
    </div>
  );
}

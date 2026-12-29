/**
 * @file Bảng chúc mừng Trúc Cơ, hiện sau cảnh đột phá: phẩm vừa đạt, danh hiệu, chỉ số được cộng, lời Tư Đồ Nam và thử thách Trúc Cơ (mở skin) nếu lần đột phá này vừa đạt nó.
 * `VillageHUD` mở khi nghe `breakthrough:done`. Chỉ số ở src/data/foundation.ts.
 */
import type { ChallengeId } from '../data/challenges';
import type { FoundationGrade } from '../data/foundation';
import type { Strings } from '../data/locale';
import { ChallengeNotice } from './ChallengeNotice';
import { Dialog } from './Dialog';
import { FoundationStats, gradeName } from './FoundationStats';
import { foundationRank, gradeProps } from './gradeProps';

interface BreakthroughDoneProps {
  strings: Strings;
  grade: FoundationGrade;
  challenges: readonly ChallengeId[];
  onClose: () => void;
}

export function BreakthroughDone({ strings, grade, challenges, onClose }: BreakthroughDoneProps) {
  const text = strings.foundation;
  return (
    <Dialog
      title={text.doneTitle} closeLabel={strings.close} onClose={onClose}
      action={<button type="button" className="primary" onClick={onClose}>{text.keep}</button>}
    >
      <div className="foundation-done" data-grade={grade} {...gradeProps(foundationRank(grade))}>
        <h2>{gradeName(grade, strings)}</h2>
        {text.titles[grade] && <p><b>{text.titles[grade]}</b></p>}
      </div>
      <FoundationStats grade={grade} strings={strings} />
      <p>{text.situ}</p>
      <ChallengeNotice strings={strings} challenges={challenges} />
    </Dialog>
  );
}

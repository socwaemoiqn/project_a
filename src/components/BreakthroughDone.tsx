/**
 * @file Bảng chúc mừng Trúc Cơ, hiện sau cảnh đột phá: phẩm vừa đạt, danh hiệu, chỉ số được cộng và lời Tư Đồ Nam.
 * `VillageHUD` mở khi nghe `breakthrough:done`. Chỉ số ở src/data/foundation.ts.
 */
import type { FoundationGrade } from '../data/foundation';
import type { Strings } from '../data/locale';
import { Dialog } from './Dialog';
import { FoundationStats, gradeName } from './FoundationStats';
import { foundationRank, gradeProps } from './gradeProps';

export function BreakthroughDone({ strings, grade, onClose }: { strings: Strings; grade: FoundationGrade; onClose: () => void }) {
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
    </Dialog>
  );
}

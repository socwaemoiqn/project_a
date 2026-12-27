/**
 * @file Bảng Độ kiếp ở đài bế quan: cảnh giới đang có, điều kiện còn thiếu, phẩm Tâm ma tốt nhất, và nút Độ kiếp.
 * `VillageHUD` mở khi người chơi bấm F cạnh đài, và gửi `cmd:tribulation`. Điều kiện ở src/data/tamMa.ts.
 */
import type { Strings } from '../data/locale';
import { TRIBULATION_STEP } from '../data/tamMa';
import type { SaveData } from '../engine/core/SaveStore';
import { CULTIVATION_STEPS } from '../engine/systems/Cultivation';
import { Dialog } from './Dialog';

interface TribulationDialogProps {
  strings: Strings;
  /** Ô lưu đang dùng, null là ô trống. */
  save: SaveData | null;
  onStart: () => void;
  onClose: () => void;
}

export function TribulationDialog({ strings, save, onStart, onClose }: TribulationDialogProps) {
  const text = strings.rite;
  const step = save?.cultivation ?? 0;
  const { layer, phase } = CULTIVATION_STEPS[step];
  const left = TRIBULATION_STEP - step;
  const isReady = left <= 0;
  return (
    <Dialog
      title={text.title} closeLabel={strings.close} onClose={onClose}
      action={<button type="button" className="primary" disabled={!isReady} onClick={onStart}>{isReady ? text.start : text.notYet}</button>}
    >
      <p>{text.text}</p>
      <dl className="tribulation-info">
        <div><dt>{text.current}</dt><dd>{strings.realm} · {strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase])}</dd></div>
        <div><dt>{text.required}</dt><dd>{text.requiredValue}</dd></div>
        {save?.tamMa && <div><dt>{strings.duel.best}</dt><dd>{strings.duel.grades[save.tamMa]}</dd></div>}
      </dl>
      <p role="status">{isReady ? text.ready : text.need.replace('{left}', String(left))}</p>
    </Dialog>
  );
}

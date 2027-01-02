/**
 * @file Bế quan ở đài đá, kín màn hình: tab Độ kiếp (cảnh giới, thành tích Tâm ma) (kèm nút chọn hai chiêu E, R mang vào trận) và tab Đột phá (so sánh bốn phẩm Trúc Cơ, điều kiện, chỗ kiếm đồ, hỏi lại trước khi trừ).
 * `VillageHUD` mở khi bấm F cạnh đài, khung ở `GoodsScreen`. Gửi `cmd:tribulation` và `cmd:breakthrough`; luật ở src/engine/systems/Foundation.ts và src/data/tamMa.ts.
 */
import { useState } from 'react';
import { FOUNDATION, FOUNDATION_GRADES, type FoundationGrade } from '../data/foundation';
import { HERB_STAGES, HERBS } from '../data/herbs';
import type { Strings } from '../data/locale';
import { tamMaMaxHits, TRIBULATION_STEP } from '../data/tamMa';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { CULTIVATION_STEPS } from '../engine/systems/Cultivation';
import { describeFoundation, gradeIndex } from '../engine/systems/Foundation';
import { Dialog } from './Dialog';
import { formatBonus, foundationLabel, FoundationStats, gradeName, STAT_ROWS } from './FoundationStats';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { foundationRank, gradeProps } from './gradeProps';
import { HerbIcon, PillIcon } from './HerbIcon';
import { LoadoutDialog, SLOT_LABELS } from './LoadoutDialog';
import { RiteTrack } from './RiteTrack';
import { nameOfSkill } from './SkillInspector';
import { Tabs } from './Tabs';

interface SeclusionDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ô lưu đang dùng, null là ô trống. */
  save: SaveData | null;
  /** Bộ đang mang, để đổi chiêu trước trận. Null là engine chưa báo. */
  kit: EngineEvents['loadout:change'] | null;
  onClose: () => void;
}

type SeclusionTab = 'rite' | 'break';

export function SeclusionDialog({ bus, strings, save, kit, onClose }: SeclusionDialogProps) {
  const [isPicking, setIsPicking] = useState(false);
  const text = strings.foundation;
  const rite = strings.rite;
  const { current, target, pills, canBreak } = describeFoundation(save);
  const [tab, setTab] = useState<SeclusionTab>(canBreak ? 'break' : 'rite');
  const [picked, setPicked] = useState<FoundationGrade | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const shown = picked ?? target ?? FOUNDATION_GRADES[Math.min(gradeIndex(current) + 1, FOUNDATION_GRADES.length - 1)];

  const step = save?.cultivation ?? 0;
  const { layer, phase } = CULTIVATION_STEPS[step];
  const left = TRIBULATION_STEP - step;
  const isReady = left <= 0;
  const realm = `${strings.realm} · ${strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase])}`;

  const herb = FOUNDATION[shown].herb;
  const herbName = strings.herbs.names[herb];
  const herbCount = save?.herbs[herb] ?? 0;
  const maxHits = tamMaMaxHits(shown);
  const conditions = [
    { id: 'cultivation', isMet: isReady, label: text.condCultivation, how: text.howCultivation },
    { id: 'demon', isMet: gradeIndex(save?.tamMa ?? null) >= gradeIndex(shown), label: maxHits === null ? text.condDemonAny : text.condDemon.replace('{hits}', String(maxHits)), how: text.howDemon },
    { id: 'herb', isMet: herbCount > 0, label: text.condHerb.replace('{herb}', herbName), how: text.howHerb.replace('{count}', String(herbCount)).replace('{drops}', HERB_STAGES.map((stage) => `${strings.stages[stage]} ${HERBS.drops[stage][herb]}%`).join(', ')) },
    pills > 0
      ? { id: 'pill', isMet: (save?.foundationPills ?? 0) >= pills, label: text.condPill, how: text.howPill.replace('{count}', String(save?.foundationPills ?? 0)) }
      : { id: 'pill', isMet: true, label: text.condPillDone, how: '' },
  ];
  const isReached = gradeIndex(shown) <= gradeIndex(current);
  const canBreakShown = canBreak && shown === target;
  const breakLabel = isReached ? text.reached : canBreakShown ? text.breakNow : canBreak && gradeIndex(target) > gradeIndex(shown) ? text.higher : text.notReady;

  const confirm = (): void => {
    setIsConfirming(false);
    onClose();
    bus.emit('cmd:breakthrough', {});
  };

  return (
    <>
      <GoodsScreen
        title={text.seclusion} strings={strings} stones={save?.stones ?? 0} onClose={onClose}
        detail={tab === 'rite' ? (
          <>
            <h2>{rite.title}</h2>
            <p>{rite.text}</p>
            <p role="status">{isReady ? rite.ready : rite.need.replace('{left}', String(left))}</p>
          </>
        ) : (
          <>
            <div className="goods-graded" {...gradeProps(foundationRank(shown))}>
              <div className="goods-hero"><HerbIcon grade={herb} /></div>
              <h2>{gradeName(shown, strings)}</h2>
            </div>
            <p>{text.titles[shown] || text.noTitle}</p>
            <ul className="foundation-conditions" aria-label={text.conditions}>
              {conditions.map(({ id, isMet, label, how }) => (
                <li key={id} data-met={isMet || undefined}>
                  <span aria-hidden="true">{isMet ? '✓' : '✗'}</span>
                  <b>{label}</b>
                  {!isMet && <small>{how}</small>}
                </li>
              ))}
            </ul>
          </>
        )}
        action={tab === 'rite' ? (
          <button
            type="button" className="stage-enter" aria-disabled={!isReady}
            onClick={isReady ? () => { onClose(); bus.emit('cmd:tribulation', {}); } : undefined}
          >
            {isReady ? rite.start : rite.notYet}
          </button>
        ) : (
          <button type="button" className="stage-enter" aria-disabled={!canBreakShown} onClick={canBreakShown ? () => setIsConfirming(true) : undefined}>
            {breakLabel}
          </button>
        )}
      >
        <Tabs
          tabs={[{ id: 'rite', label: text.riteTab }, { id: 'break', label: text.breakTab }]}
          active={tab} label={text.seclusion} panelId="seclusion-panel" onChange={setTab}
        />
        <div id="seclusion-panel" role="tabpanel" className="foundation-panel">
          {tab === 'rite' ? (
            <>
              <RiteTrack strings={strings} step={step} />
              <dl className="tribulation-info">
              <div><dt>{rite.current}</dt><dd>{current ? <span className="grade-text" {...gradeProps(foundationRank(current))}>{foundationLabel(current, strings)}</span> : realm}</dd></div>
              <div><dt>{rite.required}</dt><dd>{rite.requiredValue}</dd></div>
              <div><dt>{strings.duel.best}</dt><dd>{save?.tamMa ? <span className="grade-text" {...gradeProps(foundationRank(save.tamMa))}>{strings.duel.grades[save.tamMa]}</span> : '—'}</dd></div>
              </dl>
              {kit && (
                <button type="button" className="rite-loadout" onClick={() => setIsPicking(true)}>
                  <b>{rite.pickSpecials}</b>
                  <small>{kit.loadout.map((id, index) => `${SLOT_LABELS[index]}: ${nameOfSkill(id, strings)}`).join(' · ')}</small>
                </button>
              )}
            </>
          ) : (
            <>
              <p className="goods-note">{current ? <>{text.owned}: <span className="grade-text" {...gradeProps(foundationRank(current))}>{foundationLabel(current, strings)}</span></> : text.compare}</p>
              <div className="foundation-grades">
                {FOUNDATION_GRADES.map((grade) => (
                  <GoodsSlot
                    key={grade} label={gradeName(grade, strings)} icon={<HerbIcon grade={FOUNDATION[grade].herb} />}
                    rank={foundationRank(grade)} isActive={grade === shown} onPick={() => setPicked(grade)}
                  >
                    <strong className="grade-text">{strings.duel.grades[grade]}</strong>
                    <small>{gradeIndex(grade) <= gradeIndex(current) ? '✓' : grade === target && canBreak ? '★' : ' '}</small>
                  </GoodsSlot>
                ))}
              </div>
              <table className="foundation-table">
                <tbody>
                  {STAT_ROWS.map((stat) => (
                    <tr key={stat}>
                      <th scope="row">{text.stats[stat]}</th>
                      {FOUNDATION_GRADES.map((grade) => <td key={grade} data-shown={grade === shown || undefined} {...(grade === shown ? gradeProps(foundationRank(grade)) : {})}>{formatBonus(grade, stat)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </GoodsScreen>
      {isPicking && kit && (
        <LoadoutDialog bus={bus} strings={strings} kit={kit} isPractice={false} initialFocus={0} isSpecialOnly onClose={() => setIsPicking(false)} />
      )}
      {isConfirming && target && (
        <Dialog
          title={text.confirmTitle} closeLabel={strings.close} onClose={() => setIsConfirming(false)}
          action={<button type="button" className="primary" onClick={confirm}>{text.confirm}</button>}
        >
          <p><b>{text.confirmCost}</b></p>
          <p className="foundation-cost"><HerbIcon grade={FOUNDATION[target].herb} /><span className="grade-text" {...gradeProps(foundationRank(target))}>1 × {strings.herbs.names[FOUNDATION[target].herb]}</span></p>
          {pills > 0 && <p className="foundation-cost"><PillIcon />1 × {strings.herbs.pill}</p>}
          <p><b>{text.confirmGain}: <span className="grade-text" {...gradeProps(foundationRank(target))}>{foundationLabel(target, strings)}</span></b></p>
          <FoundationStats grade={target} strings={strings} />
        </Dialog>
      )}
    </>
  );
}

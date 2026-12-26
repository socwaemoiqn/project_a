/**
 * @file Bảng Chọn Ải: bản đồ lớn với các chương, các ải của chương đang xem, và khung bên phải (quái, tinh anh, boss, nút Vào Ải).
 * Xem ải nào cũng không làm đổi ải đang chọn ở menu, chỉ nút Vào Ải mới gửi `cmd:start`. Vùng khai báo ở regions.ts, thông tin
 * ải do `stageInfo` suy ra, bản đồ và chuyển động của nó ở `WorldMap`. `MenuScreens` mở bảng này.
 */
import { useEffect, useState, type CSSProperties } from 'react';
import type { Strings } from '../data/locale';
import { stagesIn, type RegionId } from '../data/regions';
import { STAGES, type StageId } from '../data/stages';
import { STAGE_UNLOCKS, type CollectibleId } from '../data/unlocks';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import type { EnemyPortraits } from '../engine/entities/enemyPortraits';
import { Dialog } from './Dialog';
import { formatTime } from './formatTime';
import { describeMilestone } from './milestoneText';
import { CollectibleIcon, nameOfSkill } from './SkillInspector';
import { fastestWin, hasWon, listFoes, listRewards, MAX_DIFFICULTY, rateStage } from './stageInfo';
import { LockIcon, MapIcon } from './TitleAssets';
import { WorldMap } from './WorldMap';

interface StageDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ải đang chọn ở menu, được xem đầu tiên. */
  stage: StageId;
  /** Các ải đã mở. */
  open: readonly StageId[];
  /** Kỹ năng đã mở, để đánh dấu phần thưởng đã nhận. */
  unlocked: readonly CollectibleId[];
  save: SaveData | null;
  onStart: (stage: StageId) => void;
  onClose: () => void;
}

export function StageDialog({ bus, strings, stage, open, unlocked, save, onStart, onClose }: StageDialogProps) {
  const [region, setRegion] = useState<RegionId>(STAGES[stage].region);
  /** Ải đang xem, null khi chương chưa có ải nào. `leaving` là ải vừa rời, còn mờ dần bên dưới. */
  const [{ shown, leaving }, setView] = useState<{ shown: StageId | null; leaving: StageId | null }>({ shown: stage, leaving: null });

  const show = (id: StageId | null): void => setView((last) => (last.shown === id ? last : { shown: id, leaving: last.shown }));
  const openRegion = (id: RegionId): void => {
    setRegion(id);
    const inside = stagesIn(id);
    const playable = inside.filter((other) => open.includes(other));
    // Vào thẳng ải cần đánh tiếp: ải đã mở mà chưa thắng, không có thì ải cuối đã mở.
    show(playable.find((other) => !hasWon(other, save)) ?? playable.at(-1) ?? inside[0] ?? null);
  };
  const stateOf = (id: StageId): 'locked' | 'won' | 'new' => (!open.includes(id) ? 'locked' : hasWon(id, save) ? 'won' : 'new');

  return (
    <Dialog title={strings.chooseStage} closeLabel={strings.close} onClose={onClose} isWide>
      <div className="stage-body">
        <section>
          <WorldMap strings={strings} region={region} onSelect={openRegion} />
          {!shown && <p key={region} className="stage-lore">{strings.regions[region].text}</p>}
          <ul key={`cards-${region}`} className="stage-cards">
            {stagesIn(region).map((id, index) => {
              const state = stateOf(id);
              const best = fastestWin(id, save);
              return (
                <li key={id} style={{ '--i': index } as CSSProperties}>
                  <button type="button" className="stage-card" data-stage={id} data-state={state} aria-pressed={shown === id} onClick={() => show(id)}>
                    <b>{strings.stages[id]}</b>
                    <small>{strings.stageStates[state]}{state === 'won' && best !== null && ` · ${formatTime(best)}`}</small>
                    {state === 'locked' && <LockIcon label={strings.locked} />}
                  </button>
                </li>
              );
            })}
          </ul>
          {shown && <StageFacts key={shown} stage={shown} strings={strings} open={open} unlocked={unlocked} />}
        </section>
        <aside className="skill-inspector" aria-label={shown ? strings.stages[shown] : strings.comingSoon}>
          {shown ? (
            <>
              <div className="foe-stack">
                {leaving && <FoeList key={`leaving-${leaving}`} bus={bus} stage={leaving} strings={strings} onGone={() => setView((last) => ({ ...last, leaving: null }))} />}
                <FoeList key={shown} bus={bus} stage={shown} strings={strings} />
              </div>
              <StartButton stage={shown} strings={strings} isOpen={open.includes(shown)} onStart={onStart} />
            </>
          ) : <p className="stage-soon">{strings.comingSoon}</p>}
        </aside>
      </div>
    </Dialog>
  );
}

function StartButton({ stage, strings, isOpen, onStart }: { stage: StageId; strings: Strings; isOpen: boolean; onStart: (stage: StageId) => void }) {
  const milestone = STAGE_UNLOCKS[stage];
  const label = isOpen || !milestone ? strings.enterStage : describeMilestone(milestone, strings);
  return (
    <button type="button" className="stage-enter" aria-disabled={!isOpen} onClick={isOpen ? () => onStart(stage) : undefined}>
      {label}{isOpen && <span className="stage-sheen" aria-hidden="true" />}
    </button>
  );
}

/** Câu dẫn, thời lượng, độ khó và phần thưởng. */
function StageFacts({ stage, strings, open, unlocked }: { stage: StageId; strings: Strings; open: readonly StageId[]; unlocked: readonly CollectibleId[] }) {
  const { durationMinutes, champions } = STAGES[stage];
  const difficulty = rateStage(stage);
  return (
    <div className="stage-facts">
      <p className="stage-lore">{strings.stageLines[stage]}</p>
      <p className="skill-pills">
        <span>{strings.duration} <b>{formatTime(durationMinutes * 60)}</b></span>
        <span aria-label={`${strings.difficulty} ${difficulty}/${MAX_DIFFICULTY}`}>
          {strings.difficulty} <b aria-hidden="true">{'◆'.repeat(difficulty)}{'◇'.repeat(MAX_DIFFICULTY - difficulty)}</b>
        </span>
      </p>
      <h3>{strings.rewards}</h3>
      <ul className="reward-chips">
        {champions.length > 0 && <li tabIndex={0}>{strings.rewardChests.replace('{count}', String(champions.length))}<span className="hint" role="note">{strings.rewardChestsHow}</span></li>}
        {listRewards(stage).flatMap(({ milestone, skills, stages }) => {
          const how = <span className="hint" role="note">{describeMilestone(milestone, strings)}</span>;
          return [
            ...stages.map((id) => (
              <li key={id} tabIndex={0} data-done={open.includes(id) || undefined}><MapIcon />{strings.rewardStage.replace('{name}', strings.stages[id])}{open.includes(id) && ' ✓'}{how}</li>
            )),
            ...skills.map((id) => (
              <li key={id} tabIndex={0} data-done={unlocked.includes(id) || undefined}><CollectibleIcon id={id} />{nameOfSkill(id, strings)}{unlocked.includes(id) && ' ✓'}{how}</li>
            )),
          ];
        })}
      </ul>
    </div>
  );
}

/** @param onGone có nghĩa là danh sách của ải vừa rời: chỉ để nhìn, mờ hết thì gọi */
function FoeList({ bus, stage, strings, onGone }: { bus: EventBus; stage: StageId; strings: Strings; onGone?: () => void }) {
  const [portraits, setPortraits] = useState<EnemyPortraits | null>(null);
  useEffect(() => bus.on('portraits:change', setPortraits, { replay: true }), [bus]);
  return (
    <ul className="foe-list" data-leaving={onGone ? true : undefined} aria-hidden={onGone ? true : undefined} onAnimationEnd={onGone}>
      {listFoes(stage, strings).map(({ key, kind, portrait, name, text }, index) => (
        <li key={key} data-kind={kind} style={{ '--i': index } as CSSProperties}>
          <span className="foe-portrait">{portraits && <img src={portraits[key as keyof EnemyPortraits] ?? portraits[portrait]} alt="" />}</span>
          <div>
            <b>{name}</b>{kind !== 'minion' && <small>{strings.foeKinds[kind]}</small>}
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * @file Bảng chọn map: bản đồ lớn với các chương, các map của chương đang xem, và khung thông tin (quái, tinh anh, boss, phần thưởng).
 * Vùng khai báo ở regions.ts, thông tin map do `stageInfo` suy ra. `MenuScreens` mở bảng này, giữ map đã chọn và gửi `cmd:start`.
 */
import { useEffect, useState, type CSSProperties } from 'react';
import type { EnemyId } from '../data/enemies';
import type { Strings } from '../data/locale';
import { CHAPTER_IDS, REGION_IDS, REGIONS, stagesIn, type RegionId } from '../data/regions';
import { STAGES, type StageId } from '../data/stages';
import { STAGE_UNLOCKS, type CollectibleId } from '../data/unlocks';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { Dialog } from './Dialog';
import { formatTime } from './formatTime';
import { describeMilestone } from './milestoneText';
import { nameOfSkill } from './SkillInspector';
import { hasWon, listFoes, listRewards, MAX_DIFFICULTY, rateStage } from './stageInfo';
import { LockIcon } from './TitleAssets';

interface StageDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Map đang được chọn ở menu. */
  stage: StageId;
  /** Các map đã mở. */
  open: readonly StageId[];
  /** Kỹ năng đã mở, để đánh dấu phần thưởng đã nhận. */
  unlocked: readonly CollectibleId[];
  save: SaveData | null;
  onSelect: (stage: StageId) => void;
  onStart: (stage: StageId) => void;
  onClose: () => void;
}

/** Đường đi qua các chương, theo hệ toạ độ 0..100 của bản đồ. */
const ROUTE = CHAPTER_IDS.map((id, index) => {
  const { x, y } = REGIONS[id];
  if (index === 0) return `M${x} ${y}`;
  const from = REGIONS[CHAPTER_IDS[index - 1]];
  const middle = (from.x + x) / 2;
  return `C${middle} ${from.y} ${middle} ${y} ${x} ${y}`;
}).join('');

export function StageDialog({ bus, strings, stage, open, unlocked, save, onSelect, onStart, onClose }: StageDialogProps) {
  const [region, setRegion] = useState<RegionId>(STAGES[stage].region);
  /** Map đang xem, có thể là map còn khoá nên khác với map đang chọn. Null khi chương chưa có map nào. */
  const [shown, setShown] = useState<StageId | null>(stage);
  const stages = stagesIn(region);

  const show = (id: StageId): void => {
    setShown(id);
    if (open.includes(id)) onSelect(id);
  };
  const openRegion = (id: RegionId): void => {
    setRegion(id);
    const inside = stagesIn(id);
    // Vào thẳng map cần đánh tiếp: map đã mở mà chưa thắng, không có thì map cuối đã mở.
    const next = inside.find((other) => open.includes(other) && !hasWon(other, save)) ?? inside.filter((other) => open.includes(other)).at(-1) ?? inside[0];
    if (next) show(next);
    else setShown(null);
  };

  const stateOf = (id: StageId): 'locked' | 'won' | 'new' => (!open.includes(id) ? 'locked' : hasWon(id, save) ? 'won' : 'new');

  return (
    <Dialog title={strings.chooseStage} closeLabel={strings.close} onClose={onClose} isWide>
      <div className="stage-body">
        <section>
          <div className="world-map" role="group" aria-label={strings.worldMap}>
            <WorldArt />
            {REGION_IDS.map((id) => {
              const isEmpty = stagesIn(id).length === 0;
              const chapter = CHAPTER_IDS.indexOf(id) + 1;
              return (
                <button
                  key={id}
                  type="button"
                  className="world-region"
                  data-region={id}
                  data-empty={isEmpty || undefined}
                  aria-pressed={region === id}
                  style={{ left: `${REGIONS[id].x}%`, top: `${REGIONS[id].y}%` }}
                  onClick={() => openRegion(id)}
                >
                  <i aria-hidden="true">{chapter > 0 ? chapter : '✦'}</i>
                  <span>{strings.regions[id].name}{isEmpty && <small>{strings.comingSoon}</small>}</span>
                </button>
              );
            })}
          </div>
          <p className="region-text">{strings.regions[region].text}</p>
          <ul key={region} className="stage-cards">
            {stages.map((id, index) => {
              const state = stateOf(id);
              return (
                <li key={id} style={{ '--i': index } as CSSProperties}>
                  <button type="button" className="stage-card" data-stage={id} data-state={state} aria-pressed={shown === id} onClick={() => show(id)}>
                    <b>{strings.stages[id]}</b>
                    <small>{strings.stageStates[state]}</small>
                    {state === 'locked' && <LockIcon label={strings.locked} />}
                  </button>
                </li>
              );
            })}
          </ul>
          {shown && <StageFacts stage={shown} strings={strings} open={open} unlocked={unlocked} />}
        </section>
        <aside className="skill-inspector" aria-live="polite">
          {shown ? (
            <>
              <FoeList bus={bus} stage={shown} strings={strings} />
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
    <button type="button" className="skill-equip stage-enter" aria-disabled={!isOpen} onClick={isOpen ? () => onStart(stage) : undefined}>{label}</button>
  );
}

/** Câu dẫn, thời lượng, độ khó và phần thưởng. */
function StageFacts({ stage, strings, open, unlocked }: { stage: StageId; strings: Strings; open: readonly StageId[]; unlocked: readonly CollectibleId[] }) {
  const { durationMinutes, champions } = STAGES[stage];
  const difficulty = rateStage(stage);
  return (
    <div className="stage-facts">
      <p>{strings.stageTexts[stage]}</p>
      <p className="skill-pills">
        <span>{strings.duration} <b>{formatTime(durationMinutes * 60)}</b></span>
        <span aria-label={`${strings.difficulty} ${difficulty}/${MAX_DIFFICULTY}`}>
          {strings.difficulty} <b aria-hidden="true">{'◆'.repeat(difficulty)}{'◇'.repeat(MAX_DIFFICULTY - difficulty)}</b>
        </span>
      </p>
      <h3>{strings.rewards}</h3>
      <ul className="stage-rewards">
        <li>{strings.rewardChests.replace('{count}', String(champions.length))}</li>
        {listRewards(stage).map(({ milestone, skills, stages }) => {
          const isDone = skills.every((id) => unlocked.includes(id)) && stages.every((id) => open.includes(id));
          const names = [...stages.map((id) => strings.stages[id]), ...skills.map((id) => nameOfSkill(id, strings))];
          return (
            <li key={milestone} data-done={isDone || undefined}>
              {describeMilestone(milestone, strings)} <b>{names.join(', ')}</b>{isDone && ' ✓'}
            </li>
          );
        })}
        {/* Chỗ của lực chiến đề xuất và đồ rơi, có số thật khi làm trang bị. */}
        <li data-done>{strings.gearLater}</li>
      </ul>
    </div>
  );
}

function FoeList({ bus, stage, strings }: { bus: EventBus; stage: StageId; strings: Strings }) {
  const [portraits, setPortraits] = useState<Readonly<Record<EnemyId, string>> | null>(null);
  useEffect(() => bus.on('portraits:change', setPortraits, { replay: true }), [bus]);
  return (
    <div key={stage} className="skill-inspector-body">
      <h2>{strings.stages[stage]}</h2>
      <ul className="foe-list">
        {listFoes(stage, strings).map(({ key, kind, portrait, name, text }) => (
          <li key={key} data-kind={kind}>
            <span className="foe-portrait">{portraits && <img src={portraits[portrait]} alt="" />}</span>
            <div>
              <b>{name}</b>{kind !== 'minion' && <small>{strings.foeKinds[kind]}</small>}
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Núi, mây và đường đi. Vẽ giãn theo khung, nên chỉ dùng hình không cần giữ tỉ lệ. */
const WorldArt = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path className="world-far" d="M0 52 9 34 15 44 25 18 34 42 43 26 52 45 62 20 73 44 82 28 90 42 100 24V100H0Z" />
    <path className="world-near" d="M0 82 8 66 17 79 27 58 38 80 48 68 59 84 70 60 81 81 90 68 100 80V100H0Z" />
    <path className="world-mist" d="M0 78C16 70 30 86 50 78S84 70 100 78V88C84 82 68 94 50 88S16 82 0 88Z" />
    <path className="world-route" d={ROUTE} vectorEffect="non-scaling-stroke" />
  </svg>
);

/**
 * @file Các màn hình ngoài ván: bắt đầu (chọn nhân vật, bộ kỹ năng, mở bảng Chọn Ải, vào cốt truyện, kỷ lục, ô lưu, cài đặt, nhật ký thay đổi) và bảng tổng kết khi thắng (có nút sang ải tiếp theo) hoặc thua. Bảng tổng kết luôn có nút Về thôn, và là nút chính khi ván đi từ thôn.
 * Hiện theo giai đoạn của `RunFlow`, gửi `cmd:start`, `cmd:village`, `cmd:restart`, `cmd:menu`. Bảng tạm dừng nằm ở `PauseOverlay`, bảng kết quả trận Tâm ma ở `DuelHUD`.
 */
import { useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { DEFAULT_PRESET, SELECTABLE_PRESETS, type PresetId } from '../data/characterConfig';
import { FILM_FLAGS, FILM_IDS, FILMS, filmImage, type FilmId } from '../data/films';
import type { Lang, Strings } from '../data/locale';
import { DEFAULT_LOADOUT, SKILL_BAG_SIZE, SKILL_IDS, SPECIAL_SLOT_LEVELS } from '../data/skills';
import { STAGES, type StageId } from '../data/stages';
import type { EngineEvents, EventBus, RunSummary } from '../engine/core/EventBus';
import { DuelResult } from './DuelHUD';
import type { RecordKind, RunRecord } from '../engine/core/SaveStore';
import { ActionIcon } from './actionIcons';
import { ChangelogDialog } from './ChangelogDialog';
import { DamageTable } from './DamageTable';
import { Dialog } from './Dialog';
import { OptionsRow } from './GameHUD';
import { formatTime } from './formatTime';
import { LoadoutDialog, SLOT_LABELS, type LoadoutFocus } from './LoadoutDialog';
import { MenuBackdrop } from './MenuBackdrop';
import { SaveSlotsDialog } from './SaveSlotsDialog';
import { SettingsDialog } from './SettingsDialog';
import { nameOfSkill } from './SkillInspector';
import { StageDialog } from './StageDialog';
import { nextStage, suggestStage } from './stageInfo';
import { JadeCorners, MapIcon, RecordTrophyIcon, StoneIcon } from './TitleAssets';
import { TitleMark } from './TitleMark';
import { UpgradeIcon } from './upgradeIcons';

interface MenuScreensProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  flow: EngineEvents['flow:change'];
  onFilm: (id: FilmId, isReplay: boolean) => void;
}

/** Bỏ qua mọi lần bấm trong khoảng này sau khi bảng tổng kết hiện ra, vì người chơi thường đang bấm chuột liên tục. */
const INPUT_DELAY = 400;
const EMPTY_KIT: EngineEvents['loadout:change'] = {
  loadout: DEFAULT_LOADOUT, skills: [], slotLevels: SPECIAL_SLOT_LEVELS, unlocked: [], stages: [], practice: { loadout: DEFAULT_LOADOUT, skills: SKILL_IDS },
};
const RECORD_KINDS: readonly RecordKind[] = ['fastestWin', 'longestRun', 'mostKills'];

/** Diệt nhiều nhất là số con, hai kỷ lục kia là số giây. */
function formatRecord(kind: RecordKind, record: RunRecord): string {
  const value = record[kind];
  if (value === null) return '-';
  return kind === 'mostKills' ? String(value) : formatTime(value);
}

/** Các màn hình ngoài ván: bắt đầu, thắng và thua. Màn hình tạm dừng nằm ở `PauseOverlay`. */
export function MenuScreens(props: MenuScreensProps) {
  const { bus, strings, lang, flow, onFilm } = props;
  if (flow.phase === 'MENU') return <StartScreen {...props} />;
  if (!flow.summary) return null;
  if (flow.isDuel) return <DuelResult bus={bus} strings={strings} isVictory={flow.phase === 'VICTORY'} isStory={flow.isStory} />;
  return <SummaryScreen bus={bus} strings={strings} lang={lang} stage={flow.stage} isStory={flow.isStory} isVictory={flow.phase === 'VICTORY'} summary={flow.summary} onFilm={onFilm} />;
}

/** Menu nằm bên trái, trên hình nền luân phiên. */
function StartScreen({ bus, strings, lang, flow, onFilm }: MenuScreensProps) {
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  const [stage, setStage] = useState<StageId>(flow.stage);
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [dialog, setDialog] = useState<'stages' | 'slots' | 'settings' | 'changelog' | 'films' | null>(null);
  const [kit, setKit] = useState<EngineEvents['loadout:change']>(EMPTY_KIT);
  /** Bảng chọn bộ kỹ năng đang mở ở phần này, null là đang đóng. */
  const [loadoutFocus, setLoadoutFocus] = useState<LoadoutFocus | null>(null);
  /** Ải Luyện tập có bộ kỹ năng riêng và không có kỷ lục. */
  const isPractice = STAGES[stage].isPractice === true;
  const { loadout, skills } = isPractice ? kit.practice : kit;
  const slot = save?.slots[save.slot];
  const record = slot?.records[stage]?.[preset];
  const films = FILM_IDS.filter((id) => slot?.story.includes(FILM_FLAGS[id]));
  const hasSeenPrologue = films.includes('prologue');

  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);

  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);

  useEffect(() => bus.on('save:change', setSave, { replay: true }), [bus]);

  // Đổi ô lưu thì engine báo lại màn đã chọn lần trước của ô đó.
  useEffect(() => setStage(flow.stage), [flow]);

  /** Sân chưa tải xong thì engine hiện màn hình loading rồi tự vào ván. */
  const start = (id: StageId): void => bus.emit('cmd:start', { stage: id });

  return (
    <main className="start-screen">
      <MenuBackdrop />
      <form
        className="start-menu"
        onSubmit={(event) => {
          event.preventDefault();
          start(stage);
        }}
      >
        <TitleMark title={strings.title} lines={strings.titleLines} />
        <p className="start-tagline">{strings.tagline}</p>
        {SELECTABLE_PRESETS.length > 1 && (
          <div className="choice-grid" role="group" aria-label={strings.character}>
            {SELECTABLE_PRESETS.map((id) => (
              <button key={id} type="button" aria-pressed={preset === id} onClick={() => bus.emit('cmd:preset', { preset: id })}>
                {strings.presets[id]}
              </button>
            ))}
          </div>
        )}
        <button type="button" className="stage-button" title={strings.chooseStage} aria-label={`${strings.chooseStage}: ${strings.stages[stage]}`} onClick={() => setDialog('stages')}>
          <MapIcon />{strings.stages[stage]} <small>{formatTime(STAGES[stage].durationMinutes * 60)}</small>
        </button>
        <div className="row loadout-row" role="group" aria-label={strings.loadout}>
          {loadout.map((id, slot) => (
            <button key={slot} type="button" data-action={id} title={strings.loadout} onClick={() => setLoadoutFocus(slot === 0 ? 0 : 1)}>
              <kbd>{SLOT_LABELS[slot]}</kbd><ActionIcon id={id} />{strings[id]}
            </button>
          ))}
        </div>
        <div className="row loadout-row">
          <button type="button" className="bag-button" title={strings.loadout} onClick={() => setLoadoutFocus('bag')}>
            {strings.skillSlots}
            <span>{skills.map((id) => <UpgradeIcon key={id} id={id} />)}</span>
            {skills.length}/{isPractice ? SKILL_IDS.length : SKILL_BAG_SIZE}
          </button>
        </div>
        {isPractice ? <p className="no-records">{strings.practiceNote}</p> : record ? (
          <div className="record-box">
            <RecordTrophyIcon hasRecord />
            <dl className="record-list" aria-label={strings.records}>
              {RECORD_KINDS.map((kind) => (
                <div key={kind}>
                  <dt>{strings.recordKinds[kind]}</dt>
                  <dd>
                    {formatRecord(kind, record)}
                    {(record.boonPoints?.[kind] ?? 0) > 0 && <small> · {strings.boonRecord.replace('{points}', String(record.boonPoints?.[kind]))}</small>}
                  </dd>
                </div>
              ))}
              <div><dt>{strings.wins}</dt><dd>{record.wins}</dd></div>
            </dl>
          </div>
        ) : <p className="no-records"><RecordTrophyIcon hasRecord={false} />{strings.noRecords}</p>}
        <button type="submit" className="primary" autoFocus>{strings.start}</button>
        <div className="story-links">
          <button type="button" className="story-button" onClick={() => (hasSeenPrologue ? bus.emit('cmd:village', {}) : onFilm('prologue', false))}>{strings.story}</button>
          {films.length > 0 && <button type="button" onClick={() => (films.length > 1 ? setDialog('films') : onFilm(films[0], true))}>{strings.filmList}</button>}
        </div>
        <div className="menu-links">
          <button type="button" onClick={() => setDialog('slots')}>{strings.slots}{save && ` ${save.slot + 1}`}</button>
          <button type="button" onClick={() => setDialog('settings')}>{strings.settings}</button>
        </div>
        <OptionsRow bus={bus} strings={strings} lang={lang}>
          <button type="button" className="version" onClick={() => setDialog('changelog')}>v{version} · {strings.changelog}</button>
        </OptionsRow>
      </form>
      {dialog === 'stages' && (
        <StageDialog
          bus={bus} strings={strings} stage={kit.stages.length > 0 ? suggestStage(kit.stages, slot ?? null) : stage} kit={kit} save={slot ?? null}
          onStart={start} onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'slots' && save && (
        <SaveSlotsDialog bus={bus} strings={strings} lang={lang} save={save} onClose={() => setDialog(null)} />
      )}
      {loadoutFocus !== null && (
        <LoadoutDialog bus={bus} strings={strings} kit={kit} isPractice={isPractice} initialFocus={loadoutFocus} onClose={() => setLoadoutFocus(null)} />
      )}
      {dialog === 'settings' && <SettingsDialog bus={bus} strings={strings} onClose={() => setDialog(null)} />}
      {dialog === 'films' && (
        <Dialog title={strings.filmList} closeLabel={strings.close} onClose={() => setDialog(null)}>
          <div className="film-list">
            {films.map((id) => (
              <button key={id} type="button" onClick={() => { setDialog(null); onFilm(id, true); }}>
                <img src={filmImage(FILMS[id].scenes[0])} alt="" />{strings.films[id]}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {dialog === 'changelog' && <ChangelogDialog strings={strings} lang={lang} onClose={() => setDialog(null)} />}
    </main>
  );
}

interface SummaryScreenProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  stage: StageId;
  /** Ván đi từ thôn. */
  isStory: boolean;
  isVictory: boolean;
  summary: RunSummary;
  onFilm: MenuScreensProps['onFilm'];
}

function SummaryScreen({ bus, strings, lang, stage, isStory, isVictory, summary, onFilm }: SummaryScreenProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const [open, setOpen] = useState<readonly StageId[]>([]);
  const [hasSeenPrologue, setHasSeenPrologue] = useState(true);
  useEffect(() => bus.on('save:change', ({ slot, slots }) => setHasSeenPrologue(slots[slot]?.story.includes('prologue') ?? false), { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', ({ stages }) => setOpen(stages), { replay: true }), [bus]);
  const next = isVictory && !isStory ? nextStage(stage, [...open, ...summary.openedStages]) : null; // Ải vừa mở chưa có trong `loadout:change`.

  useEffect(() => {
    openedAt.current = performance.now();
    // Focus vào khung chứ không vào nút, để phím Space đang bấm dở không bỏ qua bảng.
    dialog.current?.focus();
  }, []);

  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  // Lần đầu về thôn thì xem phim mở đầu trước, hết phim tự vào thôn.
  const goToVillage = afterDelay(() => (hasSeenPrologue ? bus.emit('cmd:village', {}) : onFilm('prologue', false)));
  const isPractice = STAGES[stage].isPractice === true;
  const boss = strings.bosses[STAGES[stage].boss];
  return (
    <div className="summary-backdrop" data-victory={isVictory}>
      <div ref={dialog} className="summary jade-panel" role="dialog" aria-modal="true" aria-labelledby="summary-title" tabIndex={-1}>
        <div className="summary-body">
          <h1 id="summary-title">{isVictory ? strings.victory : strings.gameOver}</h1>
          <p>{isVictory ? strings.victoryText.replace('{name}', boss.name) : strings.gameOverText}</p>
          {isVictory && boss.lines?.defeated && <blockquote className="boss-farewell">{boss.lines.defeated}</blockquote>}
          <dl>
            <div><dt>{strings.time}</dt><dd>{formatTime(summary.seconds)}</dd></div>
            <div><dt>{strings.kills}</dt><dd>{summary.kills}</dd></div>
            <div><dt>{strings.level}</dt><dd>{summary.level}</dd></div>
            {summary.pacts > 0 && <div><dt>{strings.pact}</dt><dd>{summary.pacts}</dd></div>}
            {!isPractice && !summary.isAssisted && <div><dt>{strings.stones}</dt><dd>+{summary.stones.earned}</dd></div>}
          </dl>
          {!isPractice && <p className="stones-total"><StoneIcon />{strings.stonesTotal}: <b>{summary.stones.total}</b> {strings.stones}</p>}
          {summary.newRecords.length > 0 && (
            <p className="new-record">
              {strings.newRecord} {summary.newRecords.map((kind) => strings.recordKinds[kind]).join(', ')}
            </p>
          )}
          {summary.unlocked.length > 0 && (
            <p className="new-record">
              {strings.newSkills} {summary.unlocked.map((id) => nameOfSkill(id, strings)).join(', ')}
            </p>
          )}
          {summary.openedStages.length > 0 && (
            <p className="new-record">
              {strings.newStages} {summary.openedStages.map((id) => strings.stages[id]).join(', ')}
            </p>
          )}
          {isPractice ? <p>{strings.practiceNote}</p> : summary.isAssisted && <p>{strings.assisted}</p>}
          <DamageTable strings={strings} lang={lang} damage={summary.damage} />
          <div className="summary-actions">
            {next && (
              <button type="button" className="primary" title={strings.stages[next]} onClick={afterDelay(() => bus.emit('cmd:start', { stage: next }))}>{strings.nextStage}</button>
            )}
            {isStory && <button type="button" className="primary" onClick={goToVillage}>{strings.toVillage}</button>}
            <button type="button" className={next || isStory ? undefined : 'primary'} onClick={afterDelay(() => bus.emit('cmd:restart', {}))}>{strings.playAgain}</button>
            {!isStory && <button type="button" onClick={goToVillage}>{strings.toVillage}</button>}
            <button type="button" onClick={afterDelay(() => bus.emit('cmd:menu', {}))}>{strings.toMenu}</button>
          </div>
        </div>
        <JadeCorners />
      </div>
    </div>
  );
}

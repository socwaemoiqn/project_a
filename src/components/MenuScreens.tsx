/**
 * @file Các màn hình ngoài ván: menu chính (Bắt đầu hoặc Tiếp tục để vào thôn, mở bảng Chọn Ải để đánh nhanh, Hồi ký, Cẩm Nang, cài đặt, ô lưu, nhật ký thay đổi) và bảng tổng kết khi thắng (có nút sang ải tiếp theo) hoặc thua. Bảng tổng kết luôn có nút Về thôn, và là nút chính khi ván đi từ thôn.
 * Hiện theo giai đoạn của `RunFlow`, gửi `cmd:start`, `cmd:village`, `cmd:restart`, `cmd:menu`. Bộ kỹ năng và kỷ lục nằm ở `StageDialog`, đổi skin ở `CharacterDialog`. Bảng tạm dừng nằm ở `PauseOverlay`, bảng kết quả trận Tâm ma ở `DuelHUD`.
 */
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { FILM_FLAGS, FILM_IDS, FILMS, filmImage, type FilmId } from '../data/films';
import type { PresetId } from '../data/characterConfig';
import type { Lang, Strings } from '../data/locale';
import { DEFAULT_LOADOUT, SKILL_IDS, SPECIAL_SLOT_LEVELS } from '../data/skills';
import { STAGES, type StageId } from '../data/stages';
import type { EngineEvents, EventBus, RunSummary } from '../engine/core/EventBus';
import { DuelResult } from './DuelHUD';
import { ChangelogDialog } from './ChangelogDialog';
import { DamageTable } from './DamageTable';
import { Dialog } from './Dialog';
import { LangButtons } from './GameHUD';
import { HerbIcon } from './HerbIcon';
import { formatTime } from './formatTime';
import { MenuBackdrop } from './MenuBackdrop';
import { SaveSlotsDialog } from './SaveSlotsDialog';
import { SettingsDialog } from './SettingsDialog';
import { nameOfSkill } from './SkillInspector';
import { preloadRegionArt } from './regionArt';
import { StageDialog } from './StageDialog';
import { nextStage, suggestStage } from './stageInfo';
import { JadeCorners, MapIcon, StoneIcon } from './TitleAssets';
import { TitleMark } from './TitleMark';

/** Trang Cẩm Nang nạp riêng khi mở, để menu không nặng thêm. */
const WikiDialog = lazy(() => import('./wiki/WikiDialog'));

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

/** Các màn hình ngoài ván: bắt đầu, thắng và thua. Màn hình tạm dừng nằm ở `PauseOverlay`. */
export function MenuScreens(props: MenuScreensProps) {
  const { bus, strings, lang, flow, onFilm } = props;
  if (flow.phase === 'MENU') return <StartScreen {...props} />;
  if (!flow.summary) return null;
  if (flow.isDuel) return <DuelResult bus={bus} strings={strings} isVictory={flow.phase === 'VICTORY'} isStory={flow.isStory} best={flow.summary.tamMaBest} />;
  return <SummaryScreen bus={bus} strings={strings} lang={lang} stage={flow.stage} isStory={flow.isStory} isVictory={flow.phase === 'VICTORY'} summary={flow.summary} onFilm={onFilm} />;
}

/** Menu nằm bên trái, trên hình nền luân phiên. */
function StartScreen({ bus, strings, lang, flow, onFilm }: MenuScreensProps) {
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [dialog, setDialog] = useState<'stages' | 'slots' | 'settings' | 'changelog' | 'films' | 'wiki' | null>(null);
  const [kit, setKit] = useState<EngineEvents['loadout:change']>(EMPTY_KIT);
  const slot = save?.slots[save.slot] ?? null;
  const films = FILM_IDS.filter((id) => slot?.story.includes(FILM_FLAGS[id]));
  const hasSeenPrologue = films.includes('prologue');
  /** Người mới đi từ phim mở đầu vào thôn trước, nên chưa có lối tắt vào ải. */
  const hasPlayed = hasSeenPrologue || (slot !== null && (slot.milestones.length > 0 || Object.keys(slot.records).length > 0));

  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);

  useEffect(preloadRegionArt, []);

  useEffect(() => bus.on('save:change', setSave, { replay: true }), [bus]);

  return (
    <main className="start-screen">
      <MenuBackdrop />
      <div className="start-menu">
        <TitleMark title={strings.title} lines={strings.titleLines} />
        <p className="start-tagline">{strings.tagline}</p>
        <button type="button" className="primary story-button" autoFocus onClick={() => (hasSeenPrologue ? bus.emit('cmd:village', {}) : onFilm('prologue', false))}>
          {hasSeenPrologue ? strings.continueGame : strings.start}
        </button>
        {hasPlayed && (
          <button type="button" className="stage-button" onClick={() => setDialog('stages')}>
            <MapIcon />{strings.chooseStage}
          </button>
        )}
        <div className="menu-links">
          {films.length > 0 && <button type="button" className="film-button" onClick={() => (films.length > 1 ? setDialog('films') : onFilm(films[0], true))}>{strings.filmList}</button>}
          <button type="button" className="wiki-button" onClick={() => setDialog('wiki')}>{strings.wiki.title}</button>
          <button type="button" className="settings-button" onClick={() => setDialog('settings')}>{strings.settings}</button>
        </div>
        <div className="row">
          <button type="button" className="slot-button" onClick={() => setDialog('slots')}>{strings.slots}{save && ` ${save.slot + 1}`}</button>
          <button type="button" className="version" onClick={() => setDialog('changelog')}>v{version} · {strings.changelog}</button>
          <LangButtons bus={bus} strings={strings} lang={lang} />
        </div>
      </div>
      {dialog === 'stages' && (
        <StageDialog
          bus={bus} strings={strings} stage={kit.stages.length > 0 ? suggestStage(kit.stages, slot) : flow.stage} kit={kit} save={slot}
          // Sân chưa tải xong thì engine hiện màn hình loading rồi tự vào ván.
          onStart={(stage) => { setDialog(null); bus.emit('cmd:start', { stage }); }} onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'slots' && save && (
        <SaveSlotsDialog bus={bus} strings={strings} lang={lang} save={save} onClose={() => setDialog(null)} />
      )}
      {dialog === 'settings' && <SettingsDialog bus={bus} strings={strings} onClose={() => setDialog(null)} />}
      {dialog === 'wiki' && <Suspense fallback={null}><WikiDialog bus={bus} strings={strings} onClose={() => setDialog(null)} /></Suspense>}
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
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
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
          {summary.herb && (
            <p className="new-record"><HerbIcon grade={summary.herb} />{strings.herbs.found.replace('{name}', strings.herbs.names[summary.herb])}</p>
          )}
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
          <DamageTable strings={strings} lang={lang} damage={summary.damage} preset={preset} />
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

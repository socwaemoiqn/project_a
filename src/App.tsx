/**
 * @file Lắp ráp giao diện game: tạo `EventBus`, giữ giai đoạn của ván và chọn những phần UI cần hiện.
 * Đặt `GameCanvas`, HUD, menu và các bảng lên màn hình, và chuyển `InputManager` của engine cho điều khiển cảm ứng.
 * Panel mới trên màn hình thì thêm ở đây. Biển báo tay cầm (`GamepadNotice`) và lớp điều hướng menu (`GamepadNavigator`) luôn gắn. Trận Tâm ma hiện `DuelHUD` thay cho HUD của màn.
 */
import { AnomalyBanner } from './components/AnomalyBanner';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ActionPad } from './components/ActionPad';
import { BattleBar } from './components/BattleBar';
import { BattleLines } from './components/BattleLines';
import { BossHUD } from './components/BossHUD';
import { BossIntro } from './components/BossIntro';
import { ChestModal } from './components/ChestModal';
import { CombatOverlay } from './components/CombatOverlay';
import { CoopHUD } from './components/CoopHUD';
import { DebugPanel } from './components/DebugPanel';
import { DuelHUD } from './components/DuelHUD';
import { EncounterBanner } from './components/EncounterBanner';
import { FilmPlayer } from './components/FilmPlayer';
import { ElementWords } from './components/ElementWords';
import { ExtremeScreen } from './components/Extreme';
import { GameCanvas } from './components/GameCanvas';
import { ElixirStatus } from './components/ElixirStatus';
import { GameHUD } from './components/GameHUD';
import { GamepadNavigator } from './components/GamepadNavigator';
import { GearNotice } from './components/GearNotice';
import { GamepadNotice } from './components/GamepadNotice';
import { GameTips } from './components/GameTips';
import { BoonModal } from './components/BoonModal';
import { LevelUpModal } from './components/LevelUpModal';
import { PearlModal } from './components/PearlModal';
import { ChallengeClaimed } from './components/ChallengeClaimed';
import { PerkNotice } from './components/PerkNotice';
import { LoadingScreen } from './components/LoadingScreen';
import { MenuScreens } from './components/MenuScreens';
import { PauseOverlay } from './components/PauseOverlay';
import { ProgressHUD } from './components/ProgressHUD';
import { SkillTitles } from './components/SkillTitles';
import { StageBar } from './components/StageBar';
import { StoryDialogue } from './components/StoryDialogue';
import { VillageHUD } from './components/VillageHUD';
import { VirtualJoystick } from './components/VirtualJoystick';
import { useEvolvedBridge } from './components/evolvedIcons';
import { useHudScale } from './components/useHudScale';
import { useSettings } from './components/useSettings';
import { HUB_FILMS, type FilmId } from './data/films';
import { LOCALES } from './data/locale';
import { DEFAULT_STAGE } from './data/stages';
import { EventBus, type EngineEvents } from './engine/core/EventBus';
import type { InputManager } from './engine/core/InputManager';

/** Phòng thử, chỉ có khi chạy trên máy: bản build không chứa file này. */
const TestPanel = import.meta.env.DEV ? lazy(() => import('./dev/TestPanel').then((module) => ({ default: module.TestPanel }))) : null;
/** Trainer: chỉnh nhanh bản lưu tạm. Cũng chỉ có khi chạy trên máy. */
const TrainerBoons = import.meta.env.DEV ? lazy(() => import('./dev/TrainerBoons').then((module) => ({ default: module.TrainerBoons }))) : null;
const TrainerPanel = import.meta.env.DEV ? lazy(() => import('./dev/TrainerPanel').then((module) => ({ default: module.TrainerPanel }))) : null;

export function App() {
  const [bus] = useState(() => new EventBus());
  const { lang, hudScale } = useSettings(bus);
  useEvolvedBridge(bus);
  const { scale } = useHudScale(hudScale);
  const [input, setInput] = useState<InputManager | null>(null);
  const [flow, setFlow] = useState<EngineEvents['flow:change']>({ phase: 'MENU', stage: DEFAULT_STAGE, tier: 'normal', summary: null, isStory: false, isDuel: false, isCoop: false });
  /** Phim đang chiếu: lần đầu thì hết phim là vào thôn hoặc vào trận, xem lại thì về menu. */
  const [film, setFilm] = useState<{ id: FilmId; isReplay: boolean } | null>(null);
  const closeFilm = useCallback(() => setFilm(null), []);
  /** Đang có khung thoại: phim của ải còn thoại trước trận thì phải nhường chỗ cho khung thoại. */
  const [isTalking, setTalking] = useState(false);
  const strings = LOCALES[lang];
  const isPlaying = flow.phase === 'PLAYING';
  const isInVillage = flow.phase === 'VILLAGE';

  useEffect(() => bus.on('flow:change', setFlow, { replay: true }), [bus]);

  useEffect(() => bus.on('dialogue:change', (dialogue) => setTalking(dialogue !== null)), [bus]);

  useEffect(() => bus.on('film:change', ({ id }) => setFilm({ id, isReplay: false })), [bus]);

  useEffect(() => document.documentElement.style.setProperty('--hud-scale', String(scale)), [scale]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = strings.title;
  }, [lang, strings]);

  return (
    <>
      <GameCanvas bus={bus} errorText={strings.webglError} label={strings.title} onInputChange={setInput} />
      {/* HUD chỉ có trong trận, để không lộ ra sau bảng tổng kết. */}
      {isPlaying && (
        <div className="battle-hud">
          <CombatOverlay bus={bus} strings={strings} />
          <ElementWords bus={bus} strings={strings} />
          <ExtremeScreen bus={bus} />
          <SkillTitles bus={bus} strings={strings} />
          {flow.isDuel ? <DuelHUD bus={bus} strings={strings} /> : (
            <>
              <StageBar bus={bus} strings={strings} stage={flow.stage} tier={flow.tier} />
              <ProgressHUD bus={bus} strings={strings} />
              <EncounterBanner bus={bus} strings={strings} />
              <AnomalyBanner bus={bus} strings={strings} />
              <GameTips bus={bus} strings={strings} />
            </>
          )}
          <BossHUD bus={bus} strings={strings} />
          <CoopHUD bus={bus} strings={strings} />
          {!flow.isDuel && <BattleLines bus={bus} strings={strings} lang={lang} stage={flow.stage} />}
          <GameHUD bus={bus} strings={strings} lang={lang} />
          <VirtualJoystick input={input} label={strings.joystick} />
          <BattleBar bus={bus} input={input} strings={strings} />
          <ElixirStatus bus={bus} strings={strings} />
          <ActionPad bus={bus} input={input} strings={strings} />
        </div>
      )}
      {isInVillage && (
        <>
          <VillageHUD bus={bus} strings={strings} lang={lang} onFilm={(id) => setFilm({ id, isReplay: true })} />
          <VirtualJoystick input={input} label={strings.joystick} />
        </>
      )}
      {import.meta.env.DEV && flow.phase !== 'MENU' && !isInVillage && <DebugPanel bus={bus} strings={strings} />}
      {isPlaying && <BossIntro bus={bus} strings={strings} />}
      {(isPlaying || isInVillage) && <PauseOverlay bus={bus} strings={strings} isInVillage={isInVillage} />}
      <GamepadNotice bus={bus} strings={strings} />
      <GearNotice bus={bus} strings={strings} />
      <GamepadNavigator bus={bus} strings={strings} />
      <LevelUpModal bus={bus} strings={strings} />
      <BoonModal bus={bus} strings={strings} />
      <ChestModal bus={bus} strings={strings} />
      <PearlModal bus={bus} strings={strings} />
      <MenuScreens bus={bus} strings={strings} lang={lang} flow={flow} onFilm={(id, isReplay) => setFilm({ id, isReplay })} />
      {!isInVillage && !isPlaying && <StoryDialogue bus={bus} strings={strings} lang={lang} />}
      {(flow.phase === 'MENU' || isInVillage) && !film && <PerkNotice bus={bus} strings={strings} />}
      {isInVillage && !film && <ChallengeClaimed bus={bus} strings={strings} />}
      {film && <FilmPlayer key={film.id} bus={bus} strings={strings} lang={lang} {...film} hasArrived={film.id === 'prologue' || HUB_FILMS.includes(film.id) ? isInVillage : isPlaying || isTalking} onEnd={closeFilm} />}
      {TestPanel && <Suspense fallback={null}><TestPanel bus={bus} /></Suspense>}
      {TrainerPanel && <Suspense fallback={null}><TrainerPanel bus={bus} isInMenu={flow.phase === 'MENU'} isAvailable={(flow.phase === 'MENU' || isInVillage) && !film} /></Suspense>}
      {TrainerBoons && isPlaying && <Suspense fallback={null}><TrainerBoons bus={bus} strings={strings} /></Suspense>}
      <LoadingScreen bus={bus} strings={strings} />
    </>
  );
}

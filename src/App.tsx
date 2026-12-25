/**
 * @file Lắp ráp giao diện game: tạo `EventBus`, giữ giai đoạn của ván và chọn những phần UI cần hiện.
 * Đặt `GameCanvas`, HUD, menu và các bảng lên màn hình, và chuyển `InputManager` của engine cho điều khiển cảm ứng.
 * Panel mới trên màn hình thì thêm ở đây.
 */
import { useCallback, useEffect, useState } from 'react';
import { ActionPad } from './components/ActionPad';
import { BattleBar } from './components/BattleBar';
import { BossHUD } from './components/BossHUD';
import { BossIntro } from './components/BossIntro';
import { ChestModal } from './components/ChestModal';
import { CombatOverlay } from './components/CombatOverlay';
import { DebugPanel } from './components/DebugPanel';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { GameTips } from './components/GameTips';
import { LevelUpModal } from './components/LevelUpModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MenuScreens } from './components/MenuScreens';
import { PauseOverlay } from './components/PauseOverlay';
import { ProgressHUD } from './components/ProgressHUD';
import { Prologue } from './components/Prologue';
import { SkillTitles } from './components/SkillTitles';
import { StageBar } from './components/StageBar';
import { VillageHUD } from './components/VillageHUD';
import { VirtualJoystick } from './components/VirtualJoystick';
import { useHudScale } from './components/useHudScale';
import { useSettings } from './components/useSettings';
import { LOCALES } from './data/locale';
import { DEFAULT_STAGE } from './data/stages';
import { EventBus, type EngineEvents } from './engine/core/EventBus';
import type { InputManager } from './engine/core/InputManager';

export function App() {
  const [bus] = useState(() => new EventBus());
  const { lang, hudScale } = useSettings(bus);
  const { scale } = useHudScale(hudScale);
  const [input, setInput] = useState<InputManager | null>(null);
  const [flow, setFlow] = useState<EngineEvents['flow:change']>({ phase: 'MENU', stage: DEFAULT_STAGE, summary: null, isStory: false });
  /** Phim mở đầu đang chiếu: lần đầu thì hết phim là vào thôn, xem lại thì về menu. */
  const [film, setFilm] = useState<'first' | 'replay' | null>(null);
  const closeFilm = useCallback(() => setFilm(null), []);
  const strings = LOCALES[lang];
  const isPlaying = flow.phase === 'PLAYING';
  const isInVillage = flow.phase === 'VILLAGE';

  useEffect(() => bus.on('flow:change', setFlow, { replay: true }), [bus]);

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
          <SkillTitles bus={bus} strings={strings} />
          <StageBar bus={bus} strings={strings} stage={flow.stage} />
          <ProgressHUD bus={bus} strings={strings} />
          <GameTips bus={bus} strings={strings} />
          <BossHUD bus={bus} strings={strings} />
          <GameHUD bus={bus} strings={strings} lang={lang} />
          <VirtualJoystick input={input} label={strings.joystick} />
          <BattleBar bus={bus} input={input} strings={strings} />
          <ActionPad bus={bus} input={input} strings={strings} />
        </div>
      )}
      {isInVillage && (
        <>
          <VillageHUD bus={bus} strings={strings} lang={lang} />
          <VirtualJoystick input={input} label={strings.joystick} />
        </>
      )}
      {flow.phase !== 'MENU' && !isInVillage && <DebugPanel bus={bus} strings={strings} />}
      {isPlaying && <BossIntro bus={bus} strings={strings} />}
      {(isPlaying || isInVillage) && <PauseOverlay bus={bus} strings={strings} isInVillage={isInVillage} />}
      <LevelUpModal bus={bus} strings={strings} />
      <ChestModal bus={bus} strings={strings} />
      <MenuScreens bus={bus} strings={strings} lang={lang} flow={flow} onPrologue={setFilm} />
      {film && <Prologue bus={bus} strings={strings} lang={lang} isReplay={film === 'replay'} hasArrived={isInVillage} onEnd={closeFilm} />}
      <LoadingScreen bus={bus} strings={strings} />
    </>
  );
}

import { useEffect, useState } from 'react';
import { ActionPad } from './components/ActionPad';
import { BossHUD } from './components/BossHUD';
import { CombatOverlay } from './components/CombatOverlay';
import { DebugPanel } from './components/DebugPanel';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { LevelUpModal } from './components/LevelUpModal';
import { MenuScreens } from './components/MenuScreens';
import { PauseOverlay } from './components/PauseOverlay';
import { ProgressHUD } from './components/ProgressHUD';
import { SkillTitles } from './components/SkillTitles';
import { VirtualJoystick } from './components/VirtualJoystick';
import { useSettings } from './components/useSettings';
import { LOCALES } from './data/locale';
import { DEFAULT_STAGE } from './data/stages';
import { EventBus, type EngineEvents } from './engine/core/EventBus';
import type { InputManager } from './engine/core/InputManager';

export function App() {
  const [bus] = useState(() => new EventBus());
  const { lang } = useSettings(bus);
  const [input, setInput] = useState<InputManager | null>(null);
  const [flow, setFlow] = useState<EngineEvents['flow:change']>({ phase: 'MENU', stage: DEFAULT_STAGE, summary: null });
  const strings = LOCALES[lang];

  useEffect(() => bus.on('flow:change', setFlow, { replay: true }), [bus]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = strings.title;
  }, [lang, strings]);

  return (
    <>
      <GameCanvas bus={bus} errorText={strings.webglError} label={strings.title} onInputChange={setInput} />
      {flow.phase !== 'MENU' && (
        <>
          <CombatOverlay bus={bus} strings={strings} />
          <SkillTitles bus={bus} strings={strings} />
          <ProgressHUD bus={bus} strings={strings} />
          <BossHUD bus={bus} strings={strings} />
          <GameHUD bus={bus} strings={strings} lang={lang} />
          <DebugPanel bus={bus} strings={strings} />
          <VirtualJoystick input={input} label={strings.joystick} />
          <ActionPad bus={bus} input={input} strings={strings} />
        </>
      )}
      {flow.phase === 'PLAYING' && <PauseOverlay bus={bus} strings={strings} />}
      <LevelUpModal bus={bus} strings={strings} />
      <MenuScreens bus={bus} strings={strings} lang={lang} flow={flow} />
    </>
  );
}

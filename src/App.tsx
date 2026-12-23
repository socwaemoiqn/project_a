import { useEffect, useState } from 'react';
import { ActionPad } from './components/ActionPad';
import { AnimationInspector } from './components/AnimationInspector';
import { CameraPanel } from './components/CameraPanel';
import { CombatOverlay } from './components/CombatOverlay';
import { GameCanvas } from './components/GameCanvas';
import { SandboxHUD } from './components/SandboxHUD';
import { LevelUpModal } from './components/LevelUpModal';
import { PauseOverlay } from './components/PauseOverlay';
import { ProgressHUD } from './components/ProgressHUD';
import { VirtualJoystick } from './components/VirtualJoystick';
import { DEFAULT_LANG, LOCALES, type Lang } from './data/locale';
import { EventBus } from './engine/core/EventBus';
import type { InputManager } from './engine/core/InputManager';

export function App() {
  const [bus] = useState(() => new EventBus());
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  const [input, setInput] = useState<InputManager | null>(null);
  const strings = LOCALES[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = strings.title;
  }, [lang, strings]);

  return (
    <>
      <GameCanvas bus={bus} errorText={strings.webglError} label={strings.title} onInputChange={setInput} />
      <CombatOverlay bus={bus} strings={strings} />
      <ProgressHUD bus={bus} strings={strings} />
      <SandboxHUD bus={bus} strings={strings} lang={lang} onLangChange={setLang} />
      <div className="right-column">
        <AnimationInspector bus={bus} strings={strings} />
        <CameraPanel bus={bus} strings={strings} />
      </div>
      <VirtualJoystick input={input} label={strings.joystick} />
      <ActionPad bus={bus} input={input} strings={strings} />
      <PauseOverlay bus={bus} strings={strings} />
      <LevelUpModal bus={bus} strings={strings} />
    </>
  );
}

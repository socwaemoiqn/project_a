/**
 * @file Hộp thoại cài đặt: âm lượng, mức đồ hoạ, ngày đêm ở thôn, cảnh báo chiêu của boss, rung màn hình, cỡ HUD, tắt tiếng, mẹo chơi, mô tả kỹ năng và ngôn ngữ.
 * Mở từ `MenuScreens` và `PauseOverlay`. Khoảng của thanh trượt ở src/data/settings.ts, thay đổi gửi qua `cmd:settings`.
 */
import { useState } from 'react';
import { GRAPHICS_IDS } from '../data/graphics';
import type { Strings } from '../data/locale';
import { BOSS_WARNING_IDS, SETTING_RANGES, type SettingSlider } from '../data/settings';
import { VILLAGE_TIMES } from '../data/story';
import type { EventBus } from '../engine/core/EventBus';
import { Dialog } from './Dialog';
import { LangButtons } from './GameHUD';
import { KeyBoard, KeyList } from './KeyGuide';
import { Tabs } from './Tabs';
import { useHudScale } from './useHudScale';
import { useSettings } from './useSettings';

interface SettingsDialogProps {
  bus: EventBus;
  strings: Strings;
  onClose: () => void;
}

const VOLUME_SLIDERS: readonly SettingSlider[] = ['volume', 'music', 'sfx', 'voice'];

/** Màn hình cài đặt, mở từ màn hình bắt đầu và bảng tạm dừng. Mọi thay đổi có tác dụng và được lưu ngay. */
export function SettingsDialog({ bus, strings, onClose }: SettingsDialogProps) {
  const settings = useSettings(bus);
  const { scale, limit } = useHudScale(settings.hudScale);
  const [tab, setTab] = useState<'general' | 'keys'>('general');

  const slider = (key: SettingSlider) => {
    const id = `setting-${key}`;
    const { min, max, step } = SETTING_RANGES[key];
    // HUD dừng ở mức vừa màn hình, nên thanh trượt cũng dừng ở đó.
    const isHud = key === 'hudScale';
    const value = isHud ? scale : settings[key];
    return (
      <div key={key}>
        <label className="meter-label" htmlFor={id}>
          <span>{strings.settingSliders[key]}</span>
          <output htmlFor={id}>{Math.round(value * 100)}%</output>
        </label>
        <input
          id={id}
          type="range"
          min={min}
          max={isHud ? Math.max(min, limit) : max}
          step={step}
          value={value}
          onChange={(event) => bus.emit('cmd:settings', { [key]: Number(event.target.value) })}
        />
      </div>
    );
  };

  return (
    <Dialog title={strings.settings} closeLabel={strings.close} onClose={onClose} isWide={tab === 'keys'}>
      <Tabs tabs={(['general', 'keys'] as const).map((id) => ({ id, label: strings.settingTabs[id] }))} active={tab} label={strings.settings} panelId="settings-body" onChange={setTab} />
      <div id="settings-body" role="tabpanel" className="settings-body">
      {tab === 'keys' ? (
        <div className="settings-keys">
          <KeyBoard strings={strings} />
          <h3>{strings.controls}</h3>
          <KeyList rows={strings.controlList} />
          <h3>{strings.padControls}</h3>
          <KeyList rows={strings.padList} />
        </div>
      ) : (<>
      <div className="setting-group" role="group" aria-label={strings.settingGroups.sound}>
        {/* Chỉ làm mờ, vẫn kéo được, để chỉnh sẵn âm lượng trước khi bật tiếng lại. */}
        <div className="volume-sliders" data-muted={settings.isMuted}>{VOLUME_SLIDERS.map(slider)}</div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={settings.isMuted}
            onChange={(event) => bus.emit('cmd:settings', { isMuted: event.target.checked })}
          />
          {strings.mute}
        </label>
      </div>
      <div className="setting-group" role="group" aria-label={strings.settingGroups.experience}>
        {slider('shake')}
        {slider('hudScale')}
        <label className="toggle">
          <input
            type="checkbox"
            checked={settings.isTipsEnabled}
            onChange={(event) => bus.emit('cmd:settings', { isTipsEnabled: event.target.checked })}
          />
          {strings.tipsToggle}
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={settings.isInfoEnabled}
            onChange={(event) => bus.emit('cmd:settings', { isInfoEnabled: event.target.checked })}
          />
          {strings.infoToggle}
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={settings.hasBodyAura}
            onChange={(event) => bus.emit('cmd:settings', { hasBodyAura: event.target.checked })}
          />
          {strings.body.auraToggle}
        </label>
        <div className="row">
          <span>{strings.bossWarning}</span>
          <div className="lang" role="group" aria-label={strings.bossWarning} aria-describedby="boss-warning-note">
            {BOSS_WARNING_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={settings.bossWarning === id} onClick={() => bus.emit('cmd:settings', { bossWarning: id })}>
                {strings.bossWarnings[id]}
              </button>
            ))}
          </div>
        </div>
        <p id="boss-warning-note" className="setting-note" aria-live="polite">{strings.bossWarningNotes[settings.bossWarning]}</p>
        <div className="row">
          <span>{strings.graphics}</span>
          <div className="lang" role="group" aria-label={strings.graphics}>
            {GRAPHICS_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={settings.graphics === id} onClick={() => bus.emit('cmd:settings', { graphics: id })}>
                {strings.graphicsLevels[id]}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <span>{strings.villageTime}</span>
          <div className="lang" role="group" aria-label={strings.villageTime}>
            {VILLAGE_TIMES.map((id) => (
              <button key={id} type="button" aria-pressed={settings.villageTime === id} onClick={() => bus.emit('cmd:settings', { villageTime: id })}>
                {strings.villageTimes[id]}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <span>{strings.language}</span>
          <LangButtons bus={bus} strings={strings} lang={settings.lang} />
        </div>
      </div>
      </>)}
      </div>
    </Dialog>
  );
}

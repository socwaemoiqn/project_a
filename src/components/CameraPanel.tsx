/**
 * @file Panel Camera: thanh trượt chỉnh camera khi đang chạy, công tắc sương mù và nút về mặc định.
 * Nằm trong `DebugPanel`. Khoảng cho phép lấy từ src/data/cameraConfig.ts, thay đổi gửi qua `cmd:camera` và `cmd:fog`.
 */
import { useEffect, useState } from 'react';
import { CAMERA_RANGES, DEFAULT_CAMERA, DEFAULT_FOG_ENABLED, type CameraSettingKey, type CameraSettings } from '../data/cameraConfig';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './GameHUD';

interface CameraPanelProps {
  bus: EventBus;
  strings: Strings;
}

/** Thứ tự thanh trượt, kèm số chữ số thập phân và đơn vị khi hiển thị. */
const SLIDERS: readonly { key: CameraSettingKey; digits: number; unit: string }[] = [
  { key: 'distance', digits: 1, unit: '' },
  { key: 'pitch', digits: 1, unit: '°' },
  { key: 'fov', digits: 0, unit: '°' },
  { key: 'lookHeight', digits: 1, unit: '' },
  { key: 'followSpeed', digits: 1, unit: '' },
];

export function CameraPanel({ bus, strings }: CameraPanelProps) {
  const [settings, setSettings] = useState<CameraSettings>(DEFAULT_CAMERA);

  const [isFogEnabled, setIsFogEnabled] = useState(DEFAULT_FOG_ENABLED);

  useEffect(() => bus.on('camera:change', setSettings, { replay: true }), [bus]);

  useEffect(() => bus.on('fog:change', (event) => setIsFogEnabled(event.isEnabled), { replay: true }), [bus]);

  const reset = (): void => {
    bus.emit('cmd:camera', DEFAULT_CAMERA);
    bus.emit('cmd:fog', { isEnabled: DEFAULT_FOG_ENABLED });
  };

  return (
    <details className="panel camera-panel">
      <summary onMouseDown={keepGameFocus}>{strings.camera}</summary>
      {SLIDERS.map(({ key, digits, unit }) => {
        const id = `camera-${key}`;
        const { min, max, step } = CAMERA_RANGES[key];
        return (
          <div key={key}>
            <label className="meter-label" htmlFor={id}>
              <span>{strings.cameraSettings[key]}</span>
              <output htmlFor={id}>{settings[key].toFixed(digits)}{unit}</output>
            </label>
            <input
              id={id}
              type="range"
              min={min}
              max={max}
              step={step}
              value={settings[key]}
              onChange={(e) => bus.emit('cmd:camera', { [key]: Number(e.target.value) })}
              onPointerUp={(e) => e.currentTarget.blur()}
            />
          </div>
        );
      })}
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={isFogEnabled}
          onChange={(e) => {
            bus.emit('cmd:fog', { isEnabled: e.target.checked });
            // Trả bàn phím về cho game, nếu không phím Space sẽ bật tắt lại ô này.
            e.currentTarget.blur();
          }}
        />
        {strings.fog}
      </label>
      <button type="button" onMouseDown={keepGameFocus} onClick={reset}>
        {strings.cameraReset}
      </button>
    </details>
  );
}

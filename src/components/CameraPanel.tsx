import { useEffect, useState } from 'react';
import { CAMERA_RANGES, DEFAULT_CAMERA, type CameraSettingKey, type CameraSettings } from '../data/cameraConfig';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './SandboxHUD';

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
  { key: 'shake', digits: 1, unit: 'x' },
];

export function CameraPanel({ bus, strings }: CameraPanelProps) {
  const [settings, setSettings] = useState<CameraSettings>(DEFAULT_CAMERA);

  useEffect(() => bus.on('camera:change', setSettings, { replay: true }), [bus]);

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
      <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:camera', DEFAULT_CAMERA)}>
        {strings.cameraReset}
      </button>
    </details>
  );
}

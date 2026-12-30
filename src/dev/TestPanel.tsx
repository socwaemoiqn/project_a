/**
 * @file Bảng điều khiển Phòng thử: chọn tình huống, bật tắt từng kỹ năng và cấp, đổi chiêu E và R, thả quái, đổi luật và tốc độ, làm lại bằng phím T.
 * `App` chỉ nạp file này khi chạy trên máy. Mở bằng địa chỉ `#thu/<mã>` (testScenes.ts). Gửi `cmd:test-*`, nghe `test:change`; mọi việc do `TestRoom` làm.
 */
import { useEffect, useState } from 'react';
import { ANOMALY_IDS, type AnomalyId } from '../data/anomalies';
import { CHAMPION_IDS } from '../data/champions';
import { ENEMY_IDS } from '../data/enemies';
import { LOCALES } from '../data/locale';
import { SKILL_IDS, SKILLS, SLOTTED_SPECIAL_IDS, type SkillId, type SlottedSpecialId, type SpecialLoadout } from '../data/skills';
import { ElementMark } from '../components/ElementBadge';
import { keepGameFocus } from '../components/GameHUD';
import { UpgradeIcon } from '../components/upgradeIcons';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { TestEnemyId, TestRules } from '../engine/sandbox/TestRoom';
import { hashOf, sceneFrom, TEST_SCENE_IDS, TEST_SCENES, type TestSceneId } from './testScenes';
import './test-panel.css';

const strings = LOCALES.vi;
const SPEEDS = [0.25, 0.5, 1, 2] as const;
const COUNTS = [1, 5, 20, 100] as const;
const RELEASABLE: readonly TestEnemyId[] = [...ENEMY_IDS, ...CHAMPION_IDS];
/** Bật một kỹ năng bằng cách bấm tên thì được cấp này. */
const DEFAULT_LEVEL = 3;
const RULES: readonly { id: keyof TestRules; label: string }[] = [
  { id: 'isEndless', label: 'Quái không chết' },
  { id: 'isStill', label: 'Quái đứng yên' },
  { id: 'isImmortal', label: 'Mình bất tử' },
  { id: 'hasWaves', label: 'Đợt quái tự ra' },
];

const nameOf = (id: TestEnemyId): string => {
  if (id in strings.champions) return `${strings.champions[id as keyof typeof strings.champions]} (tinh anh)`;
  if (id in strings.bosses) return `${strings.bosses[id as keyof typeof strings.bosses].name} (boss)`;
  return strings.minions[id as keyof typeof strings.minions].name;
};

export function TestPanel({ bus }: { bus: EventBus }) {
  const [scene, setScene] = useState<TestSceneId | null>(() => sceneFrom(window.location.hash));
  const [setup, setSetup] = useState<EngineEvents['test:change']>(null);
  const [levels, setLevels] = useState<EngineEvents['progress:change']['skills'] | null>(null);
  const [speed, setSpeed] = useState(1);
  const [enemy, setEnemy] = useState<TestEnemyId>('yeu_lang');
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const subscriptions = [
      bus.on('test:change', setSetup, { replay: true }),
      bus.on('progress:change', ({ skills }) => setLevels(skills), { replay: true }),
      bus.on('timescale:change', ({ value }) => setSpeed(value), { replay: true }),
    ];
    const onHash = (): void => setScene(sceneFrom(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => {
      subscriptions.forEach((unsubscribe) => unsubscribe());
      window.removeEventListener('hashchange', onHash);
    };
  }, [bus]);

  useEffect(() => {
    if (scene) bus.emit('cmd:test-open', { setup: TEST_SCENES[scene].setup });
  }, [bus, scene]);

  const isActive = setup !== null;
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code === 'KeyT' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) bus.emit('cmd:test-reset', {});
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus, isActive]);

  if (!setup || !levels) return null;

  const openScene = (id: TestSceneId): void => {
    // Chọn lại đúng tình huống đang mở thì địa chỉ không đổi, nên phải tự mở.
    if (id === scene) bus.emit('cmd:test-open', { setup: TEST_SCENES[id].setup });
    else window.location.hash = hashOf(id);
  };
  const leave = (): void => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setScene(null);
    bus.emit('cmd:menu', {});
  };
  const setLevel = (id: SkillId, level: number): void => bus.emit('cmd:test-skill', { id, level });
  const setSlot = (slot: 0 | 1, id: SlottedSpecialId): void => {
    const other = setup.loadout[1 - slot];
    // Chiêu đang ở ô kia thì hai ô đổi chỗ.
    const kept = other === id ? setup.loadout[slot] : other;
    const loadout: SpecialLoadout = slot === 0 ? [id, kept] : [kept, id];
    bus.emit('cmd:test-change', { loadout });
  };

  return (
    <section className="test-panel" data-closed={!isOpen || undefined} aria-label="Phòng thử">
      <header>
        <button type="button" aria-expanded={isOpen} onMouseDown={keepGameFocus} onClick={() => setIsOpen(!isOpen)}>{isOpen ? '▾' : '▸'} Phòng thử</button>
        <button type="button" title="Phím T" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:test-reset', {})}>Làm lại (T)</button>
        <button type="button" onMouseDown={keepGameFocus} onClick={leave}>Thoát</button>
      </header>
      {isOpen && (
        <div className="test-body">
          <Picker label="Tình huống" value={scene ?? 'tu-do'} options={TEST_SCENE_IDS} nameOf={(id) => TEST_SCENES[id].name} onPick={openScene} />
          {scene && <p>{TEST_SCENES[scene].hint}</p>}

          <h2>Kỹ năng thường</h2>
          <ul>
            {SKILL_IDS.map((id) => {
              const { name } = strings.upgrades[id];
              const max = SKILLS[id].levels.length;
              return (
                <li key={id} data-skill={id}>
                  <button type="button" aria-pressed={levels[id] > 0} onMouseDown={keepGameFocus} onClick={() => setLevel(id, levels[id] > 0 ? 0 : DEFAULT_LEVEL)}>
                    <span className="test-icon"><UpgradeIcon id={id} /><ElementMark source={id} strings={strings} /></span>
                    {name}
                  </button>
                  <Picker
                    label={`Cấp của ${name}`}
                    isLabelHidden
                    value={levels[id]}
                    options={Array.from({ length: max + 2 }, (_, level) => level)}
                    nameOf={(level) => (level === 0 ? 'Tắt' : level > max ? 'Tối thượng' : `Cấp ${level}`)}
                    onPick={(level) => setLevel(id, level)}
                  />
                </li>
              );
            })}
          </ul>

          <h2>Chiêu</h2>
          <Picker label="Phím E" value={setup.loadout[0]} options={SLOTTED_SPECIAL_IDS} nameOf={(id) => strings[id]} onPick={(id) => setSlot(0, id)} />
          <Picker label="Phím R" value={setup.loadout[1]} options={SLOTTED_SPECIAL_IDS} nameOf={(id) => strings[id]} onPick={(id) => setSlot(1, id)} />

          <h2>Thả quái</h2>
          <Picker label="Loại" value={enemy} options={RELEASABLE} nameOf={nameOf} onPick={setEnemy} />
          <div className="test-row">
            {(enemy in strings.bosses ? [1] : COUNTS).map((count) => (
              <button key={count} type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:test-release', { id: enemy, count })}>+{count}</button>
            ))}
            <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:test-clear', {})}>Xoá sạch</button>
          </div>

          <h2>Luật</h2>
          {RULES.map(({ id, label }) => (
            <button key={id} type="button" className="test-rule" aria-pressed={setup[id]} onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:test-change', { [id]: !setup[id] })}>
              {setup[id] ? '☑' : '☐'} {label}
            </button>
          ))}

          <h2>Dị tượng</h2>
          <Picker<AnomalyId | 'none'>
            label="Dị tượng" value={setup.anomaly ?? 'none'} options={['none', ...ANOMALY_IDS]}
            nameOf={(id) => (id === 'none' ? 'Không có' : strings.anomalies[id].name)}
            onPick={(id) => bus.emit('cmd:test-change', { anomaly: id === 'none' ? null : id })}
          />

          <h2>Tốc độ</h2>
          <div className="test-row">
            {SPEEDS.map((value) => (
              <button key={value} type="button" aria-pressed={speed === value} onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:timescale', { value })}>{value}x</button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

interface PickerProps<T extends string | number> {
  label: string;
  isLabelHidden?: boolean;
  value: T;
  options: readonly T[];
  nameOf: (option: T) => string;
  onPick: (option: T) => void;
}

/** Ô chọn. Chọn xong thì trả bàn phím về cho game. */
function Picker<T extends string | number>({ label, isLabelHidden, value, options, nameOf: name, onPick }: PickerProps<T>) {
  return (
    <label className="test-picker">
      {!isLabelHidden && <span>{label}</span>}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          onPick(options[event.currentTarget.selectedIndex]);
          event.currentTarget.blur();
        }}
      >
        {options.map((option) => <option key={option} value={option}>{name(option)}</option>)}
      </select>
    </label>
  );
}

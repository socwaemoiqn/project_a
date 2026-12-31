/**
 * @file Bảng mở rương của tinh anh: rương đóng đổi màu qua từng bậc và rung, vòng quay chậm dần và dừng ở từng phần thưởng, rồi rương bật nắp và hiện thẻ.
 * Nghe `chest:change`, phát `cmd:chest-cue` để có tiếng đúng nhịp. Phần thưởng đã chốt trong `RunFlow` trước khi bảng hiện, nên
 * bỏ qua hiệu ứng không đổi kết quả. Trỏ hoặc focus vào thẻ thưởng thì `CardForecast` hiện chỉ số trước và sau khi nhận. Đóng bằng `cmd:chest-close`. Nhịp ở chests.ts, hình dáng ở các class `.chest-*` trong global.css.
 */
import { useEffect, useRef, useState } from 'react';
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import { CHEST_STEP, CHEST_TIERS, CHEST_WHEEL, type ChestCue } from '../data/chests';
import type { Strings } from '../data/locale';
import type { UpgradeChoice } from '../data/upgrades';
import type { ChestOpening, EventBus } from '../engine/core/EventBus';
import { choiceRows, modifiersAfter } from './forecastRows';
import { useCardForecast } from './CardForecast';
import { isUltimateChoice, UpgradeCardBody } from './UpgradeCardBody';
import { UpgradeIcon } from './upgradeIcons';

interface ChestModalProps {
  bus: EventBus;
  strings: Strings;
}

/** Bỏ qua phím và chuột trong khoảng này sau mỗi lần bảng đổi, vì người chơi thường đang bấm liên tục. */
const INPUT_DELAY = 400;

/** Một nhịp của bảng: hiện những gì, kéo dài bao lâu và phát tiếng gì. */
interface Beat {
  /** Bậc rương đang hiện. */
  tier: number;
  isOpen: boolean;
  /** Góc của vòng quay, tính bằng độ, và thời gian để quay tới đó. */
  angle: number;
  spin: number;
  /** Số phần thưởng đã dừng trúng. */
  won: number;
  /** Tính bằng giây. */
  duration: number;
  cue: ChestCue | null;
}

interface Wheel {
  slots: readonly UpgradeChoice[];
  /** Ô của từng phần thưởng. */
  targets: readonly number[];
  beats: readonly Beat[];
}

const kindOf = (choice: UpgradeChoice): string => (isUltimateChoice(choice) ? 'ultimate' : choice.kind);

/** Xếp sẵn cả lượt mở. Nhịp cuối đứng yên, chờ người chơi nhận. */
function planOpening({ tier, rewards, candidates }: ChestOpening): Wheel {
  const copies = candidates.length > 0 ? Math.ceil(CHEST_WHEEL.minSlots / candidates.length) : 0;
  const slots = Array.from({ length: copies }, () => candidates).flat();
  const targets = rewards.map(({ id }) => candidates.findIndex((choice) => choice.id === id));
  const end: Beat = { tier, isOpen: true, angle: 0, spin: 0, won: rewards.length, duration: Infinity, cue: null };
  // Máy bật giảm chuyển động thì hiện kết quả ngay.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { slots, targets, beats: [{ ...end, cue: { kind: 'lid' } }] };

  const beats: Beat[] = [];
  for (let i = 0; i <= tier; i++) {
    beats.push({ tier: i, isOpen: false, angle: 0, spin: 0, won: 0, duration: CHEST_STEP, cue: { kind: 'tier', tier: i } });
  }
  let position = 0;
  targets.forEach((target, index) => {
    const turns = index === 0 ? CHEST_WHEEL.firstTurns : CHEST_WHEEL.nextTurns;
    const spin = index === 0 ? CHEST_WHEEL.firstSpin : CHEST_WHEEL.nextSpin;
    // Quay xuôi kim đồng hồ, nên ô thứ `target` lên đỉnh sau khi vòng lùi đủ số ô đó.
    const steps = turns * slots.length + ((((-target - position) % slots.length) + slots.length) % slots.length);
    position += steps;
    const angle = (position * 360) / slots.length;
    beats.push({ tier, isOpen: false, angle, spin, won: index, duration: spin, cue: { kind: 'spin', duration: spin, steps } });
    beats.push({
      tier, isOpen: false, angle, spin: 0, won: index + 1, duration: CHEST_WHEEL.hold,
      cue: { kind: 'land', isUltimate: isUltimateChoice(rewards[index]) },
    });
  });
  const angle = (position * 360) / Math.max(1, slots.length);
  beats.push({ ...end, angle, duration: CHEST_WHEEL.lid, cue: { kind: 'lid' } }, end);
  return { slots, targets, beats };
}

export function ChestModal({ bus, strings }: ChestModalProps) {
  const [chest, setChest] = useState<ChestOpening | null>(null);
  useEffect(() => bus.on('chest:change', setChest, { replay: true }), [bus]);
  const [preset, setPreset] = useState<PresetId | null>(null);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  // `key` theo rương, nên rương kế tiếp chạy lại từ đầu.
  return chest && preset && <OpenedChest key={chest.turn} bus={bus} strings={strings} chest={chest} preset={preset} />;
}

function OpenedChest({ bus, strings, chest, preset }: ChestModalProps & { chest: ChestOpening; preset: PresetId }) {
  const { rewards } = chest;
  const { chestTitle: title, stat, before, after } = strings.forecast;
  const forecast = useCardForecast({ title, stat, from: before, to: after });
  const [{ slots, targets, beats }] = useState(() => planOpening(chest));
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  const changedAt = useRef(0);
  /** Nhịp đã phát tiếng, để StrictMode chạy effect hai lần không kêu hai lần. */
  const cuedStep = useRef(-1);
  const beat = beats[step];
  const isDone = step === beats.length - 1;
  const shown = CHEST_TIERS[beat.tier];

  useEffect(() => dialog.current?.focus(), []);

  useEffect(() => {
    const { cue, duration } = beats[step];
    if (cue && cuedStep.current !== step) bus.emit('cmd:chest-cue', cue);
    cuedStep.current = step;
    if (duration === Infinity) return;
    const timer = setTimeout(() => setStep(step + 1), duration * 1000);
    return () => clearTimeout(timer);
  }, [bus, beats, step]);

  useEffect(() => { changedAt.current = performance.now(); }, [isDone]);

  const advance = (): void => {
    if (performance.now() - changedAt.current < INPUT_DELAY) return;
    if (isDone) {
      bus.emit('cmd:chest-close', {});
      return;
    }
    if (!beat.isOpen) {
      bus.emit('cmd:chest-cue', { kind: 'lid' });
      if (rewards.length > 0) bus.emit('cmd:chest-cue', { kind: 'land', isUltimate: rewards.some(isUltimateChoice) });
    }
    setStep(beats.length - 1);
  };
  const latest = useRef(advance);
  latest.current = advance;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Enter' && event.code !== 'Space') return;
      // Chặn cả việc phím này bấm vào nút đang được focus, nếu không sẽ tính hai lần.
      event.preventDefault();
      if (!event.repeat) latest.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="levelup-backdrop chest-backdrop">
      {forecast.popup}
      <div
        ref={dialog} className="levelup chest" role="dialog" aria-modal="true" aria-labelledby="chest-title" tabIndex={-1}
        data-done={isDone} style={{ '--tier': shown.color } as React.CSSProperties}
      >
        <h1 id="chest-title">{isDone ? strings.chestTiers[shown.id] : strings.chestOpening}</h1>
        <div className="chest-stage" data-open={beat.isOpen}>
          {/* `key` theo bậc, nên mỗi lần nhảy bậc rương lại nảy lên. */}
          <ChestIcon key={shown.id} />
        </div>
        <div className="chest-rewards" aria-live="polite">
          {!isDone && slots.length > 0 && <RewardWheel slots={slots} targets={targets} beat={beat} />}
          {isDone && (rewards.length > 0 ? (
            <div className="levelup-cards">
              {rewards.map((choice, index) => {
                // Rương cộng lần lượt, nên "trước" của thẻ này đã gồm các thẻ đứng trước nó.
                const modifiers = rewards.slice(0, index).reduce(modifiersAfter, chest.stats.modifiers);
                return (
                  <article key={index} className="levelup-card" data-kind={kindOf(choice)} tabIndex={0} {...forecast.bind(choiceRows(choice, modifiers, CHARACTER_PRESETS[preset], strings))}>
                    <UpgradeCardBody choice={choice} strings={strings} />
                  </article>
                );
              })}
            </div>
          ) : <p className="levelup-hint">{strings.chestMaxed}</p>)}
        </div>
        <ul className="chest-odds" aria-label={strings.chestOdds} data-hidden={beat.isOpen}>
          {CHEST_TIERS.map(({ id, chance, upgrades, color }) => (
            <li key={id} style={{ '--tier': color } as React.CSSProperties}>
              {strings.chestTiers[id]} <b>{Math.round(chance * 100)}%</b> · {upgrades} {strings.chestUpgrades}
            </li>
          ))}
        </ul>
        <div className="levelup-actions">
          <button type="button" className="primary" onClick={advance}>{isDone ? strings.chestTake : strings.chestSkip}</button>
        </div>
      </div>
    </div>
  );
}

/** Vòng quay các món có thể trúng. Trình đọc màn hình bỏ qua, vì kết quả được đọc khi thẻ hiện ra. */
function RewardWheel({ slots, targets, beat }: Pick<Wheel, 'slots' | 'targets'> & { beat: Beat }) {
  const landed = beat.spin === 0 && beat.won > 0 ? targets[beat.won - 1] : -1;
  const won = targets.slice(0, beat.won);
  return (
    <div
      className="chest-wheel" aria-hidden="true"
      style={{ '--angle': `${beat.angle}deg`, '--spin': `${beat.spin}s` } as React.CSSProperties}
    >
      <div className="chest-ring">
        {slots.map((choice, index) => (
          <span
            key={index} className="chest-slot" data-kind={kindOf(choice)} data-won={won.includes(index)} data-landed={index === landed}
            style={{ '--slot': `${(index * 360) / slots.length}deg` } as React.CSSProperties}
          >
            <span><UpgradeIcon id={choice.id} isUltimate={isUltimateChoice(choice)} /></span>
          </span>
        ))}
      </div>
    </div>
  );
}

const ChestIcon = () => (
  <svg className="chest-icon" viewBox="0 0 64 52" aria-hidden="true">
    <rect className="chest-body" x="6" y="24" width="52" height="24" rx="2" />
    <path className="chest-lid" d="M6 24v-6C6 9 14 4 24 4h16c10 0 18 5 18 14v6z" />
    <path className="chest-trim" d="M6 22h52v4H6zM14 26h4v22h-4zM46 26h4v22h-4zM27 19h10v13H27z" />
  </svg>
);

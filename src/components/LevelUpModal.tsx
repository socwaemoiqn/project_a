import { useEffect, useRef, useState } from 'react';
import type { Strings, WeaponStat } from '../data/locale';
import { PASSIVES, type UpgradeChoice } from '../data/upgrades';
import { WEAPONS } from '../data/weapons';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { UpgradeIcon } from './weaponIcons';

interface LevelUpModalProps {
  bus: EventBus;
  strings: Strings;
}

/** Bỏ qua mọi lựa chọn trong khoảng này sau khi thẻ hiện ra, vì người chơi thường đang bấm chuột liên tục. */
const INPUT_DELAY = 400;
const CHOICE_KEYS: Readonly<Record<string, number>> = {
  Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2,
};

/** Bảng chọn công pháp khi lên cấp. Game đứng yên cho tới khi gửi `cmd:upgrade`. */
export function LevelUpModal({ bus, strings }: LevelUpModalProps) {
  const [offer, setOffer] = useState<EngineEvents['levelup:change']>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);

  useEffect(() => bus.on('levelup:change', setOffer, { replay: true }), [bus]);

  useEffect(() => {
    if (!offer) return;
    openedAt.current = performance.now();
    // Focus vào khung chứ không vào thẻ, để phím Space đang bấm dở không chọn nhầm.
    dialog.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      const index = CHOICE_KEYS[event.code];
      if (index === undefined || event.repeat || performance.now() - openedAt.current < INPUT_DELAY) return;
      event.preventDefault();
      bus.emit('cmd:upgrade', { index });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus, offer]);

  if (!offer) return null;
  const choose = (index: number): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) bus.emit('cmd:upgrade', { index });
  };
  return (
    <div className="levelup-backdrop">
      <div ref={dialog} className="levelup" role="dialog" aria-modal="true" aria-labelledby="levelup-title" tabIndex={-1}>
        <h1 id="levelup-title">{strings.levelUp}</h1>
        <p className="levelup-hint">{strings.level} {offer.level} · {strings.levelUpHint}</p>
        {/* `key` theo lượt, nên lên hai cấp liền thì thẻ mới hiện lại từ đầu. */}
        <div key={offer.turn} className="levelup-cards">
          {offer.choices.map((choice, index) => (
            <button
              key={choice.id}
              type="button"
              className="levelup-card"
              data-kind={choice.kind}
              onClick={() => choose(index)}
            >
              <kbd>{index + 1}</kbd>
              <UpgradeIcon id={choice.id} />
              <strong>{strings.upgrades[choice.id].name}</strong>
              <em>{choice.level === 1 ? strings.newUpgrade : `${strings.level} ${choice.level}`}</em>
              <span>{strings.upgrades[choice.id].text}</span>
              <ul>{describe(choice, strings).map((line) => <li key={line}>{line}</li>)}</ul>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Các dòng chỉ số thay đổi, đọc thẳng từ dữ liệu nên luôn khớp với game. */
function describe(choice: UpgradeChoice, strings: Strings): string[] {
  if (choice.kind === 'passive') {
    const percent = Math.round(PASSIVES[choice.id].perLevel * 100);
    return [`${percent > 0 ? '+' : ''}${percent}%`];
  }
  const levels: readonly Partial<Record<WeaponStat, number>>[] = WEAPONS[choice.id].levels;
  const next = levels[choice.level - 1];
  const previous = levels[choice.level - 2];
  return (Object.keys(next) as WeaponStat[])
    .filter((stat) => !previous || previous[stat] !== next[stat])
    .map((stat) => `${strings.weaponStats[stat]}: ${previous ? `${previous[stat]} → ` : ''}${next[stat]}`);
}

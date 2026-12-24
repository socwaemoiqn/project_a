import { useEffect, useRef, useState } from 'react';
import type { Strings, SkillStat } from '../data/locale';
import { PASSIVES, type PassiveId, type UpgradeChoice } from '../data/upgrades';
import type { PresetId } from '../data/characterConfig';
import { SKILL_IDS, SKILLS, type SkillId } from '../data/skills';
import type { EventBus, LevelUpOffer } from '../engine/core/EventBus';
import { ActionIcon } from './actionIcons';
import { UpgradeIcon } from './upgradeIcons';

interface LevelUpModalProps {
  bus: EventBus;
  strings: Strings;
}

/** Bỏ qua mọi lựa chọn trong khoảng này sau khi thẻ hiện ra, vì người chơi thường đang bấm chuột liên tục. */
const INPUT_DELAY = 400;
const CHOICE_KEYS: Readonly<Record<string, number>> = {
  Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2,
};


/** Bảng chọn công pháp khi lên cấp. Game đứng yên cho tới khi gửi `cmd:upgrade` hoặc `cmd:skip`. */
export function LevelUpModal({ bus, strings }: LevelUpModalProps) {
  const [offer, setOffer] = useState<LevelUpOffer | null>(null);
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);

  useEffect(() => bus.on('levelup:change', setOffer, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);

  useEffect(() => {
    if (!offer) return;
    openedAt.current = performance.now();
    // Focus vào khung chứ không vào thẻ, để phím Space đang bấm dở không chọn nhầm.
    dialog.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || performance.now() - openedAt.current < INPUT_DELAY) return;
      const index = CHOICE_KEYS[event.code];
      if (index !== undefined) bus.emit('cmd:upgrade', { index });
      // Không dùng R, vì đó là phím chiêu và người chơi có thể đang bấm liên tục lúc bảng hiện ra.
      else if (event.code === 'KeyC') bus.emit('cmd:reroll', {});
      else if (event.code === 'KeyX') bus.emit('cmd:skip', {});
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus, offer]);

  if (!offer) return null;
  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  return (
    <div className="levelup-backdrop">
      <div ref={dialog} className="levelup" role="dialog" aria-modal="true" aria-labelledby="levelup-title" tabIndex={-1}>
        <h1 id="levelup-title">{strings.levelUp}</h1>
        <p className="levelup-hint">{strings.level} {offer.level} · {strings.levelUpHint}</p>
        {offer.unlocked.map((id) => (
          <p key={id} className="levelup-unlocked" data-action={id}>
            <ActionIcon id={id} />
            {strings.specialUnlocked} <strong>{id === 'slam' ? strings.slams[preset] : strings[id]}</strong>
          </p>
        ))}
        {/* `key` theo lượt, nên lên hai cấp liền thì thẻ mới hiện lại từ đầu. */}
        <div key={offer.turn} className="levelup-cards">
          {offer.choices.map((choice, index) => {
            const isUltimate = choice.kind === 'skill' && choice.level > SKILLS[choice.id].levels.length;
            const { name, text } = isUltimate ? strings.ultimates[choice.id] : strings.upgrades[choice.id];
            const partner = isUltimate ? null : ultimatePartner(choice);
            return (
              <button
                key={choice.id}
                type="button"
                className="levelup-card"
                data-kind={isUltimate ? 'ultimate' : choice.kind}
                onClick={afterDelay(() => bus.emit('cmd:upgrade', { index }))}
              >
                <kbd>{index + 1}</kbd>
                <UpgradeIcon id={choice.id} />
                <strong>{name}</strong>
                <em>{isUltimate ? strings.ultimate : choice.level === 1 ? strings.newUpgrade : `${strings.level} ${choice.level}`}</em>
                <span>{text}</span>
                <ul>{describe(choice, strings).map((line) => <li key={line}>{line}</li>)}</ul>
                {partner && <small>{strings.ultimateWith} {strings.upgrades[partner].name}</small>}
              </button>
            );
          })}
        </div>
        <div className="levelup-actions">
          <button type="button" disabled={!offer.canReroll} onClick={afterDelay(() => bus.emit('cmd:reroll', {}))}>
            {strings.reroll} {offer.rerolls}
          </button>
          <button type="button" disabled={offer.skips === 0} onClick={afterDelay(() => bus.emit('cmd:skip', {}))}>
            {strings.skip} {offer.skips}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Tu vi mà kỹ năng cần để lên tối thượng, hoặc kỹ năng lên tối thượng được nhờ tu vi này. */
function ultimatePartner(choice: UpgradeChoice): SkillId | PassiveId | null {
  if (choice.kind === 'skill') return SKILLS[choice.id].ultimate.passive;
  return SKILL_IDS.find((id) => SKILLS[id].ultimate.passive === choice.id) ?? null;
}

/** Các dòng chỉ số thay đổi, đọc thẳng từ dữ liệu nên luôn khớp với game. */
function describe(choice: UpgradeChoice, strings: Strings): string[] {
  if (choice.kind === 'passive') {
    const percent = Math.round(PASSIVES[choice.id].perLevel * 100);
    return [`${percent > 0 ? '+' : ''}${percent}%`];
  }
  const { levels: normal, ultimate } = SKILLS[choice.id];
  const levels: readonly Partial<Record<SkillStat, number>>[] = [...normal, ultimate.stats];
  const next = levels[choice.level - 1];
  const previous = levels[choice.level - 2];
  return (Object.keys(next) as SkillStat[])
    // Chỉ số không có nhãn, như góc xoè, thì không cần cho người chơi biết.
    .filter((stat) => stat in strings.skillStats)
    .filter((stat) => !previous || previous[stat] !== next[stat])
    .map((stat) => `${strings.skillStats[stat]}: ${previous?.[stat] !== undefined ? `${previous[stat]} → ` : ''}${next[stat]}`);
}

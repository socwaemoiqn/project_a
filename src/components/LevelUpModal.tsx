/**
 * @file Bảng chọn thẻ khi lên cấp, bằng chuột hoặc phím số, kèm nút đổi thẻ, bỏ qua và hàng kỹ năng, tu vi đang có.
 * Khung và thẻ dùng chung kiểu `.draft-*` với bảng Cơ Duyên (`BoonModal`).
 * Ở cấp 1, bảng là phần thưởng mốc tu luyện lúc vào trận nên đổi tiêu đề.
 * Trỏ hoặc focus vào thẻ thì `CardForecast` hiện chỉ số trước và sau khi chọn.
 * Thẻ do `UpgradeSystem` bốc và gửi qua `levelup:change`. Game đứng yên cho tới khi bảng gửi `cmd:upgrade` hoặc `cmd:skip`.
 */
import { useEffect, useRef, useState } from 'react';
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import { hasFiveElements, learnedSkills } from '../data/fiveElements';
import type { Strings } from '../data/locale';
import { PASSIVE_IDS, ULTIMATE_PASSIVE_LEVEL, type PassiveId, type UpgradeChoice } from '../data/upgrades';
import { SKILL_IDS, SKILLS, type SkillId } from '../data/skills';
import type { EngineEvents, EventBus, LevelUpOffer } from '../engine/core/EventBus';
import { ActionIcon } from './actionIcons';
import { choiceRows } from './forecastRows';
import { useCardForecast } from './CardForecast';
import { FiveElementsRow } from './ElementBadge';
import { ActionGlyph, REROLL_PATH, SKIP_PATH } from './DraftParts';
import { JadeCorners } from './TitleAssets';
import { isUltimateChoice, UpgradeCardBody } from './UpgradeCardBody';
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

type Progress = EngineEvents['progress:change'];

/** Màu khung theo loại thẻ: tu vi bạc ngọc, kỹ năng lam, Nghịch Thiên đỏ. Tối thượng thì vàng kim. */
const CARD_TIERS = { passive: 'common', skill: 'rare', pact: 'pact' } as const;

/** Bảng chọn công pháp khi lên cấp. Game đứng yên cho tới khi gửi `cmd:upgrade` hoặc `cmd:skip`. */
export function LevelUpModal({ bus, strings }: LevelUpModalProps) {
  const [offer, setOffer] = useState<LevelUpOffer | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const [preset, setPreset] = useState<PresetId | null>(null);
  const { title, stat, now, next } = strings.forecast;
  const forecast = useCardForecast({ title, stat, from: now, to: next });

  useEffect(() => bus.on('levelup:change', setOffer, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);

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

  if (!offer || !progress || !preset) return null;
  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  return (
    <div className="draft-backdrop levelup-backdrop">
      {forecast.popup}
      <div ref={dialog} className="draft-panel jade-panel levelup" role="dialog" aria-modal="true" aria-labelledby="levelup-title" tabIndex={-1}>
        <JadeCorners />
        <h1 id="levelup-title">{offer.level === 1 ? strings.startCardTitle : strings.levelUp}</h1>
        <p className="draft-hint levelup-hint">{offer.level === 1 ? strings.startCardHint : <>{strings.level} {offer.level} · {strings.levelUpHint}</>}{offer.remaining > 0 && ` · ${strings.cardsRemaining} ${offer.remaining}`}</p>
        {offer.unlocked.length > 0 && (
          <p className="levelup-unlocked">
            {strings.specialUnlocked}
            {offer.unlocked.map((id) => (
              <strong key={id} data-action={id}>
                <ActionIcon id={id} />
                {strings[id]}
              </strong>
            ))}
          </p>
        )}
        {/* `key` theo lượt, nên lên hai cấp liền thì thẻ mới hiện lại từ đầu. */}
        <div key={offer.turn} className="draft-cards levelup-cards">
          {offer.choices.map((choice, index) => {
            const isUltimate = isUltimateChoice(choice);
            const partner = isUltimate ? null : ultimatePartner(choice, progress);
            return (
              <button
                key={choice.id}
                type="button"
                className="draft-card levelup-card"
                data-kind={isUltimate ? 'ultimate' : choice.kind}
                data-tier={isUltimate ? 'immortal' : CARD_TIERS[choice.kind]}
                onClick={afterDelay(() => bus.emit('cmd:upgrade', { index }))}
                {...forecast.bind(choiceRows(choice, offer.stats.modifiers, CHARACTER_PRESETS[preset], strings, progress.pacts.length))}
              >
                <UpgradeCardBody choice={choice} strings={strings} isDraft />
                {partner && (
                  <small data-owned={partner.isOwned || undefined}>
                    {strings.ultimateWith} {partner.ids.map((id) => strings.upgrades[id].name).join(', ')}{partner.isOwned && ` (${strings.partnerOwned})`}
                  </small>
                )}
                {completesFive(choice, progress) && <small className="five-complete">{strings.fiveComplete}</small>}
                <kbd>{index + 1}</kbd>
              </button>
            );
          })}
        </div>
        <FiveElementsRow skills={learnedSkills(progress.skills)} strings={strings} />
        <OwnedRow progress={progress} strings={strings} />
        <div className="levelup-actions">
          <button type="button" className="draft-action" disabled={!offer.canReroll} onClick={afterDelay(() => bus.emit('cmd:reroll', {}))}>
            <ActionGlyph d={REROLL_PATH} />
            {strings.reroll} {offer.rerolls}
          </button>
          <button type="button" className="draft-action" disabled={offer.skips === 0} onClick={afterDelay(() => bus.emit('cmd:skip', {}))}>
            <ActionGlyph d={SKIP_PATH} />
            {strings.skip} {offer.skips}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Chọn thẻ này thì vừa đủ ngũ hành. */
const completesFive = (choice: UpgradeChoice, { skills }: Progress): boolean =>
  choice.kind === 'skill' && !hasFiveElements(skills) && hasFiveElements({ ...skills, [choice.id]: 1 });

/** Kỹ năng thường và tu vi đang có, kèm cấp, và các Thẻ Nghịch Thiên đã lấy. */
function OwnedRow({ progress, strings }: { progress: Progress; strings: Strings }) {
  const skills = SKILL_IDS.filter((id) => progress.skills[id] > 0).map((id) => {
    const isUltimate = progress.skills[id] > SKILLS[id].levels.length;
    const { name } = (isUltimate ? strings.ultimates : strings.upgrades)[id];
    return { id, isUltimate, kind: isUltimate ? 'ultimate' : 'skill', name, level: isUltimate ? '★' : progress.skills[id] };
  });
  const passives = PASSIVE_IDS.filter((id) => progress.passives[id] > 0)
    .map((id) => ({ id, isUltimate: false, kind: 'passive', name: strings.upgrades[id].name, level: progress.passives[id] }));
  const pacts = progress.pacts.map((id) => ({ id, isUltimate: false, kind: 'pact', name: strings.upgrades[id].name, level: '' }));
  const owned = [...skills, ...passives, ...pacts];
  // Lần lên cấp đầu tiên thì chưa có gì để kể.
  if (owned.length === 0) return null;
  return (
    <div className="levelup-owned">
      <span id="levelup-owned">{strings.owned}</span>
      <ul aria-labelledby="levelup-owned">
        {owned.map(({ id, isUltimate, kind, name, level }) => (
          <li key={id} data-kind={kind} title={name}>
            <UpgradeIcon id={id} isUltimate={isUltimate} />
            <span className="visually-hidden">{name}</span>
            {level}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Tu vi mà kỹ năng cần để lên tối thượng, hoặc các kỹ năng lên tối thượng được nhờ tu vi này: đang có kỹ năng nào thì chỉ
 * nhắc kỹ năng đó. Null khi mọi kỹ năng đi kèm đã lên rồi.
 */
function ultimatePartner(choice: UpgradeChoice, { skills, passives }: Progress): { ids: (SkillId | PassiveId)[]; isOwned: boolean } | null {
  if (choice.kind === 'pact') return null;
  if (choice.kind === 'skill') {
    const id = SKILLS[choice.id].ultimate.passive;
    return { ids: [id], isOwned: passives[id] >= ULTIMATE_PASSIVE_LEVEL };
  }
  const partners = SKILL_IDS.filter((id) => SKILLS[id].ultimate.passive === choice.id && skills[id] <= SKILLS[id].levels.length);
  const owned = partners.filter((id) => skills[id] > 0);
  if (partners.length === 0) return null;
  return owned.length > 0 ? { ids: owned, isOwned: true } : { ids: partners, isOwned: false };
}

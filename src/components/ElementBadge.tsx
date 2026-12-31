/**
 * @file Huy hiệu hệ của kỹ năng và quái (biểu tượng, chữ, màu riêng), một dòng nói rõ hiệu ứng hệ đó để lại, và hệ nào khắc hệ nào.
 * Cũng có icon, câu mô tả và hàng tiến độ của Ngũ Hành Đại Trận. Dùng ở thẻ lên cấp, bảng chọn bộ kỹ năng, ô kỹ năng trên HUD, khung mô tả, bảng chỉ số, bảng Chọn Ải và thanh máu boss. Kỹ năng thuộc hệ nào ở elements.ts, số trong câu lấy thẳng từ afflictions.ts. Màu là `--element` trong global.css.
 */
import type { ReactNode } from 'react';
import { AFFLICTION_RESIST, AFFLICTIONS, REACTIONS, WITHOUT_AFFLICTION, type ReactionId } from '../data/afflictions';
import { COUNTER_DAMAGE, COUNTERS, DAMAGE_ELEMENTS, ELEMENT_OF, weaknessesOf, type DamageElement, type ElementSource } from '../data/elements';
import { FIVE_ELEMENT_COLORS, FIVE_ELEMENTS, FIVE_FORMATION, missingElements } from '../data/fiveElements';
import type { Strings } from '../data/locale';
import type { SkillId } from '../data/skills';

type SourceProps = { source: ElementSource; strings: Strings };

const PATHS: Readonly<Record<DamageElement, string>> = {
  metal: 'M12 0l3.500 13h-7zM5 14h14v3H5zM10.500 17h3v7h-3z',
  wood: 'M21 2C10 2 3 7 3 15c0 2 .500 3.500 1.500 5L2 22.500l1.500 1.500L6 21.500c1.500.700 3 1 4.500 1C18 22.500 21.500 14 21 2zM7 18c2-5 5-8.500 10-11-4 4-6.500 7.500-8 12z',
  earth: 'M9 3l6 8-2 3 2.500 0L18 11l6 10H0zM9 8l-4 8h5l1.500-3z',
  light: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM11 0h2v5h-2zM11 19h2v5h-2zM0 11h5v2H0zM19 11h5v2h-5zM3 4.500L4.500 3 8 6.500 6.500 8zM16 17.500l1.500-1.500 3.500 3.500-1.500 1.500zM3 19.500L6.500 16 8 17.500 4.500 21zM16 6.500L19.500 3 21 4.500 17.500 8z',
  dark: 'M15 1a11.500 11.500 0 1 0 8 15A9.500 9.500 0 0 1 15 1z',
  lightning: 'M14 1L4 14h6l-2 9L20 9h-7z',
  fire: 'M13 1c1 4-1 6-3 8C9 8 8.500 7 8.500 5.500C5 8.500 3.500 11.500 3.500 15A8.500 8.500 0 0 0 20.500 15C20.500 9.500 16.500 7 13 1zM12 21c-2.500 0-4-1.600-4-3.700c0-2.200 2-3.300 3.500-5.800c2.500 2.500 4.500 3.700 4.500 5.800C16 19.400 14.500 21 12 21z',
  water: 'M12 1C8 7 4.500 11 4.500 15.500a7.500 7.500 0 0 0 15 0C19.500 11 16 7 12 1zM8 15h2a3 3 0 0 0 3 3v2a5 5 0 0 1-5-5z',
};

/** Chỉ có biểu tượng, cho ô kỹ năng nhỏ. Kỹ năng chưa thuộc hệ nào thì không hiện gì. */
export function ElementMark({ source, strings }: SourceProps) {
  const element = ELEMENT_OF[source];
  return element ? <ElementSign element={element} strings={strings} /> : null;
}

export const ElementSign = ({ element, strings }: { element: DamageElement; strings: Strings }) => (
  <span className="element-mark" data-element={element} role="img" aria-label={strings.elements[element]} title={strings.elements[element]}>
    <ElementIcon element={element} />
  </span>
);

/** Biểu tượng kèm tên hệ. */
export function ElementBadge({ source, strings }: SourceProps) {
  const element = ELEMENT_OF[source];
  return element ? <Badge element={element} strings={strings} /> : null;
}

export const Badge = ({ element, strings }: { element: DamageElement; strings: Strings }) => (
  <span className="element-badge" data-element={element}><ElementIcon element={element} />{strings.elements[element]}</span>
);

/** Năm hệ ngũ hành: hệ nào bộ kỹ năng này đã có thì sáng, kèm dòng còn thiếu hệ nào. */
export function FiveElementsRow({ skills, strings }: { skills: readonly SkillId[]; strings: Strings }) {
  const missing = missingElements(skills);
  return (
    <p className="five-elements" data-full={missing.length === 0 || undefined}>
      <FiveSealIcon />
      <span>{strings.nguHanh}</span>
      <button type="button" className="five-help" aria-label={`${strings.nguHanh}: ${describeFive(strings)}`}>
        !<span className="hint" role="note">{describeFive(strings)}</span>
      </button>
      {FIVE_ELEMENTS.map((element) => (
        <span key={element} data-missing={missing.includes(element) || undefined}><ElementSign element={element} strings={strings} /></span>
      ))}
      <small>{missing.length === 0 ? strings.fiveReady : `${strings.fiveMissing} ${missing.map((element) => strings.elements[element]).join(', ')}`}</small>
    </p>
  );
}

/** Mô tả Ngũ Hành Đại Trận, số lấy thẳng từ `FIVE_FORMATION`. */
export function describeFive({ fiveInfo }: Strings): string {
  const { radius, damage, perLevel, intervals } = FIVE_FORMATION;
  return fiveInfo
    .replace('{radius}', String(radius)).replace('{damage}', String(damage)).replace('{perLevel}', String(perLevel))
    .replace('{steps}', intervals.slice(0, -1).join(', ')).replace('{last}', String(intervals[intervals.length - 1]));
}

/** Icon của trận: năm cánh năm màu theo vòng tương sinh, nối nhau bằng hình sao tương khắc. */
export const FiveSealIcon = () => (
  <svg className="five-seal-icon" viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
    <path d={SEAL_STAR} fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
    {FIVE_ELEMENTS.map((element, index) => (
      <circle key={element} {...sealPoint(index)} r="4.2" fill={`#${FIVE_ELEMENT_COLORS[element].toString(16).padStart(6, '0')}`} stroke="#061516" strokeWidth="1" />
    ))}
  </svg>
);

function sealPoint(index: number): { cx: number; cy: number } {
  const angle = (index / FIVE_ELEMENTS.length) * Math.PI * 2 - Math.PI / 2;
  return { cx: 16 + Math.cos(angle) * 11, cy: 16 + Math.sin(angle) * 11 };
}

const SEAL_STAR = `M${[0, 2, 4, 1, 3].map((index) => { const { cx, cy } = sealPoint(index); return `${cx.toFixed(2)} ${cy.toFixed(2)}`; }).join('L')}Z`;

/** Hệ của một con quái, và hệ nào khắc được nó. */
export function FoeElements({ elements, strings }: { elements: readonly DamageElement[]; strings: Strings }) {
  const weaknesses = weaknessesOf(elements);
  return (
    <p className="foe-elements">
      {elements.map((element) => <Badge key={element} element={element} strings={strings} />)}
      {weaknesses.length > 0 && <small>{strings.weakTo}</small>}
      {weaknesses.map((element) => <Badge key={element} element={element} strings={strings} />)}
    </p>
  );
}

/** Hệ này khắc gì và bị gì khắc, kèm phần trăm. Hệ đặc biệt đứng ngoài vòng nên không hiện gì. */
export function ElementCounters({ source, strings }: SourceProps) {
  const element = ELEMENT_OF[source];
  const beaten = element && COUNTERS[element];
  const beater = DAMAGE_ELEMENTS.find((other) => COUNTERS[other] === element);
  if (!beaten || !beater) return null;
  const text = strings.countersLine
    .replace('{beaten}', strings.elements[beaten]).replace('{beater}', strings.elements[beater])
    .replace('{strong}', percent(COUNTER_DAMAGE.strong - 1)).replace('{weak}', percent(1 - COUNTER_DAMAGE.weak));
  return <p className="element-effect" data-element={element}>{text}</p>;
}

/** Hiệu ứng của hệ, ví dụ "Thiêu đốt: mất thêm 25% sát thương trong 2 giây". Hệ chỉ gây sát thương thì không hiện gì. */
export function ElementEffect({ source, strings, render = (text) => text }: SourceProps & { render?: (text: string) => ReactNode }) {
  const element = WITHOUT_AFFLICTION.includes(source) ? undefined : ELEMENT_OF[source];
  const text = element && describeEffect(element, strings);
  return text ? <p className="element-effect" data-element={element}>{render(text)}</p> : null;
}

/** Hệ nào góp mặt trong phản ứng nào. */
const REACTION_OF: Readonly<Partial<Record<DamageElement, ReactionId>>> = { wood: 'toxicBlast', fire: 'toxicBlast', water: 'shatter', earth: 'shatter' };

/** Hệ này gặp hệ nào thì có phản ứng gì. */
export function ElementReaction({ source, strings }: SourceProps) {
  const element = WITHOUT_AFFLICTION.includes(source) ? undefined : ELEMENT_OF[source];
  const id = element && REACTION_OF[element];
  if (!id) return null;
  const { toxicBlast, shatter } = REACTIONS;
  const text = strings.reactions[id].replace('{stacks}', String(REACTIONS[id].stacks)).replace('{seconds}', String(toxicBlast.seconds)).replace('{ratio}', percent(shatter.ratio));
  return <p className="element-effect" data-element={element}>{text}</p>;
}

/** Quái kháng hiệu ứng tới đâu. Chỉ hiện ở bảng chọn kỹ năng, thẻ lên cấp không đủ chỗ. */
export function ElementResist({ source, strings }: SourceProps) {
  const element = WITHOUT_AFFLICTION.includes(source) ? undefined : ELEMENT_OF[source];
  if (!element || !AFFLICTIONS[element]) return null;
  return <p className="element-effect" data-element={element}>{strings.afflictionResist.replace('{minion}', percent(AFFLICTION_RESIST.minion)).replace('{boss}', percent(AFFLICTION_RESIST.boss))}</p>;
}

const ElementIcon = ({ element }: { element: DamageElement }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[element]} fillRule="evenodd" /></svg>
);

const percent = (ratio: number): string => String(Math.round(ratio * 100));

function describeEffect(element: DamageElement, { afflictions }: Strings): string | null {
  const effect = AFFLICTIONS[element];
  if (!effect) return null;
  switch (effect.kind) {
    case 'sunder':
      return afflictions.sunder.replace('{ratio}', percent(effect.bonus)).replace('{stacks}', String(effect.stacks));
    case 'poison':
      return afflictions.poison.replace('{ratio}', percent(effect.ratio)).replace('{stacks}', String(effect.stacks));
    case 'stun':
      return afflictions.stun.replace('{seconds}', String(effect.seconds.minion));
    case 'burn':
      return afflictions.burn.replace('{ratio}', percent(effect.ratio)).replace('{seconds}', String(effect.seconds));
    case 'chill':
      return afflictions.chill.replace('{slow}', percent(effect.slow)).replace('{stacks}', String(effect.stacks)).replace('{seconds}', String(effect.freeze.minion));
  }
}

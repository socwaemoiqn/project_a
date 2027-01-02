/**
 * @file Ruột của tab Tiến hóa trong trang Kỹ năng: năm chiêu ngũ hành theo hệ, và khung chi tiết kèm số mảnh, nút tiến hóa.
 * `SkillsScreen` ghép vào khung `GoodsScreen`, tiến hóa gửi `cmd:manual-evolve`. Số liệu ở src/data/manuals.ts.
 */
import type { Strings } from '../data/locale';
import { MANUAL_ELEMENTS, MANUAL_SPELL_IDS, MANUALS, type ManualSpellId } from '../data/manuals';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { elementOfManual, evolveBlock } from '../engine/systems/Manuals';
import { ArtIcon } from './ArtIcon';
import { ElementSign } from './ElementBadge';
import { GoodsSlot } from './GoodsScreen';
import { CollectibleIcon, nameOfSkill } from './SkillInspector';

interface ManualProps {
  strings: Strings;
  save: SaveData | null;
  picked: ManualSpellId;
}

export function ManualDetail({ strings, save, picked }: ManualProps) {
  const text = strings.manuals;
  const element = elementOfManual(picked);
  const have = save?.manuals[element] ?? 0;
  const tier = save?.evolved[picked] ?? 0;
  const cost = MANUALS.costs[Math.min(tier, MANUALS.costs.length - 1)];
  const block = save ? evolveBlock(save, picked) : 'soon';
  const elementName = strings.elements[element];
  const stages = Object.entries(MANUALS.stages).filter(([, each]) => each === element).map(([id]) => strings.stages[id as keyof Strings['stages']]);
  const info = MANUALS.ready.includes(picked) ? text.info[picked] : null;
  return (
    <>
          <div className="goods-hero manual-hero" data-element={element} data-done={tier > 0 || undefined}><CollectibleIcon id={picked} /></div>
          <h2>{nameOfSkill(picked, strings)}</h2>
          <p className="manual-tier" data-element={element}><ElementSign element={element} strings={strings} />{tier > 0 ? text.tiers[tier - 1] : text.tierBase}</p>
          {info && (
            <div className="manual-next" data-done={tier > 0 || undefined}>
              <ArtIcon name={`${picked}_evolved`} />
              <strong>{text.tiers[0]}: {text.evolved[picked]}</strong>
              <p>{info}</p>
            </div>
          )}
          {block !== 'soon' && block !== 'done' && (
            <>
              <div className="manual-bar" role="progressbar" aria-valuemin={0} aria-valuemax={cost} aria-valuenow={Math.min(have, cost)}>
                <div style={{ transform: `scaleX(${Math.min(1, have / cost)})` }} />
              </div>
              <p>{text.fragmentsOf.replace('{have}', String(have)).replace('{need}', String(cost)).replace('{element}', elementName)}</p>
            </>
          )}
          <p>{text.source.replace('{stages}', stages.join(', '))}</p>
    </>
  );
}

export function ManualAction({ bus, strings, save, picked }: ManualProps & { bus: EventBus }) {
  const text = strings.manuals;
  const tier = save?.evolved[picked] ?? 0;
  const cost = MANUALS.costs[Math.min(tier, MANUALS.costs.length - 1)];
  const have = save?.manuals[elementOfManual(picked)] ?? 0;
  const block = save ? evolveBlock(save, picked) : 'soon';
  const label = block === 'soon' ? text.soon : block === 'done' ? text.done : block === 'foundation' ? text.needFoundation
    : block === 'fragments' ? text.missing.replace('{count}', String(cost - have)) : text.evolve.replace('{count}', String(cost));
  return (
    <button type="button" className="stage-enter" aria-disabled={block !== null} onClick={() => { if (block === null) bus.emit('cmd:manual-evolve', { spell: picked }); }}>
      {label}
    </button>
  );
}

export function ManualList({ strings, save, picked, onPick }: ManualProps & { onPick: (id: ManualSpellId) => void }) {
  const text = strings.manuals;
  return (
    <>
      <p className="goods-note">{text.note}</p>
      <ul className="manual-wallet" aria-label={text.owned}>
        {MANUAL_ELEMENTS.map((each) => (
          <li key={each} data-element={each}>
            <ElementSign element={each} strings={strings} />
            {text.fragments.replace('{element}', strings.elements[each])} <b>{save?.manuals[each] ?? 0}</b>
          </li>
        ))}
      </ul>
      <div className="manual-list">
        {MANUAL_SPELL_IDS.map((id) => (
          <div key={id} className="manual-entry" data-element={elementOfManual(id)} data-soon={!MANUALS.ready.includes(id) || undefined}>
            <GoodsSlot label={nameOfSkill(id, strings)} icon={<CollectibleIcon id={id} />} isActive={id === picked} onPick={() => onPick(id)} />
            <strong>{nameOfSkill(id, strings)}</strong>
            <small>{!MANUALS.ready.includes(id) ? text.soon : (save?.evolved[id] ?? 0) > 0 ? text.done : text.tierBase}</small>
          </div>
        ))}
      </div>
    </>
  );
}

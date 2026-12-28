/**
 * @file Trang Skin của bảng Nhân vật: ba skin đứng cạnh nhau, khung bên phải cho biết nội tại, chiêu Q và chiêu lúc đủ ngũ hành của skin đang xem.
 * Nằm trong `CharacterDialog`. Dữ liệu ở src/data/skins.ts và `CHARACTER_PRESETS`. Skin khoá vẫn hiện, tối đi, và nút chính ghi "Sắp mở".
 */
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import { DAMAGE_ELEMENTS } from '../data/elements';
import type { Strings } from '../data/locale';
import { isSkinOpen, SKIN_IDS, SKINS } from '../data/skins';
import { IdleSprite } from './IdleSprite';
import { formatStatChange } from './UpgradeCardBody';
import { UpgradeIcon } from './upgradeIcons';

interface SkinWardrobeProps {
  strings: Strings;
  /** Skin đang mặc. */
  worn: PresetId;
  shown: PresetId;
  /** Skin khoá mà ô lưu đã được mở. */
  granted: readonly PresetId[];
  onShow: (skin: PresetId) => void;
  onWear: (skin: PresetId) => void;
}

export function SkinWardrobe({ strings, worn, shown, granted, onShow, onWear }: SkinWardrobeProps) {
  const text = strings.skin;
  const { passives, elementDamage } = SKINS[shown];
  const isOpen = isSkinOpen(shown, granted);
  const elements = DAMAGE_ELEMENTS.filter((element) => elementDamage[element]);

  return (
    <>
      <div className="skin-rack" role="group" aria-label={text.tab}>
        {SKIN_IDS.map((id) => {
          const { spriteSheet, guardColor } = CHARACTER_PRESETS[id];
          const open = isSkinOpen(id, granted);
          return (
            <button key={id} type="button" className="skin-card" data-skin={id} data-locked={!open || undefined} aria-pressed={id === shown}
              style={{ color: `#${guardColor.toString(16).padStart(6, '0')}` }} onClick={() => onShow(id)}>
              {spriteSheet && <IdleSprite sheet={spriteSheet} />}
              <i aria-hidden="true" />
              <b>{strings.presets[id]}</b>
              <small>{id === worn ? `✓ ${text.inUse}` : open ? '' : `🔒 ${text.locked}`}</small>
            </button>
          );
        })}
      </div>
      <aside className="stage-panel skin-panel" aria-label={strings.presets[shown]}>
        <div key={shown} className="stage-info">
          <div>
            <h2>{strings.presets[shown]}</h2>
            <p className="stage-lore">{text.lore[shown]}</p>
          </div>
          <section>
            <h3>{text.passive}</h3>
            <ul className="realm-steps">
              {passives.map(({ stat, add = 0 }) => (
                <li key={stat} data-reached>
                  <UpgradeIcon id={stat} /><span>{strings.passiveStats[stat]}</span><b data-tone="gain">{formatStatChange(stat, add)}</b>
                </li>
              ))}
              {elements.map((element) => (
                <li key={element} data-reached>
                  <u aria-hidden="true" /><span>{text.element.replace('{element}', strings.elements[element])}</span>
                  <b data-tone="gain">{formatStatChange('damage', elementDamage[element] ?? 0)}</b>
                </li>
              ))}
              {passives.length === 0 && elements.length === 0 && <li><u aria-hidden="true" /><span>{text.noPassive}</span></li>}
            </ul>
          </section>
          <dl className="stage-facts skin-skills">
            <div><dt>{text.skillQ}</dt><dd>{text.q[shown]}{shown !== 'phamNhan' && <small>{text.upcoming}</small>}</dd></div>
            <div><dt>{text.skillFive}</dt><dd>{text.five[shown]}{shown !== 'phamNhan' && <small>{text.upcoming}</small>}</dd></div>
          </dl>
          {!isOpen && <p className="stage-note">{text.lockedNote}</p>}
        </div>
        <button type="button" className="stage-enter" aria-disabled={!isOpen || shown === worn} onClick={() => isOpen && shown !== worn && onWear(shown)}>
          {shown === worn ? text.inUse : isOpen ? text.use : text.locked}
        </button>
      </aside>
    </>
  );
}

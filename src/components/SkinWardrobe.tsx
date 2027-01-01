/**
 * @file Trang Skin của bảng Nhân vật: ba skin đứng cạnh nhau, khung bên phải cho biết nội tại, chiêu Q và chiêu lúc đủ ngũ hành của skin đang xem.
 * Nằm trong `CharacterDialog`. Dữ liệu ở src/data/skins.ts và `CHARACTER_PRESETS`. Skin khoá vẫn hiện, tối đi, nút chính ghi "Chưa mở" và khung ghi thử thách nào mở nó.
 */
import { CHALLENGE_IDS, CHALLENGES } from '../data/challenges';
import { type PresetId } from '../data/characterConfig';
import { lookOf } from '../data/whiteHair';
import { DAMAGE_ELEMENTS } from '../data/elements';
import type { Strings } from '../data/locale';
import { isSkinOpen, SKIN_IDS, SKINS } from '../data/skins';
import { IdleSprite } from './IdleSprite';
import { describeMilestone } from './milestoneText';
import { formatStatChange } from './UpgradeCardBody';
import { StatIcon } from './upgradeIcons';

interface SkinWardrobeProps {
  strings: Strings;
  /** Skin đang mặc. */
  worn: PresetId;
  shown: PresetId;
  /** Skin khoá mà ô lưu đã được mở. */
  granted: readonly PresetId[];
  onShow: (skin: PresetId) => void;
  onWear: (skin: PresetId) => void;
  /** Đang để tóc bạc: thẻ Phàm Nhân vẽ theo đó. */
  isWhiteHair?: boolean;
}

export function SkinWardrobe({ strings, worn, shown, granted, onShow, onWear, isWhiteHair = false }: SkinWardrobeProps) {
  const text = strings.skin;
  const { passives, elementDamage } = SKINS[shown];
  const isOpen = isSkinOpen(shown, granted);
  const elements = DAMAGE_ELEMENTS.filter((element) => elementDamage[element]);
  const challenge = CHALLENGE_IDS.find((id) => CHALLENGES[id].reward.skin === shown);

  return (
    <>
      <div className="skin-rack" role="group" aria-label={text.tab}>
        {SKIN_IDS.map((id) => {
          const { spriteSheet, guardColor } = lookOf(id, isWhiteHair);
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
                  <StatIcon id={stat} /><span>{strings.passiveStats[stat]}</span><b data-tone="gain">{formatStatChange(stat, add)}</b>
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
            <div><dt>{text.skillQ}</dt><dd>{text.q[shown]}</dd></div>
            <div><dt>{text.skillFive}</dt><dd>{text.five[shown]}</dd></div>
          </dl>
          {!isOpen && challenge && <p className="stage-note">{describeMilestone(`challenge:${challenge}`, strings)}</p>}
        </div>
        <button type="button" className="stage-enter" aria-disabled={!isOpen || shown === worn} onClick={() => isOpen && shown !== worn && onWear(shown)}>
          {shown === worn ? text.inUse : isOpen ? text.use : text.locked}
        </button>
      </aside>
    </>
  );
}

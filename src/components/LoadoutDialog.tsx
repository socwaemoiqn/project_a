/**
 * @file Bảng chọn bộ kỹ năng trước màn: thanh các ô đang mang ở trên, lưới kỹ năng chia hai tab bên trái, khung chi tiết bên phải.
 * Mở từ `MenuScreens`. Gửi `cmd:loadout` và `cmd:skills`; `RunFlow` giữ lựa chọn, bỏ thứ còn khoá và lưu khi vào ván.
 * Rê chuột chỉ để xem thử ở `SkillInspector`; bấm chuột là trang bị hoặc gỡ, chạm tay thì chỉ chọn để xem rồi dùng nút trong khung.
 */
import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { Strings } from '../data/locale';
import { SKILL_BAG_SIZE, SKILL_IDS, SKILLS, SLOTTED_SPECIAL_IDS, SPECIAL_SLOT_LEVELS, type SkillId, type SlottedSpecialId } from '../data/skills';
import type { CollectibleId } from '../data/unlocks';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { Dialog } from './Dialog';
import { CollectibleIcon, isSpecial, nameOfSkill, SkillInspector, type InspectorAction } from './SkillInspector';
import { Tabs } from './Tabs';

/** Mở bảng ở đâu: ô E, ô R, hoặc bộ kỹ năng thường. */
export type LoadoutFocus = 0 | 1 | 'bag';

interface LoadoutDialogProps {
  bus: EventBus;
  strings: Strings;
  kit: EngineEvents['loadout:change'];
  initialFocus: LoadoutFocus;
  onClose: () => void;
}

/** Phím in trên hai ô chiêu tự chọn. */
export const SLOT_LABELS = ['E', 'R'] as const;
const PANEL_ID = 'loadout-skills';

export function LoadoutDialog({ bus, strings, kit: { loadout, skills, unlocked }, initialFocus, onClose }: LoadoutDialogProps) {
  const [tab, setTab] = useState<'bag' | 'special'>(initialFocus === 'bag' ? 'bag' : 'special');
  /** Ô sẽ nhận chiêu được bấm ở tab kỹ năng đặc biệt. */
  const [slot, setSlot] = useState<0 | 1>(initialFocus === 'bag' ? 0 : initialFocus);
  const [selected, setSelected] = useState<CollectibleId>(initialFocus === 'bag' ? skills[0] : loadout[initialFocus]);
  /** Đang rê chuột hoặc focus bàn phím vào thẻ này. Rời lưới thì khung chi tiết về `selected`. */
  const [preview, setPreview] = useState<CollectibleId | null>(null);
  /** Số lần cố thêm khi bộ đã đầy. Đổi thì số đếm rung lại từ đầu. */
  const [refusals, setRefusals] = useState(0);
  /** Ô nào xuất hiện sau khi bảng đã mở thì mới nảy lên. */
  const [isOpened, setIsOpened] = useState(false);
  useEffect(() => setIsOpened(true), []);

  // Engine luôn xếp kỹ năng khởi đầu của nhân vật ở ô đầu tiên.
  const [starting] = skills;
  const isFull = skills.length >= SKILL_BAG_SIZE;
  const spare = SKILL_IDS.filter((id) => unlocked.includes(id) && !skills.includes(id));
  const setSkills = (next: readonly SkillId[]): void => bus.emit('cmd:skills', { skills: next });

  const equipSpecial = (id: SlottedSpecialId): void => {
    const other = loadout[1 - slot];
    // Chiêu đang ở ô kia thì hai ô đổi chỗ, nên không bao giờ trùng nhau.
    const kept = other === id ? loadout[slot] : other;
    bus.emit('cmd:loadout', { loadout: slot === 0 ? [id, kept] : [kept, id] });
  };

  /** Việc làm được với một kỹ năng lúc này, dùng chung cho thẻ trong lưới và nút ở khung chi tiết. */
  const actionOf = (id: CollectibleId): InspectorAction => {
    if (!unlocked.includes(id)) return { label: strings.locked };
    if (isSpecial(id)) {
      const label = (loadout[slot] === id ? strings.equippedAt : strings.equipTo).replace('{key}', SLOT_LABELS[slot]);
      return loadout[slot] === id ? { label } : { label, run: () => equipSpecial(id) };
    }
    if (id === starting) return { label: strings.startingSkill };
    if (skills.includes(id)) return { label: strings.unequip, run: () => setSkills(skills.filter((other) => other !== id)) };
    return { label: strings.equip, run: () => (isFull ? setRefusals((count) => count + 1) : setSkills([...skills, id])) };
  };

  const openTab = (next: 'bag' | 'special'): void => {
    setTab(next);
    setPreview(null);
    setSelected(next === 'bag' ? starting : loadout[slot]);
  };
  const focusSlot = (index: 0 | 1): void => {
    setTab('special');
    setSlot(index);
    setSelected(loadout[index]);
  };
  const pressCard = (id: CollectibleId, event: MouseEvent): void => {
    setSelected(id);
    // Màn cảm ứng không có rê chuột, nên chạm lần đầu chỉ để xem.
    if ((event.nativeEvent as PointerEvent).pointerType !== 'touch') actionOf(id).run?.();
  };

  const shown = preview ?? selected;
  const shownSlot = isSpecial(shown) ? loadout.indexOf(shown) : -1;
  const list: readonly CollectibleId[] = tab === 'bag' ? SKILL_IDS : SLOTTED_SPECIAL_IDS;
  const hint = tab === 'special' ? strings.loadoutHint.replace('{key}', SLOT_LABELS[slot]) : isFull ? strings.bagFull : strings.bagHint;

  return (
    <Dialog title={strings.loadout} closeLabel={strings.close} onClose={onClose} isWide>
      <div className="loadout-bar">
        <div className="loadout-tiles" role="group" aria-label={strings.statsSpecials}>
          {loadout.map((id, index) => (
            <Tile
              key={`${SLOT_LABELS[index]}-${id}`}
              id={id}
              strings={strings}
              isFresh={isOpened}
              isFocused={tab === 'special' && slot === index}
              onPress={() => focusSlot(index === 0 ? 0 : 1)}
            >
              <kbd>{SLOT_LABELS[index]}</kbd>
            </Tile>
          ))}
        </div>
        <div className="loadout-tiles" role="group" aria-label={strings.skillSlots}>
          {skills.map((id) => (
            <Tile
              key={id}
              id={id}
              strings={strings}
              isFresh={isOpened}
              onPress={() => { setTab('bag'); setSelected(id); }}
              onRemove={id === starting ? undefined : () => setSkills(skills.filter((other) => other !== id))}
            >
              {id === starting && <i title={strings.startingSkill}>★</i>}
            </Tile>
          ))}
          {Array.from({ length: SKILL_BAG_SIZE - skills.length }, (_, index) => <span key={index} className="loadout-tile" data-empty />)}
        </div>
        <span key={refusals} className="loadout-count" data-refused={refusals > 0 || undefined}>{skills.length}/{SKILL_BAG_SIZE}</span>
        <div className="loadout-tools">
          <button type="button" disabled={isFull || spare.length === 0} onClick={() => setSkills([...skills, ...spare])}>{strings.autoFill}</button>
          <button type="button" disabled={skills.length === 1} onClick={() => setSkills([])}>{strings.resetBag}</button>
        </div>
      </div>
      <div className="loadout-body">
        <section>
          <Tabs
            tabs={[{ id: 'bag', label: strings.skillSlots }, { id: 'special', label: strings.statsSpecials }]}
            active={tab}
            label={strings.loadout}
            panelId={PANEL_ID}
            onChange={openTab}
          />
          <ul key={tab} id={PANEL_ID} className="skill-grid" role="tabpanel" aria-label={hint} onPointerLeave={() => setPreview(null)}>
            {list.map((id, index) => {
              const isLocked = !unlocked.includes(id);
              const isEquipped = isSpecial(id) ? loadout.includes(id) : skills.includes(id);
              const isShared = !isSpecial(id) && partnersOf(id, skills).length > 0;
              return (
                <li key={id} style={{ '--i': index } as CSSProperties}>
                  <button
                    type="button"
                    className="skill-card"
                    data-action={isSpecial(id) ? id : undefined}
                    data-skill={isSpecial(id) ? undefined : id}
                    data-locked={isLocked || undefined}
                    data-shown={id === shown || undefined}
                    aria-pressed={isEquipped}
                    onClick={(event) => pressCard(id, event)}
                    // Không dùng `onPointerEnter`: bảng mở ra ngay dưới con trỏ đứng yên cũng làm nó chạy.
                    onPointerMove={(event) => { if (event.pointerType === 'mouse') setPreview(id); }}
                    onFocus={() => setPreview(id)}
                    onBlur={() => setPreview(null)}
                  >
                    <CollectibleIcon id={id} />
                    <span>{nameOfSkill(id, strings)}</span>
                    {id === starting && <i className="skill-badge" data-side="left" title={strings.startingSkill}>★</i>}
                    {isShared && <i className="skill-dot" title={strings.sharedPassive} />}
                    {isLocked ? <LockIcon label={strings.locked} /> : isEquipped && <i className="skill-badge" aria-hidden="true">✓</i>}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="loadout-hint" aria-live="polite">{hint}</p>
        </section>
        <SkillInspector
          id={shown}
          strings={strings}
          isLocked={!unlocked.includes(shown)}
          note={shown === starting ? strings.startingSkill : shownSlot >= 0 ? `${strings.key} ${SLOT_LABELS[shownSlot]} · ${strings.unlocksAt} ${SPECIAL_SLOT_LEVELS[shownSlot]}` : undefined}
          partners={isSpecial(shown) ? [] : partnersOf(shown, skills)}
          action={actionOf(shown)}
        />
      </div>
    </Dialog>
  );
}

/** Các kỹ năng khác trong bộ lên tối thượng nhờ cùng một tu vi, nên lấy một tu vi là đủ cho cả nhóm. */
const partnersOf = (id: SkillId, skills: readonly SkillId[]): SkillId[] =>
  skills.filter((other) => other !== id && SKILLS[other].ultimate.passive === SKILLS[id].ultimate.passive);

interface TileProps {
  id: CollectibleId;
  strings: Strings;
  /** Chỉ đọc lúc ô xuất hiện: ô có sẵn khi mở bảng thì không nảy. */
  isFresh: boolean;
  isFocused?: boolean;
  onPress: () => void;
  onRemove?: () => void;
  children?: ReactNode;
}

/** Một ô trên thanh bộ kỹ năng. */
function Tile({ id, strings, isFresh, isFocused, onPress, onRemove, children }: TileProps) {
  const [isPopping] = useState(isFresh);
  const name = nameOfSkill(id, strings);
  return (
    <span className="loadout-tile" data-action={isSpecial(id) ? id : undefined} data-fresh={isPopping || undefined} data-focused={isFocused || undefined}>
      <button type="button" title={name} aria-label={name} aria-current={isFocused || undefined} onClick={onPress}>
        <CollectibleIcon id={id} />
        {children}
      </button>
      {onRemove && <button type="button" className="loadout-remove" aria-label={`${strings.unequip} ${name}`} onClick={onRemove}>×</button>}
    </span>
  );
}

const LockIcon = ({ label }: { label: string }) => (
  <svg className="skill-badge" viewBox="0 0 24 24" role="img" aria-label={label}>
    <path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z" />
  </svg>
);

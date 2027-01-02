/**
 * @file Bảng chọn bộ kỹ năng trước màn: thanh các ô đang mang ở trên, lưới kỹ năng chia hai tab bên trái, khung chi tiết bên phải.
 * Phần ruột `LoadoutPanel` cũng là tab Bộ kỹ năng của trang Kỹ năng (`SkillsScreen`). Mở từ `StageDialog`, và từ `VillageHUD` khi ra cổng thôn mà bộ còn thiếu. Bộ chưa đủ kỹ năng để vào ải (`shortageOf`) thì hiện lời nhắc kèm số đang có. Số ô theo mốc của ô lưu (`kit.slots`), ô chưa mở hiện ổ khoá kèm cách mở; kỹ năng mới có nhãn, và mở bảng thì gửi `cmd:loadout-seen`. Ải Luyện tập có bộ riêng (`isPractice`), chọn được cả thứ chưa mở. Gửi `cmd:loadout` và `cmd:skills`; `RunFlow` giữ lựa chọn, bỏ thứ còn khoá và lưu khi vào ván.
 * Rê chuột chỉ để xem thử ở `SkillInspector`; bấm chuột là trang bị hoặc gỡ, chạm tay thì chỉ chọn để xem rồi dùng nút trong khung.
 */
import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { Strings } from '../data/locale';
import { PRACTICE_SLOT_LEVELS, SKILL_IDS, SKILLS, SLOTTED_SPECIAL_IDS, SPECIAL_SLOT_LEVELS, type SkillId, type SlottedSpecialId } from '../data/skills';
import { BASE_SKILL_SLOTS, isHidden, SKILL_SLOT_UNLOCKS, type CollectibleId } from '../data/unlocks';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { countNeededSkills } from '../engine/systems/SkillCollection';
import { Dialog } from './Dialog';
import { ElementMark, FiveElementsRow } from './ElementBadge';
import { describeMilestone } from './milestoneText';
import { CollectibleIcon, isSpecial, nameOfSkill, SkillInspector, type InspectorAction } from './SkillInspector';
import { Tabs } from './Tabs';
import { LockIcon } from './TitleAssets';

/** Mở bảng ở đâu: ô E, ô R, hoặc bộ kỹ năng thường. */
export type LoadoutFocus = 0 | 1 | 'bag';

/** Nội dung bảng chọn bộ, không kèm hộp thoại: trang Kỹ năng dùng lại. */
interface LoadoutPanelProps {
  bus: EventBus;
  strings: Strings;
  kit: EngineEvents['loadout:change'];
  /** Đang chọn bộ của ải Luyện tập. */
  isPractice: boolean;
  initialFocus: LoadoutFocus;
  /** Kỹ năng vừa mở mà người chơi chưa xem, để gắn nhãn. */
  fresh?: readonly CollectibleId[];
  /** Chỉ chọn hai chiêu E và R, cho trận Tâm ma không dùng kỹ năng thường. */
  isSpecialOnly?: boolean;
}

interface LoadoutDialogProps extends LoadoutPanelProps {
  onClose: () => void;
}

/** Bộ đang mang còn thiếu kỹ năng để vào ải thì trả số đang có và số cần, đủ rồi thì null. */
export function shortageOf(kit: EngineEvents['loadout:change'], isPractice: boolean): { count: number; need: number } | null {
  const count = (isPractice ? kit.practice : kit).skills.length;
  const need = countNeededSkills(isPractice ? SKILL_IDS : kit.unlocked);
  return count < need ? { count, need } : null;
}

export const fillShortage = (text: string, { count, need }: { count: number; need: number }): string =>
  text.replace('{count}', String(count)).replace('{need}', String(need));

/** Phím in trên hai ô chiêu tự chọn. */
export const SLOT_LABELS = ['E', 'R'] as const;
const PANEL_ID = 'loadout-skills';

export function LoadoutDialog({ onClose, ...props }: LoadoutDialogProps) {
  const { strings } = props;
  return (
    <Dialog title={strings.loadout} closeLabel={strings.close} onClose={onClose} isWide>
      <LoadoutPanel {...props} />
    </Dialog>
  );
}

export function LoadoutPanel({ bus, strings, kit, isPractice, initialFocus, fresh = [], isSpecialOnly = false }: LoadoutPanelProps) {
  const { loadout, skills } = isPractice ? kit.practice : kit;
  const bagSize = isPractice ? SKILL_IDS.length : kit.slots;
  const slotLevels = isPractice ? PRACTICE_SLOT_LEVELS : SPECIAL_SLOT_LEVELS;
  const isUnlocked = (id: CollectibleId): boolean => isPractice || kit.unlocked.includes(id);
  const [tab, setTab] = useState<'bag' | 'special'>(initialFocus === 'bag' && !isSpecialOnly ? 'bag' : 'special');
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
  useEffect(() => {
    if (!isPractice) bus.emit('cmd:loadout-seen', {});
  }, [bus, isPractice]);

  const isFull = skills.length >= bagSize;
  const shortage = shortageOf(kit, isPractice);
  const spare = SKILL_IDS.filter((id) => isUnlocked(id) && !skills.includes(id));
  const setSkills = (next: readonly SkillId[]): void => bus.emit('cmd:skills', { skills: next, isPractice });

  const equipSpecial = (id: SlottedSpecialId): void => {
    const other = loadout[1 - slot];
    // Chiêu đang ở ô kia thì hai ô đổi chỗ, nên không bao giờ trùng nhau.
    const kept = other === id ? loadout[slot] : other;
    bus.emit('cmd:loadout', { loadout: slot === 0 ? [id, kept] : [kept, id], isPractice });
  };

  /** Việc làm được với một kỹ năng lúc này, dùng chung cho thẻ trong lưới và nút ở khung chi tiết. */
  const actionOf = (id: CollectibleId): InspectorAction => {
    if (!isUnlocked(id)) return { label: strings.locked };
    if (isSpecial(id)) {
      const label = (loadout[slot] === id ? strings.equippedAt : strings.equipTo).replace('{key}', SLOT_LABELS[slot]);
      return loadout[slot] === id ? { label } : { label, run: () => equipSpecial(id) };
    }
    if (skills.includes(id)) return skills.length === 1 ? { label: strings.lastSkill } : { label: strings.unequip, run: () => setSkills(skills.filter((other) => other !== id)) };
    return { label: strings.equip, run: () => (isFull ? setRefusals((count) => count + 1) : setSkills([...skills, id])) };
  };

  const openTab = (next: 'bag' | 'special'): void => {
    setTab(next);
    setPreview(null);
    setSelected(next === 'bag' ? skills[0] : loadout[slot]);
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
  const list: readonly CollectibleId[] = (tab === 'bag' ? SKILL_IDS : SLOTTED_SPECIAL_IDS).filter((id) => isPractice || !isHidden(id));
  const hint = tab === 'special' ? strings.loadoutHint.replace('{key}', SLOT_LABELS[slot]) : isPractice ? strings.practiceBag : isFull ? strings.bagFull : strings.bagHint;

  return (
    <>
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
        {!isSpecialOnly && (<>
        <div className="loadout-tiles" role="group" aria-label={strings.skillSlots}>
          {skills.map((id) => (
            <Tile
              key={id}
              id={id}
              strings={strings}
              isFresh={isOpened}
              onPress={() => { setTab('bag'); setSelected(id); }}
              onRemove={skills.length === 1 ? undefined : () => setSkills(skills.filter((other) => other !== id))}
            />
          ))}
          {Array.from({ length: bagSize - skills.length }, (_, index) => <span key={index} className="loadout-tile" data-empty />)}
          {!isPractice && SKILL_SLOT_UNLOCKS.slice(bagSize - BASE_SKILL_SLOTS).map((milestone) => {
            const how = strings.lockedSlot.replace('{how}', describeMilestone(milestone, strings));
            return <span key={milestone} className="loadout-tile" data-empty data-locked role="img" aria-label={how} title={how}><LockIcon label={how} /></span>;
          })}
        </div>
        <span key={refusals} className="loadout-count" data-refused={refusals > 0 || undefined} data-short={shortage ? true : undefined}>{skills.length}/{bagSize}</span>
        <div className="loadout-tools">
          <button type="button" disabled={isFull || spare.length === 0} onClick={() => setSkills([...skills, ...spare])}>{strings.autoFill}</button>
          <button type="button" disabled={skills.length === 1} onClick={() => setSkills([])}>{strings.resetBag}</button>
        </div>
        </>)}
      </div>
      {shortage && <p className="loadout-need" role="status">{fillShortage(strings.needSkills, shortage)}</p>}
      <div className="loadout-body">
        <section>
          {!isSpecialOnly && (
            <Tabs
              tabs={[{ id: 'bag', label: strings.skillSlots }, { id: 'special', label: strings.statsSpecials }]}
              active={tab}
              label={strings.loadout}
              panelId={PANEL_ID}
              onChange={openTab}
            />
          )}
          <ul key={tab} id={PANEL_ID} className="skill-grid" role="tabpanel" aria-label={hint} onPointerLeave={() => setPreview(null)}>
            {list.map((id, index) => {
              const isLocked = !isUnlocked(id);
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
                    <ElementMark source={id} strings={strings} />
                    {fresh.includes(id) && <em className="skill-fresh">{strings.freshSkill}</em>}
                    {isShared && <i className="skill-dot" title={strings.sharedPassive} />}
                    {isLocked ? <LockIcon label={strings.locked} /> : isEquipped && <i className="skill-badge" aria-hidden="true">✓</i>}
                  </button>
                </li>
              );
            })}
          </ul>
          {tab === 'bag' && <FiveElementsRow skills={skills} strings={strings} />}
          <p className="loadout-hint" aria-live="polite">{hint}</p>
        </section>
        <SkillInspector
          id={shown}
          strings={strings}
          isLocked={!isUnlocked(shown)}
          note={shownSlot >= 0 ? `${strings.key} ${SLOT_LABELS[shownSlot]}${!isSpecialOnly && slotLevels[shownSlot] > 1 ? ` · ${strings.unlocksAt} ${slotLevels[shownSlot]}` : ''}` : undefined}
          partners={isSpecial(shown) ? [] : partnersOf(shown, skills)}
          action={actionOf(shown)}
        />
      </div>
    </>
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

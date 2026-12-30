/**
 * @file Bảng Trainer ở góc dưới trái (ở menu thì góc phải), phím F8: công tắc bật bản lưu tạm và các món trong trainerItems.ts. Chỉ hiện ở menu và ở thôn, còn nhãn TRAINER hiện suốt lúc đang bật.
 * `App` chỉ nạp file này khi chạy trên máy. Ô chọn dị tượng cho ván sau không nằm trong ô lưu nên gửi riêng `cmd:anomaly-force`.
 * Gửi `cmd:trainer-set`, `cmd:trainer-apply`, nghe `trainer:change` và `save:change`; mọi việc do `Trainer` trong engine làm.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ANOMALY_IDS, type AnomalyId } from '../data/anomalies';
import { LOCALES } from '../data/locale';
import { keepGameFocus } from '../components/GameHUD';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { TRAINER_GROUPS, TRAINER_ITEMS, type TrainerGroup } from './trainerItems';
import './trainer-panel.css';

/** Dấu "đang bật" của riêng tab này, để biết trang vừa tải lại giữa chừng. Không nằm trong bản lưu. */
const MARK = 'trainer-on';

/** Hộp thoại đang mở trên cùng. Nó khoá mọi thứ bên ngoài, nên bảng phải nằm bên trong nó mới bấm được. */
const topDialog = (): Element | null => [...document.querySelectorAll('dialog[open]')].at(-1) ?? null;

interface TrainerPanelProps {
  bus: EventBus;
  /** Đang ở menu, nơi góc trái đã có các nút của game. */
  isInMenu: boolean;
  /** Đang ở nơi được bật tắt: menu hoặc thôn, và không có phim. */
  isAvailable: boolean;
}

export function TrainerPanel({ bus, isInMenu, isAvailable }: TrainerPanelProps) {
  const [isOn, setIsOn] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  /** Trainer mất vì trang tải lại, không phải do người dùng tắt. */
  const [isLost, setIsLost] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [group, setGroup] = useState<TrainerGroup>('realm');
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [isTalking, setIsTalking] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [host, setHost] = useState<Element | null>(null);
  const [anomaly, setAnomaly] = useState<AnomalyId | 'none' | ''>('');

  // Tắt Trainer thì engine bỏ lựa chọn này, nên ô chọn cũng về ngẫu nhiên.
  useEffect(() => {
    if (!isOn) setAnomaly('');
  }, [isOn]);

  useEffect(() => {
    const subscriptions = [
      bus.on('trainer:change', (event) => {
        setIsOn(event.isOn);
        setIsAsking(event.isAsking);
        if (event.isOn) {
          sessionStorage.setItem(MARK, '1');
          setIsLost(false);
          return;
        }
        if (event.isFresh && sessionStorage.getItem(MARK)) setIsLost(true);
        sessionStorage.removeItem(MARK);
      }, { replay: true }),
      bus.on('save:change', setSave, { replay: true }),
      bus.on('dialogue:change', (dialogue) => setIsTalking(dialogue !== null), { replay: true }),
      bus.on('load:change', (load) => setIsLoading(load !== null), { replay: true }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  const isUsable = isAvailable && !isTalking && !isLoading;
  useEffect(() => {
    if (!isUsable) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'F8' || event.repeat) return;
      event.preventDefault();
      setIsOpen((current) => !current);
    };
    // Nghe trước hộp thoại, vì nó không cho phím nào đi tiếp.
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [isUsable]);

  useEffect(() => {
    if (!isUsable) {
      setHost(null);
      return;
    }
    const update = (): void => setHost(topDialog());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    return () => observer.disconnect();
  }, [isUsable]);

  if (!isUsable) return isOn ? <p className="trainer-label">TRAINER</p> : null;

  const slot = save?.slots[save.slot] ?? null;
  const panel = (
    <section
      className="trainer" aria-label="Trainer" data-on={isOn || undefined} data-right={(isInMenu && !host) || undefined}
      // Phím bấm trong bảng không được điều khiển nhân vật hay đóng hộp thoại.
      onKeyDown={(event) => event.stopPropagation()}
    >
      {isLost && (
        <p className="trainer-lost" role="status">
          Trainer đã tắt, đang dùng bản lưu thật.
          <button type="button" onMouseDown={keepGameFocus} onClick={() => setIsLost(false)}>Đã hiểu</button>
        </p>
      )}
      {isOpen && (
        <div className="trainer-body">
          <header className="trainer-head">
            <strong>Trainer</strong>
            <button type="button" className="trainer-switch" role="switch" aria-checked={isOn} onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:trainer-set', { isOn: !isOn })}>
              {isOn ? 'Đang bật' : 'Đang tắt'}
            </button>
          </header>
          <p>{isOn ? 'Đang dùng bản lưu tạm. Tắt hoặc tải lại là về bản thật.' : 'Bật để thử trên bản lưu tạm, bản lưu thật giữ nguyên.'}</p>
          {isAsking && (
            <div className="trainer-ask" role="alert">
              <p>Bản tạm có tiến trình mới: ải đã chơi, mốc hoặc cốt truyện. Tắt là mất hết.</p>
              <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:trainer-set', { isOn: false, isConfirmed: true })}>Tắt và bỏ</button>
              <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:trainer-set', { isOn: true })}>Dùng tiếp</button>
            </div>
          )}
          <nav className="trainer-tabs">
            {TRAINER_GROUPS.map(([id, label]) => (
              <button key={id} type="button" data-tab={id} aria-pressed={group === id} onMouseDown={keepGameFocus} onClick={() => setGroup(id)}>{label}</button>
            ))}
          </nav>
          <div className="trainer-list">
            {TRAINER_ITEMS.map(({ id, group: page, label, describe, buttons, pick }) => (
              <fieldset key={id} disabled={!isOn} data-item={id} hidden={page !== group}>
                <legend><span>{label}</span><b>{describe(slot)}</b></legend>
                {buttons.map((button) => (
                  <button key={button.label} type="button" aria-pressed={button.isActive?.(slot)} onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:trainer-apply', { deal: button.deal })}>{button.label}</button>
                ))}
                {pick && (
                  <select
                    aria-label={pick.label} value={pick.indexOf(slot)}
                    onChange={(event) => bus.emit('cmd:trainer-apply', { deal: pick.dealFor(Number(event.currentTarget.value)) })}
                  >
                    {pick.options.map((option, index) => <option key={option} value={index}>{option}</option>)}
                  </select>
                )}
              </fieldset>
            ))}
            <fieldset disabled={!isOn} data-item="anomaly" hidden={group !== 'progress'}>
              <legend><span>Dị tượng ván sau</span></legend>
              <select
                aria-label="Dị tượng ván sau" value={anomaly}
                onChange={(event) => {
                  const value = event.currentTarget.value as AnomalyId | 'none' | '';
                  setAnomaly(value);
                  bus.emit('cmd:anomaly-force', { id: value || null });
                }}
              >
                <option value="">Ngẫu nhiên</option>
                <option value="none">Không có</option>
                {ANOMALY_IDS.map((id) => <option key={id} value={id}>{LOCALES.vi.anomalies[id].name}</option>)}
              </select>
            </fieldset>
          </div>
        </div>
      )}
      <button type="button" className="trainer-toggle" aria-expanded={isOpen} onMouseDown={keepGameFocus} onClick={() => setIsOpen(!isOpen)}>
        {isOn ? 'TRAINER' : 'Trainer'} (F8)
      </button>
    </section>
  );
  return host ? createPortal(panel, host) : panel;
}

/**
 * @file Trainer thẻ Cơ Duyên, Thẻ Nghịch Thiên và dị tượng: bảng ở góc dưới phải trong trận, mở bằng F8, tích để lấy thẻ, bỏ tích để trả, kèm mức quái bù.
 * `App` chỉ nạp file này khi chạy trên máy. Gửi `cmd:trainer-boon`, `cmd:trainer-pact` và `cmd:anomaly-set`, nghe `progress:change` và `anomaly:change`; `RunFlow.setBoon` làm việc và
 * đánh dấu ván không tính kỷ lục. Ở menu và thôn, F8 là của `TrainerPanel`.
 */
import { useEffect, useState } from 'react';
import { ANOMALY_IDS, type AnomalyId } from '../data/anomalies';
import { formatPressure } from '../components/BoonBadge';
import { keepGameFocus } from '../components/GameHUD';
import { BOON_BANS, BOON_IDS, BOONS, type BoonId, type BoonTier } from '../data/boons';
import type { Strings } from '../data/locale';
import { PACT_IDS, PACT_LIMIT, type PactId } from '../data/upgrades';
import type { EventBus } from '../engine/core/EventBus';
import './trainer-panel.css';

const TIERS: readonly BoonTier[] = ['common', 'rare', 'immortal'];

export function TrainerBoons({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [isOpen, setIsOpen] = useState(false);
  const [owned, setOwned] = useState<{ taken: readonly BoonId[]; points: number }>({ taken: [], points: 0 });

  const [pacts, setPacts] = useState<readonly PactId[]>([]);
  const [anomaly, setAnomaly] = useState<AnomalyId | null>(null);

  useEffect(() => bus.on('anomaly:change', ({ id }) => setAnomaly(id), { replay: true }), [bus]);

  useEffect(() => bus.on('progress:change', (progress) => {
    setOwned({ taken: progress.boons, points: progress.boonPoints });
    setPacts(progress.pacts);
  }, { replay: true }), [bus]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'F8' || event.repeat) return;
      event.preventDefault();
      setIsOpen((current) => !current);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { taken, points } = owned;
  const isBanned = (id: BoonId): boolean => BOON_BANS.some(([a, b]) => (a === id && taken.includes(b)) || (b === id && taken.includes(a)));

  return (
    <section className="trainer trainer-boons" data-right aria-label="Trainer Cơ Duyên" onKeyDown={(event) => event.stopPropagation()}>
      {isOpen && (
        <div className="trainer-body">
          <p>{taken.length} thẻ, {points} điểm. {points > 0 ? `${formatPressure(points, strings)}.` : 'Quái chưa mạnh thêm.'} Ván đã dùng thì không tính kỷ lục.</p>
          <div className="trainer-all">
            <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:trainer-boon-all', { isOn: true })}>Chọn tất cả</button>
            <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:trainer-boon-all', { isOn: false })}>Bỏ tất cả</button>
          </div>
          <p>Chọn tất cả lấy phẩm cao trước và bỏ qua thẻ bị cấm đi cùng.</p>
          <fieldset>
            <legend><b>Dị tượng</b></legend>
            {[null, ...ANOMALY_IDS].map((id) => (
              <label key={id ?? 'none'} title={id ? strings.anomalies[id].rule : undefined}>
                <input type="radio" name="trainer-anomaly" data-anomaly={id ?? 'none'} checked={anomaly === id} onMouseDown={keepGameFocus} onChange={() => bus.emit('cmd:anomaly-set', { id })} />
                {id ? strings.anomalies[id].name : 'Không có'}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend><b>{strings.pact} {pacts.length}/{PACT_LIMIT}</b></legend>
            {PACT_IDS.map((id) => (
              <label key={id} title={strings.upgrades[id].text}>
                <input
                  type="checkbox" data-pact={id} checked={pacts.includes(id)} disabled={!pacts.includes(id) && pacts.length >= PACT_LIMIT}
                  onMouseDown={keepGameFocus} onChange={(event) => bus.emit('cmd:trainer-pact', { id, isOn: event.currentTarget.checked })}
                />
                {strings.upgrades[id].name}
              </label>
            ))}
          </fieldset>
          {TIERS.map((tier) => (
            <fieldset key={tier}>
              <legend><b>{strings.boonTiers[tier]}</b></legend>
              {BOON_IDS.filter((id) => BOONS[id].tier === tier).map((id) => (
                <label key={id} title={strings.boons[id].text}>
                  <input
                    type="checkbox" data-boon={id} checked={taken.includes(id)} disabled={!taken.includes(id) && isBanned(id)}
                    onMouseDown={keepGameFocus} onChange={(event) => bus.emit('cmd:trainer-boon', { id, isOn: event.currentTarget.checked })}
                  />
                  {strings.boons[id].name}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      )}
      <button type="button" className="trainer-toggle" aria-expanded={isOpen} onMouseDown={keepGameFocus} onClick={() => setIsOpen(!isOpen)}>
        Trainer thẻ (F8)
      </button>
    </section>
  );
}

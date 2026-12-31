/**
 * @file Phần HUD của boss: chữ cảnh báo giáng lâm, thanh máu, vạch đánh dấu từng giai đoạn, đồng hồ phải trụ trước boss không hạ được, chữ báo nổi giận, hệ của boss, hiệu ứng boss đang dính (`BossAfflictions`) và nhãn miễn nhiễm.
 * Nghe `boss:warning`, `boss:change`, `boss:immune` và `telemetry` từ engine. Kiểu dáng nằm ở nhóm `.boss-*` trong global.css.
 */
import { useEffect, useRef, useState } from 'react';
import { isImmuneTo, isUsedByPlayer } from '../data/elements';
import type { BossId } from '../data/enemies';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { BossAfflictions } from './BossAfflictions';
import { FoeElements } from './ElementBadge';

interface BossHUDProps {
  bus: EventBus;
  strings: Strings;
}

/** Chữ báo boss sang giai đoạn mới hiện chừng này mili giây. Tên tuyệt kỹ tắt ngay khi hết tiếng gầm, để không che các đòn đang ra. */
const PHASE_NOTICE = { enraged: 1800, ultimate: 1200 };

/** Chữ báo boss giáng lâm hoặc nổi giận, và thanh máu của boss ở giữa mép trên. */
export function BossHUD({ bus, strings }: BossHUDProps) {
  const [warning, setWarning] = useState<BossId | null>(null);
  const [boss, setBoss] = useState<EngineEvents['boss:change']>(null);
  const [isNoticeShown, setIsNoticeShown] = useState(false);
  /** Số lần đòn bị miễn nhiễm, để nhãn bật sáng lại mỗi lần. */
  const [blocks, setBlocks] = useState(0);
  const phase = boss?.phase ?? 0;
  const notice = boss?.isUltimate ? 'ultimate' : 'enraged';
  const bar = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const subscriptions = [
      bus.on('boss:warning', ({ id }) => setWarning(id)),
      bus.on('boss:change', (event) => {
        setBoss(event);
        setWarning(null);
        if (!event) setBlocks(0);
      }, { replay: true }),
      bus.on('boss:immune', () => setBlocks((count) => count + 1)),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  useEffect(() => {
    setIsNoticeShown(phase > 0);
    if (phase === 0) return;
    const timer = setTimeout(() => setIsNoticeShown(false), PHASE_NOTICE[notice]);
    return () => clearTimeout(timer);
  }, [phase, notice]);

  // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
  useEffect(() => {
    if (!boss) return;
    return bus.on('telemetry', ({ bossHp, bossTimeLeft }) => {
      if (clock.current && bossTimeLeft !== null) {
        const seconds = Math.ceil(bossTimeLeft);
        clock.current.textContent = strings.bossSurvive.replace('{time}', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
      }
      if (bar.current) bar.current.style.transform = `scaleX(${(bossHp / boss.maxHp).toFixed(4)})`;
      if (text.current) text.current.textContent = `${Math.ceil(bossHp)} / ${Math.ceil(boss.maxHp)}`;
    });
  }, [bus, boss, strings]);

  return (
    <>
      <div role="alert">
        {warning && <p className="boss-warning">{strings.bosses[warning].warning}</p>}
        {boss && isNoticeShown && <p className="boss-warning">{strings.bosses[boss.id][notice]}</p>}
      </div>
      {boss && (
        <section className="boss-bar" data-enraged={phase > 0} aria-label={strings.bosses[boss.id].name}>
          <h2>{strings.bosses[boss.id].name}</h2>
          {boss.isUnbeatable && <p ref={clock} className="boss-clock" />}
          <div className="boss-meter">
            <div ref={bar} className="boss-fill" />
            {boss.phaseMarks.slice(phase).map((mark) => <i key={mark} className="boss-mark" style={{ left: `${mark * 100}%` }} />)}
            <span ref={text} className="xp-text" />
          </div>
          <div className="boss-status">
            <FoeElements elements={boss.elements} strings={strings} />
            <BossAfflictions bus={bus} strings={strings} />
          </div>
          {boss.elements.filter((element) => isUsedByPlayer(element) && isImmuneTo(element, { rank: 'boss', elements: boss.elements })).map((element) => (
            <p key={`${element}-${blocks}`} className="boss-immunity" data-hit={blocks > 0}>{strings.immunities[element]}</p>
          ))}
        </section>
      )}
    </>
  );
}

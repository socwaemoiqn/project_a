/**
 * @file Thanh tiến trình của màn ở giữa mép trên: đợt, số yêu ma, đồng hồ, số đã diệt, Linh Thạch kiếm được và mốc boss giáng lâm.
 * Chỉ hiện trên máy có chuột; cảm ứng dùng `ProgressHUD`. Số liệu lấy từ `horde:change` và `telemetry`, thời lượng từ src/data/stages.ts.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import { STAGES, type StageId } from '../data/stages';
import type { EventBus } from '../engine/core/EventBus';
import { formatTime } from './formatTime';
import { StoneIcon } from './TitleAssets';
import { TribulationBadge } from './TribulationBadge';

interface StageBarProps {
  bus: EventBus;
  strings: Strings;
  stage: StageId;
}

/**
 * Thanh tiến trình của màn ở giữa mép trên: số yêu ma, đồng hồ, số đã diệt, và đường đi từ đợt hiện tại tới lúc boss giáng
 * lâm. Màn hình cảm ứng ẩn thanh này bằng CSS và dùng `GameHUD` cùng `ProgressHUD`.
 */
export function StageBar({ bus, strings, stage }: StageBarProps) {
  const [wave, setWave] = useState(0);
  const [tribulation, setTribulation] = useState(0);
  const enemyText = useRef<HTMLElement>(null);
  const killText = useRef<HTMLElement>(null);
  const stoneText = useRef<HTMLElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const seconds = STAGES[stage].durationMinutes * 60;

  useEffect(() => {
    const subscriptions = [
      bus.on('horde:change', (event) => setWave(event.wave), { replay: true }),
      bus.on('progress:change', ({ pacts }) => setTribulation(pacts.length), { replay: true }),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ enemies, kills, stones, stageTime }) => {
        if (enemyText.current) enemyText.current.textContent = String(enemies);
        if (killText.current) killText.current.textContent = String(kills);
        if (stoneText.current) stoneText.current.textContent = String(stones);
        if (clock.current) clock.current.textContent = formatTime(stageTime);
        if (track.current) {
          const progress = Math.min(1, stageTime / seconds);
          track.current.style.setProperty('--progress', progress.toFixed(4));
          track.current.dataset.boss = String(progress >= 1);
        }
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, seconds]);

  return (
    <section className="stage-bar" aria-label={strings.stageProgress}>
      <TribulationBadge rank={tribulation} strings={strings} />
      {!STAGES[stage].isPractice && <p className="stage-stones" title={strings.stones}><StoneIcon /><span className="visually-hidden">{strings.stones}</span><b ref={stoneText}>0</b></p>}
      <p className="stage-stat"><span>{strings.enemies}</span> <b ref={enemyText}>0</b></p>
      <p className="stage-clock" role="timer" aria-label={strings.time}><span ref={clock}>0:00</span></p>
      <p className="stage-stat"><span>{strings.kills}</span> <b ref={killText}>0</b></p>
      <div ref={track} className="stage-track">
        <span className="stage-wave">{strings.wave} <b>{wave || '-'}</b></span>
        <div className="stage-line">
          <div className="stage-fill" />
          <span className="stage-head" />
        </div>
        <span className="stage-boss" title={strings.bosses[STAGES[stage].boss].name}>
          {/* Mặt nạ quỷ hai sừng. */}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fillRule="evenodd" d="M3 2c0 4 2 6 4 7-1 2-1 4 0 6l2 2v4h6v-4l2-2c1-2 1-4 0-6 2-1 4-3 4-7-2 3-5 4-9 4S5 5 3 2zM8 11l3 2v2H9zM16 11l-3 2v2h2zM11 17h2v2h-2z" />
          </svg>
        </span>
      </div>
    </section>
  );
}

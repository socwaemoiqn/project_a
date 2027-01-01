/**
 * @file Thanh tiến trình của màn ở giữa mép trên: đợt, số yêu ma, đồng hồ, số đã diệt, Linh Thạch kiếm được, mức quái bù vì thẻ Cơ Duyên, huy hiệu dị tượng và mốc boss giáng lâm (trận ngắn thì mốc tinh anh cuối). Bậc Khó và Hiểm có thêm nhãn bậc.
 * Chỉ hiện trên máy có chuột; cảm ứng dùng `ProgressHUD`. Số liệu lấy từ `horde:change` và `telemetry`, thời lượng từ src/data/stages.ts.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import { STAGES, type StageId } from '../data/stages';
import { minutesOf, type StageTier } from '../data/tiers';
import type { EventBus } from '../engine/core/EventBus';
import { AnomalyBadge } from './AnomalyBadge';
import { BoonBadge } from './BoonBadge';
import { formatTime } from './formatTime';
import { BossIcon, ChampionIcon, StoneIcon } from './TitleAssets';
import { TribulationBadge } from './TribulationBadge';
import { WantedBar } from './WantedBar';

interface StageBarProps {
  bus: EventBus;
  strings: Strings;
  stage: StageId;
  tier: StageTier;
}

/**
 * Thanh tiến trình của màn ở giữa mép trên: số yêu ma, đồng hồ, số đã diệt, và đường đi từ đợt hiện tại tới lúc boss giáng
 * lâm. Màn hình cảm ứng ẩn thanh này bằng CSS và dùng `GameHUD` cùng `ProgressHUD`.
 */
export function StageBar({ bus, strings, stage, tier }: StageBarProps) {
  const [wave, setWave] = useState(0);
  const [tribulation, setTribulation] = useState(0);
  const [boonPoints, setBoonPoints] = useState(0);
  const enemyText = useRef<HTMLElement>(null);
  const killText = useRef<HTMLElement>(null);
  const stoneText = useRef<HTMLElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const { boss, finale, isPractice } = STAGES[stage];
  const seconds = minutesOf(STAGES[stage], tier) * 60;

  useEffect(() => {
    const subscriptions = [
      bus.on('horde:change', (event) => setWave(event.wave), { replay: true }),
      bus.on('progress:change', ({ pacts, boonPoints: points }) => { setTribulation(pacts.length); setBoonPoints(points); }, { replay: true }),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ enemies, kills, stones, stageTime }) => {
        if (enemyText.current) enemyText.current.textContent = String(enemies);
        if (killText.current) killText.current.textContent = String(kills);
        if (stoneText.current) stoneText.current.textContent = formatNumber(stones, strings);
        if (clock.current) clock.current.textContent = formatTime(stageTime);
        if (track.current) {
          const progress = Math.min(1, stageTime / seconds);
          track.current.style.setProperty('--progress', progress.toFixed(4));
          track.current.dataset.boss = String(progress >= 1);
        }
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, seconds, strings]);

  return (
    <section className="stage-bar" aria-label={strings.stageProgress}>
      <AnomalyBadge bus={bus} strings={strings} />
      <TribulationBadge rank={tribulation} strings={strings} />
      <BoonBadge points={boonPoints} strings={strings} />
      {!isPractice && <p className="stage-stones" title={strings.stones}><StoneIcon /><span className="visually-hidden">{strings.stones}</span><b ref={stoneText}>0</b></p>}
      <p className="stage-stat"><span>{strings.enemies}</span> <b ref={enemyText}>0</b></p>
      <p className="stage-clock" role="timer" aria-label={strings.time}><span ref={clock}>0:00</span></p>
      <p className="stage-stat"><span>{strings.kills}</span> <b ref={killText}>0</b></p>
      <div ref={track} className="stage-track">
        {tier !== 'normal' && <span className="tier-badge" data-tier={tier}>{strings.tiers.badge.replace('{tier}', strings.tiers.names[tier])}</span>}
        <span className="stage-wave">{strings.wave} <b>{wave || '-'}</b></span>
        <div className="stage-line">
          <div className="stage-fill" />
          <span className="stage-head" />
        </div>
        <span className="stage-boss" title={boss ? strings.bosses[boss].name : strings.champions[finale]}>
          {boss ? <BossIcon /> : <ChampionIcon />}
        </span>
      </div>
      <WantedBar bus={bus} strings={strings} />
    </section>
  );
}

/**
 * @file Thanh Truy nã dưới thanh tiến trình của màn: đầy dần, báo toán truy sát sắp tới hoặc đã rút, và ghi phần thưởng khi hạ được thủ lĩnh.
 * Nghe `wanted:change` và `wanted:reward`; luật ở `WantedSystem`. Kiểu dáng: `.wanted-bar` trong global.css.
 */
import { useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { iconUrl } from '../data/icons';
import { formatNumber } from './formatNumber';

export function WantedBar({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [wanted, setWanted] = useState<EngineEvents['wanted:change']>(null);
  const [reward, setReward] = useState<EngineEvents['wanted:reward'] | null>(null);

  useEffect(() => {
    const subscriptions = [
      bus.on('wanted:change', (next) => {
        setWanted(next);
        if (next?.state !== 'caught') setReward(null);
      }, { replay: true }),
      bus.on('wanted:reward', setReward),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  if (!wanted) return null;
  const { state, percent, left } = wanted;
  const text = strings.wanted;
  return (
    <div className="wanted-bar" data-state={state} role="status">
      <b className="wanted-seal"><img src={iconUrl('wanted_seal')} alt="" draggable={false} />{text.label}</b>
      {state === 'charging' && <span className="wanted-line" role="meter" aria-label={text.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{ transform: `scaleX(${percent / 100})` }} /></span>}
      {state === 'warned' && <span>{text.warned}</span>}
      {state === 'hunting' && <span>{text.hunting.replace('{left}', String(left))}</span>}
      {state === 'fled' && <span>{text.fled}</span>}
      {state === 'caught' && reward && (
        <span>
          {text.caught.replace('{stones}', formatNumber(reward.stones, strings)).replace('{count}', String(reward.crystals)).replace('{level}', String(reward.level)).replace('{herbs}', String(reward.materials))}
          {reward.hasRecipe && ` ${text.recipe}`}
        </span>
      )}
    </div>
  );
}

/**
 * @file Ba nút chọn bậc độ khó Thường / Khó / Hiểm trong khung thông tin của bảng Chọn Ải, kèm dòng tóm tắt bậc đang chọn và điều kiện mở bậc còn khoá.
 * `StageDialog` giữ bậc đang chọn và gửi kèm `cmd:start`. Số liệu và luật mở ở src/data/tiers.ts, chữ ở `tiers` trong locale.ts.
 */
import type { Strings } from '../data/locale';
import { STAGES, type StageId } from '../data/stages';
import { maxLevelOf, STAGE_TIERS, TIERS, type StageTier } from '../data/tiers';
import { LockIcon } from './TitleAssets';

/** Dòng tóm tắt hệ số của một bậc ở một ải. */
function describeTier(tier: StageTier, stage: StageId, strings: Strings): string {
  const { hp, speed, stones, champions, xp } = TIERS[tier];
  const levels = maxLevelOf(STAGES[stage], tier) - STAGES[stage].maxLevel;
  const number = (value: number): string => String(value).replace('.', strings.tiers.decimal);
  if (tier === 'normal') return strings.tiers.normalEffects;
  return strings.tiers.effects.replace('{power}', number(hp)).replace('{speed}', String(Math.round((speed - 1) * 100))).replace('{stones}', number(stones)).replace('{champions}', String(champions))
    .replace('{xp}', String(Math.round((xp - 1) * 100))).replace('{levels}', String(levels));
}

export function TierPicker({ stage, strings, tier, isOpen, onPick }: { stage: StageId; strings: Strings; tier: StageTier; isOpen: (tier: StageTier) => boolean; onPick: (tier: StageTier) => void }) {
  // Chỉ nói điều kiện của bậc khoá thấp nhất, vì bậc trên nó chưa tới lượt.
  const locked = STAGE_TIERS.find((id) => !isOpen(id));
  return (
    <div className="tier-picker">
      <div role="group" aria-label={strings.tiers.label}>
        {STAGE_TIERS.map((id) => {
          const open = isOpen(id);
          return (
            <button
              key={id} type="button" data-tier={id} aria-pressed={tier === id} aria-disabled={!open}
              title={open ? describeTier(id, stage, strings) : strings.tiers.locked[id]} onClick={open ? () => onPick(id) : undefined}
            >
              {!open && <LockIcon label={strings.tiers.locked[id]} />}
              {strings.tiers.names[id]}
            </button>
          );
        })}
      </div>
      <p>{describeTier(tier, stage, strings)}</p>
      {locked && <p className="tier-lock">{strings.tiers.names[locked]}: {strings.tiers.locked[locked]}</p>}
    </div>
  );
}

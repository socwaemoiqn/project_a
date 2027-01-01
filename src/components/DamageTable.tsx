/**
 * @file Bảng sát thương theo nguồn trong màn hình tổng kết cuối ván. Sau mỗi dòng có thanh nền dài bằng tỉ lệ của nguồn đó; nguồn dưới 1% ghi "<1%".
 * Số liệu do `DamageLedger` của engine gom; tên nguồn lấy từ locale.ts.
 */
import type { PresetId } from '../data/characterConfig';
import type { Lang, Strings } from '../data/locale';
import { qTitle } from '../data/skinSkills';
import { BOON_IDS, type BoonId } from '../data/boons';
import { SKILLS, type CardSource, type DamageSource, type SkillId } from '../data/skills';
import type { DamageEntry } from '../engine/systems/DamageLedger';

interface DamageTableProps {
  strings: Strings;
  lang: Lang;
  damage: readonly DamageEntry[];
  /** Skin của ván, để dòng chiêu Q mang đúng tên. */
  preset: PresetId;
}

function nameOf(source: DamageSource, strings: Strings, preset: PresetId): string {
  if (source === 'slam') return strings[qTitle(preset, false)];
  if ((BOON_IDS as readonly string[]).includes(source)) return strings.boons[source as BoonId].name;
  return source in SKILLS ? strings.upgrades[source as SkillId].name : strings[source as Exclude<DamageSource, SkillId | CardSource>];
}

/** Sát thương của ván theo nguồn, nằm trong bảng tổng kết. */
export function DamageTable({ strings, lang, damage, preset }: DamageTableProps) {
  const total = damage.reduce((sum, { amount }) => sum + amount, 0);
  if (total === 0) return null;
  const format = (value: number): string => Math.round(value).toLocaleString(lang);
  return (
    <table className="damage-table">
      <thead>
        <tr>
          <th scope="col">{strings.damageTitle}</th>
          <th scope="col">{strings.damageTotal}</th>
          <th scope="col">{strings.damageShare}</th>
          <th scope="col">{strings.damagePerSecond}</th>
        </tr>
      </thead>
      <tbody>
        {damage.map(({ source, amount, perSecond }) => {
          const percent = (amount / total) * 100;
          // Có gây sát thương mà làm tròn ra 0 thì ghi "<1%", để không bị hiểu là vô dụng.
          const share = amount > 0 && Math.round(percent) === 0 ? '<1%' : `${Math.round(percent)}%`;
          return (
            // Thanh nền vẽ bằng CSS, ở đây chỉ đặt độ dài.
            <tr key={source} data-source={source} style={{ backgroundSize: `${percent}% 84%` }}>
              <th scope="row">{nameOf(source, strings, preset)}</th>
              <td>{format(amount)}</td>
              <td>{share}</td>
              <td>{format(perSecond)}</td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">{strings.damageTotal}</th>
          <td>{format(total)}</td>
          <td />
          <td />
        </tr>
      </tfoot>
    </table>
  );
}

/**
 * @file Bảng sát thương theo nguồn trong màn hình tổng kết cuối ván. Sau mỗi dòng có thanh nền dài bằng tỉ lệ của nguồn đó.
 * Số liệu do `DamageLedger` của engine gom; tên nguồn lấy từ locale.ts.
 */
import type { Lang, Strings } from '../data/locale';
import { BOON_IDS, type BoonId } from '../data/boons';
import { SKILLS, type CardSource, type DamageSource, type SkillId } from '../data/skills';
import type { DamageEntry } from '../engine/systems/DamageLedger';

interface DamageTableProps {
  strings: Strings;
  lang: Lang;
  damage: readonly DamageEntry[];
}

function nameOf(source: DamageSource, strings: Strings): string {
  if ((BOON_IDS as readonly string[]).includes(source)) return strings.boons[source as BoonId].name;
  return source in SKILLS ? strings.upgrades[source as SkillId].name : strings[source as Exclude<DamageSource, SkillId | CardSource>];
}

/** Sát thương của ván theo nguồn, nằm trong bảng tổng kết. */
export function DamageTable({ strings, lang, damage }: DamageTableProps) {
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
          const share = `${Math.round((amount / total) * 100)}%`;
          return (
            // Thanh nền vẽ bằng CSS, ở đây chỉ đặt độ dài.
            <tr key={source} data-source={source} style={{ backgroundSize: `${share} 84%` }}>
              <th scope="row">{nameOf(source, strings)}</th>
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

/**
 * @file Kiểm tra trần trang bị: mỗi ô đủ chỉ số để bốc, giá trị một điểm không làm cả bộ vượt xa trần của chỉ số, và báo chỉ số chưa được lực chiến tính.
 * Chạy `npm run check:gear`. Số liệu ở src/data/gear.ts.
 */
import { combatPower } from '../src/data/power.ts';
import { STAT_BASE, STAT_IDS } from '../src/data/stats.ts';
import { GEAR_CAPS, GEAR_GRADES, GEAR_POINT, GEAR_SLOTS, LINE_POINTS, SET_BONUS, SLOT_STATS } from '../src/data/gear.ts';

const errors = [];
const slotsWith = {};
/** Một món cần một dòng cố định và một dòng random cho mỗi phẩm. */
const most = GEAR_GRADES.length + 1;
for (const slot of GEAR_SLOTS) {
  const stats = SLOT_STATS[slot];
  if (new Set(stats).size !== stats.length) errors.push(`${slot}: chỉ số bị lặp`);
  if (stats.length < most) errors.push(`${slot}: chỉ có ${stats.length} chỉ số, phẩm cao nhất cần ${most}`);
  for (const stat of stats) slotsWith[stat] = (slotsWith[stat] ?? 0) + 1;
}
const totals = {};
const top = LINE_POINTS.heaven[1];
for (const [stat, slots] of Object.entries(slotsWith)) {
  if (!(GEAR_POINT[stat] > 0)) errors.push(`${stat}: chưa có giá trị một điểm (GEAR_POINT)`);
  totals[stat] = Math.min(GEAR_CAPS[stat], slots * top * GEAR_POINT[stat]);
  // Phần trên trần bị cắt; dư nhiều quá thì nhiều dòng bốc ra thành vô ích.
  if (slots * top * GEAR_POINT[stat] > GEAR_CAPS[stat] * 1.15) errors.push(`${stat}: cả bộ bốc cao nhất vượt trần quá 15%`);
}
GEAR_GRADES.forEach((grade, i) => {
  const [min, max] = LINE_POINTS[grade];
  if (min > max || (i > 0 && min < LINE_POINTS[GEAR_GRADES[i - 1]][1])) errors.push(`${grade}: khoảng điểm sai thứ tự`);
});
for (const [stat, slots] of Object.entries(slotsWith)) {
  if (slots * top * GEAR_POINT[stat] < GEAR_CAPS[stat] * 0.9) errors.push(`${stat}: đủ bộ Thiên bốc tốt nhất vẫn không tới gần trần`);
}

// Chỉ số mới mà chưa có trọng số trong lực chiến thì tăng nó không làm con số đổi.
for (const stat of STAT_IDS) {
  const raised = { ...STAT_BASE, [stat]: STAT_BASE[stat] + (stat === 'cooldown' ? -0.5 : 0.5) };
  if (stat === 'critChance') raised.critDamage = 2;
  if (stat === 'critDamage') raised.critChance = 0.5;
  const base = stat === 'critChance' ? { ...STAT_BASE, critDamage: 2 } : stat === 'critDamage' ? { ...STAT_BASE, critChance: 0.5 } : STAT_BASE;
  if (combatPower(raised) === combatPower(base)) errors.push(`${stat}: chưa có trọng số lực chiến (src/data/power.ts)`);
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Trần trang bị đạt:', Object.entries(totals).map(([stat, total]) => `${stat} ${Math.round(total * 100)}%`).join(', '));

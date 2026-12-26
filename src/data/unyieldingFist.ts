/**
 * @file Số liệu của Bất Khuất Quyền, chiêu Q dùng chung cho mọi skin: máu càng thấp đòn càng mạnh, có trần.
 * Sát thương gốc, bán kính và hồi chiêu nằm ở `weapon.slam` trong characterConfig.ts. `PlayerActions` nhân sát thương,
 * `BattleBar` hiện phần cộng thêm trên ô chiêu, `specialInfo` điền số vào lời mô tả.
 */

export const UNYIELDING_FIST = {
  /** Trần của phần sát thương cộng thêm: 0.8 là thêm 80%. Thẻ đổi máu lấy sức mạnh cũng không vượt được mức này. */
  maxBonus: 0.8,
  /** Máu còn từ tỉ lệ này trở xuống thì được cộng hết. Từ đầy máu tới đây tăng đều. */
  fullAt: 0.2,
  /** Từ phần cộng thêm này trở lên thì tay phát sáng lúc vận chiêu, và ô chiêu ghi số phần trăm. */
  showFrom: 0.1,
} as const;

/** Phần sát thương cộng thêm khi máu còn `hpRatio` (0..1): 0 là đòn gốc, 0.5 là thêm một nửa. */
export function fistBonus(hpRatio: number): number {
  const { maxBonus, fullAt } = UNYIELDING_FIST;
  return maxBonus * Math.min(1, Math.max(0, (1 - hpRatio) / (1 - fullAt)));
}

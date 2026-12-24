/**
 * @file Hàm tạo bảng có đủ mọi mã với cùng một giá trị ban đầu.
 * Dùng bởi các hệ thống đếm theo mã, như `DamageLedger`, `UpgradeSystem`, `SpawnSystem` và `ItemSystem`.
 */

/** Tạo bảng có đủ mọi mã với cùng một giá trị ban đầu. Nhờ vậy thêm mã mới không phải sửa từng bảng trong engine. */
export function fillRecord<K extends string, V>(keys: readonly K[], value: V): Record<K, V> {
  return Object.fromEntries(keys.map((key) => [key, value])) as Record<K, V>;
}

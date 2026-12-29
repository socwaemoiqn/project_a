/**
 * @file Viết số Linh Thạch có dấu phân cách hàng nghìn theo ngôn ngữ đang chọn: tiếng Việt 1.500, tiếng Anh 1,500.
 * Mọi chỗ hiện số Linh Thạch dùng hàm này; mã vùng là `numberLocale` trong locale.ts.
 */
import type { Strings } from '../data/locale';

export const formatNumber = (value: number, strings: Strings): string => value.toLocaleString(strings.numberLocale);

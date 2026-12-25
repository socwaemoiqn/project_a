/**
 * @file Đọc CHANGELOG.md thành từng phiên bản và thẻ phân loại, và báo những dòng sai mẫu.
 * Dùng chung cho hộp thoại "Có gì mới" của game, trang dev và scripts/check-dev-docs.mjs, nên file này không được import gì lúc chạy.
 */

export const CHANGE_TAGS = ['Tính năng', 'Sửa lỗi', 'Cân bằng', 'Save', 'Giao diện', 'Công cụ dev', 'Tài liệu'] as const;
export type ChangeTag = (typeof CHANGE_TAGS)[number];

/** Những loại không liên quan tới người chơi, nên không hiện trong game. */
const INTERNAL_TAGS: readonly ChangeTag[] = ['Công cụ dev', 'Tài liệu'];

export interface Change {
  tag: ChangeTag;
  text: string;
  /** Dòng trong file, đếm từ 1. */
  line: number;
}

export interface Release {
  version: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** `HH:mm`, giờ Việt Nam. */
  time: string;
  title: string;
  line: number;
  changes: Change[];
}

const RELEASE = /^## (\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) - (.+)$/;
const CHANGE = /^- \[(.+?)\] (.+)$/;

/** Dòng nào sai mẫu thì nằm trong `problems` thay vì bị bỏ qua lặng lẽ. */
export function parseChangelog(text: string): { releases: Release[]; problems: string[] } {
  const releases: Release[] = [];
  const problems: string[] = [];
  text.split(/\r?\n/).forEach((row, index) => {
    const line = index + 1;
    if (row.startsWith('## ')) {
      const match = RELEASE.exec(row);
      if (!match) problems.push(`CHANGELOG.md:${line}: tiêu đề phải là "## <version> - <ngày> <giờ> - <tiêu đề>"`);
      const [, version = row.slice(3), date = '', time = '', title = ''] = match ?? [];
      releases.push({ version, date, time, title, line, changes: [] });
    } else if (row.startsWith('- ') && releases.length > 0) {
      const match = CHANGE.exec(row);
      const tag = CHANGE_TAGS.find((name) => name === match?.[1]);
      if (match && tag) releases[releases.length - 1].changes.push({ tag, text: match[2], line });
      else problems.push(`CHANGELOG.md:${line}: thiếu thẻ, hoặc thẻ không nằm trong CHANGE_TAGS`);
    }
  });
  return { releases, problems };
}

/** Bỏ các dòng nội bộ, và bỏ luôn phiên bản không còn dòng nào. */
export function forPlayers(releases: readonly Release[]): Release[] {
  return releases
    .map((release) => ({ ...release, changes: release.changes.filter(({ tag }) => !INTERNAL_TAGS.includes(tag)) }))
    .filter(({ changes }) => changes.length > 0);
}

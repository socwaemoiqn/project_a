/**
 * @file Hộp thoại "Có gì mới": nhật ký thay đổi dành cho người chơi, đã bỏ các dòng về công cụ dev và tài liệu.
 * Mở từ số version trong `MenuScreens`. CHANGELOG.md chỉ được tải khi mở; phần vẽ dùng chung `ReleaseList` với trang dev.
 */
import { useEffect, useState } from 'react';
import { version } from '../../package.json';
import type { Lang, Strings } from '../data/locale';
import { forPlayers, parseChangelog, type Release } from '../schema/changelog';
import { Dialog } from './Dialog';
import { ReleaseList } from './ReleaseList';

interface ChangelogDialogProps {
  strings: Strings;
  lang: Lang;
  onClose: () => void;
}

/** Số phiên bản hiện lúc mở, và thêm mỗi lần bấm "Xem thêm". */
const PAGE_SIZE = 10;

/** Nhật ký chỉ viết bằng tiếng Việt, nên bản tiếng Anh có thêm một dòng ghi chú. */
export function ChangelogDialog({ strings, lang, onClose }: ChangelogDialogProps) {
  const [releases, setReleases] = useState<readonly Release[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    let isActive = true;
    import('../../CHANGELOG.md?raw').then(
      ({ default: text }) => {
        if (isActive) setReleases(forPlayers(parseChangelog(text).releases));
      },
      () => {
        if (isActive) setHasFailed(true);
      },
    );
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <Dialog title={strings.changelog} closeLabel={strings.close} onClose={onClose} isWide>
      {strings.changelogNote && <p className="changelog-note">{strings.changelogNote}</p>}
      {hasFailed && <p role="alert">{strings.changelogError}</p>}
      {!releases && !hasFailed && <p role="status">{strings.loading}</p>}
      {releases && (
        <div lang={lang === 'vi' ? undefined : 'vi'}>
          <ReleaseList
            releases={releases.slice(0, limit)}
            current={version}
            currentLabel={strings.changelogCurrent}
            tagLabel={(tag) => strings.changeTags[tag]}
            // Người chơi không cần thấy dấu ` bao quanh tên trong code.
            renderText={(text) => text.replaceAll('`', '')}
          />
        </div>
      )}
      {releases && releases.length > limit && (
        <button type="button" className="changelog-more" onClick={() => setLimit(limit + PAGE_SIZE)}>{strings.changelogMore}</button>
      )}
    </Dialog>
  );
}

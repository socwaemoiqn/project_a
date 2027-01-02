/**
 * @file Bảng xếp hạng: hai trang (Cảnh giới, Lực chiến), ba người đầu có huy hiệu riêng, dòng của mình được tô và luôn ghim ở đáy.
 * Mở từ menu (`MenuScreens`), thôn (`VillageHUD`) và bảng tạm dừng (`PauseOverlay`); nút chỉ hiện khi bản build có tài khoản (`useHasLeaderboard`).
 * Gửi `cmd:leaderboard`, hiện theo `leaderboard:change`. Dáng ở `.leaderboard` trong global.css.
 */
import { useCallback, useEffect, useId, useState } from 'react';
import { foundationPhase } from '../data/foundation';
import { LEADERBOARD_IDS, type LeaderboardId } from '../data/leaderboard';
import type { Strings } from '../data/locale';
import { describeCultivation } from '../engine/systems/Cultivation';
import type { EventBus, Leaderboard } from '../engine/core/EventBus';
import type { RankRow } from '../engine/core/cloudApi';
import { Dialog } from './Dialog';
import { formatNumber } from './formatNumber';
import { foundationRank, gradeProps } from './gradeProps';
import { Tabs } from './Tabs';

/** False khi bản build không có tài khoản, vì khi đó không có bảng xếp hạng nào để xem. */
export function useHasLeaderboard(bus: EventBus): boolean {
  const [isAvailable, setIsAvailable] = useState(false);
  useEffect(() => bus.on('account:change', (account) => setIsAvailable(account.isAvailable), { replay: true }), [bus]);
  return isAvailable;
}

function realmName({ standing }: RankRow, strings: Strings): string {
  const { foundation, foundationStep, cultivation } = standing;
  if (foundation) {
    return `${strings.foundation.name.replace('{grade}', strings.duel.grades[foundation])} · ${strings.cultivationPhases[foundationPhase(foundationStep)]}`;
  }
  const { layer, phase } = describeCultivation(cultivation);
  return `${strings.realm} · ${strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase])}`;
}

function Row({ row, board, strings, isMe }: { row: RankRow; board: LeaderboardId; strings: Strings; isMe: boolean }) {
  const rank = board === 'realm' ? row.realmRank : row.powerRank;
  const realm = <span className="leaderboard-realm" {...gradeProps(row.standing.foundation ? foundationRank(row.standing.foundation) : undefined)}>{realmName(row, strings)}</span>;
  const power = <span className="leaderboard-power">{formatNumber(row.standing.power, strings)}</span>;
  return (
    <li data-me={isMe || undefined} data-top={rank <= 3 ? rank : undefined}>
      <b className="leaderboard-rank"><span>{rank}</span></b>
      <span className="leaderboard-name">{row.name}{isMe && <em>{strings.leaderboard.you}</em>}</span>
      {board === 'realm' ? <>{realm}{power}</> : <>{power}{realm}</>}
    </li>
  );
}

export function LeaderboardDialog({ bus, strings, onClose }: { bus: EventBus; strings: Strings; onClose: () => void }) {
  const text = strings.leaderboard;
  const panelId = useId();
  const [board, setBoard] = useState<LeaderboardId>('realm');
  const [data, setData] = useState<Leaderboard | null>(null);
  const load = useCallback(() => bus.emit('cmd:leaderboard', { board }), [bus, board]);

  useEffect(() => bus.on('leaderboard:change', setData), [bus]);
  useEffect(load, [load]);

  // Câu trả lời của trang vừa rời đi thì coi như đang tải.
  const view = data?.board === board ? data : null;
  const status = view?.status ?? 'loading';
  const me = view?.me ?? null;
  const columns = board === 'realm' ? [text.realm, text.power] : [text.power, text.realm];
  return (
    <Dialog
      title={text.title} closeLabel={strings.close} onClose={onClose} isWide
      action={<button type="button" className="primary" disabled={status === 'loading' || status === 'signed-out'} onClick={load}>{text.refresh}</button>}
    >
      <div className="leaderboard">
        <Tabs tabs={LEADERBOARD_IDS.map((id) => ({ id, label: text.boards[id] }))} active={board} label={text.title} panelId={panelId} onChange={setBoard} />
        <div id={panelId} role="tabpanel" className="leaderboard-panel" data-board={board}>
          <div className="leaderboard-head" aria-hidden="true">
            <span>{text.rank}</span><span>{text.name}</span><span>{columns[0]}</span><span>{columns[1]}</span>
          </div>
          {status === 'ready' && view!.rows.length > 0 ? (
            <ol className="leaderboard-list" tabIndex={0} aria-label={text.boards[board]}>
              {view!.rows.map((row) => <Row key={row.userId} row={row} board={board} strings={strings} isMe={row.userId === me?.userId} />)}
            </ol>
          ) : (
            <p className="leaderboard-empty" role="status" data-status={status}>
              {status === 'ready' ? text.empty : text.status[status]}
            </p>
          )}
          {status === 'ready' && (
            <div className="leaderboard-mine">
              <h3>{text.mine}</h3>
              {me ? <ul><Row row={me} board={board} strings={strings} isMe /></ul> : <p>{text.unranked}</p>}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}

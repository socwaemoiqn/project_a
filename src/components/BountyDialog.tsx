/**
 * @file Bảng treo thưởng ở Phường thị, kín màn hình: ba việc săn bên trái, tiến độ, phần thưởng và nút lĩnh bên phải.
 * `VillageHUD` mở khi bấm F cạnh bảng, khung ở `GoodsScreen`, lĩnh thưởng gửi `cmd:bounty-claim`. Số liệu ở src/data/bounties.ts.
 */
import { useState } from 'react';
import { BOUNTIES, BOUNTY_IDS, type BountyId } from '../data/bounties';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { formatNumber } from './formatNumber';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { BossIcon, ChampionIcon, RecordTrophyIcon, StoneIcon } from './TitleAssets';

interface BountyDialogProps {
  bus: EventBus;
  strings: Strings;
  save: SaveData | null;
  onClose: () => void;
}

export function BountyDialog({ bus, strings, save, onClose }: BountyDialogProps) {
  const text = strings.bounties;
  const progressOf = (id: BountyId): number => save?.bounties[id] ?? 0;
  const isDone = (id: BountyId): boolean => progressOf(id) >= BOUNTIES[id].goal;
  // Mở bảng là thấy ngay việc đã xong.
  const [picked, setPicked] = useState<BountyId>(() => BOUNTY_IDS.find(isDone) ?? BOUNTY_IDS[0]);
  const icons = { hunt: <BossIcon />, champions: <ChampionIcon />, victory: <RecordTrophyIcon hasRecord /> };
  const countOf = (id: BountyId): string => `${formatNumber(progressOf(id), strings)} / ${formatNumber(BOUNTIES[id].goal, strings)}`;
  return (
    <GoodsScreen
      title={text.title} strings={strings} stones={save?.stones ?? 0} onClose={onClose}
      detail={(
        <>
          <div className="goods-graded">
            <div className="goods-hero bounty-hero">{icons[picked]}</div>
            <h2>{text.names[picked]}</h2>
          </div>
          <p>{text.tasks[picked].replace('{count}', formatNumber(BOUNTIES[picked].goal, strings))}</p>
          <div className="bounty-bar" role="progressbar" aria-label={text.progress} aria-valuemin={0} aria-valuemax={BOUNTIES[picked].goal} aria-valuenow={progressOf(picked)}>
            <div style={{ transform: `scaleX(${progressOf(picked) / BOUNTIES[picked].goal})` }} />
          </div>
          <p>{text.progress}: <b>{countOf(picked)}</b></p>
          <p className="goods-price"><StoneIcon />{text.reward.replace('{count}', formatNumber(BOUNTIES[picked].stones, strings))}</p>
        </>
      )}
      action={(
        <button
          type="button" className="stage-enter" aria-disabled={!isDone(picked)}
          onClick={() => { if (isDone(picked)) bus.emit('cmd:bounty-claim', { id: picked }); }}
        >
          {isDone(picked) ? text.claim : text.unfinished}
        </button>
      )}
    >
      <p className="goods-note">{text.note}</p>
      <div className="goods-shelves">
        {BOUNTY_IDS.map((id) => (
          <GoodsSlot key={id} label={text.names[id]} icon={icons[id]} isActive={id === picked} onPick={() => setPicked(id)} bounty>
            <strong>{text.names[id]}</strong>
            <small>{isDone(id) ? text.done : countOf(id)}</small>
          </GoodsSlot>
        ))}
      </div>
    </GoodsScreen>
  );
}

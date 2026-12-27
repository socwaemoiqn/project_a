/**
 * @file Nền của bảng Chọn Ải: năm chương là năm bức tranh nghiêng cạnh nhau. Bấm một chương thì tranh của nó mở ra kín màn hình,
 * và các chương thu lại thành dải nút ở đáy; chương chưa có ải thì tối đi và có ổ khoá. Tranh khai báo ở regions.ts, kiểu dáng ở các class `world-` trong global.css. `StageDialog` dùng nó.
 */
import { useRef, useState, type CSSProperties } from 'react';
import type { Strings } from '../data/locale';
import { CHAPTER_IDS, REGION_IDS, REGIONS, stagesIn, type RegionId } from '../data/regions';
import type { SaveData } from '../engine/core/SaveStore';
import { shiftWithPointer } from './parallax';
import { hasWon } from './stageInfo';
import { LockIcon, TitleSpiritMotes } from './TitleAssets';

interface WorldMapProps {
  strings: Strings;
  save: SaveData | null;
  /** Vùng đang xem, hoặc vừa xem khi đã lui ra toàn cảnh. */
  region: RegionId;
  /** Đang nhìn toàn cảnh, chưa mở chương nào. */
  isWorld: boolean;
  onSelect: (region: RegionId) => void;
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;
/** Bề ngang một chương ở toàn cảnh, theo phần trăm màn hình. */
const SLICE = 100 / CHAPTER_IDS.length;
/** Đường chia nghiêng sang mỗi bên chừng này phần trăm. */
const SLANT = 3;
/** Chương đang trỏ vào rộng thêm mỗi bên chừng này phần trăm. */
const SWELL = 2;
/** Tranh dời theo chỗ đứng của chương chừng này phần, để mỗi chương vẫn thấy được giữa tranh. */
const SHIFT = 0.55;

/** Mép trái và phải của một bức tranh, theo phần trăm màn hình. */
function edgesOf(index: number, open: number, hot: number): [left: number, right: number] {
  const isPractice = index === CHAPTER_IDS.length;
  if (index === open) return [-10, 110];
  if (isPractice) return [50, 50];
  if (open >= 0) return index < open ? [-20, -10] : [110, 120];
  const left = index * SLICE + (index === hot ? -SWELL : index - 1 === hot ? SWELL : 0);
  const right = (index + 1) * SLICE + (index === hot ? SWELL : index + 1 === hot ? -SWELL : 0);
  return [index === 0 ? -10 : left, index === CHAPTER_IDS.length - 1 ? 110 : right];
}

/** @param inset chừa mỗi bên chừng này pixel, để lộ viền vàng bên dưới */
const slantedClip = ([left, right]: [number, number], inset: number): string =>
  `polygon(calc(${left + SLANT}% + ${inset}px) 0, calc(${right + SLANT}% - ${inset}px) 0, calc(${right - SLANT}% - ${inset}px) 100%, calc(${left - SLANT}% + ${inset}px) 100%)`;

const markOf = (id: RegionId): string => NUMERALS[CHAPTER_IDS.indexOf(id)] ?? '✦';

export function WorldMap({ strings, save, region, isWorld, onSelect }: WorldMapProps) {
  const [hot, setHot] = useState<RegionId | null>(null);
  const layers = useRef<HTMLDivElement>(null);
  const open = isWorld ? -1 : REGION_IDS.indexOf(region);
  const hotIndex = isWorld && hot ? REGION_IDS.indexOf(hot) : -2;

  return (
    <div className="world-map" data-open={!isWorld || undefined} onPointerMove={(event) => shiftWithPointer(layers.current, event)} onPointerLeave={() => setHot(null)}>
      <div ref={layers} className="world-layers" aria-hidden="true">
        {REGION_IDS.map((id, index) => {
          const edges = edgesOf(index, open, hotIndex);
          const shift = isWorld ? ((index + 0.5) * SLICE - 50) * SHIFT : 0;
          return (
            <div
              key={id}
              className="world-panel"
              data-soon={stagesIn(id).length === 0 || undefined}
              data-hot={(isWorld && hot === id) || undefined}
              style={{ clipPath: slantedClip(edges, 0), zIndex: id === region ? 1 : 0 }}
              onPointerEnter={() => setHot(id)}
              onClick={isWorld ? () => onSelect(id) : undefined}
            >
              <div style={{ clipPath: slantedClip(edges, 1) }}>
                <img
                  src={REGIONS[id].art} alt="" draggable={false}
                  onLoad={({ currentTarget }) => { currentTarget.dataset.loaded = ''; }}
                  style={{ '--shift': `${id === 'practice' ? 0 : shift}%` } as CSSProperties}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="world-shade" aria-hidden="true" />
      <div className="world-mist" aria-hidden="true"><i /><i /></div>
      <TitleSpiritMotes />
      <div className="world-regions" role="group" aria-label={strings.worldMap} inert={!isWorld}>
        {REGION_IDS.map((id, index) => {
          const stages = stagesIn(id);
          const won = stages.filter((stage) => hasWon(stage, save)).length;
          return (
            <button
              key={id}
              type="button"
              className="world-region"
              data-region={isWorld ? id : undefined}
              data-empty={stages.length === 0 || undefined}
              data-hot={hot === id || undefined}
              style={{ '--i': index } as CSSProperties}
              onPointerEnter={() => setHot(id)}
              onFocus={() => setHot(id)}
              onClick={() => onSelect(id)}
            >
              <i aria-hidden="true"><span>{markOf(id)}</span></i>
              <b>{strings.regions[id].name}</b>
              {id !== 'practice' && (
                <small>
                  {stages.length === 0 ? <><LockIcon label={strings.locked} />{strings.comingSoon}</>
                    : strings.chapterProgress.replace('{won}', String(won)).replace('{total}', String(stages.length))}
                </small>
              )}
              {id !== 'practice' && stages.length > 0 && <span className="world-progress" aria-hidden="true"><u style={{ width: `${(won / stages.length) * 100}%` }} /></span>}
            </button>
          );
        })}
      </div>
      <nav className="world-strip" aria-label={strings.worldMap} inert={isWorld}>
        {REGION_IDS.map((id) => {
          const isEmpty = stagesIn(id).length === 0;
          return (
            <button key={id} type="button" data-region={isWorld ? undefined : id} data-empty={isEmpty || undefined} aria-pressed={id === region} onClick={() => onSelect(id)}>
              <i><span aria-hidden="true">{markOf(id)}</span>{isEmpty && <LockIcon label={strings.locked} />}</i>{strings.regions[id].name}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/**
 * @file Trang Luyện đan của màn Chế tạo: danh sách đan phương có bộ lọc bên trái, lò luyện với cây công thức (linh dược nối lên đan) bên phải, hiệu ứng luyện và bảng báo thành bại.
 * `CraftDialog` ghép vào. Gửi `cmd:alchemy-brew`, `cmd:alchemy-carry`, `cmd:alchemy-reveal`, nghe `alchemy:result`; luật ở src/engine/systems/Alchemy.ts.
 * Kết quả có ngay lúc bấm, nhưng trang giữ số cũ (`held`) tới khi hiệu ứng chạy xong để không lộ trước.
 */
import { useEffect, useRef, useState } from 'react';
import { ALCHEMY, MATERIAL_COLORS, MATERIAL_IDS, noMaterials, PILL_IDS, PILLS, type MaterialId, type PillId } from '../data/alchemy';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { canBrew } from '../engine/systems/Alchemy';
import { ElixirIcon, MaterialIcon } from './AlchemyIcons';
import { formatNumber } from './formatNumber';
import { StoneIcon } from './TitleAssets';

/** Thời gian luồng sáng đi từ linh dược vào đan, và thời gian bảng báo đứng lại, tính bằng ms. */
const BREW_MS = 1600;
const BANNER_MS = 2400;
/** Bấm sớm hơn chừng này sau khi luyện thì không tính là bỏ qua, để bấm đúp không nuốt mất hiệu ứng. */
const SKIP_AFTER_MS = 250;
/** Lò đan vẽ tay (lời nhắc ở .prompt/create-alchemy-furnace.md), nền đã tách, cỡ 602x640. */
const FURNACE_ART = `${import.meta.env.BASE_URL}assets/craft/alchemy_furnace.webp`;
const FILTERS = ['all', 'ready', 'known', 'unknown'] as const;
type Filter = (typeof FILTERS)[number];

/** Tên các ải rơi một loại linh dược. */
export const sourceOf = (id: MaterialId, strings: Strings): string =>
  strings.alchemy.source.replace('{stages}', Object.entries(ALCHEMY.stageMaterial)
    .filter(([, material]) => material === id).map(([stage]) => strings.stages[stage as keyof Strings['stages']]).join(', '));

interface Run {
  turn: number;
  id: PillId;
  held: SaveData;
  isDone: boolean;
  isSuccess?: boolean;
}

interface WorkshopProps {
  bus: EventBus;
  strings: Strings;
  save: SaveData | null;
  picked: PillId;
  onPick: (id: PillId) => void;
}

export function AlchemyWorkshop({ bus, strings, save, picked, onPick }: WorkshopProps) {
  const text = strings.alchemy;
  const [filter, setFilter] = useState<Filter>('all');
  const [run, setRun] = useState<Run>();
  const began = useRef(0);
  useEffect(() => bus.on('alchemy:result', ({ isSuccess }) => setRun((last) => last && { ...last, isSuccess })), [bus]);

  const isBrewing = run !== undefined && !run.isDone;
  // Đang luyện thì cả danh sách lẫn cây công thức đọc số trước lúc bấm.
  const shown = isBrewing ? run.held : save;
  const finish = (): void => setRun((last) => last && { ...last, isDone: true });
  const skip = (): void => {
    if (isBrewing && performance.now() - began.current > SKIP_AFTER_MS) finish();
  };
  useEffect(() => {
    if (!isBrewing) return;
    const timer = setTimeout(finish, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : BREW_MS);
    return () => clearTimeout(timer);
  }, [isBrewing, run?.turn]);
  useEffect(() => {
    if (!run?.isDone || run.isSuccess === undefined) return;
    bus.emit('cmd:alchemy-reveal', { isSuccess: run.isSuccess });
    const timer = setTimeout(() => setRun(undefined), BANNER_MS);
    return () => clearTimeout(timer);
  }, [bus, run?.isDone, run?.turn]);

  const recipe = PILLS[picked];
  const materials = shown?.materials ?? noMaterials();
  const stones = save?.stones ?? 0;
  const owned = shown?.elixirs[picked] ?? 0;
  const isKnown = shown?.recipes.includes(picked) ?? false;
  const isCarried = shown?.carried.includes(picked) ?? false;
  const isFull = !isCarried && (shown?.carried.length ?? 0) >= ALCHEMY.carry;
  // Chưa có viên nào thì không mang được; đang mang thì vẫn gỡ ra được.
  const isCarryOff = isFull || (!isCarried && owned === 0);
  const isBlocked = !save || !canBrew(save, picked);
  const needed = MATERIAL_IDS.filter((id) => recipe.materials[id]);
  const lacking = needed.filter((id) => materials[id] < recipe.materials[id]!);
  const mine = run?.id === picked ? run : undefined;
  const phase = !mine ? undefined : !mine.isDone ? 'brewing' : mine.isSuccess ? 'success' : 'fail';

  const inFilter = (id: PillId, by: Filter): boolean => {
    const known = shown?.recipes.includes(id) ?? false;
    return by === 'all' || (by === 'ready' ? shown !== null && canBrew(shown, id) : by === 'known' ? known : !known);
  };
  const listed = PILL_IDS.filter((id) => inFilter(id, filter));
  const choose = (id: PillId): void => {
    if (isBrewing) finish();
    else if (id !== picked) setRun(undefined);
    onPick(id);
  };
  const brew = (): void => {
    if (isBrewing) return skip();
    if (isBlocked) return;
    began.current = performance.now();
    setRun((last) => ({ turn: (last?.turn ?? 0) + 1, id: picked, held: save, isDone: false }));
    bus.emit('cmd:alchemy-brew', { id: picked });
  };
  /** Chỗ đứng theo chiều ngang của linh dược thứ `index`, trong khung 600 đơn vị. */
  const columnOf = (index: number): number => (600 * (index + 0.5)) / needed.length;

  return (
    <div className="alchemy-workshop">
      <section className="alchemy-list">
        {/* Chưa học đan phương nào thì Tư Đồ Nam chỉ đường. */}
        {(save?.recipes.length ?? 0) === 0 && <p className="alchemy-teacher">{text.teacher}</p>}
        <div className="alchemy-filters" role="group" aria-label={text.recipes}>
          {FILTERS.map((id) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => {
              setFilter(id);
              const first = PILL_IDS.find((each) => inFilter(each, id));
              if (first && !inFilter(picked, id)) choose(first);
            }}>{text.filters[id]}</button>
          ))}
        </div>
        <div className="alchemy-rows">
          {listed.map((id) => {
            const known = shown?.recipes.includes(id) ?? false;
            const state = !known ? 'locked' : shown && canBrew(shown, id) ? 'ready' : 'missing';
            return (
              <button key={id} type="button" data-item data-state={state} aria-pressed={id === picked} onClick={() => choose(id)}>
                <ElixirIcon id={id} />
                <strong>{text.pills[id]}</strong>
                <small>{state === 'locked' ? `🔒 ${text.unknown}` : state === 'ready' ? text.ready : text.lacking}</small>
                {(shown?.elixirs[id] ?? 0) > 0 && <b>{shown!.elixirs[id]}</b>}
                {shown?.carried.includes(id) && <i className="craft-worn">{text.carriedMark}</i>}
              </button>
            );
          })}
          {listed.length === 0 && <p className="craft-none">{text.none}</p>}
        </div>
        <div className="alchemy-tray">
          <h3 className="gear-group">{text.stock}</h3>
          <ul className="alchemy-stock">
            {MATERIAL_IDS.map((id) => (
              <li key={id} data-empty={materials[id] === 0 || undefined} title={`${text.materials[id]}: ${sourceOf(id, strings)}`}>
                <MaterialIcon id={id} />
                <b>{formatNumber(materials[id], strings)}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="alchemy-stage" data-phase={phase} onClick={skip}>
        <div key={`tree-${mine?.turn ?? 0}`} className="alchemy-tree">
          <svg viewBox="0 0 600 390" aria-hidden="true">
            <g className="alchemy-cauldron">
              <ellipse className="alchemy-glow" cx="300" cy="222" rx="170" ry="120" />
              <image href={FURNACE_ART} x="188" y="96" width="224" height="238" />
              <circle className="alchemy-fire" cx="300" cy="245" r="24" />
            </g>
            {needed.map((id, index) => {
              const path = `M${columnOf(index)} 328V312C${columnOf(index)} 262 300 300 300 245V58`;
              return (
                <g key={id} data-ready={materials[id] >= recipe.materials[id]! || undefined} style={{ color: MATERIAL_COLORS[id] }}>
                  <path className="alchemy-line" d={path} />
                  <path className="alchemy-flow" d={path} pathLength="100" />
                </g>
              );
            })}
          </svg>
          <div className="alchemy-result-node" title={text.effects[picked]} data-locked={!isKnown || undefined}>
            <ElixirIcon id={picked} />
            <strong>{text.pills[picked]}</strong>
          </div>
          {needed.map((id, index) => (
            <div key={id} className="alchemy-need" style={{ left: `${columnOf(index) / 6}%` }} data-ready={materials[id] >= recipe.materials[id]! || undefined} title={sourceOf(id, strings)}>
              <MaterialIcon id={id} />
              <span>{text.materials[id]}</span>
              <b>{materials[id]}/{recipe.materials[id]}</b>
            </div>
          ))}
          {(phase === 'success' || phase === 'fail') && (
            <div key={mine!.turn} className="brew-banner" data-success={phase === 'success'} role="status">
              <ElixirIcon id={picked} />
              <strong>{phase === 'success' ? text.success : text.fail}</strong>
              <span>{phase === 'success' ? `+1 ${text.pills[picked]}` : text.lost.replace('{count}', formatNumber(recipe.fee, strings))}</span>
            </div>
          )}
        </div>

        <div className="alchemy-info">
          <p>{text.effects[picked]}</p>
          <p className="craft-small">
            {text.owned.replace('{count}', String(owned))}{recipe.use ? '' : ` ${text.stored}`}
            {!isKnown && ` ${recipe.price === null ? text.dropOnly : text.atShop}`}
          </p>
          {lacking.map((id) => <p key={id} className="alchemy-hint">{text.materials[id]}: {sourceOf(id, strings)}</p>)}
        </div>
        <div className="alchemy-bar">
          <span className="goods-price" data-short={stones < recipe.fee || undefined}><StoneIcon />{text.fee.replace('{count}', formatNumber(recipe.fee, strings))}</span>
          <span className="craft-small">{text.rate.replace('{rate}', String(Math.round(ALCHEMY.successRate * 100)))}</span>
          <div className="alchemy-buttons">
            <button type="button" className="stage-enter gear-main" aria-disabled={!isBrewing && isBlocked} onClick={(event) => { event.stopPropagation(); brew(); }}>
              {isBrewing ? text.brewing : !isKnown ? text.locked : lacking.length > 0 ? text.shortHerbs : stones < recipe.fee ? text.shortStones : text.brew}
            </button>
            {recipe.use && (
              <button type="button" className="alchemy-carry" aria-pressed={isCarried} aria-disabled={isCarryOff} onClick={() => !isCarryOff && bus.emit('cmd:alchemy-carry', { id: picked })}>
                {isCarried ? text.carrying : isFull ? text.carryFull : text.carry}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

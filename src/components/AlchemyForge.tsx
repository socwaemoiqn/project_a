/**
 * @file Trang Luyện đan của màn Chế tạo: kệ đan phương và kho linh dược bên trái, lò luyện của đan đang chọn bên phải.
 * `CraftDialog` ghép vào. Gửi `cmd:alchemy-brew`, `cmd:alchemy-carry`, nghe `alchemy:result`; luật ở src/engine/systems/Alchemy.ts.
 */
import { useEffect, useState } from 'react';
import { ALCHEMY, MATERIAL_IDS, noMaterials, PILL_IDS, PILLS, type MaterialId, type PillId } from '../data/alchemy';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { canBrew } from '../engine/systems/Alchemy';
import { ElixirIcon, MaterialIcon } from './AlchemyIcons';
import { formatNumber } from './formatNumber';
import { GoodsSlot } from './GoodsScreen';
import { StoneIcon } from './TitleAssets';

/** Tên các ải rơi một loại linh dược. */
export const sourceOf = (id: MaterialId, strings: Strings): string =>
  strings.alchemy.source.replace('{stages}', Object.entries(ALCHEMY.stageMaterial)
    .filter(([, material]) => material === id).map(([stage]) => strings.stages[stage as keyof Strings['stages']]).join(', '));

interface AlchemyProps {
  strings: Strings;
  save: SaveData | null;
  picked: PillId;
}

export function AlchemyShelf({ strings, save, picked, onPick }: AlchemyProps & { onPick: (id: PillId) => void }) {
  const text = strings.alchemy;
  const materials = save?.materials ?? noMaterials();
  return (
    <>
      {/* Chưa học đan phương nào thì Tư Đồ Nam chỉ đường. */}
      {(save?.recipes.length ?? 0) === 0 && <p className="alchemy-teacher">{text.teacher}</p>}
      <h3 className="gear-group">{text.recipes}</h3>
      <div className="goods-grid alchemy-recipes">
        {PILL_IDS.map((id) => {
          const isKnown = save?.recipes.includes(id) ?? false;
          return (
            <GoodsSlot key={id} label={text.pills[id]} icon={<ElixirIcon id={id} />} isActive={id === picked} onPick={() => onPick(id)}>
              <strong>{text.pills[id]}</strong>
              <small data-state={!isKnown ? 'locked' : save && canBrew(save, id) ? 'ready' : 'missing'}>
                {!isKnown ? `🔒 ${text.unknown}` : save && canBrew(save, id) ? text.ready : text.lacking}
              </small>
              {(save?.elixirs[id] ?? 0) > 0 && <b>{save!.elixirs[id]}</b>}
              {save?.carried.includes(id) && <i className="craft-worn">{text.carriedMark}</i>}
            </GoodsSlot>
          );
        })}
      </div>
      <h3 className="gear-group">{text.stock}</h3>
      <ul className="alchemy-stock">
        {MATERIAL_IDS.map((id) => (
          <li key={id} data-empty={materials[id] === 0 || undefined} title={sourceOf(id, strings)}>
            <MaterialIcon id={id} />
            <span>{text.materials[id]}</span>
            <b>{formatNumber(materials[id], strings)}</b>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AlchemyDetail({ bus, strings, save, picked }: AlchemyProps & { bus: EventBus }) {
  const text = strings.alchemy;
  const recipe = PILLS[picked];
  const materials = save?.materials ?? noMaterials();
  const isKnown = save?.recipes.includes(picked) ?? false;
  const [result, setResult] = useState<{ turn: number; id: PillId; isSuccess: boolean }>();
  useEffect(() => {
    let turn = 0;
    return bus.on('alchemy:result', ({ id, isSuccess }) => setResult({ turn: ++turn, id, isSuccess }));
  }, [bus]);
  const shown = result?.id === picked ? result : undefined;
  const needed = MATERIAL_IDS.filter((id) => recipe.materials[id]);
  return (
    <>
      <div key={`furnace-${shown?.turn ?? 0}`} className="alchemy-furnace" data-result={shown ? (shown.isSuccess ? 'success' : 'fail') : undefined}>
        <ElixirIcon id={picked} />
      </div>
      <h2>{text.pills[picked]}</h2>
      <p>{text.effects[picked]}</p>
      {shown && (
        <p key={shown.turn} className="craft-result" data-success={shown.isSuccess} role="status">{shown.isSuccess ? text.success : text.fail}</p>
      )}
      <ul className="alchemy-needs">
        {needed.map((id) => {
          const need = recipe.materials[id]!;
          return (
            <li key={id} data-ready={materials[id] >= need || undefined} title={sourceOf(id, strings)}>
              <MaterialIcon id={id} />
              <span>{text.materials[id]}</span>
              <b>{materials[id]}/{need}</b>
            </li>
          );
        })}
      </ul>
      {needed.filter((id) => materials[id] < recipe.materials[id]!).map((id) => <p key={id} className="craft-small">{text.materials[id]}: {sourceOf(id, strings)}</p>)}
      <p className="goods-price"><StoneIcon />{text.fee.replace('{count}', formatNumber(recipe.fee, strings))}</p>
      <p className="craft-small">{text.rate.replace('{rate}', String(Math.round(ALCHEMY.successRate * 100)))}</p>
      {!isKnown && <p role="status">{recipe.price === null ? text.dropOnly : text.atShop}</p>}
      <p className="craft-small">{recipe.use ? text.owned.replace('{count}', String(save?.elixirs[picked] ?? 0)) : `${text.owned.replace('{count}', String(save?.elixirs[picked] ?? 0))} ${text.stored}`}</p>
    </>
  );
}

export function AlchemyActions({ bus, strings, save, picked }: AlchemyProps & { bus: EventBus }) {
  const text = strings.alchemy;
  const recipe = PILLS[picked];
  const isCarried = save?.carried.includes(picked) ?? false;
  const isFull = !isCarried && (save?.carried.length ?? 0) >= ALCHEMY.carry;
  const isBlocked = !save || !canBrew(save, picked);
  return (
    <div className="gear-actions alchemy-actions">
      <button type="button" className="stage-enter gear-main" aria-disabled={isBlocked} onClick={() => !isBlocked && bus.emit('cmd:alchemy-brew', { id: picked })}>
        {!save?.recipes.includes(picked) ? text.locked : save.stones < recipe.fee ? strings.stonesMissing.replace('{count}', formatNumber(recipe.fee - save.stones, strings)) : text.brew}
      </button>
      {recipe.use && (
        <button type="button" aria-pressed={isCarried} aria-disabled={isFull} onClick={() => !isFull && bus.emit('cmd:alchemy-carry', { id: picked })}>
          {isCarried ? text.carrying : isFull ? text.carryFull : text.carry}
        </button>
      )}
    </div>
  );
}

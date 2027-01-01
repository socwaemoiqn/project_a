/**
 * @file Hai trang luyện đan của Thương Các: mua đan phương và bán linh dược (linh dược luyện đan và linh dược Hậu sơn).
 * `ShopDialog` ghép vào. Gửi `cmd:recipe-buy`, `cmd:material-sell`, `cmd:herb-sell`; giá ở src/data/alchemy.ts.
 */
import { useState } from 'react';
import { ALCHEMY, MATERIAL_IDS, noMaterials, PILL_IDS, PILLS, type MaterialId, type PillId } from '../data/alchemy';
import { HERB_GRADES, type HerbGrade } from '../data/herbs';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { sourceOf } from './AlchemyForge';
import { ElixirIcon, MaterialIcon } from './AlchemyIcons';
import { formatNumber } from './formatNumber';
import { GoodsSlot } from './GoodsScreen';
import { gradeProps, herbRank } from './gradeProps';
import { HerbIcon } from './HerbIcon';
import { StoneIcon } from './TitleAssets';

/** Đan phương có bán, theo thứ tự trên kệ. */
export const SHOP_RECIPES = PILL_IDS.filter((id) => PILLS[id].price !== null);

interface ShelfProps {
  strings: Strings;
  save: SaveData | null;
}

export function RecipeShelf({ strings, save, picked, onPick }: ShelfProps & { picked: PillId; onPick: (id: PillId) => void }) {
  const text = strings.alchemy;
  return (
    <>
      <p className="goods-note">{text.shopNote}</p>
      <div className="goods-shelves">
        {SHOP_RECIPES.map((id) => (
          <GoodsSlot key={id} label={text.recipe.replace('{name}', text.pills[id])} icon={<ElixirIcon id={id} />} isActive={id === picked} onPick={() => onPick(id)}>
            <strong>{text.pills[id]}</strong>
            {save?.recipes.includes(id) ? <small>✓ {text.learned}</small> : <small><StoneIcon />{formatNumber(PILLS[id].price!, strings)}</small>}
          </GoodsSlot>
        ))}
      </div>
    </>
  );
}

export function RecipeDetail({ strings, save, picked }: ShelfProps & { picked: PillId }) {
  const text = strings.alchemy;
  return (
    <>
      <div className="goods-graded"><div className="goods-hero"><ElixirIcon id={picked} /></div><h2>{text.recipe.replace('{name}', text.pills[picked])}</h2></div>
      <p>{text.effects[picked]}</p>
      <ul className="alchemy-needs">
        {MATERIAL_IDS.filter((id) => PILLS[picked].materials[id]).map((id) => (
          <li key={id} data-ready><MaterialIcon id={id} /><span>{text.materials[id]}</span><b>×{PILLS[picked].materials[id]}</b></li>
        ))}
      </ul>
      <p className="craft-small">{text.recipeText}</p>
      {!save?.foundation && <p role="status">{text.needFoundation}</p>}
    </>
  );
}

export function RecipeAction({ bus, strings, save, picked }: ShelfProps & { bus: EventBus; picked: PillId }) {
  const text = strings.alchemy;
  const price = PILLS[picked].price!;
  const isLearned = save?.recipes.includes(picked) ?? false;
  const missing = price - (save?.stones ?? 0);
  const isBlocked = isLearned || !save?.foundation || missing > 0;
  return (
    <button type="button" className="stage-enter" aria-disabled={isBlocked} onClick={() => !isBlocked && bus.emit('cmd:recipe-buy', { id: picked })}>
      {isLearned ? `✓ ${text.learned}` : missing > 0 ? strings.stonesMissing.replace('{count}', formatNumber(missing, strings)) : strings.herbs.buy}
    </button>
  );
}

/** Món đang xem trên kệ thu mua: một loại linh dược luyện đan, hoặc linh dược Hậu sơn theo phẩm. */
export type SellPick = { material: MaterialId } | { herb: HerbGrade };

export function SellShelf({ strings, save, picked, onPick }: ShelfProps & { picked: SellPick; onPick: (pick: SellPick) => void }) {
  const materials = save?.materials ?? noMaterials();
  return (
    <>
      <p className="goods-note">{strings.alchemy.sellNote}</p>
      <div className="goods-grid">
        {MATERIAL_IDS.map((id) => (
          <GoodsSlot key={id} label={strings.alchemy.materials[id]} icon={<MaterialIcon id={id} />} count={materials[id]} isActive={'material' in picked && picked.material === id} onPick={() => onPick({ material: id })} />
        ))}
        {HERB_GRADES.map((grade) => (
          <GoodsSlot key={grade} label={strings.herbs.names[grade]} icon={<HerbIcon grade={grade} />} count={save?.herbs[grade] ?? 0} rank={herbRank(grade)} isActive={'herb' in picked && picked.herb === grade} onPick={() => onPick({ herb: grade })} />
        ))}
      </div>
    </>
  );
}

const heldOf = (save: SaveData | null, picked: SellPick): number => ('material' in picked ? save?.materials[picked.material] : save?.herbs[picked.herb]) ?? 0;
const priceOf = (picked: SellPick): number => ('material' in picked ? ALCHEMY.sell.material : ALCHEMY.sell.herb[picked.herb]);

export function SellDetail({ strings, save, picked }: ShelfProps & { picked: SellPick }) {
  const text = strings.alchemy;
  return (
    <>
      {'material' in picked ? (
        <>
          <div className="goods-graded"><div className="goods-hero"><MaterialIcon id={picked.material} /></div><h2>{text.materials[picked.material]}</h2></div>
          <p className="craft-small">{sourceOf(picked.material, strings)}</p>
        </>
      ) : (
        <div className="goods-graded" {...gradeProps(herbRank(picked.herb))}><div className="goods-hero"><HerbIcon grade={picked.herb} /></div><h2>{strings.herbs.names[picked.herb]}</h2></div>
      )}
      <p>{text.held.replace('{count}', formatNumber(heldOf(save, picked), strings))}</p>
      <p className="goods-price"><StoneIcon />{text.sellPrice.replace('{count}', formatNumber(priceOf(picked), strings))}</p>
    </>
  );
}

/** Linh dược Hậu sơn còn cần cho đột phá nên hỏi lại trước khi bán. */
export function SellAction({ bus, strings, save, picked }: ShelfProps & { bus: EventBus; picked: SellPick }) {
  const text = strings.alchemy;
  const [asking, setAsking] = useState<HerbGrade>();
  const held = heldOf(save, picked);
  if ('herb' in picked && asking === picked.herb && held > 0) {
    return (
      <div className="gear-actions">
        <p role="alert">{text.herbConfirm.replace('{count}', formatNumber(priceOf(picked), strings))}</p>
        <button type="button" className="stage-enter gear-main" onClick={() => { bus.emit('cmd:herb-sell', { grade: picked.herb }); setAsking(undefined); }}>{text.confirm}</button>
        <button type="button" onClick={() => setAsking(undefined)}>{text.cancel}</button>
      </div>
    );
  }
  const sell = (count: number): void => {
    if (held === 0) return;
    if ('material' in picked) bus.emit('cmd:material-sell', { id: picked.material, count });
    else setAsking(picked.herb);
  };
  return (
    <div className="gear-actions">
      <button type="button" className="stage-enter gear-main" aria-disabled={held === 0} onClick={() => sell(1)}>{held === 0 ? text.nothing : text.sell}</button>
      {'material' in picked && <button type="button" aria-disabled={held === 0} onClick={() => sell(held)}>{text.sellAll}</button>}
    </div>
  );
}

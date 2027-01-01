/**
 * @file Thương Các trong thôn, kín màn hình: các kệ hàng bên trái, chi tiết và nút mua bên phải. Ba trang: vật phẩm (Trúc Cơ Đan, Huyền Tinh), đan phương và thu mua linh dược (`ShopAlchemy`).
 * `VillageHUD` mở khi bấm F cạnh gian hàng, khung ở `GoodsScreen`, mua gửi `cmd:pill-buy`. Giá ở src/data/herbs.ts.
 */
import { useState } from 'react';
import { MATERIAL_IDS, type PillId } from '../data/alchemy';
import { CRYSTAL_SHOP } from '../data/enhance';
import { FOUNDATION_PILL_PRICE } from '../data/herbs';
import { crystalPrice } from '../engine/systems/Enhance';
import { CrystalIcon } from './CrystalIcon';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { PillIcon } from './HerbIcon';
import { StoneIcon } from './TitleAssets';
import { RecipeAction, RecipeDetail, RecipeShelf, SellAction, SellDetail, SellShelf, SHOP_RECIPES, type SellPick } from './ShopAlchemy';
import { Tabs } from './Tabs';

interface ShopDialogProps {
  bus: EventBus;
  strings: Strings;
  save: SaveData | null;
  onClose: () => void;
}

const TABS = ['goods', 'recipes', 'herbs'] as const;

export function ShopDialog({ bus, strings, save, onClose }: ShopDialogProps) {
  const text = strings.herbs;
  const stones = save?.stones ?? 0;
  const missing = FOUNDATION_PILL_PRICE - stones;
  // Lý do không mua được, khớp với điều kiện của `pillDeal`. Null là mua được.
  const blocked = save?.foundation ? text.pillDone
    : (save?.foundationPills ?? 0) > 0 ? text.pillHeld
      : missing > 0 ? strings.stonesMissing.replace('{count}', formatNumber(missing, strings)) : null;
  const [shelf, setShelf] = useState<'pill' | 'crystal'>('pill');
  const price = crystalPrice();
  const crystalName = strings.craft.crystal.replace('{level}', String(CRYSTAL_SHOP.level));
  const crystalBlocked = !save?.foundation ? strings.gear.needFoundation
    : stones < price ? strings.stonesMissing.replace('{count}', formatNumber(price - stones, strings)) : null;
  const isPill = shelf === 'pill';
  const [tab, setTab] = useState<(typeof TABS)[number]>('goods');
  const [recipe, setRecipe] = useState<PillId>(SHOP_RECIPES[0]);
  const [sale, setSale] = useState<SellPick>({ material: MATERIAL_IDS[0] });
  const tabNames = { goods: strings.alchemy.shelfGoods, recipes: strings.alchemy.shelfRecipes, herbs: strings.alchemy.shelfHerbs };
  return (
    <GoodsScreen
      title={text.shop} strings={strings} stones={stones} onClose={onClose}
      detail={tab === 'recipes' ? <RecipeDetail strings={strings} save={save} picked={recipe} />
        : tab === 'herbs' ? <SellDetail strings={strings} save={save} picked={sale} />
        : !isPill ? (
        <>
          <div className="goods-graded">
            <div className="goods-hero"><CrystalIcon level={CRYSTAL_SHOP.level} /></div>
            <h2>{crystalName}</h2>
          </div>
          <p>{strings.craft.shopText}</p>
          <p>{strings.craft.owned.replace('{count}', String(save?.crystals[1][CRYSTAL_SHOP.level - 1] ?? 0))}</p>
          <p className="goods-price"><StoneIcon />{text.price.replace('{count}', formatNumber(price, strings))}</p>
          {crystalBlocked && <p role="status">{crystalBlocked}</p>}
        </>
      ) : (
        <>
          <div className="goods-graded">
            <div className="goods-hero"><PillIcon /></div>
            <h2>{text.pill}</h2>
          </div>
          <p>{text.pillText}</p>
          <p>{text.owned.replace('{count}', String(save?.foundationPills ?? 0))}</p>
          <p className="goods-price"><StoneIcon />{text.price.replace('{count}', formatNumber(FOUNDATION_PILL_PRICE, strings))}</p>
          {blocked && <p role="status">{blocked}</p>}
        </>
      )}
      action={tab === 'recipes' ? <RecipeAction bus={bus} strings={strings} save={save} picked={recipe} />
        : tab === 'herbs' ? <SellAction bus={bus} strings={strings} save={save} picked={sale} />
        : !isPill ? (
        <div className="gear-actions">
          <button type="button" className="stage-enter gear-main" aria-disabled={crystalBlocked !== null} onClick={() => bus.emit('cmd:crystal-buy', { count: 1 })}>{text.buy}</button>
          <button type="button" aria-disabled={crystalBlocked !== null || stones < price * 10} onClick={() => bus.emit('cmd:crystal-buy', { count: 10 })}>{strings.craft.buyTen}</button>
        </div>
      ) : (
        <button type="button" className="stage-enter" aria-disabled={blocked !== null} onClick={() => bus.emit('cmd:pill-buy', {})}>
          {text.buy}
        </button>
      )}
    >
      <Tabs tabs={TABS.map((id) => ({ id, label: tabNames[id] }))} active={tab} label={text.shop} panelId="shop-body" onChange={setTab} />
      <div id="shop-body" role="tabpanel" className="shop-body">
      {tab === 'recipes' && <RecipeShelf strings={strings} save={save} picked={recipe} onPick={setRecipe} />}
      {tab === 'herbs' && <SellShelf strings={strings} save={save} picked={sale} onPick={setSale} />}
      {tab === 'goods' && <>
      <p className="goods-note">{text.shopText}</p>
      <div className="goods-shelves">
        <GoodsSlot label={text.pill} icon={<PillIcon />} isActive={isPill} onPick={() => setShelf('pill')}>
          <strong>{text.pill}</strong>
          <small><StoneIcon />{formatNumber(FOUNDATION_PILL_PRICE, strings)}</small>
        </GoodsSlot>
        <GoodsSlot label={crystalName} icon={<CrystalIcon level={CRYSTAL_SHOP.level} />} isActive={!isPill} onPick={() => setShelf('crystal')}>
          <strong>{crystalName}</strong>
          <small><StoneIcon />{formatNumber(price, strings)}</small>
        </GoodsSlot>
        <span className="goods-empty">{text.coming}</span>
      </div>
      </>}
      </div>
    </GoodsScreen>
  );
}

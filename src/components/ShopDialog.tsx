/**
 * @file Thương Các trong thôn, kín màn hình: các kệ hàng bên trái, chi tiết và nút mua bên phải. Bản đầu chỉ bán Trúc Cơ Đan bằng Linh Thạch, hai kệ còn lại chờ khai mở.
 * `VillageHUD` mở khi bấm F cạnh gian hàng, khung ở `GoodsScreen`, mua gửi `cmd:pill-buy`. Giá ở src/data/herbs.ts.
 */
import { FOUNDATION_PILL_PRICE } from '../data/herbs';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { GoodsScreen, GoodsSlot } from './GoodsScreen';
import { PillIcon } from './HerbIcon';
import { StoneIcon } from './TitleAssets';

interface ShopDialogProps {
  bus: EventBus;
  strings: Strings;
  save: SaveData | null;
  onClose: () => void;
}

/** Số kệ chưa có hàng, bày ra để thấy quầy còn mở thêm. */
const COMING_SHELVES = 2;

export function ShopDialog({ bus, strings, save, onClose }: ShopDialogProps) {
  const text = strings.herbs;
  const stones = save?.stones ?? 0;
  const missing = FOUNDATION_PILL_PRICE - stones;
  // Lý do không mua được, khớp với điều kiện của `pillDeal`. Null là mua được.
  const blocked = save?.foundation ? text.pillDone
    : (save?.foundationPills ?? 0) > 0 ? text.pillHeld
      : missing > 0 ? strings.stonesMissing.replace('{count}', formatNumber(missing, strings)) : null;
  return (
    <GoodsScreen
      title={text.shop} strings={strings} stones={stones} onClose={onClose}
      detail={(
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
      action={(
        <button type="button" className="stage-enter" aria-disabled={blocked !== null} onClick={() => bus.emit('cmd:pill-buy', {})}>
          {text.buy}
        </button>
      )}
    >
      <p className="goods-note">{text.shopText}</p>
      <div className="goods-shelves">
        <GoodsSlot label={text.pill} icon={<PillIcon />} isActive onPick={() => {}}>
          <strong>{text.pill}</strong>
          <small><StoneIcon />{formatNumber(FOUNDATION_PILL_PRICE, strings)}</small>
        </GoodsSlot>
        {Array.from({ length: COMING_SHELVES }, (_, index) => <span key={index} className="goods-empty">{text.coming}</span>)}
      </div>
    </GoodsScreen>
  );
}

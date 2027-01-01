/**
 * @file Sự kiện nội bộ của ván: quái chết, đổi giai đoạn, tinh anh, boss, nhặt đồ và rương, lên cấp, kết thúc.
 * Các hệ thống trong src/engine/systems/ và `RunFlow` phát; `SandboxEngine`, `RunFlow`, `runFeedback`, `ItemSystem` và `PickupSystem` nghe.
 * Không dùng cho UI, việc đó thuộc `EventBus`.
 */
import type { BossId } from '../../data/enemies';
import type { ChampionId } from '../../data/champions';
import type { ItemId } from '../../data/items';
import type { Enemy } from '../entities/Enemy';
import type { FlowPhase } from './EventBus';

/** Những việc xảy ra trong ván mà nhiều nơi trong engine cùng quan tâm. Không đi ra UI; việc đó của `EventBus`. */
export interface RunEventMap {
  /** Object nằm trong pool, chỉ đọc ngay lúc nhận chứ không giữ lại. */
  'enemy:killed': Enemy;
  /** Người chơi vừa đỡ hoàn hảo một đòn của bầy. */
  'player:perfectBlock': null;
  /** Người chơi vừa lướt xuyên qua một đòn. Phát tối đa một lần mỗi lần lướt. */
  'player:dodged': null;
  /** Đợt mới bắt đầu, đếm từ 1. */
  'wave:started': number;
  /** Cả bầy vừa tan biến và đợt quái về từ đầu. */
  'horde:restarted': null;
  /** Hết giờ của màn, tới lượt boss. */
  'boss:due': null;
  /** Còn `BOSS_FLOW.warning` giây nữa boss mới xuất hiện. */
  'boss:warned': BossId;
  /** Boss vừa vào sân và đang rơi xuống. */
  'boss:appeared': Enemy;
  /** Boss vừa chạm đất và bắt đầu đánh. */
  'boss:landed': Enemy;
  /** Một con vừa tụt xuống ngưỡng máu của một giai đoạn trong `phases` và bắt đầu gầm. */
  'enemy:phase': Enemy;
  /** Tinh anh vừa ra, còn ở ngoài tầm nhìn. */
  'champion:appeared': ChampionId;
  /** Vừa hạ thủ lĩnh truy sát. */
  'wanted:caught': Enemy;
  /** Người chơi vừa chạm vào một rương. `RunFlow` mở nó ở đầu frame sau. */
  'chest:collected': null;
  'xp:collected': number;
  /** Vật phẩm đã được nhặt và có tác dụng. */
  'item:used': ItemId;
  /** Cấp mới. Thẻ được đưa ra ở đầu frame sau. */
  'level:up': number;
  /** Ván vừa có kết quả. Kỷ lục và bảng tổng kết đã chốt xong. */
  /** Trận trụ đủ giờ sắp hết: còn `SURVIVAL.endingSeconds` giây. */
  'boss:ending': Enemy;
  /** Đã trụ đủ giờ trước boss không hạ được: tính là thắng. */
  'boss:survived': Enemy;
  'run:ended': 'VICTORY' | 'GAME_OVER';
  'phase:changed': FlowPhase;
}

type Handler<K extends keyof RunEventMap> = (payload: RunEventMap[K]) => void;

/**
 * Kênh sự kiện nội bộ của engine. Người nghe được gọi ngay, theo đúng thứ tự đăng ký. Phát sự kiện không cấp phát bộ nhớ,
 * nên gọi được cả trăm lần trong một frame. Mọi đăng ký sống cùng engine, nên không cần huỷ từng cái.
 */
export class RunEvents {
  private readonly handlers = new Map<keyof RunEventMap, Handler<never>[]>();

  on<K extends keyof RunEventMap>(name: K, handler: Handler<K>): void {
    const list = this.handlers.get(name);
    if (list) list.push(handler as Handler<never>);
    else this.handlers.set(name, [handler as Handler<never>]);
  }

  emit<K extends keyof RunEventMap>(name: K, payload: RunEventMap[K]): void {
    const list = this.handlers.get(name);
    if (!list) return;
    for (const handler of list) (handler as Handler<K>)(payload);
  }

  dispose(): void {
    this.handlers.clear();
  }
}

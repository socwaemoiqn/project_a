/**
 * @file Phản hồi hình ảnh, âm thanh và rung màn hình cho các sự kiện của ván: quái chết, boss giáng lâm, gầm, nhặt đồ, lên cấp.
 * Nghe `RunEvents`, gọi `VFXManager`, `AudioSFX` và `CameraRig`. Không chứa luật chơi.
 */
import { ITEMS } from '../../data/items';
import { BOSS_FLOW } from '../../data/stages';
import type { AudioSFX, SfxName } from '../core/AudioSFX';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import type { VFXManager } from './VFXManager';

export interface RunFeedbackContext {
  audio: AudioSFX;
  vfx: VFXManager;
  shake(amount: number): void;
  /** Đồng hồ thực, tính bằng giây. */
  now(): number;
}

/** Các tiếng lặp dày không được phát sát nhau hơn mức này, tính bằng giây thực. */
const SOUND_GAP = 0.06;
/** Bán kính vòng nổ khi tinh anh chết. Chỉ là hình ảnh. */
const CHAMPION_BLAST = 2.5;

/** Hình ảnh, âm thanh và rung cho những việc chung của ván. Phản hồi cho hành động của nhân vật nằm ở `PlayerActions`. */
export function connectRunFeedback(events: RunEvents, { audio, vfx, shake, now }: RunFeedbackContext): void {
  /** Phát tiếng này nếu lần trước đã đủ lâu. */
  const throttled = (name: SfxName): (() => void) => {
    let playedAt = 0;
    return () => {
      if (now() - playedAt < SOUND_GAP) return;
      playedAt = now();
      audio.play(name);
    };
  };
  const playSlay = throttled('slay');
  const playGem = throttled('gem');
  const roar = ({ position, definition }: Enemy, radius: number = BOSS_FLOW.arriveRadius): void => {
    vfx.bossBlast(position.x, position.z, radius, definition.color);
    audio.play(definition.roar ?? 'bossRoar');
    shake(1);
  };

  events.on('enemy:killed', (enemy) => {
    if (enemy.isBoss) {
      roar(enemy);
      return;
    }
    playSlay();
    if (!enemy.championId) return;
    vfx.bossBlast(enemy.position.x, enemy.position.z, CHAMPION_BLAST, enemy.definition.color);
    shake(0.5);
  });
  events.on('champion:appeared', () => audio.play('champion'));
  events.on('xp:collected', playGem);
  events.on('item:used', (id) => audio.play(ITEMS[id].sound));
  events.on('wave:started', () => audio.play('wave'));
  events.on('boss:warned', () => {
    audio.play('bossWarning');
    audio.playMusic('boss');
  });
  events.on('boss:landed', (boss) => roar(boss));
  // Vòng sóng rộng đúng bằng tầm đẩy lùi của tiếng gầm.
  events.on('enemy:phase', (enemy) => roar(enemy, enemy.currentPhase?.pushRadius));
}

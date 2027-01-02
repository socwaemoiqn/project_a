/**
 * @file Lớp gốc của các kiểu chiêu đánh vào một chỗ trên sàn: hiện `SpotMarker` lúc vận, chốt chỗ đánh lúc tung ra.
 * `SnareBehavior` (Thanh Đằng Thuật), `DropBehavior` (Trấn Sơn Ấn) và `GatherBehavior` (Cửu U Trấn Hồn) kế thừa. Chỗ ngắm do `CharacterController.aimSpot` tính.
 */
import type { DropSpell, GatherSpell, SnareSpell, SpellId } from '../../../data/spells';
import { SpellBehavior, type SpellContext } from './SpellBehavior';
import { SpotMarker } from './SpotMarker';

export abstract class PointBehavior<S extends SnareSpell | DropSpell | GatherSpell> extends SpellBehavior<S, SpotMarker> {
  /** Tâm của lần tung này. Người chơi đi chỗ khác thì chiêu vẫn ở đây. */
  protected x = 0;
  protected z = 0;

  constructor(id: SpellId, spell: S, context: SpellContext, afterglow: number) {
    super(id, spell, context, new SpotMarker(spell.color), afterglow);
  }

  /** Bán kính dấu ngắm; bản tiến hóa có thể rộng hơn. */
  protected get aimRadius(): number {
    return this.spell.radius;
  }

  protected showAim(): void {
    const { x, y } = this.context.player.aimSpot;
    this.aimZone.show(x, y, this.aimRadius);
  }

  protected begin(): void {
    const { x, y } = this.context.player.aimSpot;
    this.x = x;
    this.z = y;
    this.group.position.set(x, 0, y);
  }
}

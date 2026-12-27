/**
 * @file Chạy các chiêu đặc biệt khai báo trong `SPELLS` (spells.ts): mỗi chiêu một `SpellBehavior`, chọn lớp theo `kind`.
 * `PlayerActions` gọi `cast` lúc tung chiêu; hệ thống tự hiện vùng ngắm lúc vận, đếm nhịp và vẽ. Các chiêu cũ có hệ thống riêng.
 */
import * as THREE from 'three';
import { SPELL_IDS, SPELLS, type SpellDefinition, type SpellId } from '../../data/spells';
import type { FrameContext, GameSystem } from './GameSystem';
import { ConeBehavior } from './spells/ConeBehavior';
import { DropBehavior } from './spells/DropBehavior';
import { EruptionBehavior } from './spells/EruptionBehavior';
import { GatherBehavior } from './spells/GatherBehavior';
import { SnareBehavior } from './spells/SnareBehavior';
import type { SpellBehavior, SpellContext } from './spells/SpellBehavior';

/** Kiểu chiêu mới: thêm một `kind` trong spells.ts, một lớp trong thư mục spells/, và một nhánh ở đây. */
function createBehavior(id: SpellId, spell: SpellDefinition, context: SpellContext): SpellBehavior {
  switch (spell.kind) {
    case 'cone':
      return new ConeBehavior(id, spell, context);
    case 'eruption':
      return new EruptionBehavior(id, spell, context);
    case 'snare':
      return new SnareBehavior(id, spell, context);
    case 'drop':
      return new DropBehavior(id, spell, context);
    case 'gather':
      return new GatherBehavior(id, spell, context);
  }
}

export class SpellSystem implements GameSystem {
  readonly group = new THREE.Group();
  private readonly behaviors: ReadonlyMap<SpellId, SpellBehavior>;

  constructor(private readonly context: SpellContext) {
    this.group.name = 'spells';
    this.behaviors = new Map(SPELL_IDS.map((id) => [id, createBehavior(id, SPELLS[id], context)]));
    for (const { group, aimZone } of this.behaviors.values()) this.group.add(group, aimZone.mesh);
  }

  /**
   * Tung chiêu từ chỗ nhân vật đang đứng.
   * @param aimX,aimZ hướng ngắm, đã chuẩn hoá. Chiêu đánh vào một điểm thì đọc `CharacterController.aimSpot`
   * @param power hệ số sát thương của người chơi
   */
  cast(id: SpellId, aimX: number, aimZ: number, power: number): void {
    this.behaviors.get(id)?.cast(aimX, aimZ, power);
  }

  update(dt: number, { canFight }: FrameContext): void {
    if (!canFight) return;
    const { animator } = this.context.player;
    for (const [id, behavior] of this.behaviors) {
      behavior.aim(animator.castKind === id ? animator.channel : 0);
      behavior.update(dt);
    }
  }

  /** Cất mọi chiêu đang chạy và vùng ngắm. */
  reset(): void {
    for (const behavior of this.behaviors.values()) behavior.reset();
  }
}

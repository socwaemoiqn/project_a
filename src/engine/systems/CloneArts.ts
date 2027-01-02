/**
 * @file Chiêu của phân thân (thẻ Thân Ngoại Hoá Thân): người chơi tung chiêu Q, E, R thì phân thân tung cùng chiêu từ chỗ nó đứng,
 * với phần lực ghi ở thẻ. Dùng bản riêng của `SkinSkillSystem`, `SwordStrikeSystem`, `DragonSystem` và `SpellSystem`, không tốn
 * linh lực, máu hay hồi chiêu. Sát thương ghi công cho `than_ngoai` và không kích hoạt thẻ Cơ Duyên khác.
 * Hoán Vũ, Định Thân Thuật và Bát Hoang Lục Hợp phủ cả sân hoặc dời nhân vật nên không nhân đôi.
 * `SandboxEngine` gọi ngay sau đòn của người chơi; chỗ đứng và phần lực lấy từ `BoonAttacks`.
 */
import * as THREE from 'three';
import { FIVE_ELEMENTS, FIVE_FIST_REACH } from '../../data/fiveElements';
import { SKIN_Q } from '../../data/skinSkills';
import type { SpellId } from '../../data/spells';
import { fistBonus, UNYIELDING_FIST } from '../../data/unyieldingFist';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import type { RunEvents } from '../core/RunEvents';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { BoonAttacks } from './BoonAttacks';
import type { CombatSystem, SkillCombat } from './CombatSystem';
import { DragonSystem } from './DragonSystem';
import type { EnvironmentSystem } from './EnvironmentSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import { SkinSkillSystem } from './SkinSkillSystem';
import { SpellSystem } from './SpellSystem';
import { SwordStrikeSystem } from './SwordStrikeSystem';

export interface CloneContext {
  player: CharacterController;
  attacks: BoonAttacks;
  stats: Readonly<Record<StatId, number>>;
  combat: CombatSystem;
  arena: ArenaBuilder;
  vfx: VFXManager;
  events: RunEvents;
  environment: EnvironmentSystem;
  /** Lôi dẫn điện qua nước trong chừng này bán kính. */
  conduct(x: number, z: number, radius: number): void;
  isFiveElements(): boolean;
  /** Bậc tiến hóa chiêu của người chơi, phân thân dùng cùng bản. */
  tierOf(id: SpellId): number;
}

export class CloneArts implements GameSystem {
  readonly group = new THREE.Group();
  private readonly skin: SkinSkillSystem;
  private readonly sword: SwordStrikeSystem;
  private readonly dragon: DragonSystem;
  private readonly spells: SpellSystem;
  /** Chỗ ngắm của chiêu đánh vào một điểm: chỗ của người chơi, dời theo chỗ phân thân đứng để hai hình không chồng nhau. */
  private readonly spot = new THREE.Vector2();
  /** `CombatSystem` bọc lại cho phân thân, xem `guard`. */
  private readonly combat: SkillCombat;

  constructor(private readonly context: CloneContext) {
    this.group.name = 'cloneArts';
    const { player, attacks, arena, vfx, events, environment, conduct } = context;
    const combat = (this.combat = guard(context.combat, attacks));
    const position = attacks.phantomAt;
    const silent = (): void => {};
    this.skin = new SkinSkillSystem({
      player: { position, get preset() { return player.preset; } },
      combat, vfx, environment, conduct, playSound: silent, shake: silent,
    });
    this.sword = new SwordStrikeSystem({ player: { position }, arena, vfx, combat });
    this.dragon = new DragonSystem({ player: { position, isTeleporting: false }, arena, vfx, combat, onDepart: silent, onBlast: silent });
    this.spells = new SpellSystem({
      player: { position, aimSpot: this.spot, aimOf: () => null, animator: { castKind: 'slam', channel: 0 } },
      arena, vfx, combat, events, sky: { setDusk: silent }, onPulse: silent, tierOf: (id) => context.tierOf(id),
    });
    this.group.add(this.skin.object, this.sword.group, this.dragon.group, this.spells.group);
  }

  /** Chiêu Q của skin đang mặc, mạnh theo máu đã mất như của người chơi. */
  slam(aimX: number, aimZ: number): void {
    const { player, attacks, vfx, isFiveElements } = this.context;
    const ratio = attacks.cloneRatio;
    if (ratio <= 0) return;
    const { id, weapon: { slam: { damage, radius, color } } } = player.preset;
    const bonus = fistBonus(player.currentHp / player.maxHp);
    const base = damage * (1 + bonus) * this.context.stats.damage * ratio;
    const isFive = isFiveElements();
    const position = attacks.phantomAt;
    if (SKIN_Q[id] === 'fist') {
      const fury = bonus / UNYIELDING_FIST.maxBonus;
      const reach = radius * (isFive ? FIVE_FIST_REACH : 1);
      vfx.fistQuake(position, reach, color, fury);
      this.combat.strike({
        origin: position, reach, damage: base, knockback: 8 + 4 * fury, color, source: 'slam',
        elements: isFive ? FIVE_ELEMENTS : undefined,
      });
    } else if (SKIN_Q[id] === 'banner') {
      this.aimAt();
      this.skin.castBanner(this.spot.x, this.spot.y, base, isFive);
    } else {
      this.skin.castSwords(aimX, aimZ, base, isFive);
    }
  }

  swordStrike(aimX: number, aimZ: number): void {
    const power = this.power;
    if (power > 0) this.sword.launch(aimX, aimZ, power);
  }

  dragonPalm(aimX: number, aimZ: number): void {
    const power = this.power;
    if (power > 0) this.dragon.launch(aimX, aimZ, power);
  }

  castSpell(id: SpellId, aimX: number, aimZ: number): void {
    const power = this.power;
    if (power <= 0) return;
    this.aimAt();
    this.spells.cast(id, aimX, aimZ, power);
  }

  update(dt: number, frame: FrameContext): void {
    this.skin.update(dt, frame);
    this.sword.update(dt, frame);
    this.dragon.update(dt, frame);
    this.spells.update(dt, frame);
  }

  reset(): void {
    this.skin.reset();
    this.sword.reset();
    this.dragon.reset();
    this.spells.reset();
  }

  dispose(): void {
    this.skin.dispose();
  }

  /** Hệ số sát thương đưa vào chiêu: chỉ số của người chơi nhân phần lực của phân thân. */
  private get power(): number {
    return this.context.stats.damage * this.context.attacks.cloneRatio;
  }

  private aimAt(): void {
    const { player, attacks, arena: { halfSize } } = this.context;
    const { x, y } = player.aimSpot;
    this.spot.set(
      THREE.MathUtils.clamp(x + attacks.phantomAt.x - player.position.x, -halfSize, halfSize),
      THREE.MathUtils.clamp(y + attacks.phantomAt.z - player.position.z, -halfSize, halfSize),
    );
  }
}

/** Bọc `CombatSystem`: đòn đi qua đây ghi công cho phân thân và không kích hoạt thẻ khác. Không tạo closure theo từng đòn. */
function guard(combat: CombatSystem, attacks: BoonAttacks): SkillCombat {
  let wasDealing = false;
  const enter = (): void => {
    wasDealing = attacks.isDealing;
    attacks.isDealing = true;
    combat.credit = 'than_ngoai';
  };
  const leave = (): void => {
    combat.credit = null;
    attacks.isDealing = wasDealing;
  };
  return {
    strike(strike) {
      enter();
      const hits = combat.strike(strike);
      leave();
      return hits;
    },
    blast(blast, color, source, style, fallbackX) {
      enter();
      combat.blast(blast, color, source, style, fallbackX);
      leave();
    },
    pierce(hit, color, source, style) {
      enter();
      combat.pierce(hit, color, source, style);
      leave();
    },
    hurt(target, hit, color, source, style) {
      enter();
      const isHurt = combat.hurt(target, hit, color, source, style);
      leave();
      return isHurt;
    },
    findTargets: combat.findTargets.bind(combat),
    angleTo: combat.angleTo.bind(combat),
  };
}

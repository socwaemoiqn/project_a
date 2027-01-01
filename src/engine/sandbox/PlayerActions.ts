/**
 * @file Biến đòn chém, chiêu, lướt, đỡ và trúng đòn của người chơi thành sát thương, hình ảnh, âm thanh, rung và khựng, cả hiệu ứng sống lại của thẻ Bất Diệt.
 * `SandboxEngine` nối các hook của `CharacterController` vào đây; sát thương đi qua `CombatSystem`,
 * `SwordStrikeSystem`, `DragonSystem`, `BaguaSystem`, `FreezeSystem`, `SpellSystem` và `SkinSkillSystem`; `RainSystem` giữ cơn mưa.
 */
import * as THREE from 'three';
import { DRAGON_PALM } from '../../data/dragonPalm';
import { FIVE_ELEMENT_COLORS, FIVE_ELEMENTS, FIVE_FIST_REACH } from '../../data/fiveElements';
import { FREEZE_SPELL } from '../../data/freezeSpell';
import { WHITE_HAIR } from '../../data/whiteHair';
import { RAIN_SPELL } from '../../data/rainSpell';
import { FROST_SWORD, qTitle, SKIN_Q } from '../../data/skinSkills';
import type { SpellId } from '../../data/spells';
import type { StatId } from '../../data/stats';
import { SWORD_STRIKE } from '../../data/swordStrike';
import { fistBonus, UNYIELDING_FIST } from '../../data/unyieldingFist';
import type { CharacterController, HitResult, IncomingHit } from '../character/CharacterController';
import type { AudioSFX } from '../core/AudioSFX';
import type { EngineEvents, EventBus } from '../core/EventBus';
import type { BaguaSystem } from '../systems/BaguaSystem';
import type { BoonAttacks } from '../systems/BoonAttacks';
import type { CombatSystem } from '../systems/CombatSystem';
import type { DragonSystem } from '../systems/DragonSystem';
import type { FreezeSystem } from '../systems/FreezeSystem';
import type { GameSystem } from '../systems/GameSystem';
import type { RainSystem } from '../systems/RainSystem';
import type { SkinSkillSystem } from '../systems/SkinSkillSystem';
import type { SpellSystem } from '../systems/SpellSystem';
import type { SwordStrikeSystem } from '../systems/SwordStrikeSystem';
import type { DamageNumbers } from './DamageNumbers';
import type { VFXManager } from './VFXManager';

export interface PlayerActionsContext {
  bus: EventBus;
  audio: AudioSFX;
  player: CharacterController;
  boons: BoonAttacks;
  camera: THREE.Camera;
  combat: CombatSystem;
  sword: SwordStrikeSystem;
  dragon: DragonSystem;
  bagua: BaguaSystem;
  freezeSpell: FreezeSystem;
  rain: RainSystem;
  spells: SpellSystem;
  skinSkills: SkinSkillSystem;
  vfx: VFXManager;
  numbers: DamageNumbers;
  stats: Readonly<Record<StatId, number>>;
  /** Đang đủ ngũ hành, chiêu Q đổi sang bản ngũ hành của skin. */
  isFiveElements(): boolean;
  shake(amount: number): void;
  /** Khựng game lại chừng này giây thực. */
  freeze(seconds: number): void;
}

/** Tên chiêu hiện ở độ cao này, ngay trên đầu nhân vật. */
const TITLE_HEIGHT = 3;

/**
 * Biến hành động của nhân vật thành đòn đánh, hình ảnh, âm thanh, rung và khựng. `SandboxEngine` nối các hook của
 * `CharacterController` vào đây. Đòn chém và chiêu lấy chỉ số từ preset, rồi nhân với hệ số trong `StatSheet`.
 */
export class PlayerActions implements GameSystem {
  private readonly headPoint = new THREE.Vector3();

  constructor(private readonly context: PlayerActionsContext) {}

  /** Vệt chỉ hướng lúc vận Nhất Kiếm Trảm và Giáng Long Chưởng, linh khí dồn về tay khi vận quyền lúc máu thấp, và vệt sáng dọc thân người trong lúc lướt. */
  update(): void {
    const { player: { position, preset, isDashing, animator }, player, sword, dragon, vfx } = this.context;
    const swordAim = player.aimOf('sword');
    if (swordAim) sword.showAim(position.x, position.z, swordAim.x, swordAim.y, animator.channel);
    else sword.aimLane.hide();
    const dragonAim = player.aimOf('dragon');
    if (dragonAim) dragon.showAim(position.x, position.z, dragonAim.x, dragonAim.y, animator.channel);
    // Rồng còn xoay quanh người thì `DragonSystem` giữ vệt này.
    else if (!dragon.isOrbiting) dragon.aimLane.hide();
    if (animator.castKind === 'slam' && animator.channel > 0) {
      const bonus = this.fistBonus;
      if (bonus >= UNYIELDING_FIST.showFrom) vfx.fistCharge(position.x, position.z, preset.weapon.slam.color, bonus / UNYIELDING_FIST.maxBonus);
    }
    if (!isDashing) return;
    for (let y = 0.3; y < 1.9; y += 0.4) vfx.trail(position.x, y, position.z, preset.guardColor);
  }

  /** Không giữ trạng thái nào của ván. */
  reset(): void {}

  /** @param aimX,aimZ hướng chém, đã chuẩn hoá */
  attack(step: 0 | 1, aimX: number, aimZ: number): void {
    const { player, camera, vfx, audio, combat, stats, shake, freeze } = this.context;
    const { reach, halfArc, damage, slashColor } = player.preset.weapon;
    const isSeal = player.rig.isWhiteLook;
    const color = isSeal ? WHITE_HAIR.strikeColor : slashColor;
    // Đối diện hẳn camera, không ngả theo tấm phẳng của nhân vật, để góc chéo trên màn hình khớp với hướng trên sàn.
    // Bạch phát không cầm kiếm: ba nhịp combo lần lượt là điểm chỉ, chưởng, đại ấn.
    if (isSeal) vfx.sealStrike(player.position, camera.quaternion, aimX, aimZ, ((player.animator.comboCount + 2) % 3) as 0 | 1 | 2, reach, color);
    else vfx.slash(player.position, camera.quaternion, aimX, aimZ, step, reach, color);
    audio.play('swing');
    this.context.boons.onAttack(aimX, aimZ);
    const arc = { halfAngle: halfArc, aimX, aimZ };
    if (combat.strike({ reach, arc, damage: damage * stats.damage, knockback: 4, color, source: 'slash' }) === 0) return;
    audio.play('impact');
    shake(0.22);
    freeze(0.05);
  }

  /** Phần sát thương cộng thêm của Bất Khuất Quyền với lượng máu hiện tại. */
  private get fistBonus(): number {
    const { currentHp, maxHp } = this.context.player;
    return fistBonus(currentHp / maxHp);
  }

  /**
   * Chiêu Q của skin đang mặc. Máu càng thấp đòn càng mạnh, với mọi skin.
   * @param aimX,aimZ hướng ngắm, chỉ chiêu có hướng mới đọc
   */
  slam(aimX: number, aimZ: number): void {
    const { player, skinSkills, boons, audio, stats } = this.context;
    const kind = SKIN_Q[player.preset.id];
    if (kind === 'fist') {
      this.fist();
      return;
    }
    const { color, damage, radius } = player.preset.weapon.slam;
    const isFive = this.context.isFiveElements();
    const bonus = this.fistBonus;
    const base = damage * (1 + bonus);
    if (bonus / UNYIELDING_FIST.maxBonus >= 0.5) audio.play('fistFury');
    if (kind === 'banner') {
      const { x, y } = player.aimSpot;
      boons.onSlam(radius, base, 6, color, x, y);
      skinSkills.castBanner(x, y, base * stats.damage, isFive);
    } else {
      // Dư chấn nổ ở giữa hình quạt.
      const { position } = player;
      boons.onSlam(radius, base, 6, FROST_SWORD.color, position.x + (aimX * FROST_SWORD.range) / 2, position.z + (aimZ * FROST_SWORD.range) / 2);
      skinSkills.castSwords(aimX, aimZ, base * stats.damage, isFive);
    }
  }

  /** Bất Khuất Quyền. Màu theo skin, còn hình to dần, tiếng và rung nặng dần theo máu đã mất. */
  private fist(): void {
    const { player, vfx, audio, combat, stats, shake, freeze } = this.context;
    const { color, damage } = player.preset.weapon.slam;
    const isFive = this.context.isFiveElements();
    const radius = player.preset.weapon.slam.radius * (isFive ? FIVE_FIST_REACH : 1);
    const bonus = this.fistBonus;
    const fury = bonus / UNYIELDING_FIST.maxBonus;
    vfx.fistQuake(player.position, radius, color, fury);
    audio.play('fist');
    if (isFive) FIVE_ELEMENTS.forEach((element, index) => vfx.shockwave(player.position.x, player.position.z, radius * (1 - index * 0.14), FIVE_ELEMENT_COLORS[element]));
    if (fury >= 0.5) audio.play('fistFury');
    shake(0.65 + 0.35 * fury);
    this.context.boons.onSlam(radius, damage * (1 + bonus), 8 + 4 * fury, color);
    const hits = combat.strike({
      reach: radius, damage: damage * (1 + bonus) * stats.damage, knockback: 8 + 4 * fury, color, source: 'slam',
      elements: isFive ? FIVE_ELEMENTS : undefined,
    });
    if (hits > 0) freeze(0.07 + 0.05 * fury);
  }

  swordStrike(aimX: number, aimZ: number): void {
    const { player: { position }, sword, vfx, audio, stats, shake } = this.context;
    sword.launch(aimX, aimZ, stats.damage);
    vfx.impact(position.x + aimX * 0.7, 0.9, position.z + aimZ * 0.7 + 0.2, Math.sign(aimX), SWORD_STRIKE.color, 1.3);
    audio.play('swordQi');
    shake(0.25);
  }

  dragonPalm(aimX: number, aimZ: number): void {
    const { player: { position, facing }, dragon, vfx, audio, stats, shake } = this.context;
    dragon.launch(aimX, aimZ, stats.damage);
    vfx.impact(position.x + facing * 0.6, 1, position.z + 0.2, facing, DRAGON_PALM.color, 1.8);
    vfx.mistRing(position.x, position.z, 0.4, 8);
    audio.play('dragon');
    shake(0.35);
  }

  baguaStart(): void {
    this.announce('bagua');
    this.context.bagua.begin(this.context.stats.damage);
  }

  baguaBlast(): void {
    const { audio, bagua, shake, freeze } = this.context;
    this.announce('baguaBlast');
    audio.play('baguaBlast');
    shake(1);
    freeze(0.1);
    // Gây sát thương sau cùng, vì đòn này có thể hạ boss và kết thúc ván.
    bagua.explode();
  }

  freezeSpell(): void {
    const { player: { position }, freezeSpell, vfx, audio, shake } = this.context;
    freezeSpell.cast();
    vfx.flashLight(position.x, 1.2, position.z, FREEZE_SPELL.color, 10);
    vfx.mistRing(position.x, position.z, 0.5, 12);
    audio.play('freeze');
    shake(0.4);
  }

  rain(): void {
    const { player: { position }, rain, vfx, audio, shake } = this.context;
    rain.cast();
    vfx.shockwave(position.x, position.z, 3, RAIN_SPELL.color);
    vfx.flashLight(position.x, 1.5, position.z, RAIN_SPELL.color, 10);
    audio.play('rain');
    shake(0.3);
  }

  /** Chiêu trong `SPELLS`: hình, tiếng và rung của từng nhịp do `SpellSystem` lo. */
  castSpell(id: SpellId, aimX: number, aimZ: number): void {
    const { spells, stats } = this.context;
    spells.cast(id, aimX, aimZ, stats.damage);
  }

  dash(): void {
    const { player: { position, facing }, vfx, audio } = this.context;
    vfx.mistPuff(position.x, position.z, facing);
    vfx.mistRing(position.x, position.z, 0.25, 6);
    audio.play('dash');
  }

  footstep(foot: -1 | 1): void {
    const { player: { position, facing, animator }, vfx, audio } = this.context;
    audio.play('step');
    if (animator.state === 'MOVE') vfx.mistPuff(position.x + foot * 0.12, position.z, facing);
  }

  /** Thẻ Bất Diệt vừa cho đứng dậy. */
  reviveByPact(): void {
    const { player: { position: { x, z } }, vfx, audio, shake, freeze } = this.context;
    vfx.shockwave(x, z, 3, 0xffd27a);
    vfx.sparkBurst(x, 1, z + 0.2, 0, 40, 0xffd27a);
    vfx.flashLight(x, 1.4, z, 0xffd27a, 12);
    audio.play('breakthrough');
    shake(0.7);
    freeze(0.15);
  }

  guardBreak(): void {
    const { player: { position, preset }, vfx, audio, shake } = this.context;
    vfx.sparkBurst(position.x, 1, position.z + 0.2, 0, 26, preset.guardColor);
    audio.play('guardBreak');
    shake(0.5);
  }

  hit(result: Exclude<HitResult, 'IGNORED'>, hit: IncomingHit, damage: number): void {
    const { player: { position, facing }, vfx, numbers, audio, shake, freeze } = this.context;
    const from = -Math.sign(hit.directionX) || facing;
    if (result === 'PERFECT_BLOCK') {
      this.context.boons.onPerfectBlock();
      vfx.sparkBurst(position.x + from * 0.6, 1, position.z + 0.2, 0, 34, 0xffe9a8);
      vfx.impact(position.x + from * 0.6, 1, position.z + 0.3, from, 0xffe9a8, 1.9);
      vfx.guardImpact();
      freeze(0.09);
      audio.play('clang');
      audio.play('perfect');
      shake(0.4);
    } else if (result === 'BLOCK_IMPACT') {
      vfx.sparkBurst(position.x + from * 0.6, 0.9, position.z + 0.2, from, 22, 0xffc93d);
      vfx.impact(position.x + from * 0.6, 0.9, position.z + 0.3, from, 0xffc93d, 1.1);
      numbers.spawn(position.x, 1.9, position.z + 0.3, damage, 0x9fd4ff, 0.85);
      freeze(0.05);
      vfx.guardImpact();
      audio.play('clang');
      shake(0.3);
    } else if (result === 'CRUSHED') {
      vfx.sparkBurst(position.x, 1.1, position.z + 0.2, 0, 34, 0xffd45a);
      vfx.mistRing(position.x, position.z, 0.7, 12);
      if (damage > 0) numbers.spawn(position.x, 1.9, position.z + 0.3, damage, 0xff5a4a);
      freeze(0.08);
      audio.play('hurt');
      shake(0.6);
    } else {
      vfx.sparkBurst(position.x + from * 0.25, 1, position.z + 0.2, -from, 10, 0xff5a4a);
      numbers.spawn(position.x, 1.9, position.z + 0.3, damage, 0xff5a4a);
      audio.play('hurt');
      shake(0.45);
    }
  }

  /** Độc vừa làm mất máu một nhịp. */
  poisonTick(): void {
    const { player: { position }, vfx } = this.context;
    vfx.sparkBurst(position.x, 1.1, position.z + 0.2, 0, 4, 0x8fe35a);
  }

  death(): void {
    const { player: { position, preset }, vfx, audio, shake } = this.context;
    vfx.sparkBurst(position.x, 1, position.z, 0, 40, preset.guardColor);
    vfx.mistRing(position.x, position.z, 0.5, 14);
    vfx.flashLight(position.x, 1.2, position.z, preset.guardColor, 12);
    audio.play('guardBreak');
    shake(0.8);
  }

  /** Báo cho UI tên chiêu đang thi triển, kèm vị trí trên đầu nhân vật. */
  announce(title: EngineEvents['skill:title']['title']): void {
    const { player, camera, bus } = this.context;
    const { position } = player;
    const { x, y } = this.headPoint.set(position.x, TITLE_HEIGHT, position.z).project(camera);
    bus.emit('skill:title', { title: title === 'slam' ? qTitle(player.preset.id, this.context.isFiveElements()) : title, x: (x + 1) / 2, y: (1 - y) / 2 });
  }
}

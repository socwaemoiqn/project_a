/**
 * @file Bạn chơi trong trận chung: nhân vật, kỹ năng thường, các chiêu Q, E, R và phản hồi của những đòn đó. Tạo một lần
 * ở trận chung đầu tiên rồi dùng lại; phần rung và khựng hình chỉ thuộc về máy của người đó nên bỏ ở đây.
 * `SandboxEngine` tạo, `CoopFlow` đặt vào sân, `CoopCards` giữ cấp và thẻ.
 */
import type * as THREE from 'three';
import type { PresetId } from '../../data/characterConfig';
import { EVOLVED_TITLES, isManualSpell, type ManualSpellId } from '../../data/manuals';
import type { SpellId } from '../../data/spells';
import { CharacterController, type CharacterModifiers, type CollisionWorld } from '../character/CharacterController';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { AudioSFX } from '../core/AudioSFX';
import type { EventBus } from '../core/EventBus';
import type { RunEvents } from '../core/RunEvents';
import { SwitchIntent, TickIntent } from '../core/TickIntent';
import { BaguaSystem } from '../systems/BaguaSystem';
import type { BoonAttacks } from '../systems/BoonAttacks';
import type { BoonSystem } from '../systems/BoonSystem';
import type { CloneArts } from '../systems/CloneArts';
import type { CombatSystem } from '../systems/CombatSystem';
import { DragonSystem } from '../systems/DragonSystem';
import { FreezeSystem } from '../systems/FreezeSystem';
import type { GameSystem } from '../systems/GameSystem';
import type { HordeCondition } from '../systems/HordeCondition';
import { RainSystem } from '../systems/RainSystem';
import { SkillSystem } from '../systems/SkillSystem';
import { SkinSkillSystem, type SkinSkillContext } from '../systems/SkinSkillSystem';
import { SpellSystem } from '../systems/SpellSystem';
import type { StatSheet } from '../systems/StatSheet';
import { SwordStrikeSystem } from '../systems/SwordStrikeSystem';
import type { TribulationSystem } from '../systems/TribulationSystem';
import type { UpgradeSystem } from '../systems/UpgradeSystem';
import type { ArenaBuilder } from './ArenaBuilder';
import type { DamageNumbers } from './DamageNumbers';
import { PlayerActions } from './PlayerActions';
import type { SkyMood } from './SkyMood';
import type { VFXManager } from './VFXManager';

export interface CoopPartnerContext {
  bus: EventBus;
  events: RunEvents;
  audio: AudioSFX;
  assets: AssetRegistry;
  world: CollisionWorld;
  arena: ArenaBuilder;
  vfx: VFXManager;
  numbers: DamageNumbers;
  camera: THREE.Camera;
  combat: CombatSystem;
  enemies: ConstructorParameters<typeof FreezeSystem>[0]['enemies'];
  horde: HordeCondition;
  sky: SkyMood;
  environment: SkinSkillContext['environment'];
  conduct: SkinSkillContext['conduct'];
  modifiers: CharacterModifiers;
  stats: StatSheet;
  upgrades: UpgradeSystem;
  /** Bậc tiến hóa chiêu theo ô lưu của người này. */
  tierOf(id: SpellId | ManualSpellId): number;
  /** Người này vừa mất máu vì một đòn. */
  countHit(): void;
  /** Thiên Phạt của riêng người này, theo số Thẻ Nghịch Thiên họ đã lấy. */
  createTribulation(player: CharacterController): TribulationSystem;
  /** Cơ Duyên của riêng người này: thẻ, phần đánh của thẻ và chiêu của phân thân. */
  createBoons(player: CharacterController): { boons: BoonSystem; attacks: BoonAttacks; clones: CloneArts };
}

export interface CoopPartner {
  readonly player: CharacterController;
  /** Nguồn nút bấm, đổi theo từng trận. */
  readonly intent: SwitchIntent;
  readonly skills: SkillSystem;
  /** Các chiêu, theo đúng thứ tự cập nhật của người chơi ở máy này. */
  readonly arts: readonly GameSystem[];
  readonly rain: RainSystem;
  readonly tribulation: TribulationSystem;
  readonly boons: BoonSystem;
  /** Phần đánh của thẻ Cơ Duyên, chỉ chạy khi người này còn đứng. */
  readonly gifts: readonly GameSystem[];
  readonly actions: PlayerActions;
  readonly objects: readonly THREE.Object3D[];
  dispose(): void;
}

const NOTHING = (): void => {};

export function createCoopPartner(context: CoopPartnerContext, preset: PresetId): CoopPartner {
  const { bus, events, audio, assets, world, arena, vfx, numbers, camera, combat, enemies, horde, sky, modifiers, stats, upgrades } = context;
  const intent = new SwitchIntent(new TickIntent());
  let actions!: PlayerActions;
  let cards!: ReturnType<CoopPartnerContext['createBoons']>;
  const player = new CharacterController(assets, preset, intent, world, {
    onAttack: (step, aimX, aimZ) => actions.attack(step, aimX, aimZ),
    onSlam: (aimX, aimZ) => {
      cards.attacks.onSkillCast();
      actions.slam(aimX, aimZ);
      cards.clones.slam(aimX, aimZ);
    },
    onSwordStrike: (aimX, aimZ) => {
      cards.attacks.onSkillCast();
      actions.swordStrike(aimX, aimZ);
      cards.clones.swordStrike(aimX, aimZ);
    },
    onDragonPalm: (aimX, aimZ) => {
      cards.attacks.onSkillCast();
      actions.dragonPalm(aimX, aimZ);
      cards.clones.dragonPalm(aimX, aimZ);
    },
    onBaguaStart: () => {
      cards.attacks.onSkillCast();
      actions.baguaStart();
    },
    onBaguaBlast: () => actions.baguaBlast(),
    onFreeze: () => {
      cards.attacks.onSkillCast();
      actions.freezeSpell();
    },
    onRain: () => {
      cards.attacks.onSkillCast();
      actions.rain();
    },
    onSpell: (id, aimX, aimZ) => {
      cards.attacks.onSkillCast();
      actions.castSpell(id, aimX, aimZ);
      cards.clones.castSpell(id, aimX, aimZ);
    },
    onCast: (kind) => {
      // Bát Hoang Lục Hợp chỉ hiện tên khi bắt đầu dịch chuyển.
      if (kind !== 'bagua') actions.announce(isManualSpell(kind) && context.tierOf(kind) > 0 ? EVOLVED_TITLES[kind] : kind);
    },
    onDash: () => actions.dash(),
    onHit: (result, hit, damage) => {
      actions.hit(result, hit, damage);
      if ((result === 'HIT' || result === 'CRUSHED') && !hit.isLingering) context.countHit();
    },
    onPoison: (event) => { if (event === 'tick') actions.poisonTick(); },
    onGuardBreak: () => actions.guardBreak(),
    onFootstep: NOTHING, onStateChange: NOTHING, onComboChange: NOTHING, onHpChange: NOTHING, onDodge: NOTHING, onDeath: NOTHING,
    onLethal: () => {
      const ratio = upgrades.useRevive();
      if (ratio > 0) actions.reviveByPact();
      return ratio;
    },
    canHeal: () => !upgrades.blocksHealing,
  }, modifiers, (id) => upgrades.isUnlocked(id));

  const skills = new SkillSystem({ player, arena, vfx, combat, stats: stats.values, levels: upgrades.skillLevels, onFire: NOTHING });
  const skinSkills = new SkinSkillSystem({
    player, vfx, shake: NOTHING, combat, environment: context.environment, conduct: context.conduct, playSound: (name) => audio.play(name),
  });
  const sword = new SwordStrikeSystem({ player, arena, vfx, combat, isEvolved: () => context.tierOf('sword') > 0 });
  const dragon = new DragonSystem({ player, arena, vfx, combat, onDepart: () => audio.play('dash'), onBlast: () => audio.play('slam') });
  const bagua = new BaguaSystem({ player, arena, vfx, combat, onBlink: () => audio.play('blink') });
  const freezeSpell = new FreezeSystem({ player, arena, enemies, vfx, combat, onBurst: () => audio.play('freezeBurst') });
  const rain = new RainSystem({ player, horde, sky, stats, onChange: () => player.refreshModifiers() });
  const spells = new SpellSystem({ player, arena, vfx, combat, events, sky, tierOf: (id) => context.tierOf(id), onPulse: ({ sound }) => audio.play(sound) });
  cards = context.createBoons(player);
  actions = new PlayerActions({
    bus, audio, player, camera, vfx, numbers, combat, stats: stats.values, sword, dragon, bagua, freezeSpell, rain, spells, skinSkills,
    boons: cards.attacks, isFiveElements: () => false, shake: NOTHING, freeze: NOTHING,
  });
  const tribulation = context.createTribulation(player);
  const arts: readonly GameSystem[] = [skinSkills, sword, dragon, bagua, freezeSpell, rain, spells, tribulation];
  const objects = [skills.object, skinSkills.object, sword.aimLane.mesh, dragon.aimLane.mesh, sword.group, dragon.group, bagua.group, freezeSpell.group, rain.group, spells.group, cards.attacks.group, cards.clones.group];
  const gifts: readonly GameSystem[] = [cards.boons, cards.attacks, cards.clones];
  return {
    player, intent, skills, arts, rain, tribulation, boons: cards.boons, gifts, actions, objects,
    dispose: () => {
      for (const system of [...arts, ...gifts]) system.dispose?.();
      player.dispose();
    },
  };
}

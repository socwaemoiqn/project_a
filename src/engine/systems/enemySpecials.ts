/**
 * @file Cách chạy của từng kiểu đòn riêng: vồ, dậm, toả đạn, bắn thẳng, Huyết Trận, dịch chuyển chém, gọi lôi kiếp; chiêu Tâm ma mượn ở mimicSpecials.ts; sáu đòn của rồng nằm ở serpentSpecials.ts. Mỗi kiểu lo vùng cảnh báo, lúc tung đòn và tư thế.
 * Vồ liền (`repeat`), tự nổ (`burst`) và vũng độc (`pool`, `VenomPools`) cũng ở đây.
 * Đòn khai `art` thì thêm hình riêng qua `MoveEffects`: mưa lửa, lá bùa, xoay chuỳ, đá văng, mũi tên giương sẵn.
 * `EnemyAttackSystem` gọi tới; số liệu ở `specials` trong enemies.json. Kiểu đòn mới thì thêm một behavior ở đây.
 */
import type { EnemySpecial, SpecialKind } from '../../data/enemies';
import type { CharacterController } from '../character/CharacterController';
import type { Enemy, SpecialPose } from '../entities/Enemy';
import type { MoveEffects } from '../entities/MoveEffects';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { EnemyBulletSystem } from './EnemyBulletSystem';
import type { MimicArts } from './MimicArts';
import { mimic } from './mimicSpecials';
import type { SkyStrikes } from './SkyStrikes';
import type { VenomPools } from './VenomPools';
import { coil, dive, guardCrush, orbLink, skyFall, tailSweep } from './serpentSpecials';

export interface SpecialContext {
  player: CharacterController;
  arena: ArenaBuilder;
  combat: CombatSystem;
  vfx: VFXManager;
  /** Hình riêng của đòn quái (`art`). */
  effects: MoveEffects;
  /** Vũng độc trên sàn, cho đòn `pool`. */
  pools: VenomPools;
  bullets: EnemyBulletSystem;
  /** Thiên lôi dùng chung với Thiên Phạt, cho đòn `thunder`. */
  strikes: SkyStrikes;
  /** Hình chiêu của người chơi, cho đòn `mimic`. */
  mimic: MimicArts;
  /** Thời gian của frame đang chạy, `AttackSlot` ghi. */
  dt: number;
  /** Một con vừa bắt đầu lấy đà. */
  onWarning(special: EnemySpecial): void;
  /** Đòn vừa tung ra: bật nhảy, dậm xuống, hoặc xả một loạt đạn. */
  onStrike(special: EnemySpecial): void;
}

/** Một đòn đang diễn ra. */
export interface EnemyAttack {
  readonly enemy: Enemy;
  /** Con quái thật đứng sau đòn, để đạn bị phản biết bay về đâu. Thường chính là `enemy`. */
  readonly owner: Enemy;
  /** Đòn này đã trúng người chơi, nên không trúng thêm lần nữa. */
  hasHit: boolean;
  /** Vùng cảnh báo bám theo người chơi đã khoá khi còn bao nhiêu giây, -1 là chưa khoá. */
  lockedAt: number;
  /** Số loạt đạn đã bắn, hoặc số vòng đã nổ. */
  volleys: number;
  /** Mốc `Enemy.specialTime` mà bước hiện tại bắt đầu, cho đòn nhiều bước tự dùng. */
  since: number;
  /** Các vùng cảnh báo đã hiện, theo thứ tự hiện. */
  readonly warnings: readonly Telegraph[];
  /** Thêm một vùng cảnh báo đỏ. Gọi được nhiều lần cho một đòn; mọi vùng tự ẩn khi lấy đà xong và khi đòn kết thúc. */
  warnCircle(x: number, z: number, radius: number): void;
  /** Vòng tròn chừa trống trong bán kính `inner`. */
  warnRing(x: number, z: number, radius: number, inner: number): void;
  warnLane(x: number, z: number, directionX: number, directionZ: number, length: number, width: number): void;
  /** Hình quạt quanh hướng `angle`, chừa trống trong bán kính `inner`. `halfArc` âm là vùng tô đầy dần theo chiều góc giảm. */
  warnSector(x: number, z: number, radius: number, inner: number, angle: number, halfArc: number): void;
}

export type SpecialOf<K extends SpecialKind> = Extract<EnemySpecial, { kind: K }>;

/** Toàn bộ những gì riêng của một kiểu đòn. Chỉ số nằm ở `specials` trong `enemies.json`. */
export interface SpecialBehavior<S extends EnemySpecial = EnemySpecial> {
  /** Quãng lao, để chốt chỗ dừng ngay lúc nhắm. Bỏ trống là đứng yên tại chỗ. */
  reach?(special: S): number;
  /** Hiện các vùng nguy hiểm. Hướng và gốc của đòn đã khoá ở `enemy.aim*`. */
  warn(attack: EnemyAttack, special: S): void;
  /** Mỗi frame trong lúc lấy đà. */
  prepare?(attack: EnemyAttack, special: S, context: SpecialContext): void;
  /** Vừa lấy đà xong. @returns true nếu đòn kết thúc luôn, và khi đó đã gọi `enemy.endSpecial` */
  strike(attack: EnemyAttack, special: S, context: SpecialContext): boolean;
  /** Mỗi frame sau `strike`. @returns như `strike` */
  advance?(attack: EnemyAttack, special: S, context: SpecialContext): boolean;
  /** Đòn bị thứ bên ngoài ngắt (choáng, định thân, gục): dọn phần hình còn dở. */
  cancel?(attack: EnemyAttack, special: S, context: SpecialContext): void;
  /** Dáng của quái, cộng thêm vào dáng thường mỗi frame. */
  pose: SpecialPose;
}

/** Yêu Lang cách người chơi thêm chừng này khi lao qua thì vẫn tính là trúng. */
const POUNCE_MARGIN = 0.12;
/** Từ phần này của thời gian lấy đà, con dậm đất nhảy lên. Chạm đất đúng lúc đòn nổ. */
const SLAM_JUMP = 0.72;
/** Vệt sáng khi lao trải lên tới độ cao này: cú vồ chỉ ở ngang thân, cú húc của con to thì dọc cả người. */
const TRAIL_TOP = { leap: 0.5, charge: 3.2 } as const;

/** Chuỳ quay: số vòng trong lúc lấy đà, và khoảng cách tới thân theo phần của bán kính đòn. */
const SPIN = { turns: 2.5, reach: 0.7, height: 0.6 } as const;
/** Mưa lửa rơi từ độ cao này. */
const FIRE_FALL = 4.5;

/** Thu mình lấy đà. `t` là phần đã qua của thời gian lấy đà, 0..1. */
function crouch(enemy: Enemy, t: number): void {
  enemy.squash += 0.16 * Math.min(1, t * 3);
  enemy.roll -= 0.12 * Math.min(1, t * 3);
}

/** Lao thẳng theo làn đã cảnh báo. */
const pounce: SpecialBehavior<SpecialOf<'pounce'>> = {
  reach: ({ distance }) => distance,
  warn(attack) {
    const { enemy } = attack;
    // Kéo dài thêm một bán kính, vì mép trước của quái chạm tới đó.
    attack.warnLane(enemy.position.x, enemy.position.z, enemy.aimX, enemy.aimZ, enemy.aimDistance + enemy.radius, enemy.radius * 2);
  },
  strike({ enemy }, special, { vfx, effects, onStrike }) {
    onStrike(special);
    if (special.art === 'rock') effects.burst('rock', enemy.position.x, enemy.position.z, 8);
    if (special.art === 'claw') effects.burst('claw', enemy.position.x, enemy.position.z, 3);
    enemy.launch(special.speed);
    if (special.style === 'charge') vfx.mistRing(enemy.position.x, enemy.position.z, enemy.radius, 12);
    return false;
  },
  advance(attack, special, { player, arena, combat, vfx, effects }) {
    const { enemy } = attack;
    const { x, z } = enemy.position;
    // Đang ngắm lại giữa hai lần vồ.
    if (attack.since === 1) {
      const regroup = special.regroup ?? 0;
      const warning = attack.warnings[attack.warnings.length - 1];
      warning.setProgress(enemy.specialTime / regroup);
      if (enemy.specialTime < regroup) return false;
      warning.hide();
      attack.since = 0;
      attack.hasHit = false;
      effects.burst('claw', x, z, 3);
      enemy.launch(special.speed);
      return false;
    }
    if (special.art === 'rock') {
      effects.burst('rock', x, z, 1);
      vfx.mistPuff(x, z, enemy.facing);
    }
    for (let y = 0.45; y < TRAIL_TOP[special.style]; y += 0.7) vfx.trail(x, y, z, enemy.definition.color);
    const gap = Math.hypot(player.position.x - x, player.position.z - z);
    if (!attack.hasHit && gap <= enemy.radius + player.preset.radius + POUNCE_MARGIN) {
      // Người chơi đang bất tử thì quái lao xuyên qua, và không trúng lại khi hết bất tử.
      attack.hasHit = true;
      const { damage, knockback } = special;
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: enemy.aimX, directionZ: enemy.aimZ });
    }
    // Đòn vừa bị đỡ hoàn hảo thì đã kết thúc rồi.
    if (!enemy.isCharging || enemy.specialTime < enemy.aimDistance / special.speed) return false;
    if (attack.volleys + 1 < (special.repeat ?? 1)) {
      attack.volleys++;
      attack.since = 1;
      enemy.aimAt(player.position.x, player.position.z, arena.halfSize - enemy.radius, special.distance);
      enemy.launch();
      attack.warnLane(enemy.position.x, enemy.position.z, enemy.aimX, enemy.aimZ, enemy.aimDistance + enemy.radius, enemy.radius * 2);
      return false;
    }
    enemy.endSpecial();
    return true;
  },
  pose(enemy, special, t) {
    if (special.kind !== 'pounce') return;
    if (enemy.specialPhase === 'WINDUP' || !enemy.isCharging) {
      crouch(enemy, enemy.specialPhase === 'WINDUP' ? t : 1);
    } else if (special.style === 'charge') {
      enemy.roll += 0.28;
    } else {
      const flown = Math.min(1, (enemy.specialTime * special.speed) / Math.max(0.01, enemy.aimDistance));
      enemy.lift += Math.sin(flown * Math.PI) * 0.5;
      enemy.roll += 0.3 * (1 - flown * 2);
    }
  },
};

/** Dậm đất quanh mình. */
const slam: SpecialBehavior<SpecialOf<'slam'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.position.x, attack.enemy.position.z, radius);
  },
  prepare({ enemy }, { art, radius, windup }, { effects, vfx }) {
    if (art !== 'spin') return;
    const t = enemy.specialTime / windup;
    // Quay nhanh dần: hai đầu chuỳ đối nhau.
    for (let i = 0; i < 2; i++) {
      const angle = t * t * SPIN.turns * Math.PI * 2 + i * Math.PI;
      const x = enemy.aimOriginX + Math.cos(angle) * radius * SPIN.reach;
      const z = enemy.aimOriginZ + Math.sin(angle) * radius * SPIN.reach;
      effects.hold('mace', x, SPIN.height, z, angle, 0.5);
      vfx.trail(x, SPIN.height, z, enemy.definition.color);
    }
  },
  strike({ enemy }, special, { player, combat, vfx, effects, onStrike }) {
    onStrike(special);
    if (special.art === 'spin') {
      effects.burst('splinter', enemy.aimOriginX, enemy.aimOriginZ, 14);
      vfx.mistRing(enemy.aimOriginX, enemy.aimOriginZ, special.radius, 18);
    }
    // Kết thúc trước khi gây sát thương: nếu bị đỡ thì cú choáng phải còn nguyên tác dụng.
    enemy.endSpecial();
    const { aimOriginX: x, aimOriginZ: z } = enemy;
    const { damage, knockback, radius } = special;
    vfx.groundSlam(x, z, radius, enemy.definition.color);
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    if (Math.hypot(dx, dz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
    }
    return true;
  },
  pose(enemy, special, t) {
    if (special.kind === 'slam' && special.art === 'spin') {
      // Xoay người: lật hình nhanh dần thay cho cú nhảy.
      crouch(enemy, t);
      if (t > 0.3) enemy.facing = Math.sin(t * t * SPIN.turns * Math.PI * 4) >= 0 ? 1 : -1;
      return;
    }
    if (t > SLAM_JUMP) enemy.lift += Math.sin(((t - SLAM_JUMP) / (1 - SLAM_JUMP)) * Math.PI) * 0.7;
    else crouch(enemy, t);
  },
};

/** Phồng lên rồi tự nổ quanh chỗ đứng, và chết luôn. */
const burst: SpecialBehavior<SpecialOf<'burst'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.position.x, attack.enemy.position.z, radius);
  },
  strike({ enemy }, special, { player, combat, vfx, effects, onStrike }) {
    onStrike(special);
    enemy.endSpecial();
    const { aimOriginX: x, aimOriginZ: z } = enemy;
    const { damage, knockback, radius } = special;
    vfx.groundSlam(x, z, radius, enemy.definition.color);
    vfx.flashLight(x, 1, z, enemy.definition.color, 10);
    effects.burst('soul', x, z, 14);
    enemy.vanish();
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    if (Math.hypot(dx, dz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
    }
    return true;
  },
  pose(enemy, _, t) {
    // Phồng to dần và chớp nhanh dần.
    enemy.squash -= 0.3 * t;
    if (enemy.flash <= 0) enemy.flash = Math.sin(t * t * 60) > 0 ? -0.8 : 0;
  },
};

/** Chiều cao đỉnh của bãi độc bay vòng cung. */
const LOB_HEIGHT = 2.2;

/** Phun một bãi độc bay vòng cung tới chỗ đã ngắm, rơi xuống thành vũng. */
const pool: SpecialBehavior<SpecialOf<'pool'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.aimSpotX, attack.enemy.aimSpotZ, radius);
  },
  prepare({ enemy }, { windup }, { effects }) {
    const t = Math.min(1, enemy.specialTime / windup);
    const { aimOriginX: x, aimOriginZ: z, aimSpotX, aimSpotZ } = enemy;
    // Vẽ theo từng frame, nên con nhện gục giữa chừng thì bãi độc tắt cùng vòng cảnh báo.
    effects.hold('venom', x + (aimSpotX - x) * t, 0.5 + Math.sin(t * Math.PI) * LOB_HEIGHT, z + (aimSpotZ - z) * t, 0, 0.6);
  },
  strike({ enemy }, special, { pools, effects, onStrike }) {
    onStrike(special);
    const { aimSpotX: x, aimSpotZ: z } = enemy;
    pools.cast(x, z, special.radius, special.duration, special.damage * enemy.damageScale);
    effects.burst('venom', x, z, 8);
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    crouch(enemy, t);
  },
};

/** Xả đạn toả tròn, từng loạt theo nhịp. Bị giết hoặc bị choáng mạnh giữa chừng thì các loạt còn lại không bắn nữa. */
const nova: SpecialBehavior<SpecialOf<'nova'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.position.x, attack.enemy.position.z, radius);
  },
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { bullets, vfx, onStrike }) {
    const { enemy, owner } = attack;
    while (attack.volleys < special.volleys && enemy.specialTime >= attack.volleys * special.volleyGap) {
      const { x, z } = enemy.position;
      bullets.fireRing(x, z, special, special.damage * enemy.damageScale, enemy.radius, (attack.volleys % 2) / 2, owner);
      vfx.shockwave(x, z, special.radius, enemy.definition.color);
      onStrike(special);
      attack.volleys++;
    }
    if (attack.volleys < special.volleys) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    // Vươn người lên khi vận đạn.
    if (enemy.specialPhase === 'WINDUP') {
      enemy.squash -= 0.1 * Math.min(1, t * 3);
      return;
    }
    enemy.squash -= 0.08;
    enemy.flash = -0.35;
  },
};

/** Bắn thẳng theo hướng đã khoá lúc nhắm. Mỗi viên có làn cảnh báo riêng. */
const bolt: SpecialBehavior<SpecialOf<'bolt'>> = {
  warn(attack, special) {
    const { aimOriginX: x, aimOriginZ: z, radius } = attack.enemy;
    for (let i = 0; i < special.count; i++) {
      const angle = boltAngle(attack.enemy, special, i);
      attack.warnLane(x, z, Math.cos(angle), Math.sin(angle), radius + special.range, special.bulletRadius * 2);
    }
  },
  prepare({ enemy }, special, { effects }) {
    if (special.art !== 'arrow') return;
    // Mũi tên giương sẵn, dài dần ra theo lúc lên dây.
    const reach = enemy.radius + 0.2;
    const t = Math.min(1, enemy.specialTime / special.windup);
    effects.hold('nocked', enemy.position.x + enemy.aimX * reach, 0.8, enemy.position.z + enemy.aimZ * reach, Math.atan2(enemy.aimZ, enemy.aimX), 0.2 + t * 0.2);
  },
  strike({ enemy, owner }, special, { bullets, onStrike }) {
    onStrike(special);
    const { aimOriginX: x, aimOriginZ: z } = enemy;
    const damage = special.damage * enemy.damageScale;
    for (let i = 0; i < special.count; i++) bullets.fire(x, z, boltAngle(enemy, special, i), special, damage, enemy.radius, false, owner);
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    crouch(enemy, t);
  },
};

/** Hướng của viên thứ `index`, xoè đều hai bên hướng nhắm. */
function boltAngle({ aimX, aimZ }: Enemy, { count, spread }: SpecialOf<'bolt'>, index: number): number {
  return Math.atan2(aimZ, aimX) + (count > 1 ? (index / (count - 1) - 0.5) * spread : 0);
}

/** Cho nổ lần lượt các vòng quanh người chơi. Bị ngắt giữa chừng thì những vòng chưa nổ mất luôn. */
const barrage: SpecialBehavior<SpecialOf<'barrage'>> = {
  // Lúc vận công chưa có vòng nào; các vòng hiện dần trong `advance`.
  warn() {},
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, arena, combat, vfx, effects, onStrike }) {
    const { enemy, warnings } = attack;
    const { count, interval, fuse, radius, scatter, damage, knockback } = special;
    while (warnings.length < count && enemy.specialTime >= warnings.length * interval) {
      const angle = Math.random() * Math.PI * 2;
      const offset = warnings.length === 0 ? 0 : scatter * Math.random();
      attack.warnCircle(
        clampTo(arena.halfSize, player.position.x + Math.cos(angle) * offset), clampTo(arena.halfSize, player.position.z + Math.sin(angle) * offset), radius,
      );
    }
    for (let i = attack.volleys; i < warnings.length; i++) {
      const progress = (enemy.specialTime - i * interval) / fuse;
      warnings[i].setProgress(progress);
      if (special.art !== 'fireRain') continue;
      // Vẽ theo từng frame, nên con quái gục giữa chừng thì cầu lửa tắt cùng vòng cảnh báo.
      const { x, z } = warnings[i].mesh.position;
      effects.hold('fire', x, 0.3 + Math.max(0, 1 - progress) * FIRE_FALL, z, 0, 0.4);
    }
    while (attack.volleys < warnings.length && enemy.specialTime >= attack.volleys * interval + fuse) {
      const warning = warnings[attack.volleys++];
      warning.hide();
      const { x, z } = warning.mesh.position;
      vfx.groundSlam(x, z, radius, enemy.definition.color);
      if (special.art === 'fireRain') {
        effects.burst('ember', x, z, 10);
        vfx.flashLight(x, 0.8, z, enemy.definition.color, 6);
      }
      onStrike(special);
      const dx = player.position.x - x;
      const dz = player.position.z - z;
      if (Math.hypot(dx, dz) > radius + player.preset.radius * 0.5) continue;
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
      // Vừa bị đỡ hoàn hảo và choáng thì đòn đã kết thúc.
      if (enemy.specialPhase === 'NONE') return true;
    }
    if (attack.volleys < count) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    // Vươn người lên vận công, rồi rung nhẹ khi các vòng đang nổ.
    enemy.squash -= 0.12 * Math.min(1, t * 2);
    if (enemy.specialPhase === 'WINDUP') return;
    enemy.roll += Math.sin(enemy.specialTime * 40) * 0.02;
    enemy.flash = -0.35;
  },
};

/** Hình bóp mỏng lại chừng này khi biến mất, và bung ra trong chừng này giây sau khi hiện. */
const BLINK_SQUEEZE = 0.95;
const BLINK_APPEAR = 0.12;

/** Hiện ra bên kia người chơi, nhìn từ chỗ đang đứng, rồi báo vòng chém quanh mình. */
function appear(attack: EnemyAttack, special: SpecialOf<'blink'>, { player, arena, vfx, onStrike }: SpecialContext): void {
  const { enemy } = attack;
  const { position, radius } = enemy;
  const dx = player.position.x - position.x;
  const dz = player.position.z - position.z;
  const length = Math.hypot(dx, dz);
  const directionX = length > 0.001 ? dx / length : enemy.facing;
  const directionZ = length > 0.001 ? dz / length : 0;
  vfx.mistRing(position.x, position.z, radius, 14);
  position.x = player.position.x + directionX * special.distance;
  position.z = player.position.z + directionZ * special.distance;
  arena.resolveCircle(position, radius);
  enemy.facing = player.position.x >= position.x ? 1 : -1;
  vfx.mistRing(position.x, position.z, radius, 14);
  vfx.flashLight(position.x, 1.2, position.z, enemy.definition.color, 8);
  attack.warnCircle(position.x, position.z, special.radius);
  // Đặt lại đồng hồ của bước này, để dáng và vòng cảnh báo chạy lại từ đầu.
  enemy.launch();
  onStrike(special);
}

/** Biến mất rồi hiện ra sau lưng người chơi mà chém, `strikes` lần liền. */
const blink: SpecialBehavior<SpecialOf<'blink'>> = {
  // Lúc thu người chưa có vòng nào: chỗ hiện ra chỉ chốt khi đã biến mất.
  warn() {},
  strike(attack, special, context) {
    appear(attack, special, context);
    return false;
  },
  advance(attack, special, context) {
    const { player, combat, vfx } = context;
    const { enemy } = attack;
    const warning = attack.warnings[attack.volleys];
    warning.setProgress(enemy.specialTime / special.fuse);
    if (enemy.specialTime < special.fuse) return false;
    warning.hide();
    attack.volleys++;
    const { x, z } = warning.mesh.position;
    const { damage, knockback, radius } = special;
    vfx.groundSlam(x, z, radius, enemy.definition.color);
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    if (Math.hypot(dx, dz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
      // Vừa bị đỡ hoàn hảo và choáng thì đòn đã kết thúc.
      if (enemy.specialPhase === 'NONE') return true;
    }
    if (attack.volleys < special.strikes) {
      appear(attack, special, context);
      return false;
    }
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') {
      enemy.squash = -BLINK_SQUEEZE * t * t;
    } else if (enemy.specialTime < BLINK_APPEAR) {
      enemy.squash = -BLINK_SQUEEZE * (1 - enemy.specialTime / BLINK_APPEAR);
    } else {
      crouch(enemy, 1);
    }
  },
};

/** Giơ tay gọi từng tia thiên lôi xuống chỗ người chơi. */
const thunder: SpecialBehavior<SpecialOf<'thunder'>> = {
  // Mỗi tia tự có vòng cảnh báo của `SkyStrikes`.
  warn() {},
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, arena, strikes, effects }) {
    const { enemy } = attack;
    const { count, interval, scatter, damage } = special;
    while (attack.volleys < count && enemy.specialTime >= attack.volleys * interval) {
      const angle = Math.random() * Math.PI * 2;
      const offset = attack.volleys === 0 ? 0 : scatter * Math.random();
      const x = clampTo(arena.halfSize, player.position.x + Math.cos(angle) * offset);
      const z = clampTo(arena.halfSize, player.position.z + Math.sin(angle) * offset);
      strikes.cast(x, z, special, damage * enemy.damageScale);
      if (special.art === 'talisman') effects.drop('talisman', x, z, special.fuse);
      attack.volleys++;
    }
    if (attack.volleys < count) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.12 * Math.min(1, t * 2);
    enemy.flash = -0.4;
  },
};

const clampTo = (limit: number, value: number): number => Math.min(limit, Math.max(-limit, value));

/** Kiểu đòn mới cần một mục ở đây, thiếu thì TypeScript báo lỗi. */
const BEHAVIORS: { readonly [K in SpecialKind]: SpecialBehavior<SpecialOf<K>> } = {
  pounce, slam, burst, pool, nova, bolt, barrage, coil, tailSweep, dive, guardCrush, orbLink, skyFall, blink, thunder, mimic,
};

export const behaviorOf = (special: EnemySpecial): SpecialBehavior => BEHAVIORS[special.kind] as SpecialBehavior;

/**
 * @file Cách chạy của từng kiểu đòn riêng: vồ, dậm, toả đạn, bắn thẳng, Huyết Trận, dịch chuyển chém, Thất Tinh Kiếm Trận, Cự Kiếm, gọi lôi kiếp, roi xương, cắm cờ hồn, hút hồn, há miệng hút, vòng hồn, lặn đất; chiêu Tâm ma mượn ở mimicSpecials.ts; sáu đòn của rồng nằm ở serpentSpecials.ts. Mỗi kiểu lo vùng cảnh báo, lúc tung đòn và tư thế.
 * Vồ liền (`repeat`), tự nổ (`burst`) và vũng độc (`pool`, `VenomPools`) cũng ở đây.
 * Đòn khai `art` thì thêm hình riêng qua `MoveEffects`: mưa lửa, lá bùa, xoay chuỳ, đá văng, mũi tên giương sẵn.
 * `EnemyAttackSystem` gọi tới; số liệu ở `specials` trong enemies.json. Kiểu đòn mới thì thêm một behavior ở đây.
 */
import * as THREE from 'three';
import { GUARD } from '../../data/characterConfig';
import { SWORD_COLOR } from '../entities/SwordBatch';
import type { EnemySpecial, SpecialKind } from '../../data/enemies';
import type { CharacterController } from '../character/CharacterController';
import type { Enemy, SpecialPose } from '../entities/Enemy';
import type { MoveEffects } from '../entities/MoveEffects';
import type { ObjectPool } from '../core/ObjectPool';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { BoneWhipArt } from './BoneWhipArt';
import type { SoulRiteSystem } from './SoulRiteSystem';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { BossSwordArt } from './BossSwordArt';
import type { CombatSystem } from './CombatSystem';
import type { EnemyBulletSystem } from './EnemyBulletSystem';
import type { MimicArts } from './MimicArts';
import { mimic } from './mimicSpecials';
import type { SkyStrikes } from './SkyStrikes';
import type { SwordTrenches } from './SwordTrenches';
import type { VenomPools } from './VenomPools';
import { coil, dive, guardCrush, orbLink, skyFall, tailSweep } from './serpentSpecials';

export interface SpecialContext {
  player: CharacterController;
  arena: ArenaBuilder;
  combat: CombatSystem;
  vfx: VFXManager;
  /** Cả bầy, cho đòn hút quái vào. */
  enemies: ObjectPool<Enemy>;
  /** Hình riêng của đòn quái (`art`). */
  effects: MoveEffects;
  /** Vũng độc trên sàn, cho đòn `pool`. */
  pools: VenomPools;
  bullets: EnemyBulletSystem;
  /** Hình kiếm cho đòn có `art: 'sword'`. */
  swords: BossSwordArt;
  /** Đòn khoá chân người chơi: xoá đạn, khe lửa và giữ yên bầy quái trong chừng này giây. */
  onLockdown(seconds: number): void;
  /** Boss hô tên đòn. */
  onShout(enemy: Enemy, voice: string): void;
  /** Boss buông một câu giữa trận (lời `shout` trong locale), không kèm tiếng hô hay cảnh báo đỡ. */
  onTaunt(enemy: Enemy): void;
  /** Hình roi của đòn `boneWhip`. */
  whip: BoneWhipArt;
  /** Cờ hồn và hồn nô của `soulFlags`, `soulDrain`. */
  rite: SoulRiteSystem;
  /** Khe lửa của đòn `greatSword`. */
  trenches: SwordTrenches;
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
  advance(attack, special, { player, arena, combat, vfx, effects, swords }) {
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
    if (special.art === 'sword') swords.dash(enemy);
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
  prepare({ enemy }, special, { swords, effects }) {
    if (special.art === 'sword') swords.halo(enemy, special.count, enemy.specialTime / special.windup);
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
  advance(attack, special, { player, arena, combat, vfx, swords, effects, onStrike }) {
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
      if (special.art !== 'sword' && special.art !== 'fireRain') continue;
      // Vẽ theo từng frame, nên con quái gục giữa chừng thì kiếm hay cầu lửa tắt cùng vòng cảnh báo.
      const { x, z } = warnings[i].mesh.position;
      if (special.art === 'sword') swords.falling(x, z, radius, i * interval + fuse - enemy.specialTime);
      else effects.hold('fire', x, 0.3 + Math.max(0, 1 - progress) * FIRE_FALL, z, 0, 0.4);
    }
    while (attack.volleys < warnings.length && enemy.specialTime >= attack.volleys * interval + fuse) {
      const warning = warnings[attack.volleys++];
      warning.hide();
      const { x, z } = warning.mesh.position;
      vfx.groundSlam(x, z, radius, enemy.definition.color);
      if (special.art === 'sword') swords.plant(x, z, radius);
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
/** Tàn ảnh để lại chỗ vừa biến mất, giây. */
const BLINK_GHOST = 0.9;

/** Hiện ra bên kia người chơi, nhìn từ chỗ đang đứng, rồi báo vòng chém quanh mình. */
function appear(attack: EnemyAttack, special: SpecialOf<'blink'>, { player, arena, vfx, swords, onStrike }: SpecialContext): void {
  const { enemy } = attack;
  const { position, radius } = enemy;
  const dx = player.position.x - position.x;
  const dz = player.position.z - position.z;
  const length = Math.hypot(dx, dz);
  const directionX = length > 0.001 ? dx / length : enemy.facing;
  const directionZ = length > 0.001 ? dz / length : 0;
  if (special.art === 'sword') swords.ghost(enemy, BLINK_GHOST);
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

/** Bảy sao Bắc Đẩu quanh người chơi, theo thứ tự nét vẽ của chòm: bốn sao gáo rồi ba sao cán. Đơn vị world. */
const DIPPER = [[2.8, -2.4], [2.5, 2], [-1.9, 2.4], [-2, -1.9], [-3.8, -2.9], [-5.3, -2.6], [-6.4, -1.2]] as const;
/** Nhịp bảy bước dịch chuyển, chậm đầu nhanh dần, tính theo phần của `travel`. */
const STEPS = [0.2, 0.18, 0.16, 0.14, 0.13, 0.11, 0.08];
/** Kiếm rời sàn trước lúc trúng chừng này giây. */
const STAR_FLIGHT = 0.16;

/** Khoá chân, dịch chuyển qua bảy sao để lại bảy kiếm, hô tên trận rồi phóng cả bảy. */
const sevenStar: SpecialBehavior<SpecialOf<'sevenStar'>> = {
  warn() {},
  prepare({ enemy }, special, { swords }) {
    swords.darken(enemy.specialTime / special.windup);
  },
  strike({ enemy }, special, { player, arena, swords, onStrike, onLockdown }) {
    const { x, z } = player.position;
    // Cán chòm sao chĩa về phía giữa sân, chỗ còn rộng.
    const side = x > 0 ? 1 : -1;
    swords.placeStars(DIPPER.map(([dx, dz]) => {
      const point = new THREE.Vector3(x + dx * side, 0, z + dz);
      arena.resolveCircle(point, enemy.radius);
      return point;
    }));
    const total = special.travel + special.cue;
    player.pin(total + 0.2);
    onLockdown(total + 0.3);
    onStrike(special);
    enemy.launch();
    return false;
  },
  advance(attack, special, context) {
    const { player, combat, vfx, swords, onShout } = context;
    const { enemy } = attack;
    swords.darken(1);
    let due = 0;
    for (let i = 0; i <= attack.volleys && i < STEPS.length; i++) due += STEPS[i] * special.travel;
    if (attack.volleys < STEPS.length && enemy.specialTime >= due) {
      const star = swords.stars[attack.volleys++];
      swords.ghost(enemy, BLINK_GHOST);
      vfx.mistRing(enemy.position.x, enemy.position.z, enemy.radius, 8);
      enemy.position.x = star.x;
      enemy.position.z = star.z;
      enemy.facing = player.position.x >= star.x ? 1 : -1;
      vfx.flashLight(star.x, 1.2, star.z, SWORD_COLOR, 9);
      if (attack.volleys === STEPS.length) {
        attack.since = enemy.specialTime;
        onShout(enemy, special.voice);
      }
    }
    const left = attack.volleys < STEPS.length ? Infinity : attack.since + special.cue - enemy.specialTime;
    const { x, z } = player.position;
    swords.constellation(attack.volleys, x, z, Math.max(0, 1 - left / STAR_FLIGHT));
    if (left === Infinity) return false;
    vfx.guardCue(x, z, left, left <= GUARD.perfectWindow);
    if (left > 0) return false;
    const dx = x - enemy.position.x;
    const dz = z - enemy.position.z;
    player.unpin();
    const result = combat.hitPlayer({
      damage: special.damage * enemy.damageScale, knockback: special.knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz,
      crush: special.stun, pierces: true,
    });
    vfx.shockwave(x, z, 2.2, SWORD_COLOR);
    swords.shatter(x, z);
    // Đỡ hoàn hảo có thể đã ngắt đòn ngay trong `hitPlayer`.
    if (enemy.specialPhase !== 'NONE') enemy.endSpecial();
    if (result === 'PERFECT_BLOCK') enemy.stun(special.exhaust, true);
    return true;
  },
  cancel(_, __, { player }) {
    player.unpin();
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') enemy.squash = -0.2 * t;
  },
};

/** Cự Kiếm còn đứng lại chừng này giây sau nhát cuối, rồi boss mới quỵ xuống. */
const CLEAVE_HOLD = 0.35;

/** Ba nhát cự kiếm, mỗi nhát nhắm lại vào chỗ người chơi đang đứng. */
const greatSword: SpecialBehavior<SpecialOf<'greatSword'>> = {
  warn() {},
  prepare({ enemy }, special, { swords }) {
    swords.summon(enemy, enemy.specialTime / special.windup);
  },
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, combat, vfx, swords, trenches, onStrike }) {
    const { enemy, warnings } = attack;
    const { strikes, interval, fuse, length, width, damage, knockback } = special;
    const { x, z } = enemy.position;
    const half = length / 2;
    while (warnings.length < strikes && enemy.specialTime >= warnings.length * interval) {
      const dx = player.position.x - x;
      const dz = player.position.z - z;
      const reach = Math.hypot(dx, dz);
      attack.warnLane(x, z, reach > 0.01 ? dx / reach : enemy.facing, reach > 0.01 ? dz / reach : 0, length, width);
    }
    for (let i = attack.volleys; i < warnings.length; i++) {
      // Boss đứng yên lúc ra đòn, nên hướng của vệt đọc lại được từ tâm vùng cảnh báo.
      const directionX = (warnings[i].mesh.position.x - x) / half;
      const directionZ = (warnings[i].mesh.position.z - z) / half;
      const left = i * interval + fuse - enemy.specialTime;
      warnings[i].setProgress(1 - left / fuse);
      if (i === attack.volleys) swords.cleaving(x, z, directionX, directionZ, left);
      if (left > 0) continue;
      warnings[i].hide();
      attack.volleys++;
      swords.cleave(x, z, directionX, directionZ, length);
      trenches.add(x, z, directionX, directionZ, length, width * 0.7, special.trail, special.trailDamage * enemy.damageScale);
      onStrike(special);
      const px = player.position.x - x;
      const pz = player.position.z - z;
      const along = px * directionX + pz * directionZ;
      const across = Math.abs(px * directionZ - pz * directionX);
      if (along < 0 || along > length || across > width / 2 + player.preset.radius * 0.5) continue;
      vfx.groundSlam(player.position.x, player.position.z, 1.2, enemy.definition.color);
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX, directionZ });
      if (enemy.specialPhase === 'NONE') return true;
    }
    if (attack.volleys < strikes || enemy.specialTime < (strikes - 1) * interval + fuse + CLEAVE_HOLD) return false;
    enemy.endSpecial();
    enemy.stun(special.exhaust, true);
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.14 * Math.min(1, t * 2);
    if (enemy.specialPhase !== 'WINDUP') enemy.flash = -0.4;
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

/** Ngọn roi trễ hơn gốc bấy nhiêu radian lúc đang quét, và nhát quét còn đứng lại chừng này giây. */
const WHIP_LAG = 0.55;
const WHIP_HOLD = 0.25;

/**
 * Báo hình quạt của một nhát roi quanh hướng đang nhắm. `attack.since` giữ chiều quét (1 hoặc -1), đổi ở mỗi nhát.
 */
function warnWhip(attack: EnemyAttack, { radius, inner, arc }: SpecialOf<'boneWhip'>): void {
  const { enemy } = attack;
  attack.warnSector(enemy.position.x, enemy.position.z, radius, inner, Math.atan2(enemy.aimZ, enemy.aimX), (arc / 2) * attack.since);
}

/** Vung roi quét một hình quạt, có thể nhiều nhát ngược chiều nhau. */
const boneWhip: SpecialBehavior<SpecialOf<'boneWhip'>> = {
  warn(attack, special) {
    attack.since = Math.random() < 0.5 ? 1 : -1;
    attack.lockedAt = 0;
    warnWhip(attack, special);
  },
  prepare(attack, { radius, inner, arc, windup }, { whip }) {
    const { enemy, since: side } = attack;
    // Roi giơ sẵn ở mép bắt đầu, dài dần ra.
    const grow = Math.min(1, (enemy.specialTime / windup) * 1.6);
    const angle = Math.atan2(enemy.aimZ, enemy.aimX) - (arc / 2) * side;
    whip.show(enemy.position.x, enemy.position.z, angle, side, inner, inner + (radius - inner) * grow, WHIP_LAG * 2 * (1 - grow) + 0.15);
  },
  strike({ enemy }, special, { onStrike }) {
    onStrike(special);
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, arena, combat, vfx, whip, onStrike }) {
    const { enemy } = attack;
    const { radius, inner, arc, sweepTime, strikes, regroup, damage, knockback } = special;
    const { x, z } = enemy.position;
    const half = arc / 2;
    // `lockedAt` bằng 1 là đang ngắm lại giữa hai nhát.
    if (attack.lockedAt === 1) {
      const warning = attack.warnings[attack.warnings.length - 1];
      warning.setProgress(enemy.specialTime / regroup);
      whip.show(x, z, Math.atan2(enemy.aimZ, enemy.aimX) - half * attack.since, attack.since, inner, radius, 0.15);
      if (enemy.specialTime < regroup) return false;
      warning.hide();
      attack.lockedAt = 0;
      attack.hasHit = false;
      onStrike(special);
      enemy.launch();
      return false;
    }
    const side = attack.since;
    const aim = Math.atan2(enemy.aimZ, enemy.aimX);
    const t = Math.min(1, enemy.specialTime / sweepTime);
    const swept = half * (2 * t - 1);
    whip.show(x, z, aim + swept * side, side, inner, radius, WHIP_LAG * (t < 1 ? 1 : Math.max(0, 1 - (enemy.specialTime - sweepTime) / WHIP_HOLD)));
    if (t < 1) vfx.trail(x + Math.cos(aim + swept * side) * radius, 0.75, z + Math.sin(aim + swept * side) * radius, enemy.definition.color);
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    const distance = Math.hypot(dx, dz);
    const body = player.preset.radius * 0.5;
    const bearing = Math.atan2(dz, dx) - aim;
    // Góc của người chơi so với hướng nhắm, tính theo chiều quét.
    const relative = Math.atan2(Math.sin(bearing), Math.cos(bearing)) * side;
    const slack = body / Math.max(0.5, distance);
    if (!attack.hasHit && distance >= inner - body && distance <= radius + body && relative >= -half - slack && relative <= Math.min(swept, half) + slack) {
      attack.hasHit = true;
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
      // Vừa bị đỡ hoàn hảo và choáng thì đòn đã kết thúc.
      if (enemy.specialPhase === 'NONE') return true;
    }
    if (enemy.specialTime < sweepTime + WHIP_HOLD) return false;
    if (attack.volleys + 1 < strikes) {
      attack.volleys++;
      attack.since = -side;
      attack.lockedAt = 1;
      enemy.aimAt(player.position.x, player.position.z, arena.halfSize - enemy.radius, 0);
      enemy.launch();
      warnWhip(attack, special);
      return false;
    }
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') crouch(enemy, t);
    else enemy.roll += 0.2;
  },
};

/** Phất tay cắm cờ hồn. Cờ tự nhả đạn sau đó (`SoulRiteSystem`), nên đòn kết thúc ngay. */
const soulFlags: SpecialBehavior<SpecialOf<'soulFlags'>> = {
  warn() {},
  strike({ enemy }, special, { rite, onStrike }) {
    onStrike(special);
    rite.plant(enemy, special);
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.14 * Math.min(1, t * 2);
  },
};

/** Gọi hồn nô rồi hút chúng về để hồi máu. */
const soulDrain: SpecialBehavior<SpecialOf<'soulDrain'>> = {
  warn() {},
  strike({ enemy }, special, { rite, onStrike, onTaunt }) {
    onStrike(special);
    onTaunt(enemy);
    rite.summon(enemy, special);
    enemy.launch();
    return false;
  },
  advance({ enemy }, special, { rite, dt }) {
    const isEmpty = rite.drain(dt, enemy, special);
    if (!isEmpty && enemy.specialTime < special.channel) return false;
    rite.release();
    enemy.endSpecial();
    return true;
  },
  cancel(_, __, { rite }) {
    rite.release();
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.14 * Math.min(1, t * 2);
    enemy.flash = -0.45;
  },
};

/** Màu hồn của các đòn hút, vòng hồn. */
const DEVOURED = 0x6fe0c0;
/** Vệt khí xoáy vào miệng: số luồng, vòng xoáy mỗi giây, và nhịp một hạt đi hết quãng. */
const SWIRL = { streams: 10, spin: 2.2, travel: 0.7, twist: 1.4 } as const;
/** Quái bị hút nhanh gấp chừng này lần người chơi. */
const MINION_PULL = 2;

/** Há miệng hút người chơi và quái vào, rồi táp. */
const soulMaw: SpecialBehavior<SpecialOf<'soulMaw'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.position.x, attack.enemy.position.z, radius);
  },
  strike({ enemy }, special, { onStrike, vfx }) {
    onStrike(special);
    enemy.launch();
    // Vòng táp còn nằm đó suốt lúc hút, đầy dần tới lúc táp.
    vfx.mistRing(enemy.position.x, enemy.position.z, special.radius, 16);
    return false;
  },
  advance(attack, { radius, reach, pull, duration, damage, knockback }, { player, combat, vfx, enemies, dt }) {
    const { enemy, warnings } = attack;
    const { x, z } = enemy.position;
    if (warnings.length === 0) attack.warnCircle(x, z, radius);
    const time = enemy.specialTime;
    warnings[0].setProgress(time / duration);
    // Các luồng khí cuộn từ ngoài vào miệng.
    for (let i = 0; i < SWIRL.streams; i++) {
      const t = (time / SWIRL.travel + i / SWIRL.streams) % 1;
      const distance = THREE.MathUtils.lerp(reach, enemy.radius, t);
      const angle = (i / SWIRL.streams) * Math.PI * 2 + time * SWIRL.spin + t * SWIRL.twist;
      vfx.trail(x + Math.cos(angle) * distance, 0.35 + t * 0.9, z + Math.sin(angle) * distance, DEVOURED);
    }
    const dx = x - player.position.x;
    const dz = z - player.position.z;
    const away = Math.hypot(dx, dz);
    // Sát miệng rồi thì không kéo thêm, để không dính chặt vào thân.
    if (away <= reach && away > enemy.radius + player.preset.radius) player.drag((dx / away) * pull * dt, (dz / away) * pull * dt);
    for (const other of enemies.active) {
      if (other === enemy || !other.isAlive || other.definition.rank !== 'minion' || other.isFrozen) continue;
      const ox = x - other.position.x;
      const oz = z - other.position.z;
      const gap = Math.hypot(ox, oz);
      if (gap > reach) continue;
      if (gap <= enemy.radius + other.radius) {
        vfx.sparkBurst(other.position.x, 0.8, other.position.z, 0, 6, DEVOURED);
        other.vanish();
        enemy.swallowed++;
        continue;
      }
      other.position.x += (ox / gap) * pull * MINION_PULL * dt;
      other.position.z += (oz / gap) * pull * MINION_PULL * dt;
    }
    if (time < duration) return false;
    warnings[0].hide();
    enemy.endSpecial();
    vfx.groundSlam(x, z, radius, enemy.definition.color);
    const px = player.position.x - x;
    const pz = player.position.z - z;
    if (Math.hypot(px, pz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: px || enemy.facing * 0.01, directionZ: pz });
    }
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') {
      enemy.squash -= 0.16 * t;
      return;
    }
    enemy.squash -= 0.14;
    enemy.roll += Math.sin(enemy.specialTime * 30) * 0.025;
    enemy.flash = -0.35;
  },
};

/** Vành của vòng hồn trên sàn dày chừng này về mỗi phía. */
const RING_BAND = 0.35;

/**
 * Báo một vòng hồn quanh (x, z), khe ở hướng `gapAngle`. Trả hình quạt gần kín, chừa đúng cái khe.
 */
function warnSoulRing(attack: EnemyAttack, x: number, z: number, { radius, gap }: SpecialOf<'soulRing'>, gapAngle: number): void {
  attack.warnSector(x, z, radius + RING_BAND, radius - RING_BAND, gapAngle + Math.PI, Math.PI - gap / 2);
}

/** Nhả hồn đã nuốt thành vòng khép quanh người chơi. `attack.since` giữ hướng khe của vòng đang báo. */
const soulRing: SpecialBehavior<SpecialOf<'soulRing'>> = {
  warn(attack, special) {
    attack.since = Math.random() * Math.PI * 2;
    warnSoulRing(attack, attack.enemy.aimSpotX, attack.enemy.aimSpotZ, special, attack.since);
  },
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, bullets, vfx, onStrike }) {
    const { enemy, owner, warnings } = attack;
    const { count, radius, gap, ringGap, speed, bulletRadius, damage, knockback } = special;
    const rings = enemy.swallowed > 0 ? 2 : 1;
    const fire = (cx: number, cz: number) => {
      onStrike(special);
      const shot = { ...special, kind: 'bolt' as const, art: 'soul' as const, count: 1, spread: 0, speed, range: radius * 2, bulletRadius, knockback };
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const off = Math.atan2(Math.sin(angle - attack.since - Math.PI), Math.cos(angle - attack.since - Math.PI));
        if (Math.abs(off) < gap / 2) continue;
        // Bán kính âm: viên hồn hiện ở vành rồi bay theo `angle + π` vào tâm.
        bullets.fire(cx, cz, angle + Math.PI, shot, damage * enemy.damageScale, -radius, true, owner);
        if (i % 3 === 0) vfx.mistPuff(cx + Math.cos(angle) * radius, cz + Math.sin(angle) * radius, 1);
      }
    };
    if (attack.volleys === 0) {
      fire(enemy.aimSpotX, enemy.aimSpotZ);
      attack.volleys = 1;
      return false;
    }
    if (attack.volleys < rings) {
      // Vòng kế báo quanh chỗ người chơi đang đứng, khe quay sang chỗ khác.
      if (warnings.length === 0) {
        attack.since += Math.PI * (0.6 + Math.random() * 0.8);
        attack.lockedAt = enemy.specialTime;
        enemy.aimSpotX = player.position.x;
        enemy.aimSpotZ = player.position.z;
        warnSoulRing(attack, enemy.aimSpotX, enemy.aimSpotZ, special, attack.since);
      }
      const waited = enemy.specialTime - attack.lockedAt;
      warnings[0].setProgress(waited / ringGap);
      if (waited < ringGap) return false;
      warnings[0].hide();
      fire(enemy.aimSpotX, enemy.aimSpotZ);
      attack.volleys++;
      return false;
    }
    enemy.swallowed = 0;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.12 * Math.min(1, t * 2);
    enemy.flash = -0.35;
  },
};

/** Thân chui xuống sâu chừng này, và bụi tung lên dọc đường đào theo nhịp này, giây. */
const BURIED_DEPTH = 7;
const DIG_GAP = 0.08;
/** Vừa trồi lên thì nhô lên trong chừng này giây. */
const EMERGE = 0.25;

/** Lặn xuống đất, đuổi ngầm rồi trồi lên dưới chân. `attack.lockedAt` là mốc giờ bụi bay, `attack.since` là mốc bắt đầu lượt. */
const burrow: SpecialBehavior<SpecialOf<'burrow'>> = {
  warn() {},
  strike({ enemy }, special, { onStrike, vfx }) {
    onStrike(special);
    enemy.isBuried = true;
    vfx.groundSlam(enemy.position.x, enemy.position.z, enemy.radius * 1.6, enemy.definition.color);
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, arena, combat, vfx, onStrike, dt }) {
    const { enemy, warnings } = attack;
    const { huntTime, huntSpeed, fuse, radius, leaps, damage, knockback } = special;
    const { position } = enemy;
    const time = enemy.specialTime - attack.since;
    // Vừa trồi lên, đợi một nhịp rồi mới lặn tiếp hoặc thôi.
    if (!enemy.isBuried) {
      if (time < EMERGE * 2) return false;
      if (attack.volleys < leaps) {
        enemy.isBuried = true;
        attack.since = enemy.specialTime;
        vfx.mistRing(position.x, position.z, enemy.radius * 1.4, 14);
        return false;
      }
      enemy.endSpecial();
      return true;
    }
    if (time < huntTime) {
      const dx = player.position.x - position.x;
      const dz = player.position.z - position.z;
      const distance = Math.hypot(dx, dz);
      const step = Math.min(distance, huntSpeed * dt);
      if (distance > 0.01) {
        position.x += (dx / distance) * step;
        position.z += (dz / distance) * step;
        arena.resolveCircle(position, enemy.radius);
      }
      if (enemy.specialTime - attack.lockedAt > DIG_GAP) {
        attack.lockedAt = enemy.specialTime;
        vfx.mistPuff(position.x + (Math.random() - 0.5) * 1.6, position.z + (Math.random() - 0.5) * 1.2, Math.random() < 0.5 ? -1 : 1);
      }
      return false;
    }
    if (warnings.length <= attack.volleys) attack.warnCircle(position.x, position.z, radius);
    const warning = warnings[attack.volleys];
    warning.setProgress((time - huntTime) / fuse);
    if (time < huntTime + fuse) return false;
    warning.hide();
    attack.volleys++;
    attack.since = enemy.specialTime;
    enemy.isBuried = false;
    onStrike(special);
    vfx.groundSlam(position.x, position.z, radius, enemy.definition.color);
    vfx.flashLight(position.x, 1, position.z, enemy.definition.color, 10);
    const px = player.position.x - position.x;
    const pz = player.position.z - position.z;
    if (Math.hypot(px, pz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: px || enemy.facing * 0.01, directionZ: pz });
    }
    return false;
  },
  cancel({ enemy }) {
    enemy.isBuried = false;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') {
      enemy.lift -= BURIED_DEPTH * t * t * t;
      enemy.roll += Math.sin(enemy.specialTime * 40) * 0.04;
      return;
    }
    if (enemy.isBuried) enemy.lift -= BURIED_DEPTH;
  },
};

const clampTo = (limit: number, value: number): number => Math.min(limit, Math.max(-limit, value));

/** Kiểu đòn mới cần một mục ở đây, thiếu thì TypeScript báo lỗi. */
const BEHAVIORS: { readonly [K in SpecialKind]: SpecialBehavior<SpecialOf<K>> } = {
  pounce, slam, burst, pool, nova, bolt, barrage, coil, tailSweep, dive, guardCrush, orbLink, skyFall, blink, sevenStar, greatSword, thunder, mimic, boneWhip, soulFlags, soulDrain, soulMaw, soulRing, burrow,
};

export const behaviorOf = (special: EnemySpecial): SpecialBehavior => BEHAVIORS[special.kind] as SpecialBehavior;

/**
 * @file Cách chạy của từng kiểu đòn riêng: vồ, dậm, toả đạn, bắn thẳng, Huyết Trận, dịch chuyển chém, Thất Tinh Kiếm Trận, Cự Kiếm, gọi lôi kiếp, roi xương, cắm cờ hồn, hút hồn, há miệng hút, vòng hồn, lặn đất, xích câu hồn, trời đổ, tia phệ hồn, cọc đá, miệng khổng lồ, Vạn Hồn Phiên, Cửu U Chưởng, Hồn Phiên quét; chiêu Tâm ma mượn ở mimicSpecials.ts; sáu đòn của rồng nằm ở serpentSpecials.ts. Mỗi kiểu lo vùng cảnh báo, lúc tung đòn và tư thế.
 * Vồ liền (`repeat`), tự nổ (`burst`) và vũng độc (`pool`, `VenomPools`) cũng ở đây.
 * Đòn khai `art` thì thêm hình riêng qua `MoveEffects`: mưa lửa, lá bùa, xoay chuỳ, đá văng, mũi tên giương sẵn.
 * `EnemyAttackSystem` gọi tới; số liệu ở `specials` trong enemies.json. Kiểu đòn mới thì thêm một behavior ở đây.
 */
import { gameRandom } from '../core/gameRandom';
import type { Party } from '../core/Party';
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
import type { DevourArt } from './DevourArt';
import type { ElderArt } from './ElderArt';
import type { SoulBannerArt } from './SoulBannerArt';
import type { SoulChainArt } from './SoulChainArt';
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
  /** Người mà đòn đang xử lý nhắm vào (`party.focus`). */
  readonly player: CharacterController;
  party: Party;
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
  chains: SoulChainArt;
  /** Hình các đòn của thú đá: cầu, tia, xoáy, cọc đá, đá rơi, miệng. */
  devour: DevourArt;
  /** Hình cờ, quỷ thủ và trụ của Vạn Hồn Phiên. */
  banner: SoulBannerArt;
  /** Bàn tay khổng lồ và hồn phiên quét của Đằng Hoá Nguyên. */
  elder: ElderArt;
  /** Rung màn hình ngoài lúc tung đòn (gầm, tia đang bắn). */
  onQuake(amount: number): void;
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
  prepare({ enemy }, { art, windup }, { effects }) {
    if (art !== 'spear') return;
    // Mũi thương thu về sau vai, dần chĩa ra theo lúc lấy đà.
    const reach = -0.4 + Math.min(1, enemy.specialTime / windup) * 0.5;
    effects.hold('spear', enemy.position.x + enemy.aimX * reach, 0.85, enemy.position.z + enemy.aimZ * reach, Math.atan2(enemy.aimZ, enemy.aimX), 0.45);
  },
  strike({ enemy }, special, { vfx, effects, onStrike }) {
    onStrike(special);
    if (special.art === 'blood') effects.burst('claw', enemy.position.x, enemy.position.z, 4);
    if (special.art === 'rock') effects.burst('rock', enemy.position.x, enemy.position.z, 8);
    if (special.art === 'claw') effects.burst('claw', enemy.position.x, enemy.position.z, 3);
    enemy.launch(special.speed);
    if (special.style === 'charge') vfx.mistRing(enemy.position.x, enemy.position.z, enemy.radius, 12);
    return false;
  },
  advance(attack, special, { player, arena, combat, vfx, effects, swords, trenches, pools }) {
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
    if (special.art === 'spear') effects.hold('spear', x + enemy.aimX * 0.8, 0.85, z + enemy.aimZ * 0.8, Math.atan2(enemy.aimZ, enemy.aimX), 0.55);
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
    if (special.scorch) {
      const scorchDamage = (special.scorchDamage ?? special.damage) * enemy.damageScale;
      trenches.add(enemy.aimOriginX, enemy.aimOriginZ, enemy.aimX, enemy.aimZ, enemy.aimDistance, enemy.radius * 1.6, special.scorch, scorchDamage, true);
    }
    if (special.poolRadius) {
      pools.cast(x, z, special.poolRadius, special.poolTime ?? 2, (special.poolDamage ?? special.damage) * enemy.damageScale);
      effects.burst('venom', x, z, 10);
    }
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
    if (special.art !== 'arrow' && special.art !== 'darkBolt') return;
    // Mũi tên giương sẵn, dài dần ra theo lúc lên dây.
    const reach = enemy.radius + 0.2;
    const t = Math.min(1, enemy.specialTime / special.windup);
    effects.hold('nocked', enemy.position.x + enemy.aimX * reach, 0.8, enemy.position.z + enemy.aimZ * reach, Math.atan2(enemy.aimZ, enemy.aimX), 0.2 + t * 0.2);
  },
  strike(attack, special, context) {
    fireBolts(attack, special, context);
    const { enemy } = attack;
    if ((special.shots ?? 1) > 1) {
      attack.volleys = 1;
      enemy.launch();
      return false;
    }
    enemy.endSpecial();
    return true;
  },
  advance(attack, special, context) {
    const { enemy } = attack;
    const shots = special.shots ?? 1;
    if (enemy.specialTime >= attack.volleys * (special.interval ?? 0.3)) {
      fireBolts(attack, special, context);
      attack.volleys++;
    }
    if (attack.volleys < shots) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    crouch(enemy, t);
  },
};

/** Một lượt đạn theo hướng đã khoá. */
function fireBolts({ enemy, owner }: EnemyAttack, special: SpecialOf<'bolt'>, { bullets, onStrike }: SpecialContext): void {
  onStrike(special);
  const { aimOriginX: x, aimOriginZ: z } = enemy;
  const damage = special.damage * enemy.damageScale;
  for (let i = 0; i < special.count; i++) bullets.fire(x, z, boltAngle(enemy, special, i), special, damage, enemy.radius, false, owner);
}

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
      const angle = gameRandom() * Math.PI * 2;
      const offset = warnings.length === 0 ? 0 : scatter * gameRandom();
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
function appear(attack: EnemyAttack, special: SpecialOf<'blink'>, { player, arena, vfx, swords, effects, onStrike }: SpecialContext): void {
  const { enemy } = attack;
  const { position, radius } = enemy;
  const dx = player.position.x - position.x;
  const dz = player.position.z - position.z;
  const length = Math.hypot(dx, dz);
  const directionX = length > 0.001 ? dx / length : enemy.facing;
  const directionZ = length > 0.001 ? dz / length : 0;
  if (special.art === 'sword') swords.ghost(enemy, BLINK_GHOST);
  if (special.art === 'mist') effects.burst('drop', position.x, position.z, 10);
  vfx.mistRing(position.x, position.z, radius, 14);
  position.x = player.position.x + directionX * special.distance;
  position.z = player.position.z + directionZ * special.distance;
  arena.resolveCircle(position, radius);
  enemy.facing = player.position.x >= position.x ? 1 : -1;
  vfx.mistRing(position.x, position.z, radius, 14);
  if (special.art === 'mist') effects.burst('drop', position.x, position.z, 14);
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
      const angle = gameRandom() * Math.PI * 2;
      const offset = attack.volleys === 0 ? 0 : scatter * gameRandom();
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
/** Nhát bổ dọc chờ lâu gấp chừng này lần quãng ngắm giữa hai nhát quét. */
const SLAM_WAIT = 1.3;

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
    attack.since = gameRandom() < 0.5 ? 1 : -1;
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
  advance(attack, special, { player, arena, combat, vfx, whip, rite, onStrike }) {
    const { enemy } = attack;
    const { radius, inner, arc, sweepTime, strikes, regroup, damage, knockback } = special;
    const { x, z } = enemy.position;
    const half = arc / 2;
    // `lockedAt` bằng 2 là đang giơ roi chờ bổ dọc.
    if (attack.lockedAt === 2) {
      const { slamLength, slamWidth, slamDamage, burnTime, burnDamage } = special;
      const warning = attack.warnings[attack.warnings.length - 1];
      const dirX = enemy.aimX;
      const dirZ = enemy.aimZ;
      const wait = regroup * SLAM_WAIT;
      if (enemy.specialTime < wait) {
        warning.setProgress(enemy.specialTime / wait);
        whip.show(x, z, Math.atan2(dirZ, dirX), 1, inner, inner + 1.5, 2.4);
        return false;
      }
      whip.show(x, z, Math.atan2(dirZ, dirX), 1, inner, slamLength, 0.08);
      if (!attack.hasHit) {
        attack.hasHit = true;
        warning.hide();
        onStrike(special);
        for (let d = 1.5; d <= slamLength; d += 1.8) vfx.groundSlam(x + dirX * d, z + dirZ * d, slamWidth * 0.8, enemy.definition.color);
        rite.scorch(x + dirX * inner, z + dirZ * inner, dirX, dirZ, slamLength - inner, slamWidth, burnTime, burnDamage * enemy.damageScale);
        const px = player.position.x - x;
        const pz = player.position.z - z;
        const along = px * dirX + pz * dirZ;
        const off = Math.abs(pz * dirX - px * dirZ);
        const body = player.preset.radius * 0.5;
        if (along >= 0 && along <= slamLength + body && off <= slamWidth / 2 + body) {
          combat.hitPlayer({ damage: slamDamage * enemy.damageScale, knockback, directionX: dirX, directionZ: dirZ });
          if (enemy.specialPhase === 'NONE') return true;
        }
      }
      if (enemy.specialTime < wait + WHIP_HOLD) return false;
      enemy.endSpecial();
      return true;
    }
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
    if (special.slamLength > 0) {
      attack.lockedAt = 2;
      attack.hasHit = false;
      enemy.aimAt(player.position.x, player.position.z, arena.halfSize - enemy.radius, 0);
      enemy.launch();
      attack.warnLane(x, z, enemy.aimX, enemy.aimZ, special.slamLength, special.slamWidth);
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

/** Phóng xích câu người chơi kéo về sát mình, để nhát roi kế tiếp quất trúng. `attack.lockedAt` là lúc xích bắt được. */
const soulHook: SpecialBehavior<SpecialOf<'soulHook'>> = {
  warn(attack, { range, width }) {
    const { enemy } = attack;
    attack.warnLane(enemy.position.x, enemy.position.z, enemy.aimX, enemy.aimZ, range, width);
  },
  strike({ enemy }, special, { onStrike }) {
    onStrike(special);
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, combat, chains, vfx, dt }) {
    const { enemy } = attack;
    const { range, width, flight, dragTime, stop, damage, knockback } = special;
    const { x, z } = enemy.position;
    const time = enemy.specialTime;
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    if (attack.hasHit) {
      const distance = Math.hypot(dx, dz) || 1;
      const left = Math.max(dt, attack.lockedAt + dragTime - time);
      const step = (Math.max(0, distance - stop) / left) * dt;
      player.drag((-dx / distance) * step, (-dz / distance) * step);
      chains.show(x, 1.1, z, player.position.x, 0.9, player.position.z);
      if (time < attack.lockedAt + dragTime) return false;
      enemy.endSpecial();
      return true;
    }
    const length = range * Math.min(1, time / flight);
    const tipX = x + enemy.aimX * length;
    const tipZ = z + enemy.aimZ * length;
    chains.show(x, 1.1, z, tipX, 0.8, tipZ);
    vfx.trail(tipX, 0.8, tipZ, enemy.definition.color);
    const along = dx * enemy.aimX + dz * enemy.aimZ;
    const off = Math.abs(dz * enemy.aimX - dx * enemy.aimZ);
    const body = player.preset.radius * 0.5;
    if (!player.isDashing && along >= 0 && along <= length + body && off <= width / 2 + body) {
      attack.hasHit = true;
      attack.lockedAt = time;
      vfx.sparkBurst(player.position.x, 1, player.position.z, 0, 10, enemy.definition.color);
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: -dx || 0.01, directionZ: -dz });
      return enemy.specialPhase === 'NONE';
    }
    if (time < flight * 2) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') crouch(enemy, t * 0.6);
    else enemy.roll += 0.12;
  },
};

/** Bàn tay khổng lồ: rơi từ độ cao này trong chừng này giây, rộng gấp chừng này bán kính vòng, nằm lại thêm chừng này giây. */
const HAND = { height: 8, fall: 0.45, size: 2.5, stay: 0.4 } as const;
/** Sóng của Cửu U Chưởng: vành dày chừng này về mỗi phía, vẽ bằng chừng này đốm. */
const WAVE = { band: 0.4, dots: 28 } as const;
const GHOST = 0xa45cff;

/** Đập chỗ đang ngắm (`enemy.aimSpot`). Trả về true nếu đòn bị ngắt. */
function palmSlam(attack: EnemyAttack, special: SpecialOf<'ghostPalm'>, { player, combat, vfx, pools, onStrike }: SpecialContext): boolean {
  const { enemy } = attack;
  const { aimSpotX: x, aimSpotZ: z } = enemy;
  onStrike(special);
  vfx.groundSlam(x, z, special.radius, GHOST);
  vfx.mistRing(x, z, special.radius, 20);
  pools.cast(x, z, special.radius * 0.7, special.poolTime, 3 * enemy.damageScale, special.slows);
  attack.since = enemy.specialTime;
  attack.lockedAt = -1;
  attack.volleys++;
  attack.hasHit = false;
  const dx = player.position.x - x;
  const dz = player.position.z - z;
  if (Math.hypot(dx, dz) <= special.radius + player.preset.radius * 0.5) {
    combat.hitPlayer({ damage: special.damage * enemy.damageScale, knockback: special.knockback, directionX: dx || 0.01, directionZ: dz });
  }
  return enemy.specialPhase === 'NONE';
}

/** Cửu U Chưởng. `attack.since` là giờ đập gần nhất, `attack.lockedAt` là giờ đập kế tiếp (-1 là chưa nhắm), `attack.volleys` là số lần đã đập. */
const ghostPalm: SpecialBehavior<SpecialOf<'ghostPalm'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.aimSpotX, attack.enemy.aimSpotZ, radius);
  },
  prepare({ enemy }, { windup, radius }, { elder }) {
    const left = windup - enemy.specialTime;
    if (left < HAND.fall) elder.hand(enemy.aimSpotX, enemy.aimSpotZ, radius * HAND.size, HAND.height * Math.max(0, left) / HAND.fall, Math.atan2(enemy.aimZ, enemy.aimX));
  },
  strike(attack, special, context) {
    attack.enemy.launch();
    return palmSlam(attack, special, context);
  },
  advance(attack, special, context) {
    const { player, combat, vfx, elder } = context;
    const { radius, slaps, gap, waveRadius, waveSpeed, waveDamage, knockback } = special;
    const { enemy, warnings } = attack;
    const time = enemy.specialTime;
    const { aimSpotX: x, aimSpotZ: z } = enemy;
    const yaw = Math.atan2(enemy.aimZ, enemy.aimX);
    if (attack.lockedAt >= 0) {
      const left = attack.lockedAt - time;
      warnings[0]?.setProgress(1 - left / gap);
      if (left < HAND.fall) elder.hand(x, z, radius * HAND.size, HAND.height * Math.max(0, left) / HAND.fall, yaw);
      if (left > 0) return false;
      warnings[0]?.hide();
      return palmSlam(attack, special, context);
    }
    if (time - attack.since < HAND.stay) elder.hand(x, z, radius * HAND.size, 0, yaw);
    const spread = time - attack.since - special.waveDelay;
    if (spread < 0) return false;
    const wave = radius + spread * waveSpeed;
    if (wave < waveRadius) {
      for (let i = 0; i < WAVE.dots; i++) {
        const angle = (i / WAVE.dots) * Math.PI * 2;
        vfx.trail(x + Math.cos(angle) * wave, 0.25, z + Math.sin(angle) * wave, GHOST);
      }
      const dx = player.position.x - x;
      const dz = player.position.z - z;
      if (!attack.hasHit && !player.isDashing && Math.abs(Math.hypot(dx, dz) - wave) <= WAVE.band) {
        attack.hasHit = true;
        combat.hitPlayer({ damage: waveDamage * enemy.damageScale, knockback: knockback * 0.5, directionX: dx || 0.01, directionZ: dz });
        if (enemy.specialPhase === 'NONE') return true;
      }
      return false;
    }
    if (attack.volleys < slaps) {
      enemy.aimSpotX = player.position.x;
      enemy.aimSpotZ = player.position.z;
      attack.lockedAt = time + gap;
      if (warnings[0]) warnings[0].showCircle(enemy.aimSpotX, enemy.aimSpotZ, radius);
      else attack.warnCircle(enemy.aimSpotX, enemy.aimSpotZ, radius);
      return false;
    }
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') crouch(enemy, t);
  },
};

/** Một nhát quét mất chừng này giây; cờ treo cao chừng này. */
const SWEEP = { time: 0.35, height: 1.1 } as const;

/** Hồn Phiên quét. `attack.since` là hướng giữa nửa đầu, `attack.lockedAt` là giờ nhát đang quét bắt đầu, `attack.volleys` là số nhát đã xong. */
const bannerSweep: SpecialBehavior<SpecialOf<'bannerSweep'>> = {
  warn(attack, { radius }) {
    const { enemy } = attack;
    attack.since = Math.atan2(enemy.aimZ, enemy.aimX);
    attack.warnSector(enemy.position.x, enemy.position.z, radius, 0, attack.since, Math.PI / 2);
  },
  prepare(attack, { radius, windup }, { elder }) {
    const { enemy } = attack;
    const rise = Math.min(1, enemy.specialTime / windup * 2);
    elder.banner(enemy.position.x, SWEEP.height + (1 - rise) * 3, enemy.position.z, attack.since - Math.PI / 2, radius);
  },
  strike(attack, special, { onStrike }) {
    onStrike(special);
    attack.enemy.launch();
    attack.lockedAt = 0;
    return false;
  },
  advance(attack, special, { player, combat, vfx, elder, pools, onStrike, onQuake, dt }) {
    const { radius, delay, poolRadius, poolTime, poolDamage, damage, knockback } = special;
    const { enemy, warnings } = attack;
    const { x, z } = enemy.position;
    const time = enemy.specialTime;
    const start = attack.since - Math.PI / 2 + attack.volleys * Math.PI;
    const waited = time - attack.lockedAt;
    if (waited < 0) {
      // Đang báo nhát thứ hai.
      warnings[0]?.setProgress(1 + waited / delay);
      elder.banner(x, SWEEP.height, z, start, radius);
      return false;
    }
    warnings[0]?.hide();
    const swung = Math.min(1, waited / SWEEP.time) * Math.PI;
    const before = Math.max(0, waited - dt) / SWEEP.time * Math.PI;
    elder.banner(x, SWEEP.height, z, start + swung, radius);
    for (let i = 1; i <= 4; i++) vfx.trail(x + Math.cos(start + swung) * radius * i / 4, 0.5, z + Math.sin(start + swung) * radius * i / 4, GHOST);
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    const turn = Math.PI * 2;
    const at = ((Math.atan2(dz, dx) - start) % turn + turn) % turn;
    if (!player.isDashing && at >= before && at <= swung && Math.hypot(dx, dz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || 0.01, directionZ: dz });
      if (enemy.specialPhase === 'NONE') return true;
    }
    if (waited < SWEEP.time) return false;
    onQuake(0.3);
    for (let i = 0; i < special.pools; i++) {
      const angle = start + ((i + 0.5) / special.pools) * Math.PI;
      pools.cast(x + Math.cos(angle) * radius * 0.65, z + Math.sin(angle) * radius * 0.65, poolRadius, poolTime, poolDamage * enemy.damageScale);
    }
    attack.volleys++;
    if (attack.volleys >= 2) {
      enemy.endSpecial();
      return true;
    }
    onStrike(special);
    attack.lockedAt = time + delay;
    const next = attack.since + Math.PI;
    if (warnings[0]) warnings[0].hide();
    attack.warnSector(x, z, radius, 0, next, Math.PI / 2);
    return false;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') enemy.roll -= 0.14 * Math.min(1, t * 2);
    else enemy.roll += 0.18;
  },
};

/** Trời đổ xuống từng mảng ô bàn cờ, đợt sau đổi ô. `attack.since` là mốc giờ bắt đầu đợt đang báo. */
const skyDevour: SpecialBehavior<SpecialOf<'skyDevour'>> = {
  warn() {},
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, arena, combat, vfx, onStrike, elder }) {
    const { enemy, warnings } = attack;
    const { waves, spacing, radius, fuse, damage, knockback } = special;
    const cells = Math.max(3, Math.floor((arena.halfSize * 2) / spacing));
    const origin = -((cells - 1) * spacing) / 2;
    const parity = attack.volleys % 2;
    const time = enemy.specialTime - attack.since;
    if (attack.lockedAt !== attack.volleys) {
      attack.lockedAt = attack.volleys;
      let used = 0;
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          if ((i + j) % 2 !== parity) continue;
          const cx = origin + i * spacing;
          const cz = origin + j * spacing;
          if (used < warnings.length) warnings[used].showCircle(cx, cz, radius);
          else attack.warnCircle(cx, cz, radius);
          used++;
        }
      }
      for (let i = used; i < warnings.length; i++) warnings[i].hide();
    }
    for (const warning of warnings) warning.setProgress(time / fuse);
    if (special.hands && time > fuse - HAND.fall) {
      const height = HAND.height * (fuse - time) / HAND.fall;
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          if ((i + j) % 2 === parity) elder.hand(origin + i * spacing, origin + j * spacing, radius * HAND.size, height, Math.PI / 2);
        }
      }
    }
    // Bàn tay của đợt vừa đập còn nằm lại một chút.
    if (special.hands && attack.volleys > 0 && time < HAND.stay) {
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          if ((i + j) % 2 !== parity) elder.hand(origin + i * spacing, origin + j * spacing, radius * HAND.size, 0, Math.PI / 2);
        }
      }
    }
    if (time < fuse) return false;
    onStrike(special);
    let caught = false;
    for (let i = 0; i < cells; i++) {
      for (let j = 0; j < cells; j++) {
        if ((i + j) % 2 !== parity) continue;
        const cx = origin + i * spacing;
        const cz = origin + j * spacing;
        vfx.groundSlam(cx, cz, radius, enemy.definition.color);
        vfx.mistPuff(cx, cz, (i + j) % 3 ? 1 : -1);
        caught ||= Math.hypot(player.position.x - cx, player.position.z - cz) <= radius + player.preset.radius * 0.5;
      }
    }
    for (const warning of warnings) warning.hide();
    if (caught) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: enemy.facing * 0.01, directionZ: 0.01 });
      if (enemy.specialPhase === 'NONE') return true;
    }
    attack.volleys++;
    attack.since = enemy.specialTime;
    if (attack.volleys < waves) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.12 * Math.min(1, t * 2);
    enemy.flash = -0.3;
  },
};

/** Chỗ cầu năng lượng tụ: trước miệng con thú, chừng này về phía nó đang nhìn, cao chừng này. */
const MOUTH = { reach: 1.9, height: 2.3 } as const;
/** Cỡ cầu lúc tụ xong, độ cao đầu tia phía người chơi, và nhịp tia gây sát thương, giây. */
const BEAM = { orb: 1.15, end: 0.8, tick: 0.2, rumble: 0.35 } as const;

/** Gầm, tụ cầu năng lượng trong miệng rồi bắn tia quét theo người chơi. `attack.since` là hướng tia, `attack.lockedAt` là số nhịp đã tính. */
const soulBeam: SpecialBehavior<SpecialOf<'soulBeam'>> = {
  warn(attack) {
    attack.since = Math.atan2(attack.enemy.aimZ, attack.enemy.aimX);
  },
  prepare(attack, { windup, length, width }, { devour, vfx, player, onQuake }) {
    const { enemy, warnings } = attack;
    const grow = Math.min(1, enemy.specialTime / windup);
    // Tiếng gầm lúc mở màn.
    if (attack.volleys === 0) {
      attack.volleys = 1;
      onQuake(0.8);
      vfx.mistRing(enemy.position.x, enemy.position.z, 3.5, 30);
    }
    const x = enemy.position.x + enemy.facing * MOUTH.reach;
    const y = MOUTH.height;
    const z = enemy.position.z + 0.3;
    devour.orb(x, y, z, 0.2 + grow * BEAM.orb);
    // Năng lượng bị hút từ khắp nơi vào cầu.
    for (let i = 0; i < 4; i++) {
      const angle = enemy.specialTime * 3 + i * 1.6;
      const away = 4 * (1 - ((enemy.specialTime * 1.7 + i * 0.25) % 1));
      vfx.trail(x + Math.cos(angle) * away, y + Math.sin(angle * 1.3) * away * 0.4, z + Math.sin(angle) * away * 0.5, DEVOURED);
    }
    if (gameRandom() < 0.1) vfx.flashLight(x, y, z, DEVOURED, 6 + grow * 10);
    // Vạch báo đường tia, bám theo người chơi tới gần lúc bắn.
    if (grow < 0.85) attack.since = Math.atan2(player.position.z - enemy.position.z, player.position.x - enemy.position.x);
    const dirX = Math.cos(attack.since);
    const dirZ = Math.sin(attack.since);
    if (warnings.length === 0) attack.warnLane(enemy.position.x, enemy.position.z, dirX, dirZ, length, width);
    else warnings[0].showLane(enemy.position.x, enemy.position.z, dirX, dirZ, length, width);
  },
  strike({ enemy }, special, { onStrike }) {
    onStrike(special);
    enemy.launch();
    return false;
  },
  advance(attack, { length, width, duration, turnRate, drain, damage }, { player, combat, devour, vfx, onQuake, dt }) {
    const { enemy } = attack;
    const { x, z } = enemy.position;
    const time = enemy.specialTime;
    const want = Math.atan2(player.position.z - z, player.position.x - x);
    const off = Math.atan2(Math.sin(want - attack.since), Math.cos(want - attack.since));
    attack.since += THREE.MathUtils.clamp(off, -turnRate * dt, turnRate * dt);
    const dirX = Math.cos(attack.since);
    const dirZ = Math.sin(attack.since);
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    const along = dx * dirX + dz * dirZ;
    const aside = Math.abs(dz * dirX - dx * dirZ);
    const caught = along > 0 && along <= length && aside <= width / 2 + player.preset.radius * 0.5;
    const isBlocking = caught && player.animator.state === 'BLOCK';
    // Đỡ được thì tia dừng ở người chơi.
    const reach = isBlocking ? Math.max(MOUTH.reach, along - 0.5) : length;
    const mx = x + enemy.facing * MOUTH.reach;
    const mz = z + 0.3;
    const ex = x + dirX * reach;
    const ez = z + dirZ * reach;
    const fade = Math.min(1, (duration - time) * 4, time * 8);
    devour.orb(mx, MOUTH.height, mz, BEAM.orb * fade);
    devour.beam(mx, MOUTH.height, mz, ex, BEAM.end, ez, width * 0.75 * fade);
    devour.vortex(x, z, 3, fade);
    vfx.sparkBurst(ex, BEAM.end, ez, attack.since, 2, DEVOURED);
    // `lockedAt` đếm số nhịp đã tính, bắt đầu từ -1.
    const tick = Math.floor(time / BEAM.tick);
    if (tick > attack.lockedAt) {
      attack.lockedAt = tick;
      vfx.flashLight(ex, 1, ez, DEVOURED, 8);
      if (tick % Math.round(BEAM.rumble / BEAM.tick) === 0) {
        onQuake(0.25);
        for (let d = 3; d < reach; d += 3.5) vfx.mistPuff(x + dirX * d, z + dirZ * d, d % 2 ? 1 : -1);
      }
      if (caught && !player.isDashing && !player.holdAgainst(drain * BEAM.tick)) {
        combat.hitPlayer({ damage: damage * enemy.damageScale, knockback: 0, directionX: dirX, directionZ: dirZ });
      }
    }
    if (time < duration) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= enemy.specialPhase === 'WINDUP' ? 0.1 * t : 0.08;
    if (enemy.specialPhase === 'ACTIVE') enemy.roll += Math.sin(enemy.specialTime * 40) * 0.03;
    enemy.flash = -0.35;
  },
};

/** Cọc đá: cách nhau dọc mỗi hướng, giây trồi lên, giây còn đứng. */
const SPIKES = { gap: 1.4, rise: 0.12, stay: 0.7 } as const;

/** Giậm chân cho cọc đá chạy toả ra nhiều hướng. `attack.since` là hướng của tia đầu tiên. */
const stoneSpikes: SpecialBehavior<SpecialOf<'stoneSpikes'>> = {
  warn(attack, { rays, length, width }) {
    const { enemy } = attack;
    attack.since = Math.atan2(enemy.aimZ, enemy.aimX);
    for (let i = 0; i < rays; i++) {
      const angle = attack.since + (i / rays) * Math.PI * 2;
      attack.warnLane(enemy.position.x, enemy.position.z, Math.cos(angle), Math.sin(angle), length, width);
    }
  },
  strike({ enemy }, special, { onStrike, vfx }) {
    onStrike(special);
    vfx.groundSlam(enemy.position.x, enemy.position.z, 3, DEVOURED);
    enemy.launch();
    return false;
  },
  advance(attack, { rays, length, width, spread, damage, knockback, slows, art }, { player, combat, devour, chains }) {
    const { enemy } = attack;
    const { x, z } = enemy.position;
    const time = enemy.specialTime;
    const reach = length * Math.min(1, time / spread);
    const sink = Math.min(1, (spread + SPIKES.stay - time) * 4);
    const body = player.preset.radius * 0.5;
    for (let i = 0; i < rays; i++) {
      const angle = attack.since + (i / rays) * Math.PI * 2;
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);
      const isChain = art === 'chain';
      if (isChain && reach > enemy.radius && sink > 0) {
        chains.show(x + dirX * enemy.radius, 1.4, z + dirZ * enemy.radius, x + dirX * reach, 0.4, z + dirZ * reach, 0.3 * sink);
      }
      for (let d = enemy.radius + 0.5; !isChain && d <= reach; d += SPIKES.gap) {
        const born = (d / length) * spread;
        devour.spike(x + dirX * d, z + dirZ * d, Math.min(1, (time - born) / SPIKES.rise) * sink * (0.8 + (d / length) * 0.3));
      }
      const dx = player.position.x - x;
      const dz = player.position.z - z;
      const along = dx * dirX + dz * dirZ;
      if (!attack.hasHit && time <= spread + SPIKES.rise && along > 0 && along <= reach + body && Math.abs(dz * dirX - dx * dirZ) <= width / 2 + body) {
        attack.hasHit = true;
        combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx, directionZ: dz, slow: slows });
        if (enemy.specialPhase === 'NONE') return true;
      }
    }
    if (time < spread + SPIKES.stay) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') crouch(enemy, t);
  },
};

/** Đá rơi: cao chừng này, rơi trong chừng này giây, nhiều nhất chừng này tảng cùng lúc. */
const ROCKFALL = { height: 9, time: 0.9, slots: 4, scatter: 4.5 } as const;

/** Miệng khổng lồ há ra giữa sân. `attack.lockedAt` là số đá đã thả, `attack.volleys` là số đá đã chạm đất. */
const worldMaw: SpecialBehavior<SpecialOf<'worldMaw'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(0, 0, radius);
  },
  prepare(attack, { windup, radius }, { devour, onQuake }) {
    const grow = Math.min(1, attack.enemy.specialTime / windup);
    devour.maw(0, 0, radius * grow * grow, grow * 3);
    if (gameRandom() < 0.15) onQuake(0.2);
  },
  strike({ enemy }, special, { onStrike }) {
    onStrike(special);
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, combat, vfx, devour, onQuake, dt }) {
    const { radius, pull, duration, rockInterval, rockRadius, rockDamage, damage, knockback } = special;
    const { enemy, warnings } = attack;
    const time = enemy.specialTime;
    const distance = Math.hypot(player.position.x, player.position.z);
    const open = Math.min(1, (duration - time) * 2);
    devour.maw(0, 0, radius * open, 3 + time * 0.9);
    devour.vortex(0, 0, radius * 2.6 * open, open);
    if (distance > radius * 0.3) player.drag((-player.position.x / distance) * pull * dt, (-player.position.z / distance) * pull * dt);
    if (distance <= radius) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: player.position.x || 0.01, directionZ: player.position.z });
      if (enemy.specialPhase === 'NONE') return true;
    }
    // Đá và hồn bị hút xoáy vào miệng.
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.8 + i / 5) % 1;
      const angle = i * 1.3 + time * 1.5 + t * 3;
      const away = (radius * 2.8) * (1 - t);
      vfx.trail(Math.cos(angle) * away, 0.4 + (1 - t), Math.sin(angle) * away, DEVOURED);
      devour.rock(Math.cos(angle + 2) * away, 0.3 + (1 - t) * 1.6, Math.sin(angle + 2) * away, 0.4 + (1 - t) * 0.4, time * 5 + i);
    }
    // Ô cảnh báo 0 là miệng, từ 1 là các tảng đá đang rơi.
    warnings[0]?.hide();
    while (attack.lockedAt < Math.floor((time - 0.3) / rockInterval) && time < duration - ROCKFALL.time) {
      attack.lockedAt++;
      const slot = 1 + (attack.lockedAt % ROCKFALL.slots);
      const x = player.position.x + (gameRandom() - 0.5) * (attack.lockedAt % 2 ? ROCKFALL.scatter * 2 : 1);
      const z = player.position.z + (gameRandom() - 0.5) * (attack.lockedAt % 2 ? ROCKFALL.scatter * 2 : 1);
      if (slot < warnings.length) warnings[slot].showCircle(x, z, rockRadius);
      else attack.warnCircle(x, z, rockRadius);
    }
    for (let k = attack.volleys; k <= attack.lockedAt; k++) {
      const warning = warnings[1 + (k % ROCKFALL.slots)];
      if (!warning) continue;
      const fallen = (time - 0.3 - k * rockInterval) / ROCKFALL.time;
      const { x, z } = warning.mesh.position;
      if (fallen < 1) {
        warning.setProgress(fallen);
        devour.rock(x, ROCKFALL.height * (1 - fallen * fallen), z, 1.7, fallen * 6 + k);
        continue;
      }
      attack.volleys = k + 1;
      warning.hide();
      onQuake(0.2);
      vfx.groundSlam(x, z, rockRadius, DEVOURED);
      const px = player.position.x - x;
      const pz = player.position.z - z;
      if (Math.hypot(px, pz) <= rockRadius + player.preset.radius * 0.5) {
        combat.hitPlayer({ damage: rockDamage * enemy.damageScale, knockback: 4, directionX: px || 0.01, directionZ: pz });
        if (enemy.specialPhase === 'NONE') return true;
      }
    }
    if (time < duration) return false;
    vfx.groundSlam(0, 0, radius, DEVOURED);
    vfx.mistRing(0, 0, radius, 40);
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.14 * Math.min(1, t * 2);
    if (enemy.specialPhase === 'ACTIVE') enemy.roll += Math.sin(enemy.specialTime * 25) * 0.03;
    enemy.flash = -0.35;
  },
};

/** Vạn Hồn Phiên: cờ đứng sau boss chừng này, xích quét từ `inner` tới `reach` lần nửa cạnh sân, vòng an toàn lúc nổ. */
const BANNER = { back: 1.6, inner: 1.6, reach: 1.45, chain: 0.4, chainRest: 0.8, turnPause: 0.9, safe: 2.6, hands: 1.7, height: 6.6, cue: 1 } as const;

/** Dựng cờ giữa sân, quay xích, gọi quỷ thủ, rồi Hồn Diệt. `attack.since` là góc xích, `attack.lockedAt` là giờ xích được trúng lại, `attack.volleys` là số quỷ thủ đã gọi. */
const soulBanner: SpecialBehavior<SpecialOf<'soulBanner'>> = {
  warn() {},
  prepare(attack, { windup }, { banner, arena, vfx, onQuake, rite, dt }) {
    const { enemy } = attack;
    // Gầm lên rồi lướt ra giữa sân.
    if (enemy.specialTime <= dt) {
      onQuake(0.8);
      rite.dropPillars();
      vfx.mistRing(enemy.position.x, enemy.position.z, 3, 26);
    }
    const glide = Math.min(1, dt * 3.5);
    enemy.position.x -= enemy.position.x * glide;
    enemy.position.z -= enemy.position.z * glide;
    arena.resolveCircle(enemy.position, enemy.radius);
    const grow = Math.min(1, enemy.specialTime / windup);
    banner.banner(0, -BANNER.back, grow);
    // Oan hồn từ khắp sân xoáy về cờ.
    for (let i = 0; i < 6; i++) {
      const t = (enemy.specialTime * 0.6 + i / 6) % 1;
      const angle = i * 1.05 + enemy.specialTime * 2;
      const away = 12 * (1 - t);
      vfx.trail(Math.cos(angle) * away, 0.5 + t * 5, Math.sin(angle) * away - BANNER.back, BANNER_SOUL);
    }
    if (gameRandom() < 0.12) onQuake(0.15);
  },
  strike({ enemy }, special, { onStrike, onTaunt, vfx }) {
    onStrike(special);
    onTaunt(enemy);
    vfx.mistRing(0, 0, 6, 40);
    enemy.launch();
    return false;
  },
  advance(attack, special, context) {
    const { player, arena, combat, vfx, banner, chains, rite, onQuake, dt } = context;
    const { arms, armSpeed, ritual, handInterval, handRadius, handDamage, pillarCount, pillarHp, fuse, blastRatio, stun, damage, knockback } = special;
    const { enemy, warnings } = attack;
    const time = enemy.specialTime;
    const flagZ = -BANNER.back;
    const body = player.preset.radius * 0.5;
    banner.banner(0, flagZ, 1);
    vfx.mistPuff(Math.sin(time * 3) * 2.5, flagZ + Math.cos(time * 2) * 1.5, time % 1 > 0.5 ? 1 : -1);

    // Quỷ thủ: mỗi nhịp báo vòng đỏ chỗ người chơi đang đứng, gần cuối nhịp thì chộp lên. Lúc phá trụ thì thưa hơn.
    const isRitual = time < ritual;
    const beat = isRitual ? handInterval : handInterval * BANNER.hands;
    const phase = isRitual ? time : time - ritual;
    const hand = Math.floor(phase / beat) + (isRitual ? 0 : 100);
    const spot = warnings[0];
    if (hand !== attack.volleys && time < ritual + fuse - beat) {
      attack.volleys = hand;
      attack.hasHit = false;
      if (spot) spot.showCircle(player.position.x, player.position.z, handRadius);
      else attack.warnCircle(player.position.x, player.position.z, handRadius);
    }
    if (warnings[0] && hand === attack.volleys) {
      const at = (phase % beat) / beat;
      const { x, z } = warnings[0].mesh.position;
      if (at < 0.68) warnings[0].setProgress(at / 0.68);
      else {
        warnings[0].hide();
        banner.hand(x, z, Math.min(1, (at - 0.68) * 14, (1 - at) * 8));
        if (!attack.hasHit) {
          attack.hasHit = true;
          onQuake(0.2);
          vfx.groundSlam(x, z, handRadius, BANNER_SOUL);
          const dx = player.position.x - x;
          const dz = player.position.z - z;
          if (Math.hypot(dx, dz) <= handRadius + body) {
            combat.hitPlayer({ damage: handDamage * enemy.damageScale, knockback, directionX: dx || 0.01, directionZ: dz });
            if (enemy.specialPhase === 'NONE') return true;
          }
        }
      }
    } else warnings[0]?.hide();

    if (isRitual) {
      // Xích quay quanh cờ; giữa chừng khựng lại rồi quay ngược.
      const half = ritual / 2;
      const turn = time < half ? 1 : time < half + BANNER.turnPause ? 0 : -1;
      attack.since += armSpeed * turn * dt;
      const length = arena.halfSize * BANNER.reach;
      const out = Math.min(1, time * 1.4);
      const px = player.position.x;
      const pz = player.position.z - flagZ;
      for (let i = 0; i < arms; i++) {
        const angle = attack.since + (i / arms) * Math.PI * 2;
        const dirX = Math.cos(angle);
        const dirZ = Math.sin(angle);
        const end = BANNER.inner + (length - BANNER.inner) * out;
        chains.show(dirX * BANNER.inner, 1.6, flagZ + dirZ * BANNER.inner, dirX * end, 0.6, flagZ + dirZ * end, 0.25);
        if (i % 2 === 0 && gameRandom() < 0.3) vfx.trail(dirX * end, 0.6, flagZ + dirZ * end, BANNER_SOUL);
        const along = px * dirX + pz * dirZ;
        if (out < 1 || player.isDashing || time < attack.lockedAt || along < BANNER.inner || along > end) continue;
        const side = pz * dirX - px * dirZ;
        if (Math.abs(side) > BANNER.chain + body) continue;
        attack.lockedAt = time + BANNER.chainRest;
        combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: -dirZ * Math.sign(side || 1), directionZ: dirX * Math.sign(side || 1) });
        if (enemy.specialPhase === 'NONE') return true;
      }
      return false;
    }

    // Hồn Diệt: trụ mọc lên, cờ tụ hồn, vòng đỏ lấp dần cả sân.
    if (attack.lockedAt !== Infinity) {
      attack.lockedAt = Infinity;
      rite.raisePillars(pillarCount, enemy.maxHp * pillarHp, special.pillarRing);
      onQuake(0.7);
    }
    rite.tendPillars(dt);
    const charge = Math.min(1, (time - ritual) / fuse);
    for (const pillar of rite.pillars) {
      if (pillar.hp <= 0) continue;
      const { x, z } = pillar.position;
      banner.pillar(x, z, Math.min(1, (time - ritual) * 3), pillar.flash);
      chains.show(x, 2.6, z, 0, BANNER.height, flagZ, 0.6);
    }
    banner.orb(0, BANNER.height + 1.2, flagZ, 0.3 + charge * 1.5);
    if (gameRandom() < charge * 0.2) onQuake(0.2);
    const isCleared = rite.pillarsLeft === 0;
    const flood = warnings[1] ?? (attack.warnCircle(0, 0, arena.halfSize * 1.5), warnings[1] ?? warnings[0]);
    flood.showCircle(0, 0, arena.halfSize * 1.5);
    flood.setProgress(charge);
    if (isCleared) {
      const { x, z } = rite.lastBroken;
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + time * 2;
        vfx.trail(x + Math.cos(angle) * BANNER.safe, 0.4, z + Math.sin(angle) * BANNER.safe, SAFE_SOUL);
      }
      // Phá hết trụ thì không phải chờ lâu.
      if (charge < 1 - 2 / fuse) enemy.specialTime = ritual + fuse - 2;
    }
    // Vòng vàng khép quanh người chơi: đỡ đúng lúc là thoát, trừ khi đã đứng trong vòng an toàn.
    const inSafe = isCleared && Math.hypot(player.position.x - rite.lastBroken.x, player.position.z - rite.lastBroken.z) <= BANNER.safe;
    const left = ritual + fuse - time;
    if (special.guardStun && !inSafe && left > 0 && left <= BANNER.cue) vfx.guardCue(player.position.x, player.position.z, left, left <= GUARD.perfectWindow);
    if (charge < 1) return false;

    onQuake(1);
    vfx.groundSlam(0, 0, arena.halfSize, BANNER_SOUL);
    vfx.mistRing(0, 0, 9, 60);
    vfx.flashLight(0, 4, 0, BANNER_SOUL, 30);
    // Phá hết trụ mà đứng ngoài vòng thì chịu như còn một trụ.
    const share = inSafe ? 0 : Math.max(1, rite.pillarsLeft) / pillarCount;
    rite.dropPillars();
    enemy.endSpecial();
    if (share > 0) {
      combat.hitPlayer({ damage: player.maxHp * blastRatio * share, knockback: knockback * 2, directionX: player.position.x || 0.01, directionZ: player.position.z, isUnblockable: special.guardStun === undefined, crush: special.guardStun, pierces: special.guardStun !== undefined });
    }
    if (isCleared) enemy.stun(stun, true);
    return true;
  },
  cancel(_, __, { rite }) {
    rite.dropPillars();
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.12 * Math.min(1, t * 2);
    if (enemy.specialPhase === 'ACTIVE') enemy.roll += Math.sin(enemy.specialTime * 12) * 0.04;
    enemy.flash = -0.45;
  },
};

/** Màu oan hồn của Vạn Hồn Phiên, và màu vòng an toàn. */
const BANNER_SOUL = 0xa45cff;
const SAFE_SOUL = 0x3fe0a0;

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
  advance(attack, special, { player, combat, vfx, enemies, devour, dt }) {
    const { radius, reach, pull, duration, damage, knockback, waveRadius, waveDelay, waveGap, waveDamage } = special;
    const { enemy, warnings } = attack;
    const { x, z } = enemy.position;
    // `lockedAt` bằng 1 là đã táp, đang chờ vòng chấn động. `since` là hướng khe.
    if (attack.lockedAt === 1) {
      const wait = enemy.specialTime - duration;
      const warning = warnings[1];
      warning.setProgress(wait / waveDelay);
      if (wait < waveDelay) return false;
      warning.hide();
      enemy.endSpecial();
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(angle - attack.since), Math.cos(angle - attack.since))) < waveGap / 2) continue;
        vfx.groundSlam(x + Math.cos(angle) * (waveRadius - 1), z + Math.sin(angle) * (waveRadius - 1), 1, DEVOURED);
      }
      const dx = player.position.x - x;
      const dz = player.position.z - z;
      const off = Math.atan2(Math.sin(Math.atan2(dz, dx) - attack.since), Math.cos(Math.atan2(dz, dx) - attack.since));
      const distance = Math.hypot(dx, dz);
      if (distance <= waveRadius + player.preset.radius * 0.5 && distance >= radius - 0.4 && Math.abs(off) > waveGap / 2) {
        combat.hitPlayer({ damage: waveDamage * enemy.damageScale, knockback, directionX: dx, directionZ: dz });
      }
      return true;
    }
    devour.vortex(x, z, reach * 0.75, Math.min(1, enemy.specialTime * 3));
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
    vfx.groundSlam(x, z, radius, enemy.definition.color);
    const px = player.position.x - x;
    const pz = player.position.z - z;
    if (Math.hypot(px, pz) <= radius + player.preset.radius * 0.5) {
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: px || enemy.facing * 0.01, directionZ: pz });
      if (enemy.specialPhase === 'NONE') return true;
    }
    attack.lockedAt = 1;
    // Khe mở về phía đối diện người chơi một khoảng, để phải đi vòng mới vào được.
    attack.since = Math.atan2(pz, px) + (gameRandom() < 0.5 ? 1 : -1) * 1.5;
    attack.warnSector(x, z, waveRadius, radius - 0.4, attack.since + Math.PI, Math.PI - waveGap / 2);
    return false;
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

/** Khe của vòng hồn sau xoay đi chừng này radian so với vòng trước. */
const RING_TURN = 1.9;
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
    attack.since = gameRandom() * Math.PI * 2;
    warnSoulRing(attack, attack.enemy.aimSpotX, attack.enemy.aimSpotZ, special, attack.since);
  },
  strike({ enemy }) {
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, bullets, vfx, onStrike }) {
    const { enemy, owner, warnings } = attack;
    const { count, radius, gap, ringGap, speed, bulletRadius, damage, knockback } = special;
    const rings = special.rings + (enemy.swallowed > 0 ? 1 : 0);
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
        attack.since += RING_TURN;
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
        vfx.mistPuff(position.x + (gameRandom() - 0.5) * 1.6, position.z + (gameRandom() - 0.5) * 1.2, gameRandom() < 0.5 ? -1 : 1);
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

/** Nổ trong vòng tròn: trúng người chơi nếu còn đứng trong đó. */
function blastCircle(enemy: Enemy, x: number, z: number, radius: number, damage: number, knockback: number, { player, combat }: SpecialContext): void {
  const dx = player.position.x - x;
  const dz = player.position.z - z;
  if (Math.hypot(dx, dz) > radius + player.preset.radius * 0.5) return;
  combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
}

/** Ba góc của trận bùa, quanh tâm `aimSpot`, góc đầu ở hướng `angle`. */
const corner = (enemy: Enemy, angle: number, radius: number, index: number): [number, number] => {
  const turn = angle + (index * Math.PI * 2) / 3;
  return [enemy.aimSpotX + Math.cos(turn) * radius, enemy.aimSpotZ + Math.sin(turn) * radius];
};

/** Điểm (x, z) có nằm trong tam giác, hay cách một cạnh không quá `margin`. */
function inTriangle(enemy: Enemy, angle: number, radius: number, x: number, z: number, margin: number): boolean {
  const dx = x - enemy.aimSpotX;
  const dz = z - enemy.aimSpotZ;
  // Khoảng cách từ tâm tới mỗi cạnh bằng nửa bán kính ngoại tiếp; pháp tuyến cạnh nằm giữa hai góc.
  for (let i = 0; i < 3; i++) {
    const normal = angle + ((i + 0.5) * Math.PI * 2) / 3;
    if (dx * Math.cos(normal) + dz * Math.sin(normal) > radius / 2 + margin) return false;
  }
  return true;
}

/** Cắm ba lá bùa thành tam giác quanh người chơi, rồi sét giáng cả trận. `attack.since` giữ hướng của góc đầu. */
const talismans: SpecialBehavior<SpecialOf<'talismans'>> = {
  warn() {},
  prepare({ enemy }, { windup }, { effects }) {
    // Ba lá bùa xoè trên tay.
    const t = Math.min(1, enemy.specialTime / windup);
    for (let i = -1; i <= 1; i++) effects.hold('talisman', enemy.position.x + i * 0.35 * t, 1.5 + 0.3 * t - Math.abs(i) * 0.1, enemy.position.z, Math.PI / 2 - i * 0.4, 0.45);
  },
  strike(attack, { radius, width, fuse }, { player, arena, effects }) {
    const { enemy } = attack;
    enemy.aimSpotX = clampTo(arena.halfSize, player.position.x);
    enemy.aimSpotZ = clampTo(arena.halfSize, player.position.z);
    attack.since = gameRandom() * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      const [x, z] = corner(enemy, attack.since, radius, i);
      const [toX, toZ] = corner(enemy, attack.since, radius, i + 1);
      const length = Math.hypot(toX - x, toZ - z);
      attack.warnLane(x, z, (toX - x) / length, (toZ - z) / length, length, width);
      effects.drop('talisman', x, z, fuse);
    }
    attack.warnCircle(enemy.aimSpotX, enemy.aimSpotZ, radius / 2);
    enemy.launch();
    return false;
  },
  advance(attack, special, context) {
    const { player, combat, vfx, effects, onStrike } = context;
    const { enemy, warnings } = attack;
    const { radius, width, fuse, damage, knockback } = special;
    for (const warning of warnings) warning.setProgress(enemy.specialTime / fuse);
    if (enemy.specialTime < fuse) return false;
    for (const warning of warnings) warning.hide();
    enemy.endSpecial();
    onStrike(special);
    const color = enemy.definition.color;
    for (let i = 0; i < 3; i++) {
      const [x, z] = corner(enemy, attack.since, radius, i);
      const [toX, toZ] = corner(enemy, attack.since, radius, i + 1);
      // Cột điện ở góc và tia chạy dọc cạnh.
      for (let y = 0.2; y < 3; y += 0.35) vfx.trail(x, y, z, color);
      for (let k = 1; k < 8; k++) vfx.sparkBurst(x + ((toX - x) * k) / 8, 0.4, z + ((toZ - z) * k) / 8, 0, 3, color);
      effects.burst('talisman', x, z, 2);
    }
    vfx.groundSlam(enemy.aimSpotX, enemy.aimSpotZ, radius / 2, color);
    vfx.flashLight(enemy.aimSpotX, 1.5, enemy.aimSpotZ, color, 12);
    const { x, z } = player.position;
    if (inTriangle(enemy, attack.since, radius, x, z, width / 2)) {
      const dx = x - enemy.aimSpotX;
      const dz = z - enemy.aimSpotZ;
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
    }
    return true;
  },
  pose(enemy, _, t) {
    enemy.squash -= 0.12 * Math.min(1, t * 2);
    enemy.flash = -0.35;
  },
};

/** Vút lên cao chừng này rồi bổ nhào. */
const SWOOP_HEIGHT = 1.8;

/** Bay vút lên rồi bổ xuống chỗ đã ngắm, kéo theo đuôi lửa. */
const swoop: SpecialBehavior<SpecialOf<'swoop'>> = {
  warn(attack, { radius }) {
    attack.warnCircle(attack.enemy.aimSpotX, attack.enemy.aimSpotZ, radius);
  },
  strike(attack, special, { onStrike }) {
    onStrike(special);
    const { enemy } = attack;
    attack.warnCircle(enemy.aimSpotX, enemy.aimSpotZ, special.radius);
    enemy.launch();
    return false;
  },
  advance(attack, special, context) {
    const { arena, vfx, effects } = context;
    const { enemy, warnings } = attack;
    const { duration, radius, damage, knockback } = special;
    const { position } = enemy;
    const t = Math.min(1, enemy.specialTime / duration);
    const x = THREE.MathUtils.lerp(enemy.aimOriginX, enemy.aimSpotX, t * t);
    const z = THREE.MathUtils.lerp(enemy.aimOriginZ, enemy.aimSpotZ, t * t);
    position.x = x;
    position.z = z;
    warnings[0].setProgress(t);
    const height = 0.3 + SWOOP_HEIGHT * (1 - t * t);
    effects.hold('ghostFire', x, height + 0.5, z, Math.PI / 2, 0.75);
    vfx.trail(x, height + 0.9, z, enemy.definition.color);
    if (t < 1) return false;
    warnings[0].hide();
    arena.resolveCircle(position, enemy.radius);
    enemy.endSpecial();
    vfx.groundSlam(enemy.aimSpotX, enemy.aimSpotZ, radius, enemy.definition.color);
    vfx.flashLight(enemy.aimSpotX, 1, enemy.aimSpotZ, enemy.definition.color, 10);
    effects.burst('ghostFire', enemy.aimSpotX, enemy.aimSpotZ, 6);
    blastCircle(enemy, enemy.aimSpotX, enemy.aimSpotZ, radius, damage, knockback, context);
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') enemy.lift += SWOOP_HEIGHT * t * t;
    else enemy.lift += SWOOP_HEIGHT * Math.max(0, 1 - enemy.specialTime * enemy.specialTime * 4);
  },
};

/** Gai mọc cách nhau chừng này, và đứng lại chừng này giây. */
const SPIKE_GAP = 0.6;
const SPIKE_STAY = 0.7;

/** Đấm xuống sàn cho gai xương mọc lan thành một đường. */
const spikes: SpecialBehavior<SpecialOf<'spikes'>> = {
  warn(attack, { length, width }) {
    const { enemy } = attack;
    attack.warnLane(enemy.position.x, enemy.position.z, enemy.aimX, enemy.aimZ, length, width);
  },
  strike({ enemy }, special, { onStrike, vfx }) {
    onStrike(special);
    vfx.groundSlam(enemy.position.x, enemy.position.z, enemy.radius * 1.4, enemy.definition.color);
    enemy.launch();
    return false;
  },
  advance(attack, { length, width, travel, damage, knockback }, { player, combat, vfx, effects }) {
    const { enemy } = attack;
    const { aimOriginX: x, aimOriginZ: z, aimX, aimZ } = enemy;
    const front = Math.min(length, (enemy.specialTime / travel) * length);
    while ((attack.volleys + 1) * SPIKE_GAP <= front) {
      const along = ++attack.volleys * SPIKE_GAP + enemy.radius * 0.5;
      const side = (attack.volleys % 2 ? 1 : -1) * width * 0.22;
      const sx = x + aimX * along - aimZ * side;
      const sz = z + aimZ * along + aimX * side;
      effects.erupt('spike', sx, sz, SPIKE_STAY);
      vfx.mistPuff(sx, sz, enemy.facing);
    }
    const px = player.position.x - x;
    const pz = player.position.z - z;
    const along = px * aimX + pz * aimZ;
    const across = Math.abs(px * aimZ - pz * aimX);
    if (!attack.hasHit && along > 0 && along <= front && along >= front - 1.2 && across <= width / 2 + player.preset.radius * 0.5) {
      attack.hasHit = true;
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: aimX, directionZ: aimZ });
      if (enemy.specialPhase === 'NONE') return true;
    }
    if (enemy.specialTime < travel) return false;
    enemy.endSpecial();
    return true;
  },
  pose(enemy, _, t) {
    if (enemy.specialPhase === 'WINDUP') enemy.squash -= 0.18 * t;
    else enemy.squash += 0.14;
  },
};

const clampTo = (limit: number, value: number): number => Math.min(limit, Math.max(-limit, value));

/** Kiểu đòn mới cần một mục ở đây, thiếu thì TypeScript báo lỗi. */
const BEHAVIORS: { readonly [K in SpecialKind]: SpecialBehavior<SpecialOf<K>> } = {
  pounce, slam, burst, pool, nova, bolt, barrage, coil, tailSweep, dive, guardCrush, orbLink, skyFall, blink, sevenStar, greatSword, thunder, mimic, boneWhip, soulFlags, soulDrain, soulMaw, soulRing, burrow, soulHook, skyDevour, soulBeam, stoneSpikes, worldMaw, soulBanner, ghostPalm, bannerSweep, talismans, swoop, spikes,
};

export const behaviorOf = (special: EnemySpecial): SpecialBehavior => BEHAVIORS[special.kind] as SpecialBehavior;

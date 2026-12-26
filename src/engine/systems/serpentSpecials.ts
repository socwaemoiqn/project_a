/**
 * @file Sáu đòn của rồng thân dài: Bàn Long Tỏa (`coil`), Thần Long Bãi Vĩ (`tailSweep`), Tiềm Uyên (`dive`), Long Uy Chấn Thiên (`guardCrush`),
 * và từ nửa máu thêm Long Châu Dẫn Lôi (`orbLink`) cùng tuyệt kỹ Cửu Thiên Giáng Long (`skyFall`).
 * `enemySpecials` ghép vào bảng chung. Ở đây lo vùng cảnh báo, thời điểm và sát thương; đường bay của từng động tác ở `SerpentFlight`, Long Châu ở `SerpentOrb`.
 * Số liệu ở `specials` trong enemies.json.
 */
import { GUARD } from '../../data/characterConfig';
import type { EnemySpecial } from '../../data/enemies';
import { SERPENT_MOVES } from '../../data/serpentDragon';
import { WHIP_REACH } from '../entities/SerpentFlight';
import type { OrbBeam, SerpentOrb } from '../entities/SerpentOrb';
import type { Telegraph } from '../sandbox/VFXManager';
import type { EnemyAttack, SpecialBehavior, SpecialContext, SpecialOf } from './enemySpecials';

/** Chỗ cắm xuống của cú vọt cách mép sân ít nhất chừng này, và cách chỗ vọt lên ít nhất chừng này. */
const LEAP_EDGE = 1;
const LEAP_MIN = 3.5;
/** Trồi lên khỏi sàn tới độ cao này thì mới tính là xong đòn. */
const SURFACED = 0.6;

/** Màu vàng, không phải đỏ: đỏ là chỗ phải chạy ra, còn đòn này chạy đâu cũng trúng. Các vòng sóng phủ hết sân. */
const CRUSH_COLOR = 0xffc53d;
const CRUSH_RINGS = [8, 15, 24] as const;

/** Long Châu rơi cách người chơi chừng này, và cách mép sân ít nhất chừng này để rồng còn chỗ bay vòng. */
const ORB_DISTANCE = 3;
const ORB_EDGE = 5.5;
/** Mỗi lượt lao sau bay nhanh hơn lượt trước chừng này lần. */
const RUN_SPEEDUP = 1.04;
/** Các lượt lao quay hướng chừng này so với lượt trước, radian, nên không lượt nào trùng hướng. */
const RUN_TURN = 2.2;

/** Tia sét lúc chỉ báo trước, chưa gây sát thương. Đủ rõ để thấy, vì hai tia không có làn đỏ. */
const FAINT_LINK = 0.4;
/** Làn vừa khoá thì loé sáng trong chừng này giây. */
const LOCK_FLASH = 0.25;
/** Làn phải khoá trước khi đầu rồng lấy đà ít nhất chừng này giây. */
const LOCK_MARGIN = 0.03;

/** Tư thế do `SerpentFlight` lo, `Enemy` chỉ còn ánh đỏ lúc lấy đà. */
const pose = (): void => {};

/** Một chỗ trên sàn nổ, trúng ai đứng trong vòng và ngoài bán kính `inner`. */
function burst({ enemy }: EnemyAttack, special: EnemySpecial, x: number, z: number, radius: number, { player, combat, vfx, onStrike }: SpecialContext, inner = 0): void {
  onStrike(special);
  vfx.groundSlam(x, z, radius, enemy.definition.color);
  vfx.mistRing(x, z, radius * 0.6, 14);
  vfx.flashLight(x, 1.5, z, enemy.definition.color, 14);
  const dx = player.position.x - x;
  const dz = player.position.z - z;
  const distance = Math.hypot(dx, dz);
  if (distance > radius + player.preset.radius * 0.5 || distance < inner) return;
  const { damage, knockback } = special;
  combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
}

/** Bay vòng nhốt người chơi lại rồi siết. Lướt xuyên thân ra ngoài trước khi nổ ở giữa, rồi quay vào giữa trước khi vành ngoài nổ. */
export const coil: SpecialBehavior<SpecialOf<'coil'>> = {
  // Lúc lấy đà vòng còn đuổi theo người chơi, nên vùng nổ chỉ hiện khi tâm vòng đã khoá.
  warn({ enemy: { serpent } }, { radius }) {
    serpent?.encircle(radius);
  },
  strike(attack, { closeRadius, closeTime, blastRadius }) {
    const { enemy } = attack;
    if (!enemy.serpent) {
      enemy.endSpecial();
      return true;
    }
    enemy.serpent.tighten(closeRadius, closeTime);
    enemy.launch();
    const { x, z } = enemy.serpent.center;
    attack.warnCircle(x, z, blastRadius);
    return false;
  },
  advance(attack, special, context) {
    const { enemy, warnings } = attack;
    const { closeTime, blastRadius, ringRadius, ringDelay } = special;
    const { x, z } = warnings[0].mesh.position;
    if (attack.volleys === 0) {
      warnings[0].setProgress(enemy.specialTime / closeTime);
      if (enemy.specialTime < closeTime) return false;
      warnings[0].hide();
      attack.volleys++;
      burst(attack, special, x, z, blastRadius, context);
      // Bị đỡ hoàn hảo thì đòn đã dừng.
      if (enemy.specialPhase === 'NONE') return true;
      // Thôi siết, để người chơi quay vào giữa được.
      enemy.serpent?.resume();
      attack.warnRing(x, z, ringRadius, blastRadius);
      return false;
    }
    const waited = enemy.specialTime - closeTime;
    warnings[1].setProgress(waited / ringDelay);
    if (waited < ringDelay) return false;
    // Kết thúc trước khi gây sát thương: nếu bị đỡ thì cú choáng phải còn nguyên tác dụng.
    enemy.endSpecial();
    burst(attack, special, x, z, ringRadius, context, blastRadius);
    return true;
  },
  pose,
};

/** Áp sát, khoá chỗ rồi quật đuôi qua người chơi, sau đó quật ngược lại. Lao vào sát đầu, chạy ra ngoài tầm đuôi, hoặc lướt đúng lúc thân quét qua. */
export const tailSweep: SpecialBehavior<SpecialOf<'tailSweep'>> = {
  // Lúc áp sát rồng còn bám theo người chơi, nên vùng quật chỉ hiện khi đã khoá chỗ.
  warn({ enemy: { serpent } }, { arc }) {
    serpent?.rush(arc / 2);
  },
  prepare(attack, { arc, safeRadius, windup, fuse }) {
    const { enemy, warnings } = attack;
    const { serpent, specialTime } = enemy;
    const waited = specialTime - Math.max(0, windup - fuse);
    if (!serpent || waited < 0) return;
    if (attack.lockedAt < 0) {
      attack.lockedAt = specialTime;
      const side = serpent.gather(windup - specialTime);
      enemy.aimX = Math.cos(serpent.whipAngle);
      enemy.aimZ = Math.sin(serpent.whipAngle);
      attack.warnSector(serpent.pivot.x, serpent.pivot.z, WHIP_REACH, safeRadius, serpent.whipAngle, (arc / 2) * side);
    }
    warnings[0].setProgress(waited / fuse);
  },
  strike({ enemy }, special, { onStrike }) {
    if (!enemy.serpent) {
      enemy.endSpecial();
      return true;
    }
    onStrike(special);
    enemy.serpent.whip(special.sweepTime);
    enemy.launch();
    return false;
  },
  advance(attack, special, { player, combat, vfx, onStrike }) {
    const { enemy, warnings } = attack;
    const { serpent } = enemy;
    if (!serpent) return true;
    const { arc, sweepTime, returnDelay } = special;
    // Lượt một quật xong ở mốc này, tính cả phần đuôi đi trễ.
    if (attack.volleys === 1) {
      const waited = enemy.specialTime - attack.since;
      warnings[0].setProgress(waited / returnDelay);
      if (waited < returnDelay) return false;
      warnings[0].hide();
      attack.volleys++;
      attack.hasHit = false;
      onStrike(special);
      serpent.whip(sweepTime);
    }
    const { x, z } = player.position;
    const dx = x - serpent.pivot.x;
    const dz = z - serpent.pivot.z;
    const distance = Math.hypot(dx, dz);
    // Chỉ trúng trong đúng vùng đã báo, dù thân có vung lố ra ngoài.
    const bearing = Math.abs(Math.atan2(enemy.aimX * dz - enemy.aimZ * dx, enemy.aimX * dx + enemy.aimZ * dz));
    const isInside = distance >= special.safeRadius && distance <= WHIP_REACH + player.preset.radius && bearing <= special.arc / 2;
    if (!attack.hasHit && isInside && serpent.hasSwept(x, z, player.preset.radius)) {
      // Đang bất tử nhờ lướt thì thân quét qua luôn, không trúng lại.
      attack.hasHit = true;
      const { damage, knockback } = special;
      combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx, directionZ: dz });
      if (enemy.specialPhase === 'NONE') return true;
    }
    const tail = serpent.tail;
    vfx.trail(tail.x, 0.5, tail.z, enemy.definition.color);
    if (!serpent.isWhipDone) return false;
    if (attack.volleys === 0) {
      attack.volleys++;
      attack.since = enemy.specialTime;
      const side = serpent.recoil();
      attack.warnSector(serpent.pivot.x, serpent.pivot.z, WHIP_REACH, special.safeRadius, Math.atan2(enemy.aimZ, enemy.aimX), (arc / 2) * side);
      return false;
    }
    // Chỗ né là sát đầu rồng, nên chưa cắn ngay, để người chơi kịp lùi ra.
    enemy.startAttackCooldown();
    enemy.endSpecial();
    return true;
  },
  pose,
};

/** Lặn, rình, vọt lên rồi cắm xuống nhiều lần. Lướt khỏi vòng đỏ, rồi đổi hướng chạy mỗi khi vòng mới hiện. */
export const dive: SpecialBehavior<SpecialOf<'dive'>> = {
  warn({ enemy: { serpent } }) {
    serpent?.dive();
  },
  strike({ enemy }) {
    if (!enemy.serpent) {
      enemy.endSpecial();
      return true;
    }
    enemy.launch();
    return false;
  },
  advance(attack, special, context) {
    const { enemy, warnings } = attack;
    const { serpent, specialTime } = enemy;
    if (!serpent) return true;
    const { huntTime, fuse, radius, leapTime, leaps } = special;
    if (attack.volleys === 0) {
      if (warnings.length === 0) {
        if (specialTime < huntTime) return false;
        serpent.hold();
        attack.warnCircle(serpent.position.x, serpent.position.z, radius);
      }
      warnings[0].setProgress((specialTime - huntTime) / fuse);
      if (specialTime < huntTime + fuse) return false;
      warnings[0].hide();
      attack.volleys++;
      burst(attack, special, serpent.position.x, serpent.position.z, radius, context);
      // Bị đỡ hoàn hảo ngay lúc vọt lên thì đòn đã dừng.
      if (enemy.specialPhase !== 'NONE') leap(attack, special, context);
      return false;
    }
    const { volleys } = attack;
    if (volleys <= leaps) {
      const flown = specialTime - huntTime - fuse - leapTime * (volleys - 1);
      warnings[volleys].setProgress(flown / leapTime);
      if (flown < leapTime) return false;
      warnings[volleys].hide();
      const { x, z } = warnings[volleys].mesh.position;
      attack.volleys++;
      burst(attack, special, x, z, radius, context);
      if (volleys < leaps && (enemy.specialPhase as string) !== 'NONE') leap(attack, special, context);
      return false;
    }
    if (serpent.isManeuvering || serpent.position.y < SURFACED) return false;
    enemy.endSpecial();
    return true;
  },
  pose,
};

/** Vọt tới chỗ người chơi sắp chạy tới. Phía đó sát mép sân quá thì vọt ngược lại. */
function leap(attack: EnemyAttack, { leapDistance, leapTime, lead, radius }: SpecialOf<'dive'>, { player, arena }: SpecialContext): void {
  const { serpent } = attack.enemy;
  if (!serpent) return;
  const { x, z } = serpent.position;
  const limit = arena.halfSize - LEAP_EDGE;
  const clamp = (value: number): number => Math.min(limit, Math.max(-limit, value));
  const dx = player.position.x + player.heading.x * lead - x;
  const dz = player.position.z + player.heading.y * lead - z;
  const angle = Math.atan2(dz, dx);
  const distance = Math.min(leapDistance, Math.max(LEAP_MIN, Math.hypot(dx, dz)));
  let toX = clamp(x + Math.cos(angle) * distance);
  let toZ = clamp(z + Math.sin(angle) * distance);
  if (Math.hypot(toX - x, toZ - z) < LEAP_MIN) {
    toX = clamp(x - Math.cos(angle) * leapDistance);
    toZ = clamp(z - Math.sin(angle) * leapDistance);
  }
  serpent.leap(toX, toZ, leapTime);
  attack.warnCircle(toX, toZ, radius);
}

/** Dừng lại dồn lực rồi gầm ra sóng phủ cả sân. Không né được: chỉ đỡ hoàn hảo đúng lúc vòng vàng khít vào chân. */
export const guardCrush: SpecialBehavior<SpecialOf<'guardCrush'>> = {
  warn({ enemy: { serpent } }) {
    serpent?.rear();
  },
  prepare({ enemy }, { windup, travel }, context) {
    showCue(windup + travel - enemy.specialTime, context);
  },
  strike({ enemy }, special, { vfx, onStrike }) {
    onStrike(special);
    enemy.serpent?.roar();
    enemy.launch();
    const { x, z } = enemy.position;
    for (const reach of CRUSH_RINGS) vfx.shockwave(x, z, reach, CRUSH_COLOR);
    return false;
  },
  advance({ enemy }, { travel, stun, damage, knockback }, context) {
    showCue(travel - enemy.specialTime, context);
    if (enemy.specialTime < travel) return false;
    const { player, combat, vfx } = context;
    const { x, z } = player.position;
    const dx = x - enemy.position.x;
    const dz = z - enemy.position.z;
    enemy.endSpecial();
    vfx.shockwave(x, z, 2.2, CRUSH_COLOR);
    combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz, crush: stun });
    return true;
  },
  pose,
};

function showCue(left: number, { player: { position }, vfx }: SpecialContext): void {
  vfx.guardCue(position.x, position.z, left, left <= GUARD.perfectWindow);
}

/** Nhả Long Châu xuống sân, hai tia sét qua nó quét khắp sân: một tia theo đầu rồng, một tia quay ngược chiều. Né hoặc lướt qua tia sét, và đánh vỡ Long Châu để rồng choáng. Long Châu lâu lâu phóng vòng điện nên phải lùi ra rồi vào lại. */
export const orbLink: SpecialBehavior<SpecialOf<'orbLink'>> = {
  warn() {},
  prepare(attack, { windup, ring, pace, landRadius }, { player, arena }) {
    const { serpent, position } = attack.enemy;
    if (!serpent || attack.warnings.length > 0) return;
    // Rơi về phía giữa sân. Người chơi đang ở giữa sân thì rơi về phía đầu rồng.
    const { x, z } = player.position;
    const isCentered = Math.hypot(x, z) < ORB_DISTANCE;
    const dx = isCentered ? position.x - x : -x;
    const dz = isCentered ? position.z - z : -z;
    const share = ORB_DISTANCE / Math.max(0.01, Math.hypot(dx, dz));
    const limit = Math.max(0, arena.halfSize - ORB_EDGE);
    const { orb } = serpent;
    orb.release(Math.min(limit, Math.max(-limit, x + dx * share)), Math.min(limit, Math.max(-limit, z + dz * share)), windup);
    // Không rơi vào trong cột, nếu không thì đứng cạnh chém không tới.
    arena.resolveCircle(orb.position, orb.radius);
    serpent.tether(orb.position.x, orb.position.z, ring, pace);
    attack.warnCircle(orb.position.x, orb.position.z, landRadius);
  },
  strike(attack, special, context) {
    const { enemy } = attack;
    if (!enemy.serpent) {
      enemy.endSpecial();
      return true;
    }
    const { orb } = enemy.serpent;
    enemy.launch();
    // Trục đối xứng lệch 45 độ so với tia đầu, để lúc bật lên hai tia vuông góc nhau.
    orb.place(enemy.maxHp * special.orbHp, Math.atan2(orb.position.z - enemy.position.z, orb.position.x - enemy.position.x) + Math.PI / 4);
    burst(attack, special, orb.position.x, orb.position.z, special.landRadius, context);
    if (enemy.specialPhase === 'NONE') return true;
    aimLink(attack, special, context);
    return false;
  },
  advance(attack, special, context) {
    const { enemy, warnings } = attack;
    const { serpent, specialTime } = enemy;
    if (!serpent) return true;
    const { orb } = serpent;
    const { x, z } = orb.position;
    const { arm, duration, fuse, blastRadius, stun } = special;
    const { player, combat, vfx } = context;
    if (orb.isBroken) {
      orb.shatter();
      context.onStrike(special);
      vfx.shockwave(x, z, blastRadius, enemy.definition.color);
      vfx.sparkBurst(x, 1, z, 0, 36, enemy.definition.color);
      vfx.flashLight(x, 1.5, z, enemy.definition.color, 18);
      enemy.stun(stun);
      return true;
    }
    serpent.setPace(special.pace * (1 + (special.speedUp - 1) * Math.min(1, specialTime / duration)));
    aimLink(attack, special, context);
    const charge = specialTime / arm;
    warnings[0].setProgress(charge);
    warnings[1].setProgress(charge);
    orb.link = charge < 1 ? FAINT_LINK : 1;
    if (charge >= 1) {
      // Từ đây chạm vào là mất máu chứ không còn là cảnh báo, nên luôn hiện dù người chơi tắt cảnh báo của boss.
      warnings[0].setBoss(false);
      warnings[1].setBoss(false);
    }
    const beam = charge >= 1 && specialTime >= attack.since ? touchedBeam(orb, special, context) : null;
    if (beam) {
      const across = Math.atan2(beam.tip.z - beam.root.z, beam.tip.x - beam.root.x) + Math.PI / 2;
      const side = (player.position.x - x) * Math.cos(across) + (player.position.z - z) * Math.sin(across) < 0 ? -1 : 1;
      const result = combat.hitPlayer({
        damage: special.damage * enemy.damageScale, knockback: special.knockback,
        directionX: Math.cos(across) * side, directionZ: Math.sin(across) * side,
      });
      // Đang bất tử nhờ lướt thì chưa tính là trúng.
      if (result !== 'IGNORED') attack.since = specialTime + special.hitGap;
      if (enemy.specialPhase === 'NONE') return true;
    }
    const left = duration - specialTime;
    if (left > fuse) {
      // Vòng điện kế tiếp. Vòng nào chưa kịp nổ trước cú nổ cuối thì bỏ.
      const until = (attack.volleys + 1) * special.pulseGap - specialTime;
      if (until > special.pulseFuse || left - until < fuse) return false;
      warnOrb(attack, x, z, special.pulseRadius, 1 - until / special.pulseFuse);
      if (until > 0) return false;
      warnings[ORB_WARNING].hide();
      attack.volleys++;
      vfx.shockwave(x, z, special.pulseRadius, enemy.definition.color);
      burst(attack, special, x, z, special.pulseRadius, context);
      return enemy.specialPhase === 'NONE';
    }
    warnOrb(attack, x, z, blastRadius, 1 - left / fuse);
    if (left > 0) return false;
    enemy.endSpecial();
    burst(attack, special, x, z, blastRadius, context);
    return true;
  },
  pose,
};

/** Hai vùng cảnh báo đầu là của hai tia sét, vùng này là vòng quanh Long Châu. */
const ORB_WARNING = 2;

/** Vòng đỏ quanh Long Châu, dùng lại một vùng cảnh báo cho mọi lần nổ của nó. */
function warnOrb(attack: EnemyAttack, x: number, z: number, radius: number, progress: number): void {
  if (attack.warnings.length === ORB_WARNING) attack.warnCircle(x, z, radius);
  else attack.warnings[ORB_WARNING].showCircle(x, z, radius);
  attack.warnings[ORB_WARNING].setProgress(progress);
}

/**
 * Kéo hai tia sét theo đầu rồng: tia đầu thẳng qua đầu và Long Châu, tia sau đối xứng với nó qua `orb.axis` nên quay ngược chiều.
 * Chính tia sét cho thấy chỗ nguy hiểm nên làn đỏ luôn ẩn, trừ khi chưa tải được hình rồng, vì lúc đó không có tia nào được vẽ.
 */
function aimLink(attack: EnemyAttack, { halfWidth }: SpecialOf<'orbLink'>, { arena: { halfSize } }: SpecialContext): void {
  const { position, serpent } = attack.enemy;
  if (!serpent) return;
  const { orb } = serpent;
  const { x, z } = orb.position;
  const angle = Math.atan2(z - position.z, x - position.x);
  for (let i = 0; i < orb.beams.length; i++) {
    const { root, tip } = orb.beams[i];
    const heading = i === 0 ? angle : 2 * orb.axis - angle;
    const dx = Math.cos(heading);
    const dz = Math.sin(heading);
    const back = toEdge(halfSize, x, z, -dx, -dz);
    const length = back + toEdge(halfSize, x, z, dx, dz);
    root.set(x - dx * back, 0, z - dz * back);
    tip.set(root.x + dx * length, 0, root.z + dz * length);
    if (attack.warnings.length === i) attack.warnLane(root.x, root.z, dx, dz, length, halfWidth * 2);
    else attack.warnings[i].showLane(root.x, root.z, dx, dz, length, halfWidth * 2);
    if (serpent.isDrawn) attack.warnings[i].hide();
  }
}

/** Từ (x, z) đi theo hướng đơn vị (dx, dz) thì tới mép sân sau bao xa. */
function toEdge(halfSize: number, x: number, z: number, dx: number, dz: number): number {
  const alongX = Math.abs(dx) < 1e-4 ? Infinity : (halfSize - x * Math.sign(dx)) / Math.abs(dx);
  const alongZ = Math.abs(dz) < 1e-4 ? Infinity : (halfSize - z * Math.sign(dz)) / Math.abs(dz);
  return Math.max(0, Math.min(alongX, alongZ));
}

/** Tia sét đang chạm vào người chơi, hoặc null. */
function touchedBeam({ beams }: SerpentOrb, { halfWidth }: SpecialOf<'orbLink'>, { player }: SpecialContext): OrbBeam | null {
  for (const beam of beams) {
    const { root, tip } = beam;
    const dx = tip.x - root.x;
    const dz = tip.z - root.z;
    const toX = player.position.x - root.x;
    const toZ = player.position.z - root.z;
    const along = Math.min(1, Math.max(0, (toX * dx + toZ * dz) / Math.max(0.01, dx * dx + dz * dz)));
    if (Math.hypot(toX - dx * along, toZ - dz * along) <= halfWidth + player.preset.radius * 0.5) return beam;
  }
  return null;
}

/**
 * Bay khuất vào mây rồi lao cắt qua sân nhiều lượt, mỗi lượt để lại vệt sét trên sàn. Lượt cuối đâm xuống giữa làn, nổ, rồi kiệt sức.
 * Làn đỏ bám theo người chơi, khoá lại (loé sáng) thì phải lướt ra ngay, đi bộ không kịp. Hoặc lướt đúng lúc đầu rồng lao tới, và đừng giẫm vào vệt sét cũ.
 */
export const skyFall: SpecialBehavior<SpecialOf<'skyFall'>> = {
  warn({ enemy: { serpent } }) {
    serpent?.ascend();
  },
  strike(attack, special, context) {
    const { enemy } = attack;
    if (!enemy.serpent) {
      enemy.endSpecial();
      return true;
    }
    enemy.launch();
    startLane(attack, special, context);
    return false;
  },
  advance(attack, special, context) {
    const { enemy, warnings } = attack;
    const { serpent, specialTime } = enemy;
    if (!serpent) return true;
    const { player, combat, onStrike } = context;
    touchScar(attack, special, context);
    if (enemy.specialPhase === 'NONE') return true;
    // Số chẵn là đang báo làn, số lẻ là thân đang lao qua làn đó.
    const turn = attack.volleys >> 1;
    const lane = warnings[turn];
    const isLast = turn + 1 === special.passes;
    if (attack.volleys % 2 === 0) {
      const left = attack.since + fuseOf(special, turn) - specialTime;
      if (attack.lockedAt < 0) trackLane(attack, special, left, context);
      else {
        lane.setProgress(1);
        lane.setFlash(1 - (attack.lockedAt - left) / LOCK_FLASH);
      }
      if (left > 0) return false;
      lane.setFlash(0);
      attack.volleys++;
      attack.hasHit = false;
      onStrike(special);
      attack.since = specialTime;
      if (isLast) attack.warnCircle(serpent.landing.x, serpent.landing.z, special.crashRadius);
    }
    const { x, z } = player.position;
    if (!attack.hasHit && serpent.isInRun(x, z, special.width / 2 + player.preset.radius * 0.5)) {
      // Đang bất tử nhờ lướt thì cả lượt này lướt qua luôn.
      attack.hasHit = true;
      // Hất dạt sang bên của làn.
      const { aimX, aimZ } = enemy;
      const side = (z - lane.mesh.position.z) * aimX - (x - lane.mesh.position.x) * aimZ < 0 ? -1 : 1;
      combat.hitPlayer({ damage: special.damage * enemy.damageScale, knockback: special.knockback, directionX: -aimZ * side, directionZ: aimX * side });
    }
    if (!isLast) {
      if (!serpent.isRunDone) return false;
      attack.volleys++;
      leaveScar(attack, special, lane);
      startLane(attack, special, context);
      return false;
    }
    const crash = warnings[special.passes];
    const fallen = (specialTime - attack.since) / special.crashFuse;
    crash.setProgress(fallen);
    if (fallen < 1) return false;
    const { x: crashX, z: crashZ } = crash.mesh.position;
    // Kết thúc trước khi gây sát thương, để cú choáng của đỡ hoàn hảo không bị xoá.
    enemy.endSpecial();
    enemy.stun(special.rest);
    burst(attack, special, crashX, crashZ, special.crashRadius, context);
    return true;
  },
  pose,
};

/** Đổi làn đỏ vừa lao qua thành vệt sét hẹp nằm giữa làn. */
function leaveScar({ enemy }: EnemyAttack, { trailWidth }: SpecialOf<'skyFall'>, lane: Telegraph): void {
  if (!enemy.serpent) return;
  const { aimX, aimZ } = enemy;
  const { x, z } = lane.mesh.position;
  const { length } = enemy.serpent.lane;
  const fromX = x - (aimX * length) / 2;
  const fromZ = z - (aimZ * length) / 2;
  enemy.serpent.scars.add(fromX, fromZ, aimX, aimZ, length);
  lane.showLane(fromX, fromZ, aimX, aimZ, length, trailWidth);
  // Từ đây là chỗ giẫm vào mất máu chứ không còn là cảnh báo, nên luôn hiện dù người chơi tắt cảnh báo của boss.
  lane.setBoss(false);
  lane.setProgress(1);
}

/** Người chơi giẫm vào vệt sét thì trúng, bị hất sang bên. Vệt đã tắt thì cất vạch đỏ của nó. */
function touchScar({ enemy, volleys, warnings }: EnemyAttack, { trailWidth, trailDamage, knockback }: SpecialOf<'skyFall'>, { player, combat }: SpecialContext): void {
  if (!enemy.serpent) return;
  const { scars } = enemy.serpent;
  // Các làn từ đầu tới lượt vừa rồi đã thành vệt, và vệt mới nhất nằm ở cuối.
  const done = volleys >> 1;
  for (let i = 0; i < done; i++) if (!scars.isLit(done - 1 - i)) warnings[i].hide();
  const { x, z } = player.position;
  const scar = scars.find(x, z, trailWidth / 2 + player.preset.radius * 0.5);
  if (!scar) return;
  const side = (z - scar.z) * scar.dx - (x - scar.x) * scar.dz < 0 ? -1 : 1;
  combat.hitPlayer({ damage: trailDamage * enemy.damageScale, knockback: knockback * 0.5, directionX: -scar.dz * side, directionZ: scar.dx * side });
}

/** Lượt thứ `turn` báo trước bao lâu. */
const fuseOf = ({ fuse, quicken }: SpecialOf<'skyFall'>, turn: number): number => fuse * quicken ** turn;

/** Chọn hướng của lượt kế tiếp rồi vạch làn. Rồng luôn vào từ phía mép gần người chơi hơn. */
function startLane(attack: EnemyAttack, special: SpecialOf<'skyFall'>, context: SpecialContext): void {
  const { enemy } = attack;
  const { player, arena: { halfSize } } = context;
  const turn = attack.volleys >> 1;
  const angle = Math.atan2(enemy.aimZ, enemy.aimX) + (turn > 0 ? RUN_TURN : 0);
  const { x, z } = player.position;
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const side = toEdge(halfSize, x, z, -dx, -dz) > toEdge(halfSize, x, z, dx, dz) ? -1 : 1;
  enemy.aimX = dx * side;
  enemy.aimZ = dz * side;
  attack.since = enemy.specialTime;
  attack.lockedAt = -1;
  attack.warnLane(x, z, enemy.aimX, enemy.aimZ, 1, special.width);
  trackLane(attack, special, fuseOf(special, turn), context);
}

/** Dời làn theo người chơi, từ mép này sang mép kia của sân. Đầu rồng sắp tới chỗ họ thì khoá lại. @param left số giây nữa đầu rồng vào làn */
function trackLane(attack: EnemyAttack, special: SpecialOf<'skyFall'>, left: number, { player, arena: { halfSize } }: SpecialContext): void {
  const { enemy, warnings } = attack;
  if (!enemy.serpent) return;
  const turn = attack.volleys >> 1;
  const { aimX, aimZ } = enemy;
  const x = player.position.x + player.heading.x * special.lead;
  const z = player.position.z + player.heading.y * special.lead;
  const back = toEdge(halfSize, x, z, -aimX, -aimZ);
  const length = back + toEdge(halfSize, x, z, aimX, aimZ);
  const fromX = x - aimX * back;
  const fromZ = z - aimZ * back;
  const speed = special.speed * RUN_SPEEDUP ** turn;
  warnings[turn].showLane(fromX, fromZ, aimX, aimZ, length, special.width);
  enemy.serpent.strafe(fromX, fromZ, Math.atan2(aimZ, aimX), length, speed, left, turn + 1 === special.passes);
  const lock = special.lock + (special.lastLock - special.lock) * (turn / Math.max(1, special.passes - 1));
  if (left > Math.max(lock - back / speed, SERPENT_MOVES.strafe.runUp / speed + LOCK_MARGIN)) return;
  attack.lockedAt = left;
}

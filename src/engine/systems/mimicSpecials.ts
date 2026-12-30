/**
 * @file Đòn `mimic` của Tâm ma: tung chiêu của người chơi vào chính người chơi. Luật đi theo **kiểu** chiêu (`SPELLS[…].kind`), Nhất Kiếm Trảm và Giáng Long Chưởng,
 * nên chiêu mới thuộc kiểu có sẵn chạy được ngay, chỉ cần thêm hình ở `ART_OF`. Mỗi lần tung trúng người chơi nhiều nhất một lần.
 * `enemySpecials` ghép vào bảng chung; hình ở `MimicArts`, số của Tâm ma ở `MIMIC` trong src/data/tamMa.ts.
 */
import { DRAGON_PALM } from '../../data/dragonPalm';
import type { MimicSpellId } from '../../data/enemies';
import { SPELLS, type SpellDefinition, type SpellId } from '../../data/spells';
import { SWORD_STRIKE } from '../../data/swordStrike';
import { MIMIC } from '../../data/tamMa';
import type { MimicArts } from './MimicArts';
import type { EnemyAttack, SpecialBehavior, SpecialContext, SpecialOf } from './enemySpecials';

type Mimic = SpecialOf<'mimic'>;

/** Hình của từng chiêu. Chiêu mới thì TypeScript báo thiếu ở đây. */
const ART_OF: { readonly [K in SpellId]: (arts: MimicArts) => Parameters<MimicArts['show']>[0] } = {
  fireSnake: (arts) => arts.snake,
  iceSpikes: (arts) => arts.ice,
  vines: (arts) => arts.vines,
  mountainSeal: (arts) => arts.seal,
  soulSeal: (arts) => arts.soul,
};

/** Bán kính vùng mất máu của chiêu đánh theo vòng tròn, đã nhân hệ số của Tâm ma. */
function radiusOf(spell: Exclude<SpellDefinition, { kind: 'cone' }>): number {
  const { scale } = MIMIC.forms[spell.kind];
  return (spell.kind === 'gather' ? spell.blast.radius : spell.radius) * scale;
}

/** Số giây từ lúc hết lấy đà tới khi đòn xong. */
function durationOf(spell: SpellDefinition): number {
  const { delay = 0, pulses, interval } = spell;
  if (spell.kind === 'gather') return pulses * interval + spell.blast.delay;
  return delay + (pulses - 1) * interval;
}

/** Trúng người chơi nếu họ đứng trong vòng tròn, mỗi lần tung một lần. @returns đòn đã bị đỡ hoàn hảo làm ngắt */
function strikeCircle(attack: EnemyAttack, special: Mimic, context: SpecialContext, x: number, z: number, radius: number, root = 0): boolean {
  const { player } = context;
  const dx = player.position.x - x;
  const dz = player.position.z - z;
  if (attack.hasHit || Math.hypot(dx, dz) > radius + player.preset.radius * 0.5) return false;
  return hit(attack, special, context, dx, dz, root);
}

function hit(attack: EnemyAttack, { damage, knockback }: Mimic, { combat }: SpecialContext, directionX: number, directionZ: number, root = 0): boolean {
  const { enemy } = attack;
  attack.hasHit = true;
  combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: directionX || enemy.facing * 0.01, directionZ, root });
  return enemy.specialPhase === 'NONE';
}

/** Đường kiếm khí bay độc lập với đòn: Tâm ma làm việc khác thì nó vẫn bay tới cuối. */
function slash(attack: EnemyAttack, special: Mimic, { combat, player, mimic }: SpecialContext): void {
  const { enemy } = attack;
  const { aimOriginX, aimOriginZ, aimX, aimZ, damageScale } = enemy;
  const { damage, knockback } = special;
  let isSpent = false;
  mimic.slash(aimOriginX, aimOriginZ, aimX, aimZ, (shot) => {
    const dx = player.position.x - shot.position.x;
    const dz = player.position.z - shot.position.z;
    if (isSpent || Math.hypot(dx, dz) > mimic.slashRadius + player.preset.radius * 0.5) return;
    isSpent = true;
    combat.hitPlayer({ damage: damage * damageScale, knockback, directionX: aimX, directionZ: aimZ });
  });
}

/** Rồng cũng bay độc lập với đòn. Đầu rồng quét và cú nổ cuối đường chung nhau một lần trúng. */
function palm(attack: EnemyAttack, special: Mimic, { combat, player, mimic }: SpecialContext): void {
  const { enemy } = attack;
  const { aimOriginX, aimOriginZ, aimX, aimZ, damageScale } = enemy;
  const { damage, knockback } = special;
  let isSpent = false;
  mimic.palm(aimOriginX, aimOriginZ, aimX, aimZ, (x, z, radius) => {
    if (isSpent || Math.hypot(player.position.x - x, player.position.z - z) > radius + player.preset.radius * 0.5) return;
    isSpent = true;
    combat.hitPlayer({ damage: damage * damageScale, knockback, directionX: aimX, directionZ: aimZ });
  });
}

/** Một nhịp của chiêu trong `SPELLS`. @returns đòn đã bị ngắt */
function pulse(attack: EnemyAttack, special: Mimic, context: SpecialContext, id: SpellId, index: number): boolean {
  const spell: SpellDefinition = SPELLS[id];
  const { enemy } = attack;
  const { player, arena, vfx, mimic } = context;
  const { color } = spell;
  switch (spell.kind) {
    case 'cone': {
      mimic.cue(spell.sound, spell.shake);
      mimic.snake.launch(index);
      const dx = player.position.x - enemy.aimOriginX;
      const dz = player.position.z - enemy.aimOriginZ;
      const distance = Math.hypot(dx, dz);
      const turn = Math.acos(Math.min(1, Math.max(-1, (dx * enemy.aimX + dz * enemy.aimZ) / (distance || 1))));
      if (attack.hasHit || distance > spell.reach + player.preset.radius * 0.5 || turn > spell.halfAngle) return false;
      return hit(attack, special, context, dx, dz);
    }
    case 'eruption': {
      const radius = radiusOf(spell);
      mimic.cue(spell.sound, spell.shake);
      mimic.ice.erupt(index, arena.halfSize);
      vfx.shockwave(enemy.aimOriginX, enemy.aimOriginZ, radius, color);
      return strikeCircle(attack, special, context, enemy.aimOriginX, enemy.aimOriginZ, radius);
    }
    case 'snare':
      mimic.cue(spell.sound, spell.shake);
      mimic.vines.squeeze();
      return strikeCircle(attack, special, context, enemy.aimSpotX, enemy.aimSpotZ, radiusOf(spell), MIMIC.root);
    case 'drop': {
      const radius = radiusOf(spell);
      mimic.cue(spell.sound, spell.shake);
      mimic.seal.land();
      vfx.groundSlam(enemy.aimSpotX, enemy.aimSpotZ, radius, color);
      return strikeCircle(attack, special, context, enemy.aimSpotX, enemy.aimSpotZ, radius);
    }
    case 'gather':
      mimic.cue(spell.sound, spell.shake);
      mimic.soul.light(index);
      return false;
  }
}

export const mimic: SpecialBehavior<Mimic> = {
  reach: ({ spell }) => (spell === 'sword' ? SWORD_STRIKE.distance : spell === 'dragon' ? DRAGON_PALM.distance : 0),
  warn(attack, { spell: id }) {
    const { enemy } = attack;
    const { aimOriginX: x, aimOriginZ: z } = enemy;
    if (id === 'sword') {
      attack.warnLane(x, z, enemy.aimX, enemy.aimZ, Math.max(0.5, enemy.aimDistance), SWORD_STRIKE.radius * 2);
      return;
    }
    if (id === 'dragon') {
      const length = Math.max(DRAGON_PALM.minDistance, enemy.aimDistance);
      attack.warnLane(x, z, enemy.aimX, enemy.aimZ, length, (DRAGON_PALM.sway + DRAGON_PALM.pierce.radius) * 2);
      attack.warnCircle(x + enemy.aimX * length, z + enemy.aimZ * length, DRAGON_PALM.blast.radius);
      return;
    }
    const spell: SpellDefinition = SPELLS[id];
    if (spell.kind === 'cone') attack.warnSector(x, z, spell.reach, 0, Math.atan2(enemy.aimZ, enemy.aimX), spell.halfAngle);
    else if (spell.kind === 'eruption') attack.warnCircle(x, z, radiusOf(spell));
    else attack.warnCircle(enemy.aimSpotX, enemy.aimSpotZ, radiusOf(spell));
  },
  strike(attack, special, context) {
    const { enemy } = attack;
    const { arena, mimic: arts } = context;
    enemy.launch();
    const id: MimicSpellId = special.spell;
    if (id === 'sword' || id === 'dragon') {
      (id === 'sword' ? slash : palm)(attack, special, context);
      return false;
    }
    const spell: SpellDefinition = SPELLS[id];
    const art = ART_OF[id](arts);
    const isPoint = spell.aim === 'point';
    const x = isPoint ? enemy.aimSpotX : enemy.aimOriginX;
    const z = isPoint ? enemy.aimSpotZ : enemy.aimOriginZ;
    arts.show(art, x, z, spell.kind === 'cone' ? Math.atan2(enemy.aimZ, enemy.aimX) : 0, durationOf(spell));
    if (spell.kind === 'eruption') arts.ice.place(x, z);
    else if (spell.kind === 'snare') arts.vines.grow(x, z, arena.halfSize);
    else if (spell.kind === 'drop') arts.seal.fall();
    else if (spell.kind === 'gather') arts.soul.open(x, z, arena.halfSize);
    // Các nhịp còn tới sau lúc lấy đà xong, nên vòng cảnh báo phải hiện lại cho tới nhịp cuối.
    mimic.warn(attack, special);
    return false;
  },
  advance(attack, special, context) {
    const { enemy, warnings } = attack;
    const id: MimicSpellId = special.spell;
    if (id === 'sword' || id === 'dragon') {
      if (enemy.specialTime < MIMIC.slashRecovery) return false;
      enemy.endSpecial();
      return true;
    }
    const spell: SpellDefinition = SPELLS[id];
    const { delay = 0, pulses, interval } = spell;
    while (attack.volleys < pulses && enemy.specialTime >= delay + attack.volleys * interval) {
      if (pulse(attack, special, context, id, attack.volleys++)) return true;
    }
    const duration = durationOf(spell);
    // Đòn vừa bị ngắt ở trên thì không tới đây, nên vòng cảnh báo vẫn còn.
    warnings[0].setProgress(spell.kind === 'gather' ? enemy.specialTime / duration : 1);
    if (spell.kind === 'gather') {
      const { player, arena, vfx, mimic: arts } = context;
      const x = enemy.aimSpotX;
      const z = enemy.aimSpotZ;
      // Kéo người chơi về tâm, chậm hơn hẳn tốc độ chạy nên vẫn đi ra được.
      const dx = x - player.position.x;
      const dz = z - player.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 0.1 && distance < spell.radius) {
        const step = Math.min(distance, MIMIC.pull * context.dt);
        player.position.x += (dx / distance) * step;
        player.position.z += (dz / distance) * step;
        arena.resolveCircle(player.position, player.preset.radius);
      }
      if (enemy.specialTime < duration) return false;
      const radius = radiusOf(spell);
      const isDrawn = vfx.soulBlast(x, z, radius);
      arts.soul.explode(!isDrawn);
      arts.cue(spell.blast.sound, spell.blast.shake);
      vfx.shockwave(x, z, radius, spell.color);
      if (strikeCircle(attack, special, context, x, z, radius)) return true;
    }
    if (enemy.specialTime < duration) return false;
    enemy.endSpecial();
    return true;
  },
  cancel(_, { spell }, { mimic: arts }) {
    // Kiếm khí và rồng đã bay ra thì cứ bay tiếp.
    if (spell !== 'sword' && spell !== 'dragon') arts.dismiss(ART_OF[spell](arts));
  },
  pose(enemy) {
    // Giơ tay bắt ấn như lúc người chơi vận chiêu.
    enemy.squash -= 0.1;
    enemy.flash = -0.35;
  },
};

/**
 * @file Đạn của quái: bay, trúng người chơi, bị đỡ, và Phản đạn (đỡ hoàn hảo thì đạn quay về chủ).
 * Đạn của đòn có `art: 'sword'` vẽ thành phi kiếm bay theo hướng bắn, luật như đạn thường.
 * Đòn khai `art` thì đạn có hình riêng (moveArt.ts), xoay theo hướng bay.
 * enemySpecials.ts bắn đạn qua đây; trúng đòn thì gọi `CombatSystem`. Số liệu phản đạn ở `HORDE_COMBAT.reflect`.
 * `reset` xoá cả hình, vì ở thôn `update` không chạy để vẽ lại.
 */
import type { Party } from '../core/Party';
import * as THREE from 'three';
import { HORDE_COMBAT, type EnemySpecial } from '../../data/enemies';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import { ObjectPool } from '../core/ObjectPool';
import { Projectile, type Shot } from '../entities/Projectile';
import type { Enemy } from '../entities/Enemy';
import { BULLET_ART, screenTurn, type BulletArtId } from '../entities/moveArt';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import { JADE_SWORD, lieFlat, PALE_SWORD, SWORD_COLOR, SwordBatch } from '../entities/SwordBatch';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface BulletContext {
  player: CharacterController;
  party: Party;
  combat: CombatSystem;
  arena: ArenaBuilder;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
}

const MAX_BULLETS = 96;
const FLY_HEIGHT = 0.8;
const TRAIL_INTERVAL = 0.07;
const COLOR = 0xff2d3f;
/** Hình to hơn vùng va chạm chừng này, để viên đạn sượt qua người không bị tính là trúng oan. */
const VISUAL_SCALE = 1.35;
/** Đạn phồng xẹp theo nhịp này, radian mỗi giây. */
const PULSE = 14;
/** Đao, lưới, chuỳ xoay chừng này radian mỗi giây khi bay. */
const SPIN_RATE = 14;
/** Cỡ phi kiếm so với bán kính va chạm. */
const SWORD_SCALE = 3.6;

/** Huyết đạn: lõi sáng, vỏ đỏ sẫm. */
const BULLET = [
  '...oooo...',
  '.oorrrroo.',
  '.orrllrro.',
  'orrlwwlrro',
  'orlwwwwlro',
  'orlwwwwlro',
  'orrlwwlrro',
  '.orrllrro.',
  '.oorrrroo.',
  '...oooo...',
];
const BULLET_COLORS = { o: '#4a0614', r: '#b00f2b', l: '#ff4a4a', w: '#ffd9b8' };
/** Đạn đã phản lại: cùng hình, màu xám trắng để nhuộm theo màu khiên của người chơi. */
/** Một mắt xích, và khoảng cách giữa hai mắt trên sợi xiềng. */
const LINK = ['.oooo.', 'oi..io', 'oi..io', '.oooo.'];
const LINK_COLORS = { o: '#232b36', i: '#9fb3c6' };
const LINK_GAP = 0.34;
const MAX_LINKS = 256;
/** Lượt về của đạn `returns` bay được xa gấp chừng này lần lượt đi, để đuổi kịp con đã ném. */
const RETURN_REACH = 1.5;
const REFLECTED_COLORS = { o: '#6a6a6a', r: '#b4b4b4', l: '#e6e6e6', w: '#ffffff' };

const BULLET_ART_IDS = Object.keys(BULLET_ART) as BulletArtId[];

class EnemyBullet extends Projectile {
  /** Con đã bắn. Object nằm trong pool nên chỉ còn là con đó khi `life` khớp với `ownerLife`. */
  owner: Enemy | null = null;
  ownerLife = 0;
  /** Thuộc một loạt phủ rộng, xem `isThreatening`. */
  isWide = false;
  /** Loạt phủ rộng của boss hoặc tinh anh, xem `isHoldingMajor`. Chốt lúc bắn, vì con bắn có thể được dùng lại. */
  holdsMajor = false;
  /** Trúng thì người chơi dính độc. */
  poisons = false;
  /** Trúng thì đi chậm, hoặc bị giữ chân, chừng này giây. */
  slow = 0;
  root = 0;
  /** Còn phải quay về sau khi hết tầm. */
  returns = false;
  /** Quãng bay lượt đi, để tính lượt về. */
  reach = 0;
  /** Có xích nối về con đã bắn. */
  tether = false;
  /** Vẽ thành phi kiếm thay cho viên đạn. */
  isSword = false;
  /** Hình riêng, null là huyết đạn chung. */
  art: BulletArtId | null = null;
  /** Đã bị đỡ hoàn hảo và đang bay ngược về: chỉ trúng quái, không trúng người chơi. */
  isReflected = false;
}

/**
 * Đạn của quái và boss. Lướt xuyên qua được, đỡ được, và bị cột đá chặn lại. Trúng đòn đi qua
 * `CombatSystem.hitPlayer` như mọi đòn khác của bầy. Đỡ hoàn hảo thì viên đạn bay ngược về con đã bắn, xem
 * `HORDE_COMBAT.reflect`.
 */
export class EnemyBulletSystem implements GameSystem {
  readonly mesh = new THREE.Group();
  private readonly bullets = new ObjectPool(MAX_BULLETS, () => new EnemyBullet());
  /** Tấm rộng 2, nên `scale` chính là bán kính. */
  private readonly batch = new SpriteBatch('enemyBullets', paintPixels(BULLET, BULLET_COLORS), 2, 2, MAX_BULLETS);
  private readonly reflectedBatch = new SpriteBatch('reflectedBullets', paintPixels(BULLET, REFLECTED_COLORS), 2, 2, MAX_BULLETS);
  private readonly swords = new SwordBatch('swordBullets', JADE_SWORD, MAX_BULLETS);
  private readonly reflectedSwords = new SwordBatch('reflectedSwords', PALE_SWORD, MAX_BULLETS);
  private readonly heading = new THREE.Quaternion();
  private readonly artBatches = Object.fromEntries(BULLET_ART_IDS.map((id) => {
    const { rows, palette, width, height } = BULLET_ART[id];
    return [id, new SpriteBatch(`enemyBullets-${id}`, paintPixels(rows, palette), width, height, MAX_BULLETS)];
  })) as Readonly<Record<BulletArtId, SpriteBatch>>;
  private readonly turn = new THREE.Quaternion();
  private readonly links = new SpriteBatch('enemyChains', paintPixels(LINK, LINK_COLORS), 0.34, 0.24, MAX_LINKS);
  private readonly link = new THREE.Vector3();
  private readonly probe = new THREE.Vector3();
  /** Dùng lại cho mọi loạt đạn. */
  private readonly shot: Shot = { speed: 0, range: 0, radius: 0, knockback: 0, hits: 1 };
  private clock = 0;

  constructor(private readonly context: BulletContext) {
    this.mesh.add(this.batch.mesh, this.reflectedBatch.mesh, this.swords.mesh, this.reflectedSwords.mesh, this.links.mesh, ...BULLET_ART_IDS.map((id) => this.artBatches[id].mesh));
  }

  /**
   * Còn viên nào của một loạt phủ rộng đang bay mà trúng được người chơi. Đạn bắn thẳng không tính, nếu không vài con bắn từ xa sẽ
   * làm boss và Thiên Phạt chờ mãi.
   */
  get isThreatening(): boolean {
    for (const bullet of this.bullets.active) if (bullet.isWide && !bullet.isReflected) return true;
    return false;
  }

  /** Như `isThreatening` nhưng bỏ qua vòng đạn của quái thường: đòn lớn của boss và tinh anh không phải chờ chúng. */
  get isHoldingMajor(): boolean {
    for (const bullet of this.bullets.active) if (bullet.holdsMajor && !bullet.isReflected) return true;
    return false;
  }

  /**
   * Bắn một loạt toả đều quanh (x, z).
   * @param turn xoay cả loạt đi chừng này phần của khe giữa hai viên, 0..1
   * @param owner con đã bắn, để đạn bị phản biết bay về đâu
   */
  fireRing(
    x: number, z: number, shape: Extract<EnemySpecial, { kind: 'nova' }>, damage: number, startRadius: number, turn: number,
    owner: Enemy | null = null,
  ): void {
    const gap = (Math.PI * 2) / shape.count;
    for (let i = 0; i < shape.count; i++) this.fire(x, z, (i + turn) * gap, shape, damage, startRadius, true, owner);
  }

  /**
   * Bắn một viên từ (x, z). Hết chỗ trong pool thì bỏ viên này.
   * @param angle hướng bay trên mặt sàn, radian, 0 là theo trục x
   * @param isWide thuộc một loạt phủ rộng, xem `isThreatening`
   */
  fire(
    x: number, z: number, angle: number, shape: Extract<EnemySpecial, { kind: 'nova' | 'bolt' }>, damage: number, startRadius: number,
    isWide: boolean, owner: Enemy | null = null,
  ): void {
    const bullet = this.bullets.acquire();
    if (!bullet) return;
    const { shot } = this;
    shot.speed = shape.speed;
    shot.range = shape.range;
    shot.radius = shape.bulletRadius;
    shot.knockback = shape.knockback;
    bullet.owner = owner;
    bullet.ownerLife = owner?.life ?? 0;
    bullet.isWide = isWide;
    bullet.holdsMajor = isWide && owner?.definition.rank !== 'minion';
    bullet.poisons = shape.kind === 'bolt' && shape.poisons === true;
    bullet.slow = (shape.kind === 'bolt' && shape.slows) || 0;
    bullet.root = (shape.kind === 'bolt' && shape.roots) || 0;
    bullet.returns = shape.kind === 'bolt' && shape.returns === true;
    bullet.tether = shape.kind === 'bolt' && shape.tether === true;
    bullet.reach = shape.range;
    bullet.isSword = shape.art === 'sword';
    bullet.isReflected = false;
    bullet.art = BULLET_ART_IDS.find((id) => id === shape.art) ?? null;
    bullet.launch(x + Math.cos(angle) * startRadius, FLY_HEIGHT, z + Math.sin(angle) * startRadius, angle, damage, shot);
  }

  /** Xoá mọi viên địch đang bay (đạn đã phản về thì giữ). Hình được vẽ lại ở frame sau. */
  dispel(): void {
    for (let i = this.bullets.active.length - 1; i >= 0; i--) {
      if (!this.bullets.active[i].isReflected) this.bullets.release(this.bullets.active[i]);
    }
  }

  /** Đánh tan đạn đang bay lọt vào vòng tròn này (thẻ Kiếm Vực). */
  dispelWithin(x: number, z: number, radius: number): void {
    for (let i = this.bullets.active.length - 1; i >= 0; i--) {
      const bullet = this.bullets.active[i];
      if (bullet.isReflected || Math.hypot(bullet.position.x - x, bullet.position.z - z) > radius) continue;
      this.context.vfx.sparkBurst(bullet.position.x, FLY_HEIGHT, bullet.position.z, 0, 4, 0xfff0b8);
      this.bullets.release(bullet);
    }
  }

  /** Cất hết đạn đang bay. */
  reset(): void {
    this.bullets.releaseAll();
    this.batch.clear();
    this.reflectedBatch.clear();
    this.swords.clear();
    this.reflectedSwords.clear();
    this.links.clear();
    for (const id of BULLET_ART_IDS) this.artBatches[id].clear();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.clock += dt;
    const { vfx, player } = this.context;
    const { active } = this.bullets;
    const pulse = 1 + Math.sin(this.clock * PULSE) * 0.12;
    this.batch.begin();
    this.reflectedBatch.begin();
    this.links.begin();
    for (const id of BULLET_ART_IDS) this.artBatches[id].begin();
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      // Viên vừa xét có thể kết thúc ván hoặc làm boss nổi giận, và cả hai đều cất hết đạn.
      if (i >= active.length) continue;
      const bullet = active[i];
      const { position, art, isSword } = bullet;
      const color = isSword ? SWORD_COLOR : art ? BULLET_ART[art].trail : COLOR;
      if (bullet.isReflected || bullet.isReturning) this.steerHome(bullet);
      bullet.advance(dt);
      if (bullet.distanceLeft <= 0 && bullet.returns && !bullet.isReflected) {
        bullet.returns = false;
        bullet.isReturning = true;
        bullet.distanceLeft = bullet.reach * RETURN_REACH;
        bullet.directionX *= -1;
        bullet.directionZ *= -1;
      }
      if (bullet.distanceLeft <= 0 || this.isCaught(bullet) || this.hitsArena(bullet) || (bullet.isReflected ? this.hitsEnemy(bullet) : this.hitsPlayer(bullet))) {
        vfx.sparkBurst(position.x, FLY_HEIGHT, position.z, 0, 4, bullet.isReflected ? player.preset.guardColor : color);
        this.bullets.release(bullet);
        continue;
      }
      bullet.trailTime -= dt;
      if (bullet.trailTime <= 0) {
        bullet.trailTime = TRAIL_INTERVAL;
        vfx.trail(position.x, FLY_HEIGHT, position.z, bullet.isReflected ? player.preset.guardColor : color);
      }
      if (isSword) {
        lieFlat(this.heading, bullet.directionX, bullet.directionZ);
        if (bullet.isReflected) this.reflectedSwords.add(position, this.heading, bullet.radius * SWORD_SCALE, player.preset.guardColor);
        else this.swords.add(position, this.heading, bullet.radius * SWORD_SCALE);
        continue;
      }
      if (bullet.tether) this.drawChain(bullet, billboard);
      const scale = bullet.radius * VISUAL_SCALE * pulse;
      if (bullet.isReflected) this.reflectedBatch.add(position, billboard, scale, player.preset.guardColor);
      else if (art) this.artBatches[art].add(position, screenTurn(
        this.turn, billboard,
        BULLET_ART[art].spins ? Math.cos(this.clock * SPIN_RATE + i) : bullet.directionX,
        BULLET_ART[art].spins ? Math.sin(this.clock * SPIN_RATE + i) : bullet.directionZ,
      ), scale, 0xffffff);
      else this.batch.add(position, billboard, scale, 0xffffff);
    }
    this.batch.end();
    this.reflectedBatch.end();
    this.links.end();
    this.swords.commit();
    this.reflectedSwords.commit();
    for (const id of BULLET_ART_IDS) this.artBatches[id].end();
  }

  /** Đạn `returns` đã về tới tay con ném. */
  private isCaught({ isReturning, owner, ownerLife, position }: EnemyBullet): boolean {
    if (!isReturning || !owner?.isAlive || owner.life !== ownerLife) return false;
    return Math.hypot(owner.position.x - position.x, owner.position.z - position.z) <= owner.radius + 0.3;
  }

  /** Xích nối con ném với viên đạn, chừng nào con đó còn sống. */
  private drawChain({ owner, ownerLife, position }: EnemyBullet, billboard: THREE.Quaternion): void {
    if (!owner?.isAlive || owner.life !== ownerLife) return;
    const dx = position.x - owner.position.x;
    const dz = position.z - owner.position.z;
    const steps = Math.floor(Math.hypot(dx, dz) / LINK_GAP);
    for (let i = 1; i < steps; i++) {
      this.link.set(owner.position.x + (dx * i) / steps, FLY_HEIGHT, owner.position.z + (dz * i) / steps);
      this.links.add(this.link, billboard, 1, 0xffffff);
    }
  }

  private hitsArena({ position, radius }: Projectile): boolean {
    const { arena } = this.context;
    if (!arena.isInside(position, 0)) return true;
    // Cột đẩy đạn ra nghĩa là đạn đã chạm cột.
    this.probe.copy(position);
    arena.resolvePillars(this.probe, radius * 0.5);
    return this.probe.x !== position.x || this.probe.z !== position.z;
  }

  /** Người chơi đang bất tử, ví dụ đang lướt, thì đạn bay xuyên qua. */
  private hitsPlayer(bullet: EnemyBullet): boolean {
    const { party, combat } = this.context;
    const { position, radius } = bullet;
    for (const player of party.members) {
      if (party.isShared && player.isDead) continue;
      const distance = Math.hypot(player.position.x - position.x, player.position.z - position.z);
      if (distance > radius + player.preset.radius) continue;
      const result = combat.hitPlayer(bullet, player);
      if (result === 'PERFECT_BLOCK') this.reflect(bullet);
      if (bullet.isReflected) return false;
      if (result !== 'IGNORED') return true;
    }
    return false;
  }

  /** Quay viên đạn ngược lại. Con đã bắn không còn thì bay về hướng nó đã tới. */
  private reflect(bullet: EnemyBullet): void {
    const { damage, speed, range, hits } = HORDE_COMBAT.reflect;
    bullet.isReflected = true;
    bullet.isReturning = bullet.returns = false;
    bullet.directionX *= -1;
    bullet.directionZ *= -1;
    bullet.damage *= damage * this.context.stats.damage;
    bullet.speed *= speed;
    bullet.distanceLeft = range;
    bullet.hitsLeft = hits;
  }

  /** Luôn bay thẳng về chỗ con đã bắn đang đứng, dù nó đã đi chỗ khác. */
  private steerHome(bullet: EnemyBullet): void {
    const { owner, position } = bullet;
    if (!owner?.isAlive || owner.life !== bullet.ownerLife) return;
    const dx = owner.position.x - position.x;
    const dz = owner.position.z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.01) return;
    bullet.directionX = dx / distance;
    bullet.directionZ = dz / distance;
  }

  /** Đạn đã phản lại xuyên qua vài con dọc đường, và dừng ở con đã bắn. */
  private hitsEnemy(bullet: EnemyBullet): boolean {
    const { combat, player } = this.context;
    combat.pierce(bullet, player.preset.guardColor, 'reflect', 'special');
    return bullet.hitsLeft <= 0 || (bullet.owner !== null && bullet.struck.includes(bullet.owner));
  }
}

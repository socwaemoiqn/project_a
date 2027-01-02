/**
 * @file Phần đánh của thẻ Cơ Duyên: vệt sét sau cú lướt (Lôi Bộ), kiếm khí ở nhát chém thứ ba, tàn hồn từ quái chết, và hồi chiêu
 * khi đỡ hoàn hảo (Hồi Phong). Hấp Tinh (hạ quái hồi máu), Tật Phong (gió đẩy và đánh quái khi chạy), quầng sáng của Tụ Khí,
 * cương khí của Hộ Thể (chặn đòn nằm ở `CharacterController.aegis`) và kim lôi của Lôi Dẫn.
 * Thẻ Tiên: nổ dây chuyền (Liên Hoàn Bạo), cú húc của Pháp Thiên Tượng Địa, Thân Ngoại Hoá Thân, Vạn Kiếm Giáng Thế và Kiếm Vực.
 * `BoonSystem` bật từng thẻ bằng `add`; `PlayerActions` báo đòn chém và cú đỡ, `SandboxEngine` báo lúc tung Q, E, R (mưa kiếm); chiêu của phân thân ở CloneArts.ts. Số liệu ở src/data/boons.ts.
 * Sát thương của thẻ không kích hoạt thẻ khác. Mọi đòn đánh trong `update`, không đánh ngay trong lúc đang xử lý sự kiện.
 */
import * as THREE from 'three';
import type { BoonEffect } from '../../data/boons';
import { CARD_SOURCES, type CardSource } from '../../data/skills';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import type { SfxName } from '../core/AudioSFX';
import type { RunEvents } from '../core/RunEvents';
import { Enemy } from '../entities/Enemy';
import { GlowBatch, paintHalo, paintStar, paintStreak } from '../entities/GlowBatch';
import { Projectile, type Shot } from '../entities/Projectile';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import { SWORD, SWORD_COLORS } from './skills/SkillSprites';

export interface BoonAttackContext {
  /** May rủi khi quái chết. Chơi chung mỗi người một dãy riêng, vì thứ tự nghe sự kiện ở hai máy khác nhau. */
  random(): number;
  player: CharacterController;
  arena: { readonly halfSize: number };
  combat: CombatSystem;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
  events: RunEvents;
  playSound(name: SfxName): void;
  shake(amount: number): void;
  /** Cấp nhân vật trong trận. */
  level(): number;
  /** Đánh tan đạn địch lọt vào vòng tròn. */
  clearBullets(x: number, z: number, radius: number): void;
  /** Sét đánh xuống nước thì dẫn điện. */
  conduct(x: number, z: number, radius: number): void;
}

type EffectOf<K extends BoonEffect['kind']> = Extract<BoonEffect, { kind: K }>;
export type AttackEffect = EffectOf<'dashTrail' | 'comboBlade' | 'parryHaste' | 'souls' | 'chainBlast' | 'giant' | 'killHeal' | 'runGust' | 'phantom' | 'swordRain' | 'aegis' | 'thunderLure' | 'swordDomain'>;

const COLORS = { trail: 0xb9a2ff, blade: 0xffe9a6, soul: 0x8ff5d8, chain: 0xffa04d, giant: 0xffd27a, charge: 0xffc766, heal: 0x8dffa8, gust: 0xc8fff0, phantom: 0x7fd4ff, sword: 0xfff0b8, aegis: 0xffd98a, gold: 0xffc93c, magenta: 0xff4fd8 } as const;
/** Kiếm Vực quay chừng này radian mỗi giây. */
const DOMAIN_SPIN = 3.2;
const DOMAIN_SWORDS = 8;
/** Kim lôi: vòng phù tụ dưới đất chừng này giây rồi cột sét giáng, cột ở lại chừng này giây. */
const LURE_CHARGE = 0.5;
const LURE_FLASH = 0.35;
/** Chiều cao cột, số khúc mỗi sợi và số tia bò trên sàn. */
const PILLAR_HEIGHT = 7;
const PILLAR_STEPS = 12;
const CRAWLERS = 7;
/** Tìm chỗ đông nhất chỉ thử chừng này con. */
const LURE_CANDIDATES = 24;
/** Số vụ nổ chờ tối đa; đầy thì vụ mới bị bỏ. */
const BOMBS = 48;
const TRAIL_POINTS = 48;
/** Quãng giữa hai điểm của vệt sét. */
const TRAIL_GAP = 0.35;
const BLADES = 3;
/** Sức chứa của mảng hồn; trần thật lấy từ dữ liệu thẻ. */
const SOULS = 16;
/** Hồn không tìm được mục tiêu thì tan sau chừng này giây. */
const SOUL_LIFE = 3;
const FLY_HEIGHT = 0.7;
/** Bước bay dài nhất, để giật hình thì kiếm khí và hồn không nhảy qua đầu quái. */
const MAX_STEP = 0.5;
/** Chạy nhanh hơn mức này (đơn vị mỗi giây) mới tính là đang chạy, cho Tật Phong. */
const RUN_SPEED = 1;
/** Sức chứa của mưa kiếm. */
const SWORDS = 8;
/** Kiếm rơi từ độ cao này xuống trong chừng này giây, thanh sau chậm hơn thanh trước một nhịp. */
const SWORD_HEIGHT = 5.5;
const SWORD_FALL = 0.35;
const SWORD_STAGGER = 0.07;
/** Phân thân đứng lệch khỏi người chơi: ra sau lưng và lùi vào phía xa camera. */
const PHANTOM_BACK = 1.8;
const PHANTOM_DEPTH = 1.4;
const PHANTOM_OPACITY = 0.7;
/** Quay sang chém thì hình phân thân giữ hướng đó chừng này giây. */
const PHANTOM_TURN = 0.3;
/** Lật hình qua trục dọc. */
const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);

interface TrailPoint {
  readonly position: THREE.Vector3;
  life: number;
}

interface FallingSword {
  x: number;
  z: number;
  /** Số giây còn lại tới lúc chạm đất; 0 trở xuống là ô trống. */
  time: number;
  target: Enemy | null;
  life: number;
  /** Phần sát thương của thanh này: thanh lặp lại trên cùng một con thì yếu hơn. */
  power: number;
}

interface Soul {
  readonly position: THREE.Vector3;
  life: number;
}

export class BoonAttacks implements GameSystem {
  readonly group = new THREE.Group();
  private readonly halo = new GlowBatch('boonHalo', paintHalo(), TRAIL_POINTS + SOULS + BLADES + SWORDS + 2);
  private readonly stars = new GlowBatch('boonStars', paintStar(), TRAIL_POINTS + SOULS);
  private readonly swordArt = new SpriteBatch('boonSwords', paintPixels(SWORD, SWORD_COLORS), 1.6, (1.6 * SWORD.length) / SWORD[0].length, SWORDS + DOMAIN_SWORDS);
  private readonly lureStreaks = new GlowBatch('boonLureStreaks', paintStreak(), PILLAR_STEPS * 4 + CRAWLERS * 2);
  private readonly lureGlows = new GlowBatch('boonLureGlows', paintHalo(), 24);
  /** Bóng của nhân vật cho Thân Ngoại Hoá Thân: cùng hình và khung với tấm sprite đang hiện. */
  private readonly phantom = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: COLORS.phantom, transparent: true, opacity: PHANTOM_OPACITY, depthWrite: false, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false }),
  );
  private readonly streaks = new GlowBatch('boonStreaks', paintStreak(), BLADES * 5);

  private trailCard: EffectOf<'dashTrail'> | null = null;
  private bladeCard: EffectOf<'comboBlade'> | null = null;
  private hasteCard: EffectOf<'parryHaste'> | null = null;
  private soulCard: EffectOf<'souls'> | null = null;

  private readonly trail: TrailPoint[] = Array.from({ length: TRAIL_POINTS }, () => ({ position: new THREE.Vector3(), life: 0 }));
  private trailHead = 0;
  private readonly lastPoint = new THREE.Vector3(1e6, 0, 0);
  private trailTick = 0;
  private readonly struck = new Set<CombatTarget>();
  private readonly found: CombatTarget[] = [];

  private readonly blades = Array.from({ length: BLADES }, () => new Projectile());
  private readonly shot: Shot = { speed: 0, range: 0, radius: 0, knockback: 3, hits: Infinity };
  private combo = 0;
  private sinceAttack = Infinity;

  private readonly souls: Soul[] = Array.from({ length: SOULS }, () => ({ position: new THREE.Vector3(), life: 0 }));
  private chainCard: EffectOf<'chainBlast'> | null = null;
  private giantCard: EffectOf<'giant'> | null = null;
  private readonly bombs = Array.from({ length: BOMBS }, () => ({ x: 0, z: 0, wait: 0, depth: 0 }));
  /** Đời của vụ nổ dây chuyền đang gây sát thương; 0 là không phải lúc đó. */
  private chainDepth = 0;
  private ramRest = 0;
  private clock = 0;
  /** Tụ Khí đang đầy, do `BoonSystem` đặt. */
  isCharged = false;
  private healCard: EffectOf<'killHeal'> | null = null;
  private kills = 0;
  private healRest = 0;
  private gustCard: EffectOf<'runGust'> | null = null;
  private runTime = 0;
  private phantomCard: EffectOf<'phantom'> | null = null;
  /** Chỗ phân thân đang đứng. `CloneArts` tung chiêu từ đây. */
  readonly phantomAt = new THREE.Vector3();
  private readonly swing = { time: 0, aimX: 1, aimZ: 0, step: 0 as 0 | 1 };
  /** Hướng phân thân đang quay sang để chém, và số giây còn giữ hướng đó. */
  private turnFacing = 1;
  private turnTime = 0;
  private rainCard: EffectOf<'swordRain'> | null = null;
  /** Hướng camera của khung hình này, cho vệt chém của phân thân. */
  private readonly billboard = new THREE.Quaternion();
  private rainRest = 0;
  private aegisCard: EffectOf<'aegis'> | null = null;
  private aegisCharge = 0;
  private wasShielded = false;
  private lureCard: EffectOf<'thunderLure'> | null = null;
  private lureWait = 0;
  /** Số giây đã qua của đạo kim lôi đang giáng; âm là không có. */
  private lureTime = -1;
  private readonly lureAt = new THREE.Vector3();
  private domainCard: EffectOf<'swordDomain'> | null = null;
  private domainWait = 0;
  private readonly swords: FallingSword[] = Array.from({ length: SWORDS }, () => ({ x: 0, z: 0, time: 0, target: null, life: 0, power: 1 }));
  /** Đang gây sát thương của thẻ, nên quái chết lúc này không hoá hồn. */
  isDealing = false;

  constructor(private readonly context: BoonAttackContext) {
    this.group.name = 'boons';
    this.group.add(this.halo.mesh, this.stars.mesh, this.streaks.mesh, this.swordArt.mesh, this.lureStreaks.mesh, this.lureGlows.mesh, this.phantom);
    this.phantom.matrixAutoUpdate = this.phantom.frustumCulled = this.phantom.visible = false;
    context.events.on('enemy:killed', ({ position, isBoss }) => {
      this.queueBomb(position.x, position.z, isBoss);
      // Quái chết vì thẻ không tính cho Hấp Tinh.
      if (this.healCard && !this.isCardKill) this.kills = Math.min(this.healCard.kills, this.kills + 1);
      const card = this.soulCard;
      if (!card || isBoss || this.isCardKill || this.context.random() >= card.chance) return;
      let alive = 0;
      let free: Soul | null = null;
      for (const soul of this.souls) {
        if (soul.life > 0) alive++;
        else free ??= soul;
      }
      if (!free || alive >= card.max) return;
      free.position.set(position.x, FLY_HEIGHT, position.z);
      free.life = SOUL_LIFE;
    });
  }

  /** Con vừa chết là do thẻ: đòn đang đánh, hoặc cháy và độc mà đòn của thẻ (kể cả phân thân) để lại. */
  private get isCardKill(): boolean {
    const source = this.context.combat.killSource;
    return this.isDealing || CARD_SOURCES.includes(source as CardSource);
  }

  add(effect: AttackEffect): void {
    switch (effect.kind) {
      case 'dashTrail': this.trailCard = effect; break;
      case 'comboBlade': this.bladeCard = effect; break;
      case 'parryHaste': this.hasteCard = effect; break;
      case 'souls': this.soulCard = effect; break;
      case 'chainBlast': this.chainCard = effect; break;
      case 'giant': this.giantCard = effect; break;
      case 'killHeal': this.healCard = effect; break;
      case 'runGust': this.gustCard = effect; break;
      case 'phantom':
        this.phantomCard = effect;
        this.phantomAt.copy(this.context.player.position);
        break;
      case 'swordRain': this.rainCard = effect; break;
      case 'aegis': this.aegisCard = effect; break;
      case 'thunderLure': this.lureCard = effect; break;
      case 'swordDomain': this.domainCard = effect; break;
    }
  }

  /** Bỏ mọi thẻ và những gì chúng đang để lại trên sân. */
  clearCards(): void {
    this.trailCard = this.bladeCard = this.hasteCard = this.soulCard = null;
    this.aegisCard = this.lureCard = this.domainCard = null;
    this.aegisCharge = this.lureWait = this.domainWait = 0;
    this.lureTime = -1;
    this.wasShielded = this.context.player.aegis = false;
    this.chainCard = this.giantCard = null;
    this.healCard = this.gustCard = this.phantomCard = this.rainCard = null;
    this.isCharged = false;
    this.kills = this.healRest = this.runTime = this.rainRest = this.swing.time = this.turnTime = 0;
    for (const sword of this.swords) sword.time = 0;
    this.phantom.visible = false;
    for (const bomb of this.bombs) bomb.depth = 0;
    this.chainDepth = 0;
    this.ramRest = 0;
    for (const point of this.trail) point.life = 0;
    for (const blade of this.blades) blade.distanceLeft = 0;
    for (const soul of this.souls) soul.life = 0;
    this.struck.clear();
    this.combo = 0;
    this.sinceAttack = Infinity;
    this.trailTick = 0;
    this.isDealing = false;
    this.lastPoint.set(1e6, 0, 0);
    this.group.visible = false;
  }

  reset(): void {
    this.clearCards();
  }

  /** Phần lực của phân thân so với người chơi, 0 khi không có thẻ Thân Ngoại Hoá Thân. */
  get cloneRatio(): number {
    return this.phantomCard?.ratio ?? 0;
  }

  /** @param aimX,aimZ hướng chém, đã chuẩn hoá */
  onAttack(aimX: number, aimZ: number): void {
    if (this.phantomCard) {
      this.swing.time = this.phantomCard.delay;
      this.swing.aimX = aimX;
      this.swing.aimZ = aimZ;
      this.swing.step = this.swing.step === 0 ? 1 : 0;
    }
    const card = this.bladeCard;
    if (!card) return;
    this.combo = this.sinceAttack <= card.window ? this.combo + 1 : 1;
    this.sinceAttack = 0;
    if (this.combo % card.every !== 0) return;
    const blade = this.blades.find(({ distanceLeft }) => distanceLeft <= 0);
    if (!blade) return;
    const { position } = this.context.player;
    this.shot.speed = card.speed;
    this.shot.range = card.range;
    this.shot.radius = card.radius;
    blade.launch(position.x, FLY_HEIGHT, position.z, Math.atan2(aimZ, aimX), card.damage * this.context.stats.damage, this.shot);
    this.context.playSound('swordQi');
  }

  onPerfectBlock(): void {
    if (this.hasteCard) this.context.player.quicken(this.hasteCard.seconds);
  }

  /** Vừa tung chiêu Q, E hoặc R: gọi mưa kiếm nếu đã hồi và có quái trong tầm. */
  onSkillCast(): void {
    const card = this.rainCard;
    if (!card || this.rainRest > 0) return;
    const { player: { position: { x, z } }, combat, playSound } = this.context;
    combat.findTargets(x, z, card.range, this.found);
    if (this.found.length === 0) return;
    this.found.sort((a, b) => a.position.distanceToSquared(this.context.player.position) - b.position.distanceToSquared(this.context.player.position));
    this.rainRest = card.gap;
    // Ít quái hơn số kiếm thì kiếm rơi vòng lại, nên đánh boss vẫn đủ tám thanh.
    for (let i = 0; i < Math.min(card.count, SWORDS); i++) {
      const target = this.found[i % this.found.length];
      const sword = this.swords[i];
      const enemy = target instanceof Enemy ? target : null;
      // Con thân dài thì rơi vào khúc gần nhất, không đuổi theo cái đầu.
      const at = enemy?.serpent?.contactAt(x, z) ?? target.position;
      sword.x = at.x;
      sword.z = at.z;
      sword.target = enemy && !enemy.serpent ? enemy : null;
      sword.life = enemy?.life ?? 0;
      sword.time = SWORD_FALL + i * SWORD_STAGGER;
      sword.power = i < this.found.length ? 1 : card.repeat;
    }
    playSound('flyingSword');
  }

  update(dt: number, { canFight, billboard }: FrameContext): void {
    // Người đã ngã thì phân thân cũng tan.
    if (this.context.player.isDead) this.phantom.visible = false;
    if (!canFight) return;
    this.billboard.copy(billboard);
    this.clock += dt;
    this.sinceAttack += dt;
    this.isDealing = true;
    this.updateTrail(dt);
    this.updateBlades(dt);
    this.updateSouls(dt);
    this.updateRam(dt);
    this.updateHeal(dt);
    this.updateGust(dt);
    this.updatePhantom(dt);
    this.updateSwords(dt);
    this.updateAegis(dt);
    this.updateLure(dt);
    this.updateDomain(dt);
    this.isDealing = false;
    // Sau cùng, vì quái chết vì nổ dây chuyền được nổ tiếp.
    this.updateBombs(dt);
    this.draw(billboard);
  }

  private updateTrail(dt: number): void {
    const card = this.trailCard;
    if (!card) return;
    const { player, combat, stats } = this.context;
    for (const point of this.trail) if (point.life > 0) point.life -= dt;
    if (player.isDashing && this.lastPoint.distanceTo(player.position) >= TRAIL_GAP) {
      const point = this.trail[this.trailHead];
      this.trailHead = (this.trailHead + 1) % TRAIL_POINTS;
      point.position.set(player.position.x, 0.25, player.position.z);
      point.life = card.seconds;
      this.lastPoint.copy(player.position);
    }
    this.trailTick -= dt;
    if (this.trailTick > 0) return;
    this.trailTick = card.interval;
    // Mỗi nhịp một con chỉ trúng một lần, dù đứng trên nhiều điểm.
    this.struck.clear();
    const damage = card.damage * stats.damage;
    for (const point of this.trail) {
      if (point.life <= 0) continue;
      const { x, z } = point.position;
      combat.findTargets(x, z, card.radius, this.found);
      for (let i = 0; i < this.found.length; i++) {
        const target = this.found[i];
        if (this.struck.has(target)) continue;
        this.struck.add(target);
        combat.hurt(target, { damage, knockback: 0, directionX: target.position.x - x, directionZ: target.position.z - z }, COLORS.trail, 'loi_bo');
      }
    }
  }

  private updateBlades(dt: number): void {
    for (const blade of this.blades) {
      if (blade.distanceLeft <= 0) continue;
      const steps = Math.ceil((blade.speed * dt) / MAX_STEP);
      for (let i = 0; i < steps && blade.distanceLeft > 0; i++) {
        blade.advance(dt / steps);
        this.context.combat.pierce(blade, COLORS.blade, 'kiem_khi', 'special');
      }
    }
  }

  private updateSouls(dt: number): void {
    const card = this.soulCard;
    if (!card) return;
    const { combat, vfx, stats } = this.context;
    for (const soul of this.souls) {
      if (soul.life <= 0) continue;
      soul.life -= dt;
      const { position } = soul;
      const target = combat.findNearest(position.x, position.z, card.seek);
      if (!target) continue;
      // Hỏi qua CombatSystem, vì với con thân dài thì đích là khúc gần nhất chứ không phải cái đầu.
      const angle = combat.angleTo(target, position.x, position.z);
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      combat.findTargets(position.x, position.z, 0.4, this.found);
      if (!this.found.includes(target)) {
        position.x += dx * card.speed * dt;
        position.z += dz * card.speed * dt;
        continue;
      }
      soul.life = 0;
      vfx.sparkBurst(position.x, FLY_HEIGHT, position.z + 0.2, 0, 8, COLORS.soul);
      combat.hurt(target, { damage: card.damage * stats.damage, knockback: 3, directionX: dx, directionZ: dz }, COLORS.soul, 'tan_hon');
    }
  }

  /** Quái chết vì thẻ khác thì không nổ; chết vì chính vụ nổ dây chuyền thì nổ đời kế. */
  private queueBomb(x: number, z: number, isBoss: boolean): void {
    const card = this.chainCard;
    if (!card || isBoss || (this.isCardKill && this.chainDepth === 0)) return;
    const depth = this.chainDepth + 1;
    if (depth > card.depth || this.context.random() >= card.chance) return;
    const bomb = this.bombs.find((slot) => slot.depth === 0);
    if (!bomb) return;
    bomb.x = x;
    bomb.z = z;
    bomb.wait = card.delay;
    bomb.depth = depth;
  }

  private updateBombs(dt: number): void {
    const card = this.chainCard;
    if (!card) return;
    const { combat, vfx, stats, playSound } = this.context;
    let fired = 0;
    for (const bomb of this.bombs) {
      if (bomb.depth === 0) continue;
      bomb.wait -= dt;
      if (bomb.wait > 0 || fired >= card.perFrame) continue;
      const { x, z, depth } = bomb;
      bomb.depth = 0;
      if (fired++ === 0) playSound('explosion');
      vfx.shockwave(x, z, card.radius, COLORS.chain);
      vfx.sparkBurst(x, 0.7, z + 0.2, 0, 10, COLORS.chain);
      this.isDealing = true;
      this.chainDepth = depth;
      combat.blast({ x, z, radius: card.radius, damage: card.damage * stats.damage, knockback: card.knockback }, COLORS.chain, 'lien_hoan_bao', 'special');
      this.chainDepth = 0;
      this.isDealing = false;
    }
  }

  private updateRam(dt: number): void {
    const card = this.giantCard;
    if (!card) return;
    this.ramRest -= dt;
    if (this.ramRest > 0) return;
    const { player: { position: { x, z } }, combat, stats, vfx } = this.context;
    combat.findTargets(x, z, card.radius, this.found);
    let rammed = false;
    for (let i = 0; i < this.found.length; i++) {
      const target = this.found[i];
      if (!(target instanceof Enemy) || target.definition.rank !== 'minion') continue;
      rammed = true;
      const hit = { damage: card.damage * stats.damage, knockback: card.knockback, directionX: target.position.x - x, directionZ: target.position.z - z };
      combat.hurt(target, hit, COLORS.giant, 'phap_thien');
    }
    if (!rammed) return;
    this.ramRest = card.interval;
    vfx.mistRing(x, z, card.radius, 8);
  }

  private updateHeal(dt: number): void {
    const card = this.healCard;
    if (!card) return;
    this.healRest -= dt;
    if (this.healRest > 0 || this.kills < card.kills) return;
    this.kills = 0;
    this.healRest = card.gap;
    const { player, vfx, playSound } = this.context;
    if (player.heal(card.heal) <= 0) return;
    const { x, z } = player.position;
    vfx.sparkBurst(x, 1, z + 0.2, 0, 16, COLORS.heal);
    playSound('heal');
  }

  private updateGust(dt: number): void {
    const card = this.gustCard;
    if (!card) return;
    const { player, combat, vfx, playSound } = this.context;
    const isRunning = player.isDashing || player.heading.lengthSq() > RUN_SPEED ** 2;
    this.runTime = isRunning ? this.runTime + dt : 0;
    if (this.runTime < card.seconds) return;
    this.runTime = 0;
    const { x, z } = player.position;
    combat.findTargets(x, z, card.radius, this.found);
    const damage = card.damage * this.context.stats.damage;
    for (let i = 0; i < this.found.length; i++) {
      const target = this.found[i];
      if (target instanceof Enemy) target.repel(x, z, card.push);
      combat.hurt(target, { damage, knockback: 0, directionX: target.position.x - x, directionZ: target.position.z - z }, COLORS.gust, 'tat_phong');
    }
    vfx.shockwave(x, z, card.radius, COLORS.gust);
    vfx.mistRing(x, z, card.radius * 0.6, 14);
    playSound('dash');
  }

  private updatePhantom(dt: number): void {
    const card = this.phantomCard;
    if (!card) return;
    const { player, combat, vfx, stats } = this.context;
    const { position, facing, preset: { weapon } } = player;
    const follow = 1 - Math.exp(-10 * dt);
    // Sát tường (hoặc rào boss) thì đứng sang phía còn lại, không ra ngoài sân.
    const half = this.context.arena.halfSize - player.preset.radius;
    const behind = position.x - facing * PHANTOM_BACK;
    const x0 = Math.abs(behind) > half ? position.x + facing * PHANTOM_BACK : behind;
    const z0 = position.z - PHANTOM_DEPTH < -half ? position.z + PHANTOM_DEPTH : position.z - PHANTOM_DEPTH;
    this.phantomAt.x = THREE.MathUtils.clamp(this.phantomAt.x + (x0 - this.phantomAt.x) * follow, -half, half);
    this.phantomAt.z = THREE.MathUtils.clamp(this.phantomAt.z + (z0 - this.phantomAt.z) * follow, -half, half);
    this.turnTime -= dt;
    if (this.swing.time <= 0) return;
    this.swing.time -= dt;
    if (this.swing.time > 0) return;
    const { step } = this.swing;
    let { aimX, aimZ } = this.swing;
    const { x, z } = this.phantomAt;
    combat.findTargets(x, z, weapon.reach, this.found);
    // Quay sang con gần phân thân nhất; không có con nào trong tầm thì chém theo hướng của người chơi.
    let nearest: CombatTarget | null = null;
    let best = Infinity;
    for (let i = 0; i < this.found.length; i++) {
      const { position: at } = this.found[i];
      const distance = (at.x - x) ** 2 + (at.z - z) ** 2;
      if (distance >= best) continue;
      best = distance;
      nearest = this.found[i];
    }
    if (nearest) {
      const turn = combat.angleTo(nearest, x, z);
      aimX = Math.cos(turn);
      aimZ = Math.sin(turn);
    }
    this.turnFacing = aimX < 0 ? -1 : 1;
    this.turnTime = PHANTOM_TURN;
    vfx.slash(this.phantomAt, this.billboard, aimX, aimZ, step, weapon.reach, COLORS.phantom);
    const aim = Math.atan2(aimZ, aimX);
    for (let i = 0; i < this.found.length; i++) {
      const target = this.found[i];
      const turn = combat.angleTo(target, x, z) - aim;
      if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > weapon.halfArc) continue;
      const hit = { damage: weapon.damage * card.ratio * stats.damage, knockback: 2, directionX: target.position.x - x, directionZ: target.position.z - z };
      combat.hurt(target, hit, COLORS.phantom, 'than_ngoai');
    }
  }

  private updateSwords(dt: number): void {
    const card = this.rainCard;
    if (!card) return;
    this.rainRest -= dt;
    const { combat, vfx, stats, playSound } = this.context;
    for (const sword of this.swords) {
      if (sword.time <= 0) continue;
      const { target } = sword;
      // Con đích còn sống thì kiếm bám theo, để không rơi vào chỗ trống.
      if (target && target.life === sword.life && target.isAlive) {
        sword.x = target.position.x;
        sword.z = target.position.z;
      }
      sword.time -= dt;
      if (sword.time > 0) continue;
      const { x, z } = sword;
      vfx.sparkBurst(x, 0.3, z + 0.2, 0, 10, COLORS.sword);
      playSound('impact');
      combat.blast({ x, z, radius: card.radius, damage: card.damage * sword.power * stats.damage, knockback: 2 }, COLORS.sword, 'van_kiem', 'special');
    }
  }

  /** Tụ lại lớp cương khí sau khi vỡ; cấp càng cao tụ càng nhanh. */
  private updateAegis(dt: number): void {
    const card = this.aegisCard;
    if (!card) return;
    const { player, vfx, playSound, level } = this.context;
    if (this.wasShielded && !player.aegis) {
      vfx.shockwave(player.position.x, player.position.z, 1.4, COLORS.aegis);
      vfx.sparkBurst(player.position.x, 1, player.position.z + 0.2, 0, 20, COLORS.aegis);
      playSound('clang');
    }
    if (!player.aegis) {
      this.aegisCharge += dt;
      if (this.aegisCharge >= Math.max(card.min, card.seconds - level())) {
        this.aegisCharge = 0;
        player.aegis = true;
        playSound('chime');
      }
    }
    this.wasShielded = player.aegis;
  }

  private updateLure(dt: number): void {
    const card = this.lureCard;
    if (!card) return;
    const { combat, vfx, stats, playSound, shake, conduct, player } = this.context;
    if (this.lureTime < 0) {
      this.lureWait += dt;
      // Chưa có quái trong tầm thì giữ sẵn, có là đánh ngay.
      if (this.lureWait < card.every || !this.aimLure(card)) return;
      this.lureWait = 0;
      this.lureTime = 0;
      playSound('talisman');
      return;
    }
    const before = this.lureTime;
    this.lureTime += dt;
    if (before < LURE_CHARGE && this.lureTime >= LURE_CHARGE) {
      const { x, z } = this.lureAt;
      combat.blast({ x, z, radius: card.radius, damage: card.damage * stats.damage, knockback: 5 }, COLORS.gold, 'loi_dan', 'special');
      conduct(x, z, card.radius);
      vfx.shockwave(x, z, card.radius, COLORS.gold);
      vfx.shockwave(x, z, card.radius * 0.55, COLORS.magenta);
      vfx.sparkBurst(x, 0.5, z + 0.2, 0, 24, COLORS.gold);
      vfx.flashLight(x, 1.6, z, COLORS.gold, 10);
      playSound('thunder');
      // Không rung mạnh khi nó đánh ở xa.
      if (this.lureAt.distanceTo(player.position) < 6) shake(0.25);
    }
    if (this.lureTime >= LURE_CHARGE + LURE_FLASH) this.lureTime = -1;
  }

  /** Đặt `lureAt` vào chỗ nhiều quái đứng gần nhau nhất trong tầm. */
  private aimLure(card: EffectOf<'thunderLure'>): boolean {
    const { combat, player: { position } } = this.context;
    combat.findTargets(position.x, position.z, card.range, this.found);
    let best = 0;
    for (let i = 0; i < Math.min(this.found.length, LURE_CANDIDATES); i++) {
      const target = this.found[i];
      const at = (target instanceof Enemy ? target.serpent?.contactAt(position.x, position.z) : null) ?? target.position;
      let crowd = 0;
      for (const other of this.found) if ((other.position.x - at.x) ** 2 + (other.position.z - at.z) ** 2 <= card.radius ** 2) crowd++;
      if (crowd <= best && best > 0) continue;
      best = Math.max(1, crowd);
      this.lureAt.set(at.x, 0, at.z);
    }
    return this.found.length > 0;
  }

  private updateDomain(dt: number): void {
    const card = this.domainCard;
    if (!card) return;
    this.domainWait -= dt;
    const { player: { position: { x, z } }, combat, stats, clearBullets } = this.context;
    clearBullets(x, z, card.radius);
    if (this.domainWait > 0) return;
    this.domainWait = card.interval;
    combat.findTargets(x, z, card.radius, this.found);
    const damage = card.damage * stats.damage;
    for (let i = 0; i < this.found.length; i++) {
      const target = this.found[i];
      combat.hurt(target, { damage, knockback: 1, directionX: target.position.x - x, directionZ: target.position.z - z }, COLORS.sword, 'kiem_vuc');
    }
  }

  /** Cương khí, vòng kiếm và kim lôi. Trả về true nếu có vẽ gì. */
  private drawWards(billboard: THREE.Quaternion): boolean {
    const { halo, stars, clock, context: { player } } = this;
    let isShown = false;
    if (player.aegis) {
      isShown = true;
      halo.add(GLOW_POINT.copy(player.position).setY(0.85), billboard, 2.1, COLORS.aegis, 0.22);
      for (let i = 0; i < 6; i++) {
        const angle = clock * 1.6 + (i / 6) * Math.PI * 2;
        GLOW_POINT.set(player.position.x + Math.cos(angle) * 0.75, 0.9 + Math.sin(angle * 2) * 0.25, player.position.z + Math.sin(angle) * 0.75);
        stars.add(GLOW_POINT, billboard, 0.32, COLORS.aegis, 0.9);
      }
    }
    const domain = this.domainCard;
    if (domain) {
      isShown = true;
      for (let i = 0; i < Math.min(domain.count, DOMAIN_SWORDS); i++) {
        const angle = clock * DOMAIN_SPIN + (i / domain.count) * Math.PI * 2;
        GLOW_POINT.set(player.position.x + Math.cos(angle) * domain.radius, 0.7, player.position.z + Math.sin(angle) * domain.radius);
        // Mũi kiếm chỉ theo chiều quay; trên màn hình, phía +z là đi xuống.
        SWORD_TURN.setFromAxisAngle(SWORD_AXIS, Math.atan2(-Math.cos(angle), -Math.sin(angle))).premultiply(billboard);
        this.swordArt.add(GLOW_POINT, SWORD_TURN, 0.75, COLORS.sword);
        halo.add(GLOW_POINT, billboard, 0.8, COLORS.sword, 0.4);
      }
    }
    return isShown;
  }

  /** Kim lôi của Lôi Dẫn: vòng phù vàng xoay, rồi cột hai sợi vàng và hồng tím quấn nhau cùng tia bò trên sàn. */
  private drawLure(billboard: THREE.Quaternion): boolean {
    const { lureStreaks, lureGlows, stars, lureTime, clock, lureAt: at, lureCard: card } = this;
    lureStreaks.begin();
    lureGlows.begin();
    if (!card || lureTime < 0) {
      lureStreaks.end();
      lureGlows.end();
      return false;
    }
    if (lureTime < LURE_CHARGE) {
      const share = lureTime / LURE_CHARGE;
      for (let i = 0; i < 8; i++) {
        const angle = clock * 5 + (i / 8) * Math.PI * 2;
        const radius = card.radius * (1.2 - 0.5 * share);
        GLOW_POINT.set(at.x + Math.cos(angle) * radius, 0.15 + share * 0.5, at.z + Math.sin(angle) * radius);
        stars.add(GLOW_POINT, billboard, 0.5, i % 2 === 0 ? COLORS.gold : COLORS.magenta, 0.9);
      }
      lureGlows.add(GLOW_POINT.set(at.x, 0.3, at.z), billboard, card.radius * share * 1.6, COLORS.gold, 0.35);
    } else {
      const fade = 1 - (lureTime - LURE_CHARGE) / LURE_FLASH;
      for (let strand = 0; strand < 2; strand++) {
        const color = strand === 0 ? COLORS.gold : COLORS.magenta;
        for (let i = 0; i < PILLAR_STEPS; i++) {
          strandPoint(BLADE_POINT, at, i / PILLAR_STEPS, strand, clock);
          strandPoint(BLADE_DIRECTION, at, (i + 1) / PILLAR_STEPS, strand, clock);
          GLOW_POINT.subVectors(BLADE_POINT, BLADE_DIRECTION);
          const length = GLOW_POINT.length();
          lureStreaks.addStreak(BLADE_POINT, GLOW_POINT, billboard, length * 1.4, 0.34, color, fade);
          lureStreaks.addStreak(BLADE_POINT, GLOW_POINT, billboard, length, 0.12, 0xffffff, fade);
        }
      }
      for (let i = 0; i < CRAWLERS; i++) {
        const angle = (i / CRAWLERS) * Math.PI * 2 + at.x;
        const reach = card.radius * (1 - fade * 0.6);
        BLADE_POINT.set(at.x + Math.cos(angle) * reach, 0.12, at.z + Math.sin(angle) * reach);
        BLADE_DIRECTION.set(Math.cos(angle + Math.sin(clock * 40 + i) * 0.5), 0, Math.sin(angle + Math.sin(clock * 40 + i) * 0.5));
        lureStreaks.addStreak(BLADE_POINT, BLADE_DIRECTION, billboard, 1.1, 0.2, i % 2 === 0 ? COLORS.gold : COLORS.magenta, fade);
      }
      lureGlows.add(GLOW_POINT.set(at.x, 0.4, at.z), billboard, card.radius * 2.2, COLORS.gold, 0.6 * fade);
      lureGlows.add(GLOW_POINT.set(at.x, 2.2, at.z), billboard, 1.6, COLORS.magenta, 0.4 * fade);
    }
    lureStreaks.end();
    lureGlows.end();
    return true;
  }

  /** Cho phân thân mặc đúng hình và khung của nhân vật lúc này, lệch sang chỗ nó đứng. Búp bê giấy thì chỉ có quầng sáng. */
  private drawPhantom(): boolean {
    const source = this.context.player.rig.sheetMesh;
    this.phantom.visible = this.phantomCard !== null && source !== null;
    if (!source || !this.phantomCard) return this.phantomCard !== null;
    const { material } = this.phantom;
    this.phantom.geometry = source.geometry;
    if (material.map !== source.material.map) {
      material.map = source.material.map;
      material.needsUpdate = true;
    }
    const { position } = this.context.player;
    this.phantom.matrix.copy(source.matrixWorld);
    if (this.turnTime > 0 && this.turnFacing !== this.context.player.facing) this.phantom.matrix.multiply(FLIP);
    this.phantom.matrix.elements[12] += this.phantomAt.x - position.x;
    this.phantom.matrix.elements[14] += this.phantomAt.z - position.z;
    this.phantom.matrixWorldNeedsUpdate = true;
    return true;
  }

  private draw(billboard: THREE.Quaternion): void {
    const { halo, stars, streaks, clock, trailCard } = this;
    let isShown = false;
    halo.begin();
    stars.begin();
    streaks.begin();
    this.swordArt.begin();
    if (this.drawPhantom()) {
      isShown = true;
      halo.add(GLOW_POINT.copy(this.phantomAt).setY(0.8), billboard, 1.7, COLORS.phantom, 0.38);
    }
    if (this.isCharged) {
      isShown = true;
      halo.add(GLOW_POINT.copy(this.context.player.position).setY(0.7), billboard, 2 + Math.sin(clock * 5) * 0.15, COLORS.charge, 0.4);
    }
    // Mũi kiếm trong hình quay sang phải, nên quay một phần tư vòng để chúc xuống.
    SWORD_TURN.copy(billboard).multiply(DOWN);
    for (const { x, z, time } of this.swords) {
      // Thanh chưa tới lượt còn ở trên cao, ngoài tầm nhìn thì chưa vẽ.
      if (time <= 0 || time > SWORD_FALL) continue;
      isShown = true;
      GLOW_POINT.set(x, 0.6 + (time / SWORD_FALL) * SWORD_HEIGHT, z);
      this.swordArt.add(GLOW_POINT, SWORD_TURN, 1, COLORS.sword);
      halo.add(GLOW_POINT, billboard, 1.1, COLORS.sword, 0.6);
    }
    if (this.drawWards(billboard)) isShown = true;
    if (this.drawLure(billboard)) isShown = true;
    this.swordArt.end();
    if (trailCard) {
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const { position, life } = this.trail[i];
        if (life <= 0) continue;
        isShown = true;
        const fade = Math.min(1, life);
        halo.add(position, billboard, 1.1, COLORS.trail, 0.45 * fade);
        // Tia chớp nhảy giữa các điểm, để vệt không đứng im như đèn.
        if (Math.sin(clock * 23 + i * 7) > 0.2) stars.add(position, billboard, 0.7, 0xffffff, 0.8 * fade);
      }
    }
    for (const blade of this.blades) {
      if (blade.distanceLeft <= 0) continue;
      isShown = true;
      const { position, directionX, directionZ, radius } = blade;
      halo.add(position, billboard, radius * 2.4, COLORS.blade, 0.7);
      for (let i = -2; i <= 2; i++) {
        const spread = (i / 2) * radius;
        BLADE_POINT.set(position.x - directionZ * spread - directionX * Math.abs(spread) * 0.6, position.y, position.z + directionX * spread - directionZ * Math.abs(spread) * 0.6);
        BLADE_DIRECTION.set(directionX, 0, directionZ);
        streaks.addStreak(BLADE_POINT, BLADE_DIRECTION, billboard, 1.2, 0.22, COLORS.blade, 1);
      }
    }
    for (const { position, life } of this.souls) {
      if (life <= 0) continue;
      isShown = true;
      halo.add(position, billboard, 0.9, COLORS.soul, 0.7);
      stars.add(position, billboard, 0.55, 0xffffff, 0.9);
    }
    halo.end();
    stars.end();
    streaks.end();
    this.group.visible = isShown;
  }
}

const BLADE_POINT = new THREE.Vector3();
const BLADE_DIRECTION = new THREE.Vector3();
const GLOW_POINT = new THREE.Vector3();
const DOWN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
const SWORD_TURN = new THREE.Quaternion();
const SWORD_AXIS = new THREE.Vector3(0, 0, 1);

/** Điểm ở phần `share` của cột kim lôi, từ đất (0) lên trời (1). Hai sợi lệch nhau nửa vòng và rung theo thời gian. */
function strandPoint(out: THREE.Vector3, at: THREE.Vector3, share: number, strand: number, clock: number): THREE.Vector3 {
  const angle = share * Math.PI * 3 + strand * Math.PI + clock * 14;
  const width = 0.5 * Math.sin(share * Math.PI) + 0.08;
  return out.set(at.x + Math.cos(angle) * width, share * PILLAR_HEIGHT, at.z + Math.sin(angle) * width * 0.5);
}

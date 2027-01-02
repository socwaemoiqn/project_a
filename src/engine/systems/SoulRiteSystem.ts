/**
 * @file Hai thứ đòn hồn để lại trên sân: cờ hồn (`soulFlags`, đánh vỡ được, phun hồn theo nhịp) và đám hồn nô đang bị hút về
 * (`soulDrain`, tới nơi thì con quái hồi máu). Đòn ở enemySpecials.ts gọi vào đây; số liệu ở enemies.json. Không nhắc tới boss nào.
 * Cờ kề nhau nối bằng xích hồn, chạm vào là mất máu. Nhát bổ của roi xương để lại vệt hồn hoả cũng nằm ở đây (`scorch`).
 * Cờ là mục tiêu lẻ của `CombatSystem`, nên kỹ năng tự nhắm và đòn chém đều đánh được.
 */
import { gameRandom } from '../core/gameRandom';
import type { Party } from '../core/Party';
import * as THREE from 'three';
import { SOUL_FLAGS, type EnemySpecial } from '../../data/enemies';
import type { CharacterController, IncomingHit } from '../character/CharacterController';
import type { Enemy } from '../entities/Enemy';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';
import type { EnemyBulletSystem } from './EnemyBulletSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { SoulChainArt } from './SoulChainArt';
import type { SpawnSystem } from './SpawnSystem';

type FlagSpecial = Extract<EnemySpecial, { kind: 'soulFlags' }>;
type DrainSpecial = Extract<EnemySpecial, { kind: 'soulDrain' }>;
type BoltSpecial = Extract<EnemySpecial, { kind: 'bolt' }>;

export interface SoulRiteContext {
  readonly player: CharacterController;
  party: Party;
  arena: ArenaBuilder;
  combat: CombatSystem;
  vfx: VFXManager;
  bullets: EnemyBulletSystem;
  spawner: SpawnSystem;
  chains: SoulChainArt;
  /** Đang có đòn phủ rộng trên sàn: cờ chờ, chưa nhả hồn. */
  isBlocked(): boolean;
}

const SOUL_COLOR = 0xa45cff;
/** Vòng máu dưới chân cờ màu ngọc, vì đây là thứ nên lại gần mà đánh. */
const RING = { color: 0x3fe0a0, radius: 0.85 } as const;
const WARNING_COLOR = 0xff2a1f;
/** Cán cờ cao chừng này, lá cờ rộng x cao, và giây để cờ trồi hẳn lên. */
const BANNER = { pole: 2.3, width: 0.95, height: 1.45, rise: 0.3, wave: 0.09 } as const;
/** Hồn tới cách tâm con quái chừng này cộng bán kính của nó thì bị nuốt. */
const DEVOUR_REACH = 0.35;
/** Nhịp kéo vệt sáng từ hồn về phía con đang hút, giây. */
const TETHER_GAP = 0.12;

/** Xích giữa các cờ: độ cao, bề rộng chạm, và giây nghỉ giữa hai lần gây sát thương. */
const CHAIN = { height: 0.75, reach: 0.25, rest: 0.9 } as const;
/** Hồn hoả trên vệt bổ: số ngọn, cỡ, và nhịp gây sát thương. */
const BURN = { flames: 26, width: 1, height: 1.5, tick: 0.55 } as const;

interface Scorch {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  length: number;
  width: number;
  left: number;
  damage: number;
}

/** Trụ hồn của Vạn Hồn Phiên đứng cách tâm sân chừng này. */
const PILLAR_RING = 7.5;

/** Trụ hồn: đánh vỡ được, hình do `SoulBannerArt` vẽ. */
export class SoulPillar implements CombatTarget {
  readonly position = new THREE.Vector3();
  readonly radius = 0.7;
  hp = 0;
  fullHp = 1;
  flash = 0;
  ring: Telegraph | null = null;

  get isTargetable(): boolean {
    return this.hp > 0;
  }

  receiveHit({ damage }: IncomingHit): boolean {
    if (!this.isTargetable) return false;
    this.hp -= damage;
    this.flash = 1;
    return true;
  }
}

/** Ngọn hồn hoả tím, gốc ở đáy. */
function paintFlame(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 96;
  const context = canvas.getContext('2d')!;
  for (const [scale, color] of [[1, '#3d1470'], [0.72, '#8a46e0'], [0.42, '#efe2ff']] as const) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(32, 94 - 88 * scale);
    context.bezierCurveTo(32 + 34 * scale, 94 - 44 * scale, 32 + 30 * scale, 94, 32, 94);
    context.bezierCurveTo(32 - 30 * scale, 94, 32 - 34 * scale, 94 - 36 * scale, 32, 94 - 88 * scale);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

class SoulFlag implements CombatTarget {
  readonly position = new THREE.Vector3();
  readonly radius = 0.45;
  readonly view = new THREE.Group();
  hp = 0;
  fullHp = 1;
  flash = 0;
  /** Giây từ lúc cắm. */
  age = 0;
  /** Còn chừng này giây thì nhả viên hồn kế. */
  wait = 0;
  aim = 0;
  shot: FlagSpecial | null = null;
  ring: Telegraph | null = null;
  lane: Telegraph | null = null;
  isWarning = false;

  get isTargetable(): boolean {
    return this.shot !== null && this.hp > 0;
  }

  receiveHit({ damage }: IncomingHit): boolean {
    if (!this.isTargetable) return false;
    this.hp -= damage;
    this.flash = 1;
    return true;
  }
}

/** Lá cờ rách màu tím than, giữa là ấn đầu lâu. */
function paintBanner(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const context = canvas.getContext('2d')!;
  context.lineJoin = 'round';
  context.fillStyle = '#2b1248';
  context.strokeStyle = '#c9a24a';
  context.lineWidth = 7;
  context.beginPath();
  context.moveTo(8, 6);
  context.lineTo(120, 6);
  context.lineTo(116, 150);
  for (const [x, y] of [[100, 186], [84, 152], [64, 180], [46, 150], [28, 188], [12, 148]]) context.lineTo(x, y);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#e8dcff';
  context.beginPath();
  context.arc(64, 68, 30, 0, Math.PI * 2);
  context.rect(48, 84, 32, 26);
  context.fill();
  context.fillStyle = '#7a2fd0';
  for (const x of [52, 76]) {
    context.beginPath();
    context.ellipse(x, 68, 9, 11, 0, 0, Math.PI * 2);
    context.fill();
  }
  for (const x of [55, 64, 73]) context.fillRect(x - 1.5, 94, 3, 16);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class SoulRiteSystem implements GameSystem {
  readonly group = new THREE.Group();

  private readonly flags: readonly SoulFlag[];
  /** Trụ của Vạn Hồn Phiên. Chỗ vỡ sau cùng là nơi hiện vòng an toàn. */
  readonly pillars: readonly SoulPillar[];
  readonly lastBroken = new THREE.Vector3();
  private readonly cloth = new THREE.PlaneGeometry(BANNER.width, BANNER.height, 6, 8);
  private readonly pole = new THREE.CylinderGeometry(0.05, 0.06, BANNER.pole, 6).translate(0, BANNER.pole / 2, 0);
  private readonly bar = new THREE.BoxGeometry(BANNER.width + 0.16, 0.08, 0.08);
  private readonly clothMaterial: THREE.MeshBasicMaterial;
  private readonly woodMaterial = new THREE.MeshBasicMaterial({ color: 0x4a2c1c, toneMapped: false });
  private clock = 0;

  /** Con đang cắm cờ; nó gục thì cờ đổ hết. */
  private owner: Enemy | null = null;
  private ownerLife = 0;
  /** Hồn nô đang bị hút, kèm đời của con trong pool. */
  private souls: { enemy: Enemy; life: number }[] = [];
  private healed = 0;
  private tether = 0;
  /** Trận cờ: số lá của vòng, còn bao lâu thì xích giăng và thì tan, và nghỉ giữa hai lần xích gây sát thương. */
  private ringSize = 0;
  private arming = 0;
  private remaining = 0;
  private linkRest = 0;
  private cage: FlagSpecial | null = null;
  private readonly links: (Telegraph | null)[] = [];
  private scorches: Scorch[] = [];
  private burnRest = 0;
  private readonly flameGeometry = new THREE.PlaneGeometry(BURN.width, BURN.height).translate(0, BURN.height / 2, 0);
  private readonly flameMaterial = new THREE.MeshBasicMaterial({ map: paintFlame(), alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false });
  private readonly flames = new THREE.InstancedMesh(this.flameGeometry, this.flameMaterial, BURN.flames * 3);
  private readonly matrix = new THREE.Matrix4();
  private readonly at = new THREE.Vector3();
  private readonly size = new THREE.Vector3();

  constructor(private readonly context: SoulRiteContext) {
    this.clothMaterial = new THREE.MeshBasicMaterial({ map: paintBanner(), alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
    this.flags = Array.from({ length: SOUL_FLAGS.max }, () => {
      const flag = new SoulFlag();
      const pole = new THREE.Mesh(this.pole, this.woodMaterial);
      const bar = new THREE.Mesh(this.bar, this.woodMaterial);
      bar.position.y = BANNER.pole - 0.1;
      const cloth = new THREE.Mesh(this.cloth, this.clothMaterial);
      cloth.position.set(0, BANNER.pole - 0.16 - BANNER.height / 2, 0.08);
      flag.view.add(pole, bar, cloth);
      flag.view.visible = false;
      this.group.add(flag.view);
      context.combat.addTarget(flag);
      return flag;
    });
    this.pillars = Array.from({ length: 3 }, () => {
      const pillar = new SoulPillar();
      context.combat.addTarget(pillar);
      return pillar;
    });
    this.flames.count = 0;
    this.flames.frustumCulled = false;
    this.group.add(this.flames);
  }

  /** Còn cờ đứng: đòn cắm cờ bỏ lượt, để trận cũ không bị vá lại. */
  get isStanding(): boolean {
    return this.flags.some((flag) => flag.shot !== null);
  }

  /** Cắm thêm cờ quanh người chơi. */
  plant(owner: Enemy, special: FlagSpecial): void {
    const { player, arena, vfx } = this.context;
    this.owner = owner;
    this.ownerLife = owner.life;
    let angle = gameRandom() * Math.PI * 2;
    let planted = 0;
    this.cage = special;
    this.ringSize = Math.min(special.count, this.flags.length);
    this.arming = special.arm;
    this.remaining = special.life;
    this.linkRest = 0;
    for (const flag of this.flags) {
      if (planted >= this.ringSize) break;
      flag.position.set(player.position.x + Math.cos(angle) * special.distance, 0, player.position.z + Math.sin(angle) * special.distance);
      arena.resolveCircle(flag.position, flag.radius);
      flag.shot = special;
      flag.hp = flag.fullHp = owner.maxHp * special.flagHp;
      flag.age = flag.flash = 0;
      flag.isWarning = false;
      // Các lá lệch nhịp nhau, để hồn không bay tới cùng lúc.
      flag.wait = special.interval * (0.55 + planted * 0.45);
      flag.view.position.copy(flag.position);
      flag.view.visible = true;
      flag.ring ??= vfx.createTelegraph(RING.color, true);
      vfx.mistRing(flag.position.x, flag.position.z, 0.9, 12);
      vfx.flashLight(flag.position.x, 1.2, flag.position.z, SOUL_COLOR, 6);
      angle += (Math.PI * 2) / Math.max(2, special.count);
      planted++;
    }
  }

  /** Còn chừng này trụ đứng. */
  get pillarsLeft(): number {
    return this.pillars.filter((pillar) => pillar.hp > 0).length;
  }

  /** Mọc `count` trụ hồn quanh giữa sân, và dọn trận cờ cũ. */
  raisePillars(count: number, hp: number, ring: number = PILLAR_RING): void {
    const { arena, vfx } = this.context;
    for (const flag of this.flags) if (flag.shot) this.topple(flag);
    for (const link of this.links) link?.hide();
    this.scorches.length = 0;
    const start = gameRandom() * Math.PI * 2;
    this.pillars.forEach((pillar, i) => {
      if (i >= count) return;
      const angle = start + (i / count) * Math.PI * 2;
      pillar.position.set(Math.cos(angle) * ring, 0, Math.sin(angle) * ring);
      arena.resolveCircle(pillar.position, pillar.radius);
      pillar.hp = pillar.fullHp = hp;
      pillar.flash = 0;
      pillar.ring ??= vfx.createTelegraph(RING.color, true);
      vfx.mistRing(pillar.position.x, pillar.position.z, 1.2, 14);
    });
  }

  /** Vòng máu dưới chân trụ và nổ khi vỡ. Đòn gọi mỗi frame còn trụ. */
  tendPillars(dt: number): void {
    const { vfx } = this.context;
    for (const pillar of this.pillars) {
      pillar.flash = Math.max(0, pillar.flash - dt * 6);
      if (pillar.hp > 0) {
        pillar.ring?.showCircle(pillar.position.x, pillar.position.z, pillar.radius + 0.4);
        pillar.ring?.setProgress(pillar.hp / pillar.fullHp);
        continue;
      }
      if (!pillar.ring?.mesh.visible) continue;
      pillar.ring.hide();
      this.lastBroken.copy(pillar.position);
      vfx.mistRing(pillar.position.x, pillar.position.z, 1.6, 20);
      vfx.sparkBurst(pillar.position.x, 2, pillar.position.z, 0, 18, SOUL_COLOR);
      vfx.flashLight(pillar.position.x, 2, pillar.position.z, SOUL_COLOR, 10);
    }
  }

  dropPillars(): void {
    for (const pillar of this.pillars) {
      pillar.hp = 0;
      pillar.ring?.hide();
    }
  }

  /** Để lại vệt hồn hoả từ (x, z) theo hướng (dirX, dirZ). */
  scorch(x: number, z: number, dirX: number, dirZ: number, length: number, width: number, duration: number, damage: number): void {
    if (this.scorches.length >= 3) this.scorches.shift();
    this.scorches.push({ x, z, dirX, dirZ, length, width, left: duration, damage });
  }

  /** Gọi hồn nô quanh `owner`, chúng đứng yên tay và chỉ bị kéo về. */
  summon(owner: Enemy, special: DrainSpecial): void {
    const { spawner, arena, vfx } = this.context;
    this.release();
    this.healed = 0;
    for (let i = 0; i < special.count; i++) {
      const angle = (i / special.count) * Math.PI * 2;
      const at = new THREE.Vector3(owner.position.x + Math.cos(angle) * special.ring, 0, owner.position.z + Math.sin(angle) * special.ring);
      arena.resolveCircle(at, 0.5);
      const enemy = spawner.summon(special.soul, at.x, at.z);
      if (!enemy) break;
      enemy.isThrall = true;
      this.souls.push({ enemy, life: enemy.life });
      vfx.mistRing(at.x, at.z, 0.8, 8);
    }
  }

  /**
   * Kéo hồn về `owner` thêm một frame; con nào tới nơi thì bị nuốt và hồi máu.
   * @returns true khi không còn con nào
   */
  drain(dt: number, owner: Enemy, special: DrainSpecial): boolean {
    const { vfx } = this.context;
    this.tether -= dt;
    const isTethering = this.tether <= 0;
    if (isTethering) this.tether = TETHER_GAP;
    for (let i = this.souls.length - 1; i >= 0; i--) {
      const { enemy, life } = this.souls[i];
      if (!enemy.isAlive || enemy.life !== life) {
        this.souls.splice(i, 1);
        continue;
      }
      // Đang bị định thân hay đóng băng thì không kéo được.
      if (enemy.isFrozen) continue;
      const dx = owner.position.x - enemy.position.x;
      const dz = owner.position.z - enemy.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= owner.radius + DEVOUR_REACH) {
        const share = Math.min(special.heal, special.healCap - this.healed);
        if (share > 0) {
          owner.heal(share);
          this.healed += share;
          vfx.flashLight(owner.position.x, 1.2, owner.position.z, SOUL_COLOR, 7);
          vfx.sparkBurst(owner.position.x, 1.2, owner.position.z, 0, 8, SOUL_COLOR);
        }
        enemy.vanish();
        this.souls.splice(i, 1);
        continue;
      }
      enemy.position.x += (dx / distance) * special.pull * dt;
      enemy.position.z += (dz / distance) * special.pull * dt;
      if (!isTethering) continue;
      for (let t = 0.2; t < 1; t += 0.2) vfx.trail(enemy.position.x + dx * t, 0.9, enemy.position.z + dz * t, SOUL_COLOR);
    }
    return this.souls.length === 0;
  }

  /** Thả những hồn còn lại: chúng thành quái thường. */
  release(): void {
    for (const { enemy, life } of this.souls) if (enemy.life === life) enemy.isThrall = false;
    this.souls.length = 0;
  }

  reset(): void {
    this.souls.length = 0;
    this.owner = null;
    this.scorches.length = 0;
    this.flames.count = 0;
    for (const flag of this.flags) this.remove(flag);
    for (const link of this.links) link?.hide();
    this.dropPillars();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.clock += dt;
    this.burn(dt, billboard);
    const { owner } = this;
    if (!owner) return;
    if (!owner.isAlive || owner.life !== this.ownerLife) {
      for (const flag of this.flags) if (flag.shot) this.topple(flag);
      for (const link of this.links) link?.hide();
      this.release();
      this.owner = null;
      return;
    }
    let isWaving = false;
    for (const flag of this.flags) {
      if (!flag.shot) continue;
      if (flag.hp <= 0) {
        this.topple(flag);
        continue;
      }
      isWaving = true;
      flag.age += dt;
      flag.flash = Math.max(0, flag.flash - dt * 6);
      flag.view.quaternion.copy(billboard);
      flag.view.scale.set(1 + flag.flash * 0.12, Math.min(1, flag.age / BANNER.rise), 1);
      flag.ring?.showCircle(flag.position.x, flag.position.z, RING.radius);
      flag.ring?.setProgress(flag.hp / flag.fullHp);
      this.volley(dt, flag, owner, flag.shot);
    }
    if (!isWaving) {
      for (const link of this.links) link?.hide();
      return;
    }
    this.wave();
    this.enclose(dt, owner);
    this.remaining -= dt;
    if (this.remaining <= 0) for (const flag of this.flags) if (flag.shot) this.topple(flag);
  }

  dispose(): void {
    this.cloth.dispose();
    this.pole.dispose();
    this.bar.dispose();
    this.clothMaterial.map?.dispose();
    this.clothMaterial.dispose();
    this.woodMaterial.dispose();
    this.flameGeometry.dispose();
    this.flameMaterial.map?.dispose();
    this.flameMaterial.dispose();
    this.flames.dispose();
  }

  /** Xích giữa các lá còn đứng kề nhau: báo đỏ lúc đang giăng, sau đó chạm vào là mất máu. */
  private enclose(dt: number, owner: Enemy): void {
    const { vfx, combat, chains } = this.context;
    const { cage } = this;
    if (!cage) return;
    this.arming -= dt;
    this.linkRest -= dt;
    for (let i = 0; i < this.ringSize; i++) {
      const a = this.flags[i];
      const b = this.flags[(i + 1) % this.ringSize];
      const link = this.links[i];
      if (!a.shot || !b.shot) {
        link?.hide();
        continue;
      }
      const dx = b.position.x - a.position.x;
      const dz = b.position.z - a.position.z;
      const length = Math.hypot(dx, dz) || 1;
      if (this.arming > 0) {
        const warning = (this.links[i] ??= vfx.createTelegraph(WARNING_COLOR, true));
        warning.setBoss(true);
        warning.showLane(a.position.x, a.position.z, dx / length, dz / length, length, CHAIN.reach * 2);
        warning.setProgress(1 - this.arming / cage.arm);
        continue;
      }
      link?.hide();
      chains.show(a.position.x, CHAIN.height, a.position.z, b.position.x, CHAIN.height, b.position.z, 0.18);
      if (this.linkRest > 0) continue;
      for (const player of this.context.party.members) {
        const px = player.position.x - a.position.x;
        const pz = player.position.z - a.position.z;
        const t = THREE.MathUtils.clamp((px * dx + pz * dz) / (length * length), 0, 1);
        const offX = px - dx * t;
        const offZ = pz - dz * t;
        const off = Math.hypot(offX, offZ);
        if (off > CHAIN.reach + player.preset.radius * 0.5) continue;
        this.linkRest = CHAIN.rest;
        combat.hitPlayer({ damage: cage.linkDamage * owner.damageScale, knockback: 6, directionX: offX || 0.01, directionZ: offZ }, player);
      }
    }
  }

  /** Vệt hồn hoả: các ngọn lửa bập bùng, đứng trong đó thì mất máu theo nhịp. */
  private burn(dt: number, billboard: THREE.Quaternion): void {
    const { party, combat } = this.context;
    this.burnRest -= dt;
    let count = 0;
    for (let i = this.scorches.length - 1; i >= 0; i--) {
      const scorch = this.scorches[i];
      scorch.left -= dt;
      if (scorch.left <= 0) {
        this.scorches.splice(i, 1);
        continue;
      }
      const fade = Math.min(1, scorch.left / 0.6);
      for (let f = 0; f < BURN.flames; f++) {
        const t = (f + 0.5) / BURN.flames;
        const side = Math.sin(f * 2.4) * scorch.width * 0.35;
        const flicker = 0.7 + Math.sin(this.clock * 11 + f * 1.7) * 0.3;
        this.at.set(scorch.x + scorch.dirX * scorch.length * t - scorch.dirZ * side, 0.02, scorch.z + scorch.dirZ * scorch.length * t + scorch.dirX * side);
        this.size.set(fade, flicker * fade, 1);
        this.flames.setMatrixAt(count++, this.matrix.compose(this.at, billboard, this.size));
      }
      if (this.burnRest > 0) continue;
      for (const player of party.members) {
        const px = player.position.x - scorch.x;
        const pz = player.position.z - scorch.z;
        const along = px * scorch.dirX + pz * scorch.dirZ;
        const off = Math.abs(pz * scorch.dirX - px * scorch.dirZ);
        if (along < 0 || along > scorch.length || off > scorch.width / 2) continue;
        this.burnRest = BURN.tick;
        combat.hitPlayer({ damage: scorch.damage, knockback: 0, directionX: scorch.dirX, directionZ: scorch.dirZ, isLingering: true }, player);
      }
    }
    this.flames.count = count;
    this.flames.instanceMatrix.needsUpdate = true;
  }

  /** Nhịp nhả hồn của một lá: báo làn trong `fuse` giây, rồi bắn đúng hướng đã báo. */
  private volley(dt: number, flag: SoulFlag, owner: Enemy, special: FlagSpecial): void {
    const { party, bullets, vfx } = this.context;
    const player = party.nearest(flag.position.x, flag.position.z);
    if (!flag.isWarning && flag.wait <= special.fuse) {
      // Đang có đòn lớn, hoặc người chơi đang choáng không né được, thì chờ.
      if (this.context.isBlocked() || player.isStunned) return;
      flag.aim = Math.atan2(player.position.z - flag.position.z, player.position.x - flag.position.x);
      flag.lane ??= vfx.createTelegraph(WARNING_COLOR, true);
      flag.lane.setBoss(true);
      flag.lane.showLane(flag.position.x, flag.position.z, Math.cos(flag.aim), Math.sin(flag.aim), special.range, special.bulletRadius * 2);
      flag.isWarning = true;
    }
    flag.wait -= dt;
    if (!flag.isWarning) return;
    flag.lane?.setProgress(1 - flag.wait / special.fuse);
    if (flag.wait > 0) return;
    const bolt: BoltSpecial = { ...special, kind: 'bolt', art: 'soul', count: 1, spread: 0 };
    bullets.fire(flag.position.x, flag.position.z, flag.aim, bolt, special.damage * owner.damageScale, flag.radius, false, owner);
    flag.lane?.hide();
    flag.isWarning = false;
    flag.wait = special.interval;
  }

  private topple(flag: SoulFlag): void {
    const { vfx } = this.context;
    vfx.mistRing(flag.position.x, flag.position.z, 1.1, 14);
    vfx.sparkBurst(flag.position.x, 1.4, flag.position.z, 0, 12, SOUL_COLOR);
    this.remove(flag);
  }

  private remove(flag: SoulFlag): void {
    flag.shot = null;
    flag.hp = 0;
    flag.isWarning = false;
    flag.view.visible = false;
    flag.ring?.hide();
    flag.lane?.hide();
  }

  /** Lá cờ phất: mép dưới uốn nhiều hơn mép trên. Ba lá dùng chung một hình. */
  private wave(): void {
    const position = this.cloth.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const down = 0.5 - position.getY(i) / BANNER.height;
      position.setZ(i, Math.sin(this.clock * 5 + position.getX(i) * 4 + down * 3) * BANNER.wave * down);
    }
    position.needsUpdate = true;
  }
}

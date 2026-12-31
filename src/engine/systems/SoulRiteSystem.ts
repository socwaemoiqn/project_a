/**
 * @file Hai thứ đòn hồn để lại trên sân: cờ hồn (`soulFlags`, đánh vỡ được, phun hồn theo nhịp) và đám hồn nô đang bị hút về
 * (`soulDrain`, tới nơi thì con quái hồi máu). Đòn ở enemySpecials.ts gọi vào đây; số liệu ở enemies.json. Không nhắc tới boss nào.
 * Cờ là mục tiêu lẻ của `CombatSystem`, nên kỹ năng tự nhắm và đòn chém đều đánh được.
 */
import * as THREE from 'three';
import { SOUL_FLAGS, type EnemySpecial } from '../../data/enemies';
import type { CharacterController, IncomingHit } from '../character/CharacterController';
import type { Enemy } from '../entities/Enemy';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';
import type { EnemyBulletSystem } from './EnemyBulletSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { SpawnSystem } from './SpawnSystem';

type FlagSpecial = Extract<EnemySpecial, { kind: 'soulFlags' }>;
type DrainSpecial = Extract<EnemySpecial, { kind: 'soulDrain' }>;
type BoltSpecial = Extract<EnemySpecial, { kind: 'bolt' }>;

export interface SoulRiteContext {
  player: CharacterController;
  arena: ArenaBuilder;
  combat: CombatSystem;
  vfx: VFXManager;
  bullets: EnemyBulletSystem;
  spawner: SpawnSystem;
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
  }

  /** Sân đã đủ cờ: đòn cắm cờ bỏ lượt. */
  get isFull(): boolean {
    return this.flags.every((flag) => flag.shot !== null);
  }

  /** Cắm thêm cờ quanh người chơi. */
  plant(owner: Enemy, special: FlagSpecial): void {
    const { player, arena, vfx } = this.context;
    this.owner = owner;
    this.ownerLife = owner.life;
    let angle = Math.random() * Math.PI * 2;
    let planted = 0;
    for (const flag of this.flags) {
      if (planted >= special.count) break;
      if (flag.shot) continue;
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
    for (const flag of this.flags) this.remove(flag);
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.clock += dt;
    const { owner } = this;
    if (!owner) return;
    if (!owner.isAlive || owner.life !== this.ownerLife) {
      for (const flag of this.flags) if (flag.shot) this.topple(flag);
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
    if (isWaving) this.wave();
  }

  dispose(): void {
    this.cloth.dispose();
    this.pole.dispose();
    this.bar.dispose();
    this.clothMaterial.map?.dispose();
    this.clothMaterial.dispose();
    this.woodMaterial.dispose();
  }

  /** Nhịp nhả hồn của một lá: báo làn trong `fuse` giây, rồi bắn đúng hướng đã báo. */
  private volley(dt: number, flag: SoulFlag, owner: Enemy, special: FlagSpecial): void {
    const { player, bullets, vfx } = this.context;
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

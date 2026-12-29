/**
 * @file Chạy hai chiêu Q riêng theo skin: Hồn Phiên (phiên cắm gọi lôi hoả) và Huyền Băng Kiếm (quạt kiếm băng), cùng bản đủ ngũ hành của chúng.
 * `PlayerActions.slam` gọi `castBanner` hoặc `castSwords` với sát thương đã chốt. Số liệu ở skinSkills.ts, hình ở `SkinSkillArt`,
 * sát thương đi qua `CombatSystem` với nguồn `slam`. Đổi skin hoặc đặt lại ván thì mọi phiên và đợt kiếm bị dọn.
 */
import * as THREE from 'three';
import type { PresetId } from '../../data/characterConfig';
import type { DamageElement } from '../../data/elements';
import { FIVE_BLASTS, FIVE_ELEMENT_COLORS, FIVE_ELEMENTS, FIVE_SOUNDS } from '../../data/fiveElements';
import { FIVE_BANNERS, FIVE_SWORD, FROST_SWORD, SOUL_BANNER } from '../../data/skinSkills';
import type { CharacterController } from '../character/CharacterController';
import type { SfxName } from '../core/AudioSFX';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatTarget, SkillCombat } from './CombatSystem';
import type { EnvironmentSystem } from './EnvironmentSystem';
import { petalOffset } from './FiveSealArt';
import type { FrameContext, GameSystem } from './GameSystem';
import { SkinSkillArt, type BannerView, type SwordView } from './SkinSkillArt';

export interface SkinSkillContext {
  player: Pick<CharacterController, 'preset' | 'position'>;
  combat: SkillCombat;
  vfx: VFXManager;
  environment: EnvironmentSystem;
  /** Lôi dẫn điện qua nước trong chừng này bán kính. */
  conduct(x: number, z: number, radius: number): void;
  playSound(name: SfxName): void;
  shake(amount: number): void;
}

interface Banner {
  view: BannerView | null;
  x: number;
  z: number;
  /** Null là Hồn Phiên đánh theo nhịp, còn lại là phiên ngũ hành chờ nổ. */
  element: DamageElement | null;
  damage: number;
  /** Giây tới nhịp kế hoặc tới lúc nổ. */
  wait: number;
  /** Số nhịp đã đánh. */
  pulses: number;
}

interface Wave {
  isAlive: boolean;
  /** Giây còn lại trước khi đợt này bay ra. */
  delay: number;
  x: number;
  z: number;
  angle: number;
  halfArc: number;
  range: number;
  front: number;
  damage: number;
  element: DamageElement;
  color: number;
  readonly blades: SwordView[];
  readonly struck: Set<CombatTarget>;
}

const BANNER_SLOTS = 10;
const WAVE_SLOTS = 8;
/** Kiếm bay ngang tầm này. */
const BLADE_Y = 0.55;
/** Bước góc giữa hai lần sét, để sét rải đều quanh phiên mà không cần số ngẫu nhiên. */
const GOLDEN = 2.399963;
const SOUL_CLOTH = 0x2a1446;

const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export class SkinSkillSystem implements GameSystem {
  private readonly art = new SkinSkillArt();
  private readonly banners: Banner[] = Array.from({ length: BANNER_SLOTS }, () => ({ view: null, x: 0, z: 0, element: null, damage: 0, wait: 0, pulses: 0 }));
  private readonly waves: Wave[] = Array.from({ length: WAVE_SLOTS }, () => ({
    isAlive: false, delay: 0, x: 0, z: 0, angle: 0, halfArc: 0, range: 0, front: 0, damage: 0, element: 'water' as DamageElement, color: 0, blades: [], struck: new Set<CombatTarget>(),
  }));
  private readonly found: CombatTarget[] = [];
  private nextBanner = 0;
  private nextWave = 0;
  private nextBlade = 0;
  /** Skin lúc tung; đổi skin là dọn. */
  private preset: PresetId | null = null;

  constructor(private readonly context: SkinSkillContext) {}

  get object(): THREE.Group {
    return this.art.group;
  }

  /**
   * Cắm phiên tại (x, z).
   * @param damage tổng sát thương đã nhân chỉ số: chia cho các nhịp của Hồn Phiên, hoặc theo tỉ lệ cho từng phiên ngũ hành
   */
  castBanner(x: number, z: number, damage: number, isFive: boolean): void {
    this.preset = this.context.player.preset.id;
    const { vfx, playSound, shake } = this.context;
    for (const element of isFive ? FIVE_ELEMENTS : (['fire'] as const)) {
      vfx.sprites.request(FIVE_BLASTS[element].blast);
      vfx.sprites.request(FIVE_BLASTS[element].scar);
    }
    if (isFive) {
      FIVE_ELEMENTS.forEach((element, index) => {
        const at = petalOffset(index);
        const scale = FIVE_BANNERS.distance / Math.hypot(at.x, at.z);
        this.plant(x + at.x * scale, z + at.z * scale, element, damage, FIVE_BANNERS.delay + FIVE_BANNERS.gap * index, FIVE_BANNERS.radius);
      });
    } else {
      this.plant(x, z, null, damage / SOUL_BANNER.pulses, SOUL_BANNER.interval * 0.5, this.context.player.preset.weapon.slam.radius);
    }
    vfx.mistRing(x, z, 0.8, 10);
    playSound('soul');
    shake(0.3);
  }

  /**
   * Phóng các đợt kiếm băng từ chỗ đang đứng theo hướng (aimX, aimZ).
   * @param damage tổng sát thương đã nhân chỉ số, chia đều cho các đợt
   */
  castSwords(aimX: number, aimZ: number, damage: number, isFive: boolean): void {
    this.preset = this.context.player.preset.id;
    const shape = isFive ? FIVE_SWORD : FROST_SWORD;
    const count = isFive ? FIVE_ELEMENTS.length : FROST_SWORD.waves;
    const { position: { x, z } } = this.context.player;
    for (let index = 0; index < count; index++) {
      const wave = this.waves[this.nextWave];
      this.nextWave = (this.nextWave + 1) % WAVE_SLOTS;
      this.retire(wave);
      const element = isFive ? FIVE_ELEMENTS[index] : 'water';
      Object.assign(wave, {
        isAlive: true, delay: shape.gap * index, x, z, angle: Math.atan2(aimZ, aimX), halfArc: shape.halfArc, range: shape.range, front: 0.4,
        damage: damage / count, element, color: isFive ? FIVE_ELEMENT_COLORS[FIVE_ELEMENTS[index]] : FROST_SWORD.color,
      });
      wave.struck.clear();
      for (let i = 0; i < shape.swords; i++) {
        const blade = this.art.swords[this.nextBlade];
        this.nextBlade = (this.nextBlade + 1) % this.art.swords.length;
        blade.mesh.visible = false;
        blade.material.color.setHex(wave.color);
        wave.blades.push(blade);
      }
    }
    this.context.playSound('swordQi');
    this.context.shake(0.3);
  }

  update(dt: number, { canFight, billboard }: FrameContext): void {
    if (this.preset && this.preset !== this.context.player.preset.id) this.reset();
    if (!canFight) return;
    for (const banner of this.banners) if (banner.view) this.updateBanner(banner, dt, billboard);
    for (const wave of this.waves) if (wave.isAlive) this.updateWave(wave, dt);
  }

  reset(): void {
    for (const banner of this.banners) banner.view = null;
    for (const wave of this.waves) this.retire(wave);
    this.art.hide();
    this.preset = null;
  }

  dispose(): void {
    this.art.dispose();
  }

  private plant(x: number, z: number, element: DamageElement | null, damage: number, wait: number, radius: number): void {
    const banner = this.banners[this.nextBanner];
    this.nextBanner = (this.nextBanner + 1) % BANNER_SLOTS;
    const color = element ? FIVE_ELEMENT_COLORS[element as (typeof FIVE_ELEMENTS)[number]] : this.context.player.preset.weapon.slam.color;
    banner.view = this.art.raise(x, z, radius, color, element ? color : SOUL_CLOTH);
    Object.assign(banner, { x, z, element, damage, wait, pulses: 0 });
  }

  private updateBanner(banner: Banner, dt: number, billboard: THREE.Quaternion): void {
    if (!banner.view) return;
    this.art.sway(banner.view, dt);
    banner.wait -= dt;
    if (banner.wait > 0) return;
    if (banner.element) this.burst(banner, banner.element as (typeof FIVE_ELEMENTS)[number]);
    else this.strikeAround(banner, billboard);
  }

  private dismiss(banner: Banner): void {
    if (banner.view) banner.view.group.visible = false;
    banner.view = null;
  }

  /** Phiên ngũ hành nổ rồi biến mất. */
  private burst(banner: Banner, element: (typeof FIVE_ELEMENTS)[number]): void {
    const { vfx, combat, playSound, shake } = this.context;
    const { x, z, damage } = banner;
    const color = FIVE_ELEMENT_COLORS[element];
    const { radius, knockback } = FIVE_BANNERS;
    this.dismiss(banner);
    const art = FIVE_BLASTS[element];
    if (!vfx.elementBlast(art.blast, art.scar, x, z, radius)) {
      vfx.shockwave(x, z, radius, color);
      vfx.sparkBurst(x, 0.6, z, 0, 14, color);
    }
    vfx.flashLight(x, 1, z, color, 6);
    playSound(FIVE_SOUNDS[element]);
    shake(0.3);
    // Gây sát thương sau cùng, vì đòn này có thể hạ boss và kết thúc ván.
    combat.blast({ x, z, radius, damage, knockback, element }, color, 'slam', 'special');
  }

  /** Một nhịp của Hồn Phiên: lôi và hoả luân phiên, trúng mọi con quanh phiên. */
  private strikeAround(banner: Banner, billboard: THREE.Quaternion): void {
    const { vfx, combat, environment, conduct, playSound, shake, player } = this.context;
    const { x, z, damage } = banner;
    const { radius } = player.preset.weapon.slam;
    const index = banner.pulses++;
    const isLightning = index % 2 === 0;
    const element: DamageElement = isLightning ? 'lightning' : 'fire';
    const color = SOUL_BANNER[element === 'fire' ? 'fire' : 'lightning'];
    const atX = x + Math.cos(index * GOLDEN) * radius * 0.55;
    const atZ = z + Math.sin(index * GOLDEN) * radius * 0.55;
    banner.wait += SOUL_BANNER.interval;
    if (isLightning) {
      vfx.lightningStrike(atX, atZ, 1, billboard, color);
      playSound('thunder');
    } else {
      const art = FIVE_BLASTS.fire;
      if (!vfx.elementBlast(art.blast, art.scar, atX, atZ, 1.4)) vfx.sparkBurst(atX, 0.6, atZ, 0, 16, color);
      playSound('fireball');
    }
    vfx.shockwave(x, z, radius, color);
    vfx.flashLight(atX, 1.2, atZ, color, 5);
    shake(0.15);
    if (banner.pulses >= SOUL_BANNER.pulses) this.dismiss(banner);
    environment.impulse(x, z, radius, 1);
    if (isLightning) conduct(x, z, radius);
    this.found.length = 0;
    combat.findTargets(x, z, radius, this.found);
    for (const target of this.found) {
      // Cú trúng trước có thể đã hạ boss và đặt lại mọi thứ.
      if (!this.preset) break;
      const directionX = target.position.x - x;
      const directionZ = target.position.z - z;
      combat.hurt(target, { damage, knockback: SOUL_BANNER.knockback, directionX, directionZ, element }, color, 'slam', 'light');
    }
  }

  private retire(wave: Wave): void {
    wave.isAlive = false;
    for (const blade of wave.blades) blade.mesh.visible = false;
    wave.blades.length = 0;
  }

  private updateWave(wave: Wave, dt: number): void {
    wave.delay -= dt;
    if (wave.delay > 0) return;
    wave.front += FROST_SWORD.speed * dt;
    const { vfx, combat } = this.context;
    const { x, z, angle, halfArc, front, blades, color } = wave;
    const reach = Math.min(front, wave.range);
    for (let i = 0; i < blades.length; i++) {
      const at = angle + (blades.length > 1 ? (i / (blades.length - 1)) * 2 - 1 : 0) * halfArc;
      const { mesh, material } = blades[i];
      mesh.visible = true;
      mesh.position.set(x + Math.cos(at) * reach, BLADE_Y, z + Math.sin(at) * reach);
      mesh.rotation.y = -at;
      // Mờ dần ở đoạn cuối đường bay.
      material.opacity = Math.min(1, (wave.range - reach) / 1.5 + 0.2);
      if (i % 2 === 0) vfx.trail(mesh.position.x, BLADE_Y, mesh.position.z, color);
    }
    this.found.length = 0;
    combat.findTargets(x, z, reach, this.found);
    for (const target of this.found) {
      if (!wave.isAlive) return;
      if (wave.struck.has(target) || Math.abs(wrap(combat.angleTo(target, x, z) - angle)) > halfArc) continue;
      wave.struck.add(target);
      const { damage, element } = wave;
      const hit = { damage, knockback: FROST_SWORD.knockback, directionX: target.position.x - x, directionZ: target.position.z - z, element };
      combat.hurt(target, hit, color, 'slam', 'light');
    }
    if (wave.front >= wave.range) this.retire(wave);
  }
}

/**
 * @file Âm khí quanh con quái có `shroud` trong enemies.json: khói đen loang dưới chân, lửa hồn bốc sau lưng, đầu hồn bay quanh, trời tối đi.
 * Qua giai đoạn hai thì thêm đầu hồn và xích hồn. Lúc hút hồn hoặc tung tuyệt kỹ (`soulDrain`, `skyDevour`) đầu lâu khổng lồ hiện sau lưng.
 * Chỉ là hình, không gây sát thương; mọi thứ nằm sau lưng hoặc dưới chân để không che người và vùng cảnh báo. Đầu lâu vẽ bằng scripts/blender/soul_skull.py.
 */
import * as THREE from 'three';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import type { SkyMood } from '../sandbox/SkyMood';
import type { VFXManager } from '../sandbox/VFXManager';
import type { FrameContext, GameSystem } from './GameSystem';
import type { SoulChainArt } from './SoulChainArt';

export interface BossShroudContext {
  enemies: ObjectPool<Enemy>;
  chains: SoulChainArt;
  vfx: VFXManager;
  sky: Pick<SkyMood, 'setShade'>;
}

const SKULL = { url: 'assets/effects/shroud/soul_skull.png', columns: 4, rows: 2, fps: 7 } as const;
const MAX_SOULS = 6;
/** Đầu hồn nhỏ: cỡ, bán kính bay, độ cao, vòng mỗi giây. */
const ORBIT = { size: 1, radius: 1.7, height: 1.35, turns: 0.22, trail: 0.07 } as const;
const PLUMES = 12;
const GIANT = { size: 8.5, behind: 3, height: 3.2, opacity: 0.82 } as const;
/** Màu theo kiểu âm khí: khói đen, khói sáng, đầu hồn, vệt bay. */
const THEMES = {
  soul: { dark: 0x07010f, smoke: 0x4b1a86, glow: 0x6a24c8, shade: 0x0e0220, head: 0xffffff, trail: 0x8a3dff },
  stone: { dark: 0x010b0b, smoke: 0x0f6b63, glow: 0x1fb3a4, shade: 0x03201e, head: 0x5cffe6, trail: 0x35e0d0 },
} as const;
/** Đá vỡ bay quanh boss kiểu `stone`: số tảng, bán kính, vòng mỗi giây. */
const DEBRIS = { count: 7, radius: 2.7, turns: -0.09, url: 'assets/effects/devour/rock.png' } as const;
/** Âm khí và đầu lâu lớn hiện hẳn trong chừng này giây. */
const FADE = { shroud: 0.8, giant: 0.5 } as const;

function paintSmoke(tongue: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  // Vài đốm mềm chồng lên nhau; lưỡi lửa thì đốm nhỏ dần lên trên.
  for (let i = 0; i < (tongue ? 9 : 22); i++) {
    const t = i / (tongue ? 8 : 21);
    const angle = i * 2.4;
    const x = 64 + (tongue ? Math.sin(angle) * 10 * t : Math.cos(angle) * 40 * Math.sqrt(t));
    const y = tongue ? 104 - t * 86 : 64 + Math.sin(angle) * 40 * Math.sqrt(t);
    const radius = tongue ? 24 * (1 - t * 0.75) : 22;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(255,255,255,0.5)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  return new THREE.CanvasTexture(canvas);
}

export class BossShroud implements GameSystem {
  readonly group = new THREE.Group();

  private readonly plane = new THREE.PlaneGeometry(1, 1);
  private readonly smoke = paintSmoke(false);
  private readonly tongue = paintSmoke(true);
  private readonly mists: readonly THREE.Mesh[];
  private readonly plumes: readonly THREE.Mesh[];
  private readonly souls: THREE.Mesh[] = [];
  private readonly debris: THREE.Mesh[] = [];
  private giant: THREE.Mesh | null = null;
  private readonly textures: THREE.Texture[] = [];
  private readonly materials: THREE.MeshBasicMaterial[] = [];
  private clock = 0;
  private level = 0;
  private giantLevel = 0;
  private trail = 0;
  /** Trục của mặt phẳng hình đứng (quay về camera), để đặt khói và xích đúng sau lưng nó. */
  private readonly up = new THREE.Vector3();
  private readonly front = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();

  constructor(private readonly context: BossShroudContext) {
    this.mists = [0, 1].map((i) => {
      const mesh = this.add(this.smoke, i ? 0x4b1a86 : 0x07010f, false);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.04 + i * 0.01;
      return mesh;
    });
    this.plumes = Array.from({ length: PLUMES }, (_, i) => this.add(this.tongue, i % 2 === 0 ? 0x6a24c8 : 0x0e0220, i % 2 === 0));
    this.group.visible = false;
  }

  reset(): void {
    this.level = this.giantLevel = 0;
    this.group.visible = false;
    this.context.sky.setShade(0);
  }

  update(dt: number, { billboard }: FrameContext): void {
    const boss = this.context.enemies.active.find((enemy) => enemy.definition.shroud && enemy.isAlive && !enemy.isDropping);
    if (!boss) {
      if (this.level > 0) this.reset();
      return;
    }
    const { shroud } = boss.definition;
    if (!shroud) return;
    this.loadSkulls();
    this.clock += dt;
    this.level = Math.min(1, this.level + dt / FADE.shroud);
    this.group.visible = true;
    this.context.sky.setShade(shroud.gloom * this.level);
    const isRaging = boss.phaseIndex > 0;
    const { x, z } = boss.position;
    const theme = THEMES[shroud.style];
    const isStone = shroud.style === 'stone';
    const tint = (mesh: THREE.Mesh, color: number) => (mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
    this.mists.forEach((mist, i) => tint(mist, i ? theme.smoke : theme.dark));
    this.plumes.forEach((plume, i) => tint(plume, i % 2 === 0 ? theme.glow : theme.shade));
    for (const soul of this.souls) tint(soul, theme.head);
    const power = this.level * (isRaging ? 1 : 0.75);

    for (let i = 0; i < this.mists.length; i++) {
      const mist = this.mists[i];
      mist.position.set(x, mist.position.y, z);
      mist.rotation.z = this.clock * (i ? -0.5 : 0.3);
      const size = (i ? 4.2 : 5.8) * (isRaging ? 1.3 : 1) * (1 + Math.sin(this.clock * 2 + i) * 0.06);
      mist.scale.set(size, size, 1);
      (mist.material as THREE.MeshBasicMaterial).opacity = (i ? 0.5 : 0.85) * power;
    }

    this.up.set(0, 1, 0).applyQuaternion(billboard);
    this.front.set(0, 0, 1).applyQuaternion(billboard);
    for (let i = 0; i < this.plumes.length; i++) {
      const plume = this.plumes[i];
      const t = (this.clock * (0.45 + (i % 3) * 0.12) + i / PLUMES) % 1;
      const spread = (i / (PLUMES - 1) - 0.5) * (isRaging ? 3 : 2.2);
      this.behind(plume.position, x + spread + Math.sin(this.clock * 2 + i) * 0.15, z, 0.7 + t * (isRaging ? 3.4 : 2.4), 0.45 + (i % 3) * 0.1);
      plume.quaternion.copy(billboard);
      plume.scale.set(1.3 * (1 - t * 0.4), (isRaging ? 2.6 : 2) * (0.6 + t * 0.6), 1);
      (plume.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.8 * power;
    }

    const count = Math.min(MAX_SOULS, isRaging ? shroud.phaseSouls : shroud.souls);
    this.trail -= dt;
    const isTrailing = this.trail <= 0;
    if (isTrailing) this.trail = ORBIT.trail;
    for (let i = 0; i < this.souls.length; i++) {
      const soul = this.souls[i];
      soul.visible = i < count;
      if (!soul.visible) continue;
      const angle = this.clock * ORBIT.turns * Math.PI * 2 + (i / count) * Math.PI * 2;
      soul.position.set(x + Math.cos(angle) * ORBIT.radius, ORBIT.height + Math.sin(this.clock * 3 + i * 2) * 0.25, z + Math.sin(angle) * ORBIT.radius * 0.7);
      soul.quaternion.copy(billboard);
      soul.scale.setScalar(ORBIT.size * this.level);
      if (isTrailing) this.context.vfx.trail(soul.position.x, soul.position.y - 0.1, soul.position.z, theme.trail);
    }

    if (isStone) this.loadDebris();
    for (let i = 0; i < this.debris.length; i++) {
      const rock = this.debris[i];
      rock.visible = isStone && (isRaging || i < 4);
      if (!rock.visible) continue;
      const angle = this.clock * DEBRIS.turns * Math.PI * 2 + (i / (isRaging ? this.debris.length : 4)) * Math.PI * 2;
      rock.position.set(x + Math.cos(angle) * DEBRIS.radius, (0.7 + (i % 3) * 0.55 + Math.sin(this.clock * 2 + i) * 0.2) * this.level, z + Math.sin(angle) * DEBRIS.radius * 0.7);
      rock.quaternion.copy(billboard);
      rock.rotateZ(this.clock * (i % 2 ? 0.8 : -0.6) + i);
      rock.scale.setScalar((0.45 + (i % 3) * 0.18) * this.level);
    }

    if (isRaging && !isStone) {
      for (let i = 0; i < 4; i++) {
        const side = i < 2 ? -1 : 1;
        const sway = Math.sin(this.clock * 1.6 + i * 1.7) * 0.3;
        const { from, to } = this;
        this.behind(from, x, z, 1.7, 0.6);
        this.behind(to, x + side * (2.2 + (i % 2)) + sway, z, i % 2 ? 3.6 : 0.5, 0.8);
        this.context.chains.show(from.x, from.y, from.z, to.x, to.y, to.z, 0.45);
      }
    }

    const { special } = boss;
    const isCalling = boss.specialPhase !== 'NONE' && (special?.kind === 'soulDrain' || special?.kind === 'skyDevour');
    this.giantLevel = THREE.MathUtils.clamp(this.giantLevel + (isCalling ? dt : -dt) / FADE.giant, 0, 1);
    const { giant } = this;
    if (!giant) return;
    giant.visible = !isStone && this.giantLevel > 0;
    giant.position.set(x, GIANT.height + Math.sin(this.clock * 1.4) * 0.2, z - GIANT.behind);
    giant.quaternion.copy(billboard);
    giant.scale.setScalar(GIANT.size * (0.7 + 0.3 * this.giantLevel));
    (giant.material as THREE.MeshBasicMaterial).opacity = GIANT.opacity * this.giantLevel;
  }

  dispose(): void {
    this.plane.dispose();
    this.smoke.dispose();
    this.tongue.dispose();
    for (const texture of this.textures) texture.dispose();
    for (const material of this.materials) material.dispose();
  }

  private add(map: THREE.Texture, color: number, isGlow: boolean): THREE.Mesh {
    const material = new THREE.MeshBasicMaterial({
      map, color, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
      blending: isGlow ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.materials.push(material);
    const mesh = new THREE.Mesh(this.plane, material);
    this.group.add(mesh);
    return mesh;
  }

  /** Chỗ cao `height` trên mặt phẳng hình của con đứng ở (x, z), lùi ra sau `depth`. */
  private behind(out: THREE.Vector3, x: number, z: number, height: number, depth: number): void {
    out.copy(this.up).multiplyScalar(height).addScaledVector(this.front, -depth);
    out.x += x;
    out.z += z;
  }

  private loadDebris(): void {
    if (this.debris.length > 0) return;
    const texture = new THREE.TextureLoader().load(DEBRIS.url, undefined, undefined, () => console.warn(`Missing ${DEBRIS.url}`));
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(texture);
    for (let i = 0; i < DEBRIS.count; i++) this.debris.push(this.add(texture, 0xffffff, false));
  }

  /** Ảnh đầu lâu chỉ tải khi con quái đầu tiên cần tới. */
  private loadSkulls(): void {
    if (this.giant) return;
    const load = (): THREE.Texture => {
      const texture = new THREE.TextureLoader().load(SKULL.url, undefined, undefined, () => console.warn(`Missing ${SKULL.url}`));
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.repeat.set(1 / SKULL.columns, 1 / SKULL.rows);
      this.textures.push(texture);
      return texture;
    };
    const small = load();
    const large = load();
    const animate = (mesh: THREE.Mesh, texture: THREE.Texture) => {
      mesh.onBeforeRender = () => {
        const frame = Math.floor(this.clock * SKULL.fps) % (SKULL.columns * SKULL.rows);
        texture.offset.set((frame % SKULL.columns) / SKULL.columns, 1 - (Math.floor(frame / SKULL.columns) + 1) / SKULL.rows);
      };
    };
    for (let i = 0; i < MAX_SOULS; i++) {
      const soul = this.add(small, 0xffffff, false);
      animate(soul, small);
      this.souls.push(soul);
    }
    this.giant = this.add(large, 0xffffff, false);
    this.giant.visible = false;
    animate(this.giant, large);
  }
}

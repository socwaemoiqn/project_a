/**
 * @file Nút lớn của Vương Thể (cây Thể Tu): lướt để lại một phân thân ở chỗ vừa đứng, quái thường quanh đó đuổi theo nó, hết giờ thì nổ.
 * `SandboxEngine` gọi `dash` lúc người chơi bắt đầu lướt; quái đổi hướng nhờ `SpawnSystem.lure`. Số liệu ở `BODY_DECOY` trong src/data/bodyTree.ts.
 */
import * as THREE from 'three';
import { BODY_DECOY } from '../../data/bodyTree';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import { GlowBatch, paintHalo } from '../entities/GlowBatch';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface BodySystemContext {
  player: CharacterController;
  spawner: { readonly lure: { x: number; z: number; radius: number } };
  combat: CombatSystem;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
  playSound(name: 'impact'): void;
  shake(amount: number): void;
}

export class BodySystem implements GameSystem {
  readonly group = new THREE.Group();

  private time = 0;
  private rest = 0;
  private readonly at = new THREE.Vector3();
  private readonly point = new THREE.Vector3();
  private readonly figure = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: BODY_DECOY.color, transparent: true, opacity: 0.75, depthWrite: false, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false }),
  );
  private readonly glow = new GlowBatch('bodyDecoy', paintHalo(), 1);

  constructor(private readonly context: BodySystemContext) {
    this.group.name = 'body';
    this.figure.matrixAutoUpdate = false;
    this.figure.frustumCulled = false;
    this.figure.visible = false;
    this.glow.clear();
    this.group.add(this.figure, this.glow.mesh);
  }

  /** Người chơi vừa bắt đầu lướt. */
  dash(): void {
    const { player, spawner } = this.context;
    if (!player.body.isDecoy || this.rest > 0) return;
    this.rest = BODY_DECOY.cooldown;
    this.time = BODY_DECOY.life;
    this.at.copy(player.position);
    spawner.lure.x = this.at.x;
    spawner.lure.z = this.at.z;
    spawner.lure.radius = BODY_DECOY.lureRadius;
    this.freeze();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.rest = Math.max(0, this.rest - dt);
    if (this.time <= 0) return;
    this.time -= dt;
    if (this.time <= 0) {
      this.burst();
      return;
    }
    // Càng gần nổ càng sáng.
    const heat = 1 - this.time / BODY_DECOY.life;
    this.glow.begin();
    this.glow.add(this.point.copy(this.at).setY(0.8), billboard, 1.6 + heat * 0.8, BODY_DECOY.color, 0.25 + heat * 0.35, -0.1);
    this.glow.end();
  }

  reset(): void {
    this.time = this.rest = 0;
    this.clear();
  }

  dispose(): void {
    this.figure.geometry.dispose();
    this.figure.material.map?.dispose();
    this.figure.material.dispose();
    this.group.removeFromParent();
  }

  /** Chụp lại dáng người chơi lúc này. Búp bê giấy thì chỉ có quầng sáng. */
  private freeze(): void {
    const source = this.context.player.rig.sheetMesh;
    this.figure.visible = source !== null;
    if (!source) return;
    this.figure.geometry.dispose();
    this.figure.material.map?.dispose();
    this.figure.geometry = source.geometry.clone();
    this.figure.material.map = source.material.map?.clone() ?? null;
    this.figure.material.needsUpdate = true;
    source.updateWorldMatrix(true, false);
    this.figure.matrix.copy(source.matrixWorld);
    this.figure.matrixWorldNeedsUpdate = true;
  }

  private burst(): void {
    const { player, combat, vfx, stats, playSound, shake } = this.context;
    const { x, z } = this.at;
    const { blastRadius: radius, damage, knockback, color } = BODY_DECOY;
    this.clear();
    vfx.shockwave(x, z, radius, color);
    vfx.sparkBurst(x, 0.8, z + 0.2, 0, 22, color);
    playSound('impact');
    shake(0.15);
    combat.blast({ x, z, radius, damage: player.preset.weapon.damage * damage * stats.damage, knockback }, color, 'phan_than', 'special');
  }

  private clear(): void {
    this.context.spawner.lure.radius = 0;
    this.figure.visible = false;
    this.glow.clear();
  }
}

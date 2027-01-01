/**
 * @file Hai nút lớn của cây Thể Tu, đều gắn vào cú lướt. Vương Thể: để lại một phân thân ở chỗ vừa đứng, quái thường quanh đó đuổi theo nó, hết giờ thì nổ.
 * Thần Thể (lướt chấn sóng): dội một vòng sóng quanh chỗ lướt đi, đẩy lùi quái thường và cho chạy nhanh hơn một lúc, có vệt ngọc dưới chân. Hai thứ hồi riêng và chạy cùng nhau.
 * `SandboxEngine` gọi `dash` lúc người chơi bắt đầu lướt; quái đổi hướng nhờ `SpawnSystem.lure`. Số liệu ở `BODY_DECOY`, `BODY_WAVE` trong src/data/bodyTree.ts.
 */
import * as THREE from 'three';
import { BODY_DECOY, BODY_WAVE } from '../../data/bodyTree';
import type { ActiveModifier, StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import type { Enemy } from '../entities/Enemy';
import { GlowBatch, paintHalo } from '../entities/GlowBatch';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

const HASTE: readonly ActiveModifier[] = [{ stat: 'moveSpeed', add: BODY_WAVE.haste, from: 'body' }];
const NO_HASTE: readonly ActiveModifier[] = [];
/** Vệt dưới chân lúc đang nhanh: số đốm và số giây giữa hai đốm. */
const TRAIL = { dots: 10, every: 0.045 };

export interface BodySystemContext {
  player: CharacterController;
  spawner: { readonly lure: { x: number; z: number; radius: number } };
  enemies: { readonly active: readonly Enemy[] };
  combat: CombatSystem;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
  /** Nơi ghi phần tốc độ chạy tạm thời của lướt chấn sóng. */
  sheet: { set(source: string, modifiers: readonly ActiveModifier[]): void };
  playSound(name: 'impact'): void;
  shake(amount: number): void;
}

export class BodySystem implements GameSystem {
  readonly group = new THREE.Group();

  private time = 0;
  private rest = 0;
  private waveTime = 0;
  private waveRest = 0;
  private readonly wave = createWave();
  private hasteTime = 0;
  private trailWait = 0;
  private trailHead = 0;
  private readonly trail = Array.from({ length: TRAIL.dots }, () => new THREE.Vector3());
  private readonly trailGlow = new GlowBatch('bodyHaste', paintHalo(), TRAIL.dots);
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
    this.trailGlow.clear();
    this.group.add(this.figure, this.glow.mesh, this.wave, this.trailGlow.mesh);
  }

  /** Người chơi vừa bắt đầu lướt. */
  dash(): void {
    const { player, spawner } = this.context;
    if (player.body.isWave && this.waveRest <= 0) this.pulse();
    if (!player.body.isDecoy || this.rest > 0) return;
    this.rest = BODY_DECOY.cooldown - player.body.decoyCooldown;
    this.time = BODY_DECOY.life;
    this.at.copy(player.position);
    spawner.lure.x = this.at.x;
    spawner.lure.z = this.at.z;
    spawner.lure.radius = BODY_DECOY.lureRadius;
    this.freeze();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.hurry(dt, billboard);
    this.rest = Math.max(0, this.rest - dt);
    this.waveRest = Math.max(0, this.waveRest - dt);
    this.spread(dt);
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
    this.time = this.rest = this.waveTime = this.waveRest = 0;
    this.wave.visible = false;
    this.calm();
    this.clear();
  }

  dispose(): void {
    this.figure.geometry.dispose();
    this.figure.material.map?.dispose();
    this.figure.material.dispose();
    this.wave.geometry.dispose();
    this.wave.material.dispose();
    this.group.removeFromParent();
  }

  /** Lướt chấn sóng: gây sát thương một lần trong vòng, rồi đẩy riêng quái thường (không tinh anh, không boss). */
  private pulse(): void {
    const { player, enemies, combat, vfx, stats, playSound } = this.context;
    const { x, z } = player.position;
    const { cooldown, radius, damage, push, time, color } = BODY_WAVE;
    this.waveRest = cooldown;
    this.waveTime = time;
    this.wave.position.set(x, 0.03, z);
    this.wave.scale.setScalar(radius);
    this.wave.visible = true;
    this.wave.material.uniforms.uProgress.value = 0;
    vfx.sparkBurst(x, 0.5, z + 0.2, 0, 12, color);
    this.haste();
    combat.blast({ x, z, radius, damage: player.preset.weapon.damage * damage * stats.damage, knockback: 0 }, color, 'chan_song', 'auto');
    let isHit = false;
    for (const enemy of enemies.active) {
      if (enemy.definition.rank !== 'minion' || enemy.championId || !enemy.isAlive) continue;
      if (Math.hypot(enemy.position.x - x, enemy.position.z - z) > radius + enemy.radius) continue;
      enemy.repel(x, z, push);
      isHit = true;
    }
    if (isHit) playSound('impact');
  }

  private haste(): void {
    const { player, sheet } = this.context;
    this.hasteTime = BODY_WAVE.hasteTime;
    this.trailWait = 0;
    for (const dot of this.trail) dot.copy(player.position).setY(0.12);
    sheet.set('bodyWave', HASTE);
    player.refreshModifiers();
  }

  /** Đếm giờ chạy nhanh và vẽ vệt dưới chân: đốm càng cũ càng nhỏ và mờ. */
  private hurry(dt: number, billboard: THREE.Quaternion): void {
    if (this.hasteTime <= 0) return;
    this.hasteTime -= dt;
    if (this.hasteTime <= 0) {
      this.calm();
      return;
    }
    this.trailWait -= dt;
    if (this.trailWait <= 0) {
      this.trailWait = TRAIL.every;
      this.trailHead = (this.trailHead + 1) % TRAIL.dots;
      this.trail[this.trailHead].copy(this.context.player.position).setY(0.12);
    }
    this.trailGlow.begin();
    for (let age = 0; age < TRAIL.dots; age++) {
      const fade = 1 - age / TRAIL.dots;
      const dot = this.trail[(this.trailHead - age + TRAIL.dots) % TRAIL.dots];
      this.trailGlow.add(dot, billboard, 0.35 + fade * 0.55, BODY_WAVE.color, fade * 0.55, -0.1);
    }
    this.trailGlow.end();
  }

  private calm(): void {
    this.hasteTime = 0;
    this.trailGlow.clear();
    this.context.sheet.set('bodyWave', NO_HASTE);
    this.context.player.refreshModifiers();
  }

  private spread(dt: number): void {
    if (this.waveTime <= 0) return;
    this.waveTime = Math.max(0, this.waveTime - dt);
    this.wave.visible = this.waveTime > 0;
    this.wave.material.uniforms.uProgress.value = 1 - this.waveTime / BODY_WAVE.time;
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
    const { knockback, color } = BODY_DECOY;
    const radius = BODY_DECOY.blastRadius * (1 + player.body.decoyRadius);
    const damage = BODY_DECOY.damage * (1 + player.body.decoyDamage);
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

/** Vòng sóng sát sàn: viền sáng, đuôi mờ và các tia ngọc toả ra. `renderOrder` âm để vùng cảnh báo luôn vẽ đè lên nó. */
function createWave(): THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial> {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(BODY_WAVE.color) }, uProgress: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vFloor;
      void main() {
        vFloor = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uProgress;
      varying vec2 vFloor;
      void main() {
        float r = length(vFloor);
        float angle = atan(vFloor.y, vFloor.x);
        float edge = 1.0 - pow(1.0 - uProgress, 3.0);
        float fade = 1.0 - uProgress * uProgress;
        float rim = smoothstep(0.05, 0.0, abs(r - edge));
        float inner = smoothstep(0.03, 0.0, abs(r - edge * 0.72)) * 0.55;
        float wake = smoothstep(edge - 0.35, edge, r) * step(r, edge) * 0.45;
        float ray = pow(abs(sin(angle * 9.0 + uProgress * 2.0)), 14.0) * smoothstep(edge - 0.5, edge, r) * step(r, edge) * 0.6;
        float a = (rim + inner + wake + ray) * fade;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), rim * 0.6), min(a, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1.05, 64).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = -1;
  mesh.visible = false;
  return mesh;
}

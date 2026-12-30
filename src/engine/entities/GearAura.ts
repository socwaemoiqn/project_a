/**
 * @file Hào quang kích hoạt bộ quanh người chơi: đủ 2 món là một vòng mờ dưới chân, đủ 4 món vòng rực hơn kèm linh khí bay, màu theo bộ.
 * Giữ thấp và nhỏ để không che vùng cảnh báo của boss. `ModularCharacterRig.setGearAura` điều khiển; vòng vẽ bằng `FootRing`.
 */
import * as THREE from 'three';
import { GEAR_AURA_RINGS } from '../../data/footRings';
import { GEAR_SETS, type SetTiers } from '../../data/gear';
import { FootRing } from './FootRing';

const MOTES = 12;
/** Linh khí bay lên tới độ cao này rồi tắt, thấp hơn ngang lưng. */
const MOTE_HEIGHT = 0.9;

interface SetAura {
  ring: FootRing;
  motes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  tier: number;
}

export class GearAura {
  readonly group = new THREE.Group();

  private clock = 0;
  /** Bong bóng khiên của Thương Hải, rất mờ để không che vùng cảnh báo. */
  private readonly ward = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 24, 16),
    new THREE.MeshBasicMaterial({ color: GEAR_AURA_RINGS.ocean.bright.color, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
  );

  setWard(isOn: boolean): void {
    if (isOn && !this.ward.parent) {
      this.ward.position.y = 0.75;
      this.group.add(this.ward);
    }
    this.ward.visible = isOn;
  }
  private readonly auras: SetAura[] = GEAR_SETS.map((set, index) => {
    const spec = GEAR_AURA_RINGS[set];
    const ring = new FootRing(spec.faint);
    // Hai bộ cùng bật thì vòng thứ hai rộng hơn một chút.
    ring.mesh.position.y -= 0.004 * (index + 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
    const motes = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ color: spec.bright.color, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
    );
    motes.frustumCulled = false;
    ring.hide();
    motes.visible = false;
    this.group.add(ring.mesh, motes);
    return { ring, motes, tier: 0 };
  });

  set(tiers: SetTiers): void {
    GEAR_SETS.forEach((set, index) => {
      const aura = this.auras[index];
      aura.tier = tiers[set];
      const spec = GEAR_AURA_RINGS[set];
      if (aura.tier > 0) aura.ring.setSpec(aura.tier >= 4 ? spec.bright : spec.faint);
      aura.motes.visible = aura.tier >= 4;
    });
  }

  update(dt: number): void {
    this.clock += dt;
    for (let index = 0; index < this.auras.length; index++) {
      const { ring, motes, tier } = this.auras[index];
      ring.update(dt, tier > 0);
      if (tier < 4) continue;
      const position = motes.geometry.getAttribute('position');
      for (let i = 0; i < MOTES; i++) {
        const rise = (this.clock * 0.45 + i / MOTES) % 1;
        const angle = (i / MOTES) * Math.PI * 2 + this.clock * 0.8 + index * 0.4;
        const reach = 0.7 * (1 - rise * 0.35);
        position.setXYZ(i, Math.cos(angle) * reach, 0.05 + rise * MOTE_HEIGHT, Math.sin(angle) * reach * 0.8);
      }
      position.needsUpdate = true;
    }
  }

  dispose(): void {
    for (const { ring, motes } of this.auras) {
      ring.dispose();
      motes.geometry.dispose();
      motes.material.dispose();
    }
    this.ward.geometry.dispose();
    this.ward.material.dispose();
    this.group.removeFromParent();
  }
}

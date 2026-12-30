/**
 * @file Hào quang khi đầy Vương Thể: quầng vàng mờ sau lưng và vài đốm kim quang bay lên. Không có vòng dưới chân để khỏi đè lên hào quang bộ trang bị,
 * và giữ mờ, thấp để không che vùng cảnh báo. `ModularCharacterRig.setBodyAura` điều khiển; tắt được trong Cài đặt.
 */
import * as THREE from 'three';
import { BODY_DECOY } from '../../data/bodyTree';

const MOTES = 10;
const MOTE_HEIGHT = 1.5;

export class BodyAura {
  readonly group = new THREE.Group();

  private clock = 0;
  private readonly motes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
    this.motes = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ color: BODY_DECOY.color, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
    );
    this.motes.frustumCulled = false;
    this.group.add(this.motes);
    this.group.visible = false;
  }

  set(isOn: boolean): void {
    this.group.visible = isOn;
  }

  update(dt: number): void {
    if (!this.group.visible) return;
    this.clock += dt;
    const position = this.motes.geometry.getAttribute('position');
    for (let i = 0; i < MOTES; i++) {
      const rise = (this.clock * 0.35 + i / MOTES) % 1;
      const angle = i * 2.4 + this.clock * 0.6;
      position.setXYZ(i, Math.cos(angle) * 0.5, 0.15 + rise * MOTE_HEIGHT, Math.sin(angle) * 0.25 - 0.05);
    }
    position.needsUpdate = true;
  }

  dispose(): void {
    this.motes.geometry.dispose();
    this.motes.material.dispose();
    this.group.removeFromParent();
  }
}

/**
 * @file Hào quang của cây Thể Tu. Vương Thể: vài đốm kim quang bay quanh người. Thần Thể: cột khí lam bốc sau lưng, đốm dày hơn và tia điện ngắn.
 * Không có vòng dưới chân để khỏi đè lên hào quang bộ trang bị, và giữ thấp để không che vùng cảnh báo.
 * `ModularCharacterRig.setBodyAura` điều khiển (`back` nằm trong tấm nghiêng theo camera, sau hình nhân vật); tắt được trong Cài đặt.
 */
import * as THREE from 'three';
import { BODY_DECOY, BODY_WAVE } from '../../data/bodyTree';
import { paintHalo } from './GlowBatch';

export type BodyAuraTier = 'vuong' | 'than';

const MOTES = 16;
const VUONG_MOTES = 10;
const MOTE_HEIGHT = 1.5;
const ARCS = 4;
const ARC_POINTS = 5;
/** Giây giữa hai lần tia điện đổi dáng. */
const ARC_EVERY = 0.09;
/** Đường thẳng của WebGL chỉ dày 1 điểm ảnh, nên mỗi tia vẽ lệch nhau chừng này vài lần cho rõ. */
const ARC_STRANDS = [-0.014, 0, 0.014];

export class BodyAura {
  readonly group = new THREE.Group();
  readonly back: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  private clock = 0;
  private arcWait = 0;
  private tier: BodyAuraTier | null = null;
  private readonly motes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly arcs: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
    this.motes = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ color: BODY_DECOY.color, map: new THREE.CanvasTexture(paintHalo()), size: 12, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
    );
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARCS * (ARC_POINTS - 1) * ARC_STRANDS.length * 6), 3));
    this.arcs = new THREE.LineSegments(
      lines,
      new THREE.LineBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
    );
    this.back = createPillar();
    this.motes.frustumCulled = this.arcs.frustumCulled = false;
    this.group.add(this.motes, this.arcs);
    this.set(null);
  }

  set(tier: BodyAuraTier | null): void {
    this.tier = tier;
    const isThan = tier === 'than';
    this.group.visible = tier !== null;
    this.back.visible = this.arcs.visible = isThan;
    this.motes.material.color.setHex(isThan ? BODY_WAVE.color : BODY_DECOY.color);
    this.motes.material.size = isThan ? 14 : 12;
    this.motes.geometry.setDrawRange(0, isThan ? MOTES : VUONG_MOTES);
  }

  update(dt: number): void {
    if (!this.tier) return;
    this.clock += dt;
    const isThan = this.tier === 'than';
    const count = isThan ? MOTES : VUONG_MOTES;
    const position = this.motes.geometry.getAttribute('position');
    for (let i = 0; i < count; i++) {
      const rise = (this.clock * (isThan ? 0.6 : 0.35) + i / count) % 1;
      const angle = i * 2.4 + this.clock * 0.6;
      position.setXYZ(i, Math.cos(angle) * (isThan ? 0.75 : 0.5), 0.15 + rise * MOTE_HEIGHT, Math.sin(angle) * 0.25 - 0.05);
    }
    position.needsUpdate = true;
    if (!isThan) return;
    this.back.material.uniforms.uTime.value = this.clock;
    this.arcWait -= dt;
    if (this.arcWait > 0) return;
    this.arcWait = ARC_EVERY;
    this.strike();
  }

  dispose(): void {
    this.motes.material.map?.dispose();
    for (const part of [this.motes, this.arcs, this.back]) {
      part.geometry.dispose();
      part.material.dispose();
    }
    this.back.removeFromParent();
    this.group.removeFromParent();
  }

  /** Vẽ lại các tia điện: mỗi tia là một đường gãy ngắn cạnh người. Mỗi lần chỉ vài tia hiện. */
  private strike(): void {
    const position = this.arcs.geometry.getAttribute('position');
    let at = 0;
    for (let arc = 0; arc < ARCS; arc++) {
      const isShown = Math.random() < 0.55;
      const side = arc % 2 ? 1 : -1;
      let x = side * (0.35 + Math.random() * 0.35);
      let y = 0.2 + Math.random() * 1.4;
      const z = (Math.random() - 0.5) * 0.4;
      for (let i = 1; i < ARC_POINTS; i++) {
        const nextX = x + (Math.random() - 0.5) * 0.28;
        const nextY = y + 0.06 + Math.random() * 0.1;
        for (const shift of ARC_STRANDS) {
          position.setXYZ(at++, x + shift, isShown ? y : -9, z);
          position.setXYZ(at++, nextX + shift, isShown ? nextY : -9, z);
        }
        x = nextX;
        y = nextY;
      }
    }
    position.needsUpdate = true;
  }
}

/** Cột khí lam sau lưng: các dải sáng cuộn lên, đậm ở chân và tan dần trên đỉnh đầu. */
function createPillar(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(BODY_WAVE.color) }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float x = vUv.x - 0.5;
        float wave = sin(vUv.y * 11.0 - uTime * 7.0 + x * 9.0) * 0.035 + sin(vUv.y * 23.0 - uTime * 11.0) * 0.015;
        float width = mix(0.5, 0.24, vUv.y);
        float body = smoothstep(width, 0.0, abs(x + wave));
        float streak = pow(abs(sin((x + wave) * 34.0 + sin(vUv.y * 6.0 - uTime * 4.0))), 6.0);
        float fade = smoothstep(1.0, 0.45, vUv.y) * smoothstep(0.0, 0.22, vUv.y);
        float a = body * (0.75 + streak * 0.8) * fade * (0.85 + 0.15 * sin(uTime * 5.0));
        gl_FragColor = vec4(mix(uColor, vec3(1.0), streak * body * 0.45), min(a, 0.9));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9).translate(0, 1.3, 0), material);
  mesh.position.z = -0.06;
  return mesh;
}

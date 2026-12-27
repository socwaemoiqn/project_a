/**
 * @file Dấu chỉ chỗ sẽ trúng của chiêu ngắm vào một điểm: vòng nét đứt xoay chậm, bốn mũi nhọn chụm dần vào tâm lúc vận.
 * `PointBehavior` dùng thay cho `Telegraph`. Không tô nền và không có màu đỏ, để không bao giờ lẫn với vùng cảnh báo của quái.
 */
import * as THREE from 'three';
import type { AimZone } from './SpellBehavior';

/** Tấm vẽ rộng hơn vòng chừng này lần, chừa chỗ cho bốn mũi nhọn ở ngoài. */
const MARGIN = 1.3;
const MARKER_Y = 0.065;

export class SpotMarker implements AimZone {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(color: number) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), markerMaterial(color));
    this.mesh.position.y = MARKER_Y;
    this.mesh.visible = false;
  }

  show(x: number, z: number, radius: number): void {
    this.mesh.position.set(x, MARKER_Y, z);
    this.mesh.scale.set(radius * MARGIN, 1, radius * MARGIN);
    this.mesh.material.uniforms.uRadius.value = radius;
    this.mesh.visible = true;
  }

  setProgress(progress: number): void {
    this.mesh.material.uniforms.uProgress.value = Math.min(1, progress);
  }

  hide(): void {
    this.mesh.visible = false;
  }
}

function markerMaterial(color: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uRadius: { value: 1 }, uProgress: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = position.xz * ${MARGIN.toFixed(2)};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uRadius, uProgress;
      varying vec2 p;
      void main() {
        // Mọi bề dày tính theo đơn vị world, nên vòng lớn hay nhỏ thì nét vẫn dày như nhau.
        float away = length(p) * uRadius;
        float angle = atan(p.y, p.x);
        float dash = smoothstep(0.42, 0.36, abs(fract((angle / 6.28318 + uProgress * 0.09) * 16.0) - 0.5));
        float ring = smoothstep(0.075, 0.04, abs(away - uRadius + 0.06)) * dash;
        // Vòng trong liền nét, mờ, thu dần vào tâm khi sắp tung.
        float inner = smoothstep(0.05, 0.02, abs(away - uRadius * mix(0.8, 0.22, uProgress))) * 0.55;
        // Bốn mũi nhọn ở bốn hướng, chụm từ ngoài vào sát vòng.
        vec2 q = abs(p) * uRadius;
        q = q.x > q.y ? q : q.yx;
        float tip = q.x - uRadius * mix(1.12, 0.93, uProgress);
        float arrow = step(0.0, tip) * step(tip, 0.34) * smoothstep(0.03, 0.0, q.y - tip * 0.55);
        float dot = smoothstep(0.1, 0.05, away);
        float a = max(max(ring, inner), max(arrow, dot));
        // Viền tối mỏng quanh nét, để thấy được cả trên cỏ sáng lẫn sàn đá.
        float shade = smoothstep(0.17, 0.05, abs(away - uRadius + 0.06)) * 0.35;
        gl_FragColor = vec4(mix(vec3(0.0), mix(uColor, vec3(1.0), 0.25), step(0.02, a)), max(a * 0.9, shade));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

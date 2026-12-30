/**
 * @file Màn sương của dị tượng Sương mù: một tấm phủ cả khung hình, chỉ chừa rõ một vòng trên sàn quanh nhân vật. Số liệu ở `MIST` trong anomalies.ts.
 * Vẽ sau mọi hình đặc và dấu trên sàn nhưng trước các hình trong suốt còn lại (`MIST_ORDER`), nên cảnh báo đòn và hiệu ứng luôn nổi trên sương.
 * Thứ đặc mà phải thấy trong sương (đạn) thì đưa qua `lift`; thứ trong suốt mà phải chìm (thanh máu, biểu tượng hiệu ứng, lớp phủ của sân) thì `sink` kéo xuống dưới sương lúc bật.
 * `SandboxEngine` bật tắt theo dị tượng và cất đi trong cảnh boss xuất hiện.
 */
import * as THREE from 'three';
import { MIST } from '../../data/anomalies';

/** Thứ tự vẽ của sương: sau dấu trên sàn (-1), trước các hình trong suốt mặc định (0). */
export const MIST_ORDER = -0.5;

export class AnomalyMist {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private time = 0;
  /** Các hình đang bị kéo xuống dưới sương, để trả lại khi tắt. */
  private readonly sunk: THREE.Object3D[] = [];

  /** @param center chỗ đứng của nhân vật, đọc lại mỗi lần vẽ */
  constructor(center: THREE.Vector3) {
    const inverse = new THREE.Matrix4();
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uInverse: { value: inverse },
        uCenter: { value: center },
        uColor: { value: new THREE.Color(MIST.color) },
        uRange: { value: new THREE.Vector2(MIST.clear, MIST.full) },
        uOpacity: { value: MIST.opacity },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vScreen;
        void main() {
          vScreen = position.xy;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform mat4 uInverse;
        uniform vec3 uCenter;
        uniform vec3 uColor;
        uniform vec2 uRange;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vScreen;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          // Điểm trên mặt phẳng ngang thân người mà pixel này nhìn vào.
          vec4 near = uInverse * vec4(vScreen, -1.0, 1.0);
          vec4 far = uInverse * vec4(vScreen, 1.0, 1.0);
          vec3 from = near.xyz / near.w;
          vec3 ray = far.xyz / far.w - from;
          float t = ray.y < -0.0001 ? (0.6 - from.y) / ray.y : 1.0;
          vec2 floorPoint = from.xz + ray.xz * t;
          vec2 flow = vec2(uTime, uTime * 0.4);
          float cloud = noise(floorPoint * 0.28 + flow) * 0.65 + noise(floorPoint * 0.75 - flow * 1.4) * 0.35;
          float away = length(floorPoint - uCenter.xz) + (cloud - 0.5) * 2.6;
          float thick = smoothstep(uRange.x, uRange.y, away);
          gl_FragColor = vec4(uColor * (0.82 + cloud * 0.36), thick * uOpacity);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.mesh.name = 'anomalyMist';
    this.mesh.renderOrder = MIST_ORDER;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.onBeforeRender = (_renderer, _scene, camera) => {
      inverse.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    };
  }

  /** Cho các hình đặc này được vẽ sau sương, để vẫn thấy rõ. */
  static lift(...objects: readonly THREE.Object3D[]): void {
    for (const root of objects) {
      root.traverse((object) => {
        const { material } = object as THREE.Mesh;
        for (const each of Array.isArray(material) ? material : [material]) if (each) each.transparent = true;
      });
    }
  }

  /**
   * Bật hoặc tắt sương.
   * @param roots những nhóm có hình trong suốt phải chìm trong sương; chỉ đụng tới hình chưa tự đặt `renderOrder`
   */
  setOn(isOn: boolean, roots: readonly THREE.Object3D[]): void {
    for (const object of this.sunk) object.renderOrder = 0;
    this.sunk.length = 0;
    if (!isOn) return;
    for (const root of roots) {
      root.traverse((object) => {
        const { material } = object as THREE.Mesh;
        const isSeeThrough = Array.isArray(material) ? material.some((each) => each.transparent) : material?.transparent;
        if (!isSeeThrough || object.renderOrder !== 0) return;
        object.renderOrder = MIST_ORDER - 0.1;
        this.sunk.push(object);
      });
    }
  }

  update(dt: number): void {
    if (!this.mesh.visible) return;
    this.time += dt * MIST.drift;
    this.mesh.material.uniforms.uTime.value = this.time;
  }
}

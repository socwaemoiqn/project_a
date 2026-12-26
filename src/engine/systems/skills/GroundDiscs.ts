/**
 * @file Vẽ nhiều hình tròn phát sáng nằm trên sàn bằng một `InstancedMesh`, hình do đoạn GLSL của bên dùng quyết định.
 * Dùng cho vùng cháy (`MeteorBehavior`) và ấn cấm chế (`SealBehavior`). Nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';

const GROUND_Y = 0.05;

/** Mỗi frame gọi `begin`, `add` cho từng hình rồi `end`. */
export class GroundDiscs {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly states: THREE.InstancedBufferAttribute;
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly color = new THREE.Color();

  /**
   * @param body đoạn GLSL gán `a` và `color`. Đọc được `p` (-1..1), `r`, `angle`, `uTime`, `vColor`, và hai số `state` của từng hình
   * @param isGlowing cộng màu lên nền, tắt thì phủ màu bình thường
   * @param height cao bao nhiêu trên mặt sàn. Thứ không được che vùng cảnh báo thì đặt thấp hơn 0.02
   */
  constructor(name: string, private readonly capacity: number, body: string, isGlowing: boolean, private readonly height: number = GROUND_Y) {
    const geometry = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.states = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aState', this.states);
    this.mesh = new THREE.InstancedMesh(geometry, discMaterial(body, isGlowing), capacity);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, this.color);
    this.mesh.count = 0;
  }

  begin(dt: number): void {
    this.count = 0;
    this.mesh.material.uniforms.uTime.value += dt;
  }

  add(x: number, z: number, radius: number, color: number, stateX: number, stateY: number): void {
    if (this.count >= this.capacity) return;
    // Mỗi hình cao hơn hình trước một chút, để hai hình chồng nhau không tranh độ sâu.
    this.matrix.makeScale(radius, 1, radius).setPosition(x, this.height + this.count * 0.0005, z);
    this.mesh.setMatrixAt(this.count, this.matrix);
    this.mesh.setColorAt(this.count, this.color.setHex(color));
    this.states.setXY(this.count++, stateX, stateY);
  }

  end(): void {
    this.mesh.count = this.count;
    if (this.count === 0) return;
    this.mesh.instanceMatrix.needsUpdate = this.states.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  clear(): void {
    this.mesh.count = 0;
  }
}

function discMaterial(body: string, isGlowing: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec2 aState;
      varying vec2 vPoint, vState, vWorld;
      varying vec3 vColor;
      void main() {
        vPoint = uv * 2.0 - 1.0;
        vState = aState;
        vColor = instanceColor;
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vPoint, vState, vWorld;
      varying vec3 vColor;
      float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 q) {
        vec2 i = floor(q), f = fract(q);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
      }
      void main() {
        vec2 p = vPoint;
        vec2 state = vState;
        float r = length(p);
        float angle = atan(p.y, p.x);
        float a;
        vec3 color;
        ${body}
        gl_FragColor = vec4(color, clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: isGlowing ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

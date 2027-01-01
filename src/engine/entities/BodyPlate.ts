/**
 * @file Danh hiệu cây Thể Tu (Vương Thể, Thần Thể) nằm trên dòng cảnh giới ở đầu nhân vật: chữ in hoa rực lửa, lửa bốc lên từ nét chữ,
 * quầng sáng đập theo nhịp, Thần Thể thêm tia điện hai bên. Màu lấy riêng (đỏ cam, đỏ thẫm) để không lẫn với màu cảnh giới.
 * `SandboxEngine` đặt cấp theo `player.body` và gọi `update` mỗi lần vẽ; chữ chỉ vẽ lại lên canvas khi đổi, phần còn lại nằm trong shader.
 */
import * as THREE from 'three';

const WIDTH = 640;
const HEIGHT = 160;
const FONT = "800 54px 'Noto Serif', serif";
/** Giữa dòng chữ, tính từ đỉnh canvas: chừa phần trên cho lửa bốc. */
const BASELINE = 104;
const WORLD_WIDTH = 5.8;
/** Cách chân chừng này dọc theo tấm hình nhân vật, ngay trên dòng cảnh giới. */
const HEAD = 3.22;

export type BodyPlateTier = 'vuong' | 'than';

/** Hai màu chữ, màu lửa và độ dữ (0..1: Thần Thể có tia điện và lửa cao hơn). */
const STYLES: Readonly<Record<BodyPlateTier, { top: number; bottom: number; flame: number; power: number }>> = {
  vuong: { top: 0xffe2a8, bottom: 0xff7a1a, flame: 0xff4d00, power: 0.35 },
  than: { top: 0xffe6d5, bottom: 0xff2d55, flame: 0xe0003c, power: 1 },
};

export class BodyPlate {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private tier: BodyPlateTier | null = null;
  private text = '';
  private time = 0;
  private isDisposed = false;
  private readonly up = new THREE.Vector3();

  constructor() {
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.texture = new THREE.CanvasTexture(this.canvas);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: this.texture }, uTime: { value: 0 }, uPower: { value: 0 },
        uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() }, uFlame: { value: new THREE.Color() },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      // Kênh đỏ là thân chữ, kênh xanh lá là quầng mềm quanh chữ, kênh xanh dương là viền tối.
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uPower;
        uniform vec3 uTop;
        uniform vec3 uBottom;
        uniform vec3 uFlame;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          vec4 ink = texture2D(uMap, vUv);
          float beat = 0.75 + 0.25 * sin(uTime * 4.2);
          // Lửa: lấy quầng chữ ở phía dưới, méo theo nhiễu trôi lên.
          float n = noise(vec2(vUv.x * 22.0, vUv.y * 9.0 - uTime * 3.2)) * 0.65 + noise(vec2(vUv.x * 47.0, vUv.y * 20.0 - uTime * 6.0)) * 0.35;
          float reach = 0.14 + 0.16 * uPower;
          float lift = n * reach;
          vec2 from = vUv - vec2((n - 0.5) * 0.02, lift);
          float flame = texture2D(uMap, from).g * smoothstep(0.25, 0.85, n + 0.15) * (1.0 - lift / (reach * 1.25));
          vec3 color = uFlame * ink.g * beat * 1.3 + mix(uFlame, uBottom, flame) * flame * 2.4;
          float alpha = clamp(ink.g * 0.75 * beat + flame * 1.7, 0.0, 1.0);
          // Tia điện giật hai bên chữ, chỉ thấy rõ ở Thần Thể.
          float side = smoothstep(0.17, 0.27, abs(vUv.x - 0.5)) * smoothstep(0.5, 0.38, abs(vUv.x - 0.5));
          float frame = floor(uTime * 12.0);
          float path = 0.36 + (noise(vec2(vUv.x * 30.0, frame * 7.3)) - 0.5) * 0.34;
          float bolt = smoothstep(0.022, 0.0, abs(vUv.y - path)) * side * step(0.55, hash(vec2(frame, floor(vUv.x * 2.0)))) * step(0.9, uPower);
          color += vec3(1.0, 0.85, 0.9) * bolt * 1.6;
          alpha = max(alpha, bolt);
          // Viền tối rồi tới thân chữ đè lên trên.
          color = mix(color, vec3(0.05, 0.0, 0.01), ink.b);
          alpha = max(alpha, ink.b);
          vec3 body = mix(uBottom, uTop, smoothstep(0.22, 0.48, vUv.y));
          float sweep = fract(uTime * 0.45) * 2.2 - 0.6;
          body += vec3(1.0) * smoothstep(0.05, 0.0, abs(vUv.x + (vUv.y - 0.35) * 0.18 - sweep));
          color = mix(color, body, ink.r);
          alpha = max(alpha, ink.r);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(color, alpha);
          #include <colorspace_fragment>
        }
      `,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_WIDTH, (WORLD_WIDTH * HEIGHT) / WIDTH), material);
    this.mesh.renderOrder = 21;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    // Font tự host nạp chậm hơn engine, nên vẽ lại một lần khi nó tới.
    void document.fonts.load(FONT, 'VƯƠNG THẦN THỂ').then(() => { if (!this.isDisposed) this.paint(); });
  }

  /** Có danh hiệu để hiện hay không; nơi gọi còn quyết có vẽ lúc này không. */
  get isWorn(): boolean {
    return this.tier !== null;
  }

  set(tier: BodyPlateTier | null, text = ''): void {
    if (tier === this.tier && text === this.text) return;
    this.tier = tier;
    this.text = text;
    if (!tier) return;
    const { top, bottom, flame, power } = STYLES[tier];
    const { uTop, uBottom, uFlame, uPower } = this.mesh.material.uniforms;
    (uTop.value as THREE.Color).set(top);
    (uBottom.value as THREE.Color).set(bottom);
    (uFlame.value as THREE.Color).set(flame);
    uPower.value = power;
    this.paint();
  }

  update(dt: number, at: THREE.Vector3, scale: number, billboard: THREE.Quaternion, camera: THREE.Camera): void {
    if (!this.mesh.visible) return;
    this.time += dt;
    this.mesh.material.uniforms.uTime.value = this.time;
    this.mesh.position.copy(this.up.set(0, HEAD * scale, 0).applyQuaternion(billboard)).add(at);
    this.mesh.quaternion.copy(camera.quaternion);
  }

  dispose(): void {
    this.isDisposed = true;
    this.texture.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  private paint(): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const text = this.text.toLocaleUpperCase('vi');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = 'lighter';
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // Quầng mềm (xanh lá), viền (xanh dương) và thân chữ (đỏ) cộng vào ba kênh riêng.
    ctx.shadowColor = '#00ff00';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#00ff00';
    ctx.fillText(text, WIDTH / 2, BASELINE);
    ctx.fillText(text, WIDTH / 2, BASELINE);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0000ff';
    ctx.lineWidth = 9;
    ctx.strokeText(text, WIDTH / 2, BASELINE);
    ctx.fillStyle = '#ff0000';
    ctx.fillText(text, WIDTH / 2, BASELINE);
    this.texture.needsUpdate = true;
  }
}

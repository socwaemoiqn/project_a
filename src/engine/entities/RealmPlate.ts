/**
 * @file Dòng cảnh giới lơ lửng trên đầu nhân vật: chữ chuyển màu, có vệt sáng lướt qua và vài đốm lấp lánh.
 * Phần phụ (tầng tu luyện) viết sau, nhỏ hơn và một màu khác.
 * `SandboxEngine` đặt chữ theo ô lưu đang dùng và gọi `update` mỗi lần vẽ. Chữ chỉ vẽ lại lên canvas khi đổi, phần lấp lánh nằm trong shader.
 */
import * as THREE from 'three';

/** Cỡ canvas của chữ, và cỡ chữ trong đó. */
const WIDTH = 768;
const HEIGHT = 96;
const FONT = "700 44px 'Noto Serif', serif";
const NOTE_FONT = "700 32px 'Noto Serif', serif";
/** Màu của phần phụ: vàng, để tách khỏi tên cảnh giới. */
const NOTE_COLOR = 0xffc34d;
/** Khoảng hở giữa tên và phần phụ, tính bằng pixel canvas. */
const GAP = 14;
/** Bề ngang của cả tấm theo đơn vị world; bề cao suy theo tỉ lệ canvas. */
const WORLD_WIDTH = 5.6;
/** Cách chân chừng này dọc theo tấm hình nhân vật, ngay trên đỉnh đầu. Nhân vật to lên thì dòng chữ lên theo. */
const HEAD = 2.5;

export class RealmPlate {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private text = '';
  private note = '';
  private time = 0;
  private isDisposed = false;
  private readonly up = new THREE.Vector3();

  constructor() {
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: this.texture }, uTime: { value: 0 },
        uFrom: { value: new THREE.Color() }, uTo: { value: new THREE.Color() }, uNote: { value: new THREE.Color(NOTE_COLOR) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      // Kênh đỏ của canvas là thân tên cảnh giới, kênh xanh lá là thân phần phụ, kênh alpha gồm cả viền tối quanh chữ.
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform vec3 uFrom;
        uniform vec3 uTo;
        uniform vec3 uNote;
        varying vec2 vUv;
        void main() {
          vec4 ink = texture2D(uMap, vUv);
          if (ink.a < 0.02) discard;
          float body = max(ink.r, ink.g);
          vec3 color = mix(uFrom, uTo, 0.5 + 0.5 * sin(vUv.x * 9.0 - uTime * 1.6));
          color = mix(color, uNote, step(ink.r, ink.g));
          color = mix(color, vec3(1.0), 0.35 * smoothstep(0.45, 0.75, vUv.y));
          float sweep = fract(uTime * 0.35) * 2.0 - 0.5;
          color += vec3(1.0) * smoothstep(0.06, 0.0, abs(vUv.x + (vUv.y - 0.5) * 0.08 - sweep));
          vec2 cell = floor(vUv * vec2(56.0, 9.0));
          float seed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
          vec2 spot = fract(vUv * vec2(56.0, 9.0)) - 0.5;
          float twinkle = pow(max(0.0, sin(uTime * 3.0 + seed * 40.0)), 12.0) * step(0.82, seed);
          color += vec3(1.0) * twinkle * smoothstep(0.45, 0.0, length(spot)) * 1.4;
          gl_FragColor = vec4(mix(vec3(0.015, 0.03, 0.035), color, body), ink.a);
          #include <colorspace_fragment>
        }
      `,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_WIDTH, (WORLD_WIDTH * HEIGHT) / WIDTH), material);
    this.mesh.renderOrder = 20;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    // Font tự host nạp chậm hơn engine, nên vẽ lại một lần khi nó tới.
    void document.fonts.load(FONT, 'Ngưng Khí Trúc Cơ').then(() => { if (!this.isDisposed) this.paint(); });
  }

  /**
   * @param from,to hai màu chữ chuyển qua lại
   * @param note phần phụ viết nhỏ sau tên, rỗng là không có
   */
  set(text: string, from: THREE.ColorRepresentation, to: THREE.ColorRepresentation, note = ''): void {
    const { uFrom, uTo } = this.mesh.material.uniforms;
    (uFrom.value as THREE.Color).set(from);
    (uTo.value as THREE.Color).set(to);
    if (text === this.text && note === this.note) return;
    this.text = text;
    this.note = note;
    this.paint();
  }

  update(dt: number, at: THREE.Vector3, scale: number, billboard: THREE.Quaternion, camera: THREE.Camera): void {
    this.time += dt;
    this.mesh.material.uniforms.uTime.value = this.time;
    // Hình nhân vật ngả theo camera, nên đỉnh đầu nằm dọc trục đứng của tấm hình chứ không thẳng đứng từ chân.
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
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // Viền tối để đọc được trên cả sân sáng.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.lineWidth = 9;
    ctx.font = FONT;
    const nameWidth = ctx.measureText(this.text).width;
    ctx.font = NOTE_FONT;
    const noteWidth = this.note ? GAP + ctx.measureText(this.note).width : 0;
    const left = (WIDTH - nameWidth - noteWidth) / 2;
    const draw = (text: string, font: string, color: string, x: number): void => {
      ctx.font = font;
      ctx.strokeText(text, x, HEIGHT / 2);
      ctx.fillStyle = color;
      ctx.fillText(text, x, HEIGHT / 2);
    };
    draw(this.text, FONT, '#ff0000', left);
    if (this.note) draw(this.note, NOTE_FONT, '#00ff00', left + nameWidth + GAP);
    this.texture.needsUpdate = true;
  }
}

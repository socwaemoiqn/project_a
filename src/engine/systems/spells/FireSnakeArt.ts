/**
 * @file Hình của Hoả Xà Thuật, vẽ bằng shader: luồng lửa hình quạt sát sàn, và các con rắn lửa uốn mình lao ra từ tay người chơi.
 * `ConeBehavior` sở hữu. Trục x cục bộ là hướng phun. Nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';

/** Mỗi nhịp phun chừng này con rắn, toả đều trong hình quạt. */
const SNAKES = 3;
/** Rắn lao hết tầm trong chừng này giây, rồi tan. */
const RUSH_TIME = 0.34;
const SNAKE_LIFE = 0.55;
/** Bề ngang của tấm vẽ rắn, đơn vị world. Thân rắn uốn trong đó. */
const SNAKE_WIDTH = 2;
/** Rắn bay ngang thân quái, luồng lửa nằm sát sàn. */
const SNAKE_Y = 0.55;
const FLOOR_Y = 0.055;
/** Nhịp đầu lan hết quạt trong chừng này giây. */
const FAN_SPREAD = 0.2;
/** Luồng lửa sau mỗi nhịp tắt trong chừng này giây. */
const FAN_FADE = 0.55;

const NOISE = /* glsl */ `
  float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 q) {
    vec2 i = floor(q);
    vec2 f = fract(q);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }`;

export class FireSnakeArt {
  readonly object = new THREE.Group();
  private readonly fan: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly snakes: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly ages: THREE.InstancedBufferAttribute;
  /** Số giây từ nhịp gần nhất. */
  private sinceLaunch = FAN_FADE;
  /** Luồng lửa đã lan tới đâu, 0..1 của tầm. */
  private spread = 0;
  private clock = 0;

  /** @param pulses số nhịp, để cấp sẵn đủ chỗ cho mọi con rắn của một lần tung */
  constructor(reach: number, halfAngle: number, pulses: number) {
    this.fan = new THREE.Mesh(new THREE.PlaneGeometry(reach * 2, reach * 2).rotateX(-Math.PI / 2), fanMaterial(halfAngle));
    this.fan.position.y = FLOOR_Y;

    const count = SNAKES * pulses;
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
    this.ages = new THREE.InstancedBufferAttribute(new Float32Array(count).fill(SNAKE_LIFE), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aAge', this.ages);
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i * 1.7), 1));
    this.snakes = new THREE.InstancedMesh(geometry, snakeMaterial(), count);
    this.snakes.frustumCulled = false;
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      // Ba con của mỗi nhịp lệch dần so với nhịp trước, để cả quạt đều có rắn lướt qua.
      const pulse = Math.floor(i / SNAKES);
      const lane = (i % SNAKES) - (SNAKES - 1) / 2 + ((pulse % 3) - 1) * 0.25;
      turn.setFromAxisAngle(up, (lane / SNAKES) * halfAngle * 1.75);
      matrix.compose(new THREE.Vector3(0, SNAKE_Y + (i % SNAKES) * 0.02, 0), turn, new THREE.Vector3(reach * 1.04, 1, SNAKE_WIDTH));
      this.snakes.setMatrixAt(i, matrix);
    }
    this.object.add(this.fan, this.snakes);
  }

  /** Phun nhịp thứ `index`. */
  launch(index: number): void {
    this.sinceLaunch = 0;
    for (let i = 0; i < SNAKES; i++) this.ages.setX(index * SNAKES + i, 0);
    this.ages.needsUpdate = true;
  }

  update(dt: number): void {
    this.clock += dt;
    this.sinceLaunch = Math.min(FAN_FADE, this.sinceLaunch + dt);
    this.spread = Math.min(1, this.spread + dt / FAN_SPREAD);
    const { uniforms } = this.fan.material;
    uniforms.uTime.value = this.snakes.material.uniforms.uTime.value = this.clock;
    uniforms.uSince.value = this.sinceLaunch / FAN_FADE;
    uniforms.uSpread.value = this.spread;
    for (let i = 0; i < this.ages.count; i++) this.ages.setX(i, Math.min(SNAKE_LIFE, this.ages.getX(i) + dt));
    this.ages.needsUpdate = true;
  }

  clear(): void {
    this.sinceLaunch = FAN_FADE;
    this.spread = 0;
    this.fan.material.uniforms.uSince.value = 1;
    for (let i = 0; i < this.ages.count; i++) this.ages.setX(i, SNAKE_LIFE);
    this.ages.needsUpdate = true;
  }
}

/** Lửa chảy từ tâm ra mép quạt, mép ngoài rách thành lưỡi. */
function fanMaterial(halfAngle: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSince: { value: 1 }, uSpread: { value: 0 }, uHalf: { value: halfAngle } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSince, uSpread, uHalf;
      varying vec2 p;
      ${NOISE}
      void main() {
        float r = length(p);
        float angle = atan(p.y, p.x);
        float flow = noise(vec2(angle * 7.0, r * 7.0 - uTime * 9.0)) * 0.65 + noise(vec2(angle * 15.0, r * 15.0 - uTime * 15.0)) * 0.35;
        float side = 1.0 - abs(angle) / uHalf;
        float shape = smoothstep(0.0, 0.16, side - (1.0 - flow) * 0.12) * smoothstep(1.0, 0.86, r + (1.0 - flow) * 0.14) * smoothstep(0.05, 0.2, r);
        // Đầu sóng lửa chạy ra mép rồi cả quạt nguội dần.
        float front = smoothstep(0.0, 0.12, uSpread * 1.2 - r);
        float heat = pow(1.0 - uSince, 1.2);
        float flame = smoothstep(0.28, 0.85, flow + heat * 0.25);
        float a = shape * front * heat * (0.25 + 0.75 * flame);
        // Màu ở đây là màu tuyến tính, nên số nhỏ hơn hẳn màu nhìn thấy.
        vec3 color = mix(vec3(0.72, 0.12, 0.004), vec3(1.0, 0.46, 0.05), flame);
        gl_FragColor = vec4(color, clamp(a * 1.25, 0.0, 1.0) * 0.9);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

/** Một con rắn lửa: đầu có mắt và miệng há ở phía trước, thân uốn hình sin thon dần về đuôi, mép bốc lửa. */
function snakeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aAge, aSeed;
      varying vec2 vUv;
      varying float vAge, vSeed;
      varying vec2 vSize;
      void main() {
        vUv = vec2(uv.x, uv.y * 2.0 - 1.0);
        vAge = aAge;
        vSeed = aSeed;
        vSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz) * 0.5);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv, vSize;
      varying float vAge, vSeed;
      ${NOISE}
      float swayAt(float x) { return sin(x * 3.1 - uTime * 11.0 + vSeed * 2.3) * 0.3 * smoothstep(0.0, 1.4, x); }
      void main() {
        if (vAge >= ${SNAKE_LIFE.toFixed(3)}) discard;
        float rush = min(1.0, vAge / ${RUSH_TIME.toFixed(3)});
        float fade = 1.0 - smoothstep(${RUSH_TIME.toFixed(3)}, ${SNAKE_LIFE.toFixed(3)}, vAge);
        // Toạ độ theo đơn vị world: x dọc đường bay, y sang ngang.
        vec2 q = vUv * vSize;
        float headX = (1.0 - pow(1.0 - rush, 1.7)) * (vSize.x - 0.45) + 0.05;
        float behind = headX - q.x;
        float lick = noise(vec2(q.x * 5.0 + uTime * 13.0, q.y * 6.0 + vSeed)) - 0.5;

        float len = 3.1;
        float along = clamp(behind / len, 0.0, 1.0);
        float girth = 0.27 * pow(1.0 - along, 0.7) * smoothstep(-0.05, 0.25, behind);
        float d = abs(q.y - swayAt(q.x));
        float bodyMask = step(0.0, behind) * step(behind, len);
        float body = smoothstep(girth, girth * 0.7, d) * bodyMask;
        float fur = smoothstep(girth + 0.2, girth * 0.6, d + lick * 0.2) * bodyMask * (1.0 - along * 0.6);

        // Đầu nhìn từ trên: gáy thắt, má bạnh, mõm thuôn. Miệng há là khe chữ V ở mõm.
        vec2 h = vec2(q.x - headX, q.y - swayAt(headX));
        float cheek = 0.34 * smoothstep(0.5, 0.02, h.x) * smoothstep(-0.42, -0.06, h.x) + 0.05;
        float inHead = step(-0.42, h.x) * step(h.x, 0.46);
        float rim = (cheek - abs(h.y)) * inHead;
        float mouth = step(0.001, rim) * step(0.16, h.x) * smoothstep(0.0, 0.03, (h.x - 0.16) * 0.42 - abs(h.y));
        float head = smoothstep(0.0, 0.03, rim) * (1.0 - mouth);
        // Hai mắt xếch sáng trắng trong hốc sẫm, sống mũi sẫm chạy giữa đầu.
        vec2 e = vec2(h.x - 0.06, abs(h.y) - 0.14 + h.x * 0.35);
        float socket = smoothstep(0.1, 0.07, length(e * vec2(0.8, 1.7)));
        float eye = smoothstep(0.055, 0.03, length(e * vec2(0.8, 2.0)));
        float crest = smoothstep(0.035, 0.01, abs(h.y)) * step(h.x, 0.1);
        float halo = smoothstep(0.7, 0.15, length(h * vec2(0.8, 1.0))) * 0.4;

        float scales = 0.5 + 0.5 * sin(q.x * 22.0) * cos((q.y - swayAt(q.x)) * 20.0);
        vec3 dark = vec3(0.12, 0.016, 0.0);
        vec3 deep = vec3(0.78, 0.15, 0.004);
        vec3 gold = vec3(1.0, 0.44, 0.035);
        vec3 white = vec3(1.0, 0.84, 0.32);
        float core = smoothstep(girth, 0.0, d);
        // Mép thân sẫm lại thành viền, giữa lưng vàng rực.
        vec3 color = mix(deep, gold, max(core * (0.35 + 0.65 * scales), fur * 0.25));
        color = mix(color, white, core * core * core * 0.55 * body);
        color = mix(color, dark, body * smoothstep(0.32, 0.05, core) * 0.6);
        vec3 face = mix(deep, gold, smoothstep(0.03, 0.17, rim));
        face = mix(face, dark, max(smoothstep(0.05, 0.02, rim) * 0.8, max(crest * 0.45, socket)));
        face = mix(face, vec3(1.0, 0.98, 0.8), eye);
        color = mix(color, face, head);
        float a = max(max(body, fur * 0.7), max(head, halo * (1.0 - mouth)));
        a = mix(a, 0.75, mouth);
        color = mix(color, dark, mouth);
        gl_FragColor = vec4(color, clamp(a, 0.0, 1.0) * fade);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
}

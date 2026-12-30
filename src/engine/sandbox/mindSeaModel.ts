/**
 * @file Hình của sân Tâm Hải (trận Tâm ma), vẽ hoàn toàn bằng code: đài tròn đá đen khắc trận đồ, mặt nước đen soi bóng, mảnh đá và mảnh ký ức (nhà ở thôn, núi Hằng Nhạc) trôi quanh, sét xa.
 * `setRage` đổi sang trời đỏ, đài nứt và vành ngoài vỡ chìm. `ArenaBuilder` nạp thay cho `arenaModel` khi sân có `scene: 'mindSea'`. Số liệu ở src/data/mindSea.ts.
 */
import * as THREE from 'three';
import type { ArenaDefinition } from '../../data/arenas';
import { MIND_SEA } from '../../data/mindSea';
import { drawTaijiYang, drawTrigrams } from '../core/bagua';
import { ArenaAmbience } from './ArenaAmbience';
import type { ArenaModel } from './arenaModel';
import { createMirrorFloor } from './mirrorFloor';

/** Cạnh ảnh mặt đài. */
const FLOOR_PIXELS = 1024;
/** Đài rộng hơn vùng đi lại chừng này, để chân nhân vật không chờm ra ngoài mép. */
const LIP = 0.25;
/** Số mảnh của vành ngoài, vỡ chìm khi nổi giận. */
const SHARDS = 18;
const BOLTS = 3;

const { lerp } = THREE.MathUtils;

/** Số giả ngẫu nhiên có seed, để sân giống hệt nhau mỗi lần và không đụng `Math.random` của ván. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function canvasTexture(size: number, paint: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Đá đen loang, có vân nứt mờ. */
function paintStone(ctx: CanvasRenderingContext2D): void {
  const random = createRandom(131);
  const center = FLOOR_PIXELS / 2;
  ctx.fillStyle = '#2a2540';
  ctx.fillRect(0, 0, FLOOR_PIXELS, FLOOR_PIXELS);
  for (let i = 0; i < 1800; i++) {
    ctx.globalAlpha = 0.08 + random() * 0.14;
    ctx.fillStyle = ['#13111f', '#3d3660', '#231d3a', '#4a4272'][i % 4];
    ctx.beginPath();
    ctx.ellipse(random() * FLOOR_PIXELS, random() * FLOOR_PIXELS, 4 + random() * 34, 3 + random() * 20, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mạch ghép đá: các vòng tròn và đường toả tia.
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = '#100e1c';
  ctx.lineWidth = 3;
  for (const ratio of [0.32, 0.5, 0.68, 0.84]) {
    ctx.beginPath();
    ctx.arc(center, center, center * ratio, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let ring = 0; ring < 3; ring++) {
    const spokes = 10 + ring * 6;
    for (let i = 0; i < spokes; i++) {
      const angle = ((i + ring * 0.5) / spokes) * Math.PI * 2;
      const from = center * [0.5, 0.68, 0.84][ring];
      const to = center * [0.68, 0.84, 1][ring];
      ctx.beginPath();
      ctx.moveTo(center + Math.cos(angle) * from, center + Math.sin(angle) * from);
      ctx.lineTo(center + Math.cos(angle) * to, center + Math.sin(angle) * to);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

/** Trận đồ Bát Quái trắng trên nền đen, làm ảnh phát sáng (màu do vật liệu quyết). */
function paintSigil(ctx: CanvasRenderingContext2D): void {
  const center = FLOOR_PIXELS / 2;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, FLOOR_PIXELS, FLOOR_PIXELS);
  ctx.translate(center, center);
  ctx.strokeStyle = ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 9;
  for (const [ratio, width, alpha] of [[0.3, 4, 0.9], [0.27, 1.5, 0.6], [0.17, 2, 0.7], [0.5, 1.5, 0.35], [0.84, 2, 0.3]]) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, center * ratio, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.75;
  drawTrigrams(ctx, center * 0.22, center * 0.09, center * 0.012);
  ctx.globalAlpha = 0.55;
  drawTaijiYang(ctx, center * 0.14);
}

/** Vết nứt toả từ giữa đài ra mép, chỉ hiện khi nổi giận. */
function paintCracks(ctx: CanvasRenderingContext2D): void {
  const random = createRandom(977);
  const center = FLOOR_PIXELS / 2;
  ctx.strokeStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 8;
  const branch = (x: number, y: number, angle: number, width: number, steps: number): void => {
    for (let i = 0; i < steps; i++) {
      angle += (random() - 0.5) * 0.9;
      const length = 18 + random() * 30;
      const nextX = x + Math.cos(angle) * length;
      const nextY = y + Math.sin(angle) * length;
      ctx.lineWidth = Math.max(1, width * (1 - i / steps));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nextX, nextY);
      ctx.stroke();
      if (width > 3 && random() < 0.25) branch(nextX, nextY, angle + (random() < 0.5 ? 0.9 : -0.9), width * 0.5, 4);
      x = nextX;
      y = nextY;
    }
  };
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + random() * 0.5;
    branch(center + Math.cos(angle) * center * 0.34, center + Math.sin(angle) * center * 0.34, angle, 7, 14);
  }
}

/** Mảnh ký ức: căn nhà tranh ở thôn, chỉ còn bóng sáng. */
function paintHouse(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); // Mái tranh
  ctx.moveTo(24, 130);
  ctx.quadraticCurveTo(90, 96, 128, 56);
  ctx.quadraticCurveTo(166, 96, 232, 130);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(58, 130, 140, 78);
  ctx.clearRect(106, 150, 44, 58);
  ctx.clearRect(70, 148, 24, 22);
  ctx.clearRect(162, 148, 24, 22);
  ctx.fillRect(30, 208, 196, 8);
}

/** Mảnh ký ức: núi Hằng Nhạc ba ngọn và một ngôi tháp. */
function paintMountain(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(8, 214);
  for (const [x, y] of [[52, 118], [70, 138], [122, 44], [150, 96], [164, 84], [196, 140], [212, 126], [248, 214]]) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  for (let floor = 0; floor < 3; floor++) {
    const y = 40 - floor * 12;
    const half = 17 - floor * 4;
    ctx.fillRect(122 - half, y, half * 2, 4);
    ctx.fillRect(122 - half * 0.55, y - 8, half * 1.1, 8);
  }
}

/** Ảnh mờ dần ở mép dưới, để mảnh ký ức như tan vào sương. */
function fadeBottom(paint: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  return canvasTexture(256, (ctx) => {
    paint(ctx);
    const fade = ctx.createLinearGradient(0, 120, 0, 220);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 256, 256);
  });
}

const WATER_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vFloor;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vFloor = world.xz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/** Nước đen: sáng dần về phía đài, gợn vòng lan ra từ mép và sao lấp lánh như trời in xuống. */
const WATER_FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform float uTime, uRadius;
  uniform vec3 uNear, uFar, uGlow;
  varying vec2 vFloor;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    float out_ = max(0.0, length(vFloor) - uRadius);
    vec3 color = mix(uNear, uFar, smoothstep(0.0, 12.0, out_));
    float ripple = sin(out_ * 3.4 - uTime * 1.6 + sin(atan(vFloor.y, vFloor.x) * 7.0 + uTime * 0.4) * 0.8);
    color += uGlow * smoothstep(0.86, 1.0, ripple) * 0.16 * exp(-out_ * 0.22);
    color += uGlow * exp(-out_ * 1.6) * 0.45;
    vec2 cell = floor(vFloor * 2.2);
    vec2 offset = fract(vFloor * 2.2) - vec2(hash(cell + 3.1), hash(cell + 7.7));
    float star = step(0.955, hash(cell)) * smoothstep(0.09, 0.0, length(offset));
    color += mix(vec3(1.0), uGlow, 0.5) * star * (0.5 + 0.5 * sin(uTime * 2.0 + hash(cell) * 40.0)) * 0.9;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** Một mảnh trôi: vị trí gốc, pha nhấp nhô và tốc độ xoay. */
interface Drifter {
  object: THREE.Object3D;
  y: number;
  phase: number;
  spin: number;
}

export function loadMindSea(definition: ArenaDefinition): ArenaModel {
  const group = new THREE.Group();
  group.name = 'mindSea';
  const random = createRandom(4241);
  const { radius, rageRadius, water, glow, drift, lightning } = MIND_SEA;
  const outer = radius + LIP;
  const inner = rageRadius + LIP;
  const clock = { value: 0 };
  const calmGlow = new THREE.Color(glow.calm);
  const rageGlow = new THREE.Color(glow.rage);
  const glowColor = calmGlow.clone();

  // Mặt nước.
  const waterMaterial = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: clock, uRadius: { value: outer },
      uNear: { value: new THREE.Color(water.near) }, uFar: { value: new THREE.Color(water.far) }, uGlow: { value: glowColor },
    },
    vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT, fog: true, toneMapped: false,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), waterMaterial);
  sea.position.y = -0.03;
  group.add(sea);

  // Mặt đài: phần trong luôn còn, vành ngoài ghép từ nhiều mảnh. Cùng chung ảnh nên liền nhau.
  const stone = canvasTexture(FLOOR_PIXELS, paintStone);
  const sigil = canvasTexture(FLOOR_PIXELS, paintSigil);
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: stone, emissiveMap: sigil, emissive: calmGlow, emissiveIntensity: 0.9, roughness: 0.55, metalness: 0.1,
  });
  /** UV theo toạ độ phẳng, để mọi mảnh lấy đúng chỗ của nó trên ảnh đài. */
  const project = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / (outer * 2) + 0.5, position.getY(i) / (outer * 2) + 0.5);
    return geometry.rotateX(-Math.PI / 2);
  };
  const core = new THREE.Mesh(project(new THREE.CircleGeometry(inner, 96)), floorMaterial);
  core.receiveShadow = true;
  group.add(core);
  const shards: { mesh: THREE.Mesh; delay: number; tilt: number; axis: THREE.Vector3 }[] = [];
  for (let i = 0; i < SHARDS; i++) {
    const start = (i / SHARDS) * Math.PI * 2;
    const geometry = project(new THREE.RingGeometry(inner, outer, 8, 1, start, (Math.PI * 2) / SHARDS));
    const mesh = new THREE.Mesh(geometry, floorMaterial);
    mesh.receiveShadow = true;
    group.add(mesh);
    const middle = start + Math.PI / SHARDS;
    // Trục nghiêng tiếp tuyến với vành, sau khi mặt đã nằm ngang (z = -y của hình phẳng).
    shards.push({ mesh, delay: random() * 0.35, tilt: 0.35 + random() * 0.4, axis: new THREE.Vector3(Math.sin(middle), 0, Math.cos(middle)) });
  }

  // Vành sáng ở mép đài, co theo vùng đi lại.
  const rimMaterial = new THREE.MeshBasicMaterial({ color: calmGlow, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const rim = new THREE.Mesh(new THREE.RingGeometry(outer - 0.12, outer, 128).rotateX(-Math.PI / 2), rimMaterial);
  rim.position.y = 0.012;
  group.add(rim);

  const crackMaterial = new THREE.MeshBasicMaterial({
    map: canvasTexture(FLOOR_PIXELS, paintCracks), color: rageGlow, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const cracks = new THREE.Mesh(project(new THREE.CircleGeometry(inner, 96)), crackMaterial);
  cracks.position.y = 0.008;
  cracks.visible = false;
  group.add(cracks);

  // Bóng soi: phủ mờ lên cả đài lẫn nước, dưới vùng cảnh báo và dấu trên sàn. Cả sân nằm trong nhánh riêng để không tự soi.
  const mirror = createMirrorFloor(group);
  let edge = outer;

  // Đá vụn trôi quanh đài.
  const drifters: Drifter[] = [];
  const float = (object: THREE.Object3D, angle: number, distance: number, y: number, spin: number): void => {
    object.position.set(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
    group.add(object);
    drifters.push({ object, y, phase: random() * Math.PI * 2, spin });
  };
  const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x453c66, emissive: 0x17102e, roughness: 0.9, flatShading: true });
  for (let i = 0; i < drift.rocks; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + random() * random() * 1.4, 0), rockMaterial);
    rock.scale.set(1, 0.55 + random() * 0.6, 0.75 + random() * 0.4);
    rock.rotation.set(random() * 3, random() * 3, random() * 3);
    float(rock, (i / drift.rocks) * Math.PI * 2 + random() * 0.2, lerp(drift.near, drift.far, random()), 0.4 + random() * 1.8, (random() - 0.5) * 0.3);
  }

  // Mảnh ký ức: đứng dựng, quay mặt về camera (phía nam), ở nửa bắc và hai bên để không che người chơi.
  const memory = (paint: (ctx: CanvasRenderingContext2D) => void, angle: number, distance: number, size: number): void => {
    const material = new THREE.MeshBasicMaterial({
      map: fadeBottom(paint), color: calmGlow, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
    float(mesh, angle, distance, size * 0.36, 0);
  };
  const north = -Math.PI / 2;
  memory(paintMountain, north, 17, 9);
  memory(paintHouse, north - 0.95, 15.5, 5.5);
  memory(paintMountain, north + 1.05, 16.5, 6.5);
  memory(paintHouse, north + 1.9, 16, 4.5);
  memory(paintMountain, north - 1.85, 17.5, 6);
  const memories = drifters.slice(drift.rocks).map(({ object }) => (object as THREE.Mesh).material as THREE.MeshBasicMaterial);

  // Sét xa: vài dải gấp khúc dựng sẵn, lâu lâu hiện một cái ngoài đài.
  const boltMaterial = new THREE.MeshBasicMaterial({ color: 0xffc2c8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const bolts = Array.from({ length: BOLTS }, () => {
    const points: number[] = [];
    let x = 0;
    for (let i = 0; i < 9; i++) {
      const nextX = i === 8 ? 0 : (random() - 0.5) * 1.5;
      const [y0, y1] = [9 - i, 8 - i];
      points.push(x - 0.07, y0, 0, x + 0.07, y0, 0, nextX - 0.07, y1, 0, nextX - 0.07, y1, 0, x + 0.07, y0, 0, nextX + 0.07, y1, 0);
      x = nextX;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const bolt = new THREE.Mesh(geometry, boltMaterial);
    bolt.visible = false;
    group.add(bolt);
    return bolt;
  });

  const ambience = new ArenaAmbience([], definition.motes, undefined, clock);
  group.add(ambience.group);

  let rage = 0;
  let nextBolt: number = lightning.min;
  let flash = 0;
  const nearCalm = new THREE.Color(water.near);
  const nearRage = new THREE.Color(water.rageNear);
  const farCalm = new THREE.Color(water.far);
  const farRage = new THREE.Color(water.rageFar);
  const moteNight = {
    skyColor: 0, sun: definition.sun, ambient: definition.ambient, scenery: 0xffffff, environment: 1, water: 0xffffff,
    lanterns: { power: 1, reach: 1, halo: 1 }, motes: glow.rage,
  };

  const setRage = (strength: number): void => {
    if (strength === rage) return;
    const wasRaging = rage > 0;
    rage = strength;
    glowColor.copy(calmGlow).lerp(rageGlow, rage);
    (waterMaterial.uniforms.uNear.value as THREE.Color).copy(nearCalm).lerp(nearRage, rage);
    (waterMaterial.uniforms.uFar.value as THREE.Color).copy(farCalm).lerp(farRage, rage);
    edge = lerp(outer, inner, rage);
    waterMaterial.uniforms.uRadius.value = edge;
    floorMaterial.emissive.copy(glowColor);
    rimMaterial.color.copy(glowColor);
    rim.scale.setScalar((edge - 0.06) / (outer - 0.06));
    for (const material of memories) material.color.copy(glowColor);
    crackMaterial.opacity = rage * 0.8;
    cracks.visible = rage > 0;
    for (const { mesh, delay, tilt, axis } of shards) {
      const sink = THREE.MathUtils.smoothstep(rage, delay, delay + 0.65);
      mesh.position.y = -sink * 1.2;
      mesh.quaternion.setFromAxisAngle(axis, sink * tilt * 0.12);
      mesh.visible = sink < 0.999;
    }
    if (wasRaging !== rage > 0) ambience.setNight(rage > 0 ? moteNight : null);
  };

  const update = (dt: number): void => {
    clock.value += dt;
    mirror.update(clock.value, edge);
    for (const { object, y, phase, spin } of drifters) {
      object.position.y = y + Math.sin(clock.value * 0.6 + phase) * drift.bob;
      if (spin) object.rotation.y += spin * dt;
    }
    floorMaterial.emissiveIntensity = 0.8 + Math.sin(clock.value * (1.4 + rage * 3)) * 0.22 + rage * 0.3;
    if (flash > 0) {
      flash -= dt;
      boltMaterial.opacity = Math.max(0, flash / lightning.flash);
      if (flash <= 0) for (const bolt of bolts) bolt.visible = false;
    }
    if (rage < 0.5) return;
    nextBolt -= dt;
    if (nextBolt > 0) return;
    nextBolt = lerp(lightning.min, lightning.max, random());
    flash = lightning.flash;
    const bolt = bolts[Math.floor(random() * BOLTS)];
    const angle = random() * Math.PI * 2;
    const distance = lerp(drift.near, drift.far, random());
    bolt.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
    bolt.visible = true;
  };

  // Tấm soi ở ngoài `group`, vì nó ẩn `group` trong lượt vẽ của mình.
  const root = new THREE.Group();
  root.add(group, mirror.mesh);

  return {
    group: root,
    ambience,
    grass: [],
    gate: null,
    setNight: () => {},
    setRage,
    update,
    setReflection: (isOn) => { mirror.mesh.visible = isOn; },
    dispose: mirror.dispose,
  };
}

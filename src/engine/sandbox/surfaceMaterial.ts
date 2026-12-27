/**
 * @file Vật liệu của sân: đá, gỗ, rơm, cỏ có vân nổi, bóng mây trôi, rêu trên đá và gốc cỏ hoà màu đất (`SurfaceMaterial`) và mặt nước (`createWaterMaterial`).
 * Mô hình không có UV, nên vân chiếu theo toạ độ world. `arenaModel` dùng, số liệu ở src/data/surfaces.ts.
 */
import * as THREE from 'three';
import { ENVIRONMENT } from '../../data/graphics';
import { GRASS_BEND } from '../../data/environment';
import { PATH, SURFACE_IDS, SURFACES, WATER, WIND, type SurfaceId } from '../../data/surfaces';
import { publicUrl } from '../core/AssetRegistry';
import type { BendUniforms } from './InfluenceField';

/** Đồng hồ chung của gió và nước trong một sân. */
export interface SurfaceClock {
  value: number;
}

/** Cây cỏ lay kiểu nào: `blade` cong từ gốc, `crown` đong đưa cả tán. */
export type Sway = 'blade' | 'crown';

interface SurfaceOptions {
  /** Các ô vân, từ `loadSurfaces`. */
  detail: THREE.DataArrayTexture;
  clock: SurfaceClock;
  /** Bóng mây: x là độ đậm (0 là trời quang), y là số ô nhiễu trên mỗi đơn vị world, z là tốc độ trôi. */
  clouds: { value: THREE.Vector3 };
  /** Rêu trên mặt ngửa của đá: rgb là màu, w là phủ bao nhiêu (0 là không có). */
  moss: { value: THREE.Vector4 };
  /** Cỏ: ảnh sàn (một ô `tile` đơn vị, phủ vùng nửa cạnh `half`) để gốc cỏ lấy màu đất, lên tới độ cao `height`. */
  root?: { map: THREE.Texture; tile: number; half: number; height: number };
  /** Alpha của màu đỉnh là độ trong (mép sàn mờ dần), không phải số ô vân. */
  fade?: boolean;
  /** Vân của cả mesh. Bỏ trống thì lấy theo alpha của màu đỉnh, và alpha 1 là không có vân. */
  surface?: SurfaceId;
  sway?: Sway;
  /** Bản đồ lực làm cỏ rạp. Chỉ cây lay kiểu `blade` đọc. */
  bend: BendUniforms;
  /** Ảnh xám của đường đất phủ vùng vuông cạnh `size`, tâm ở giữa sân. */
  paths?: { map: THREE.Texture; size: number };
}

const COUNT = SURFACE_IDS.length;

const NOISE_SIZE = 64;
/** Số ngẫu nhiên trên lưới lặp lại, cho bóng mây và mảng rêu. Một ảnh dùng chung cho mọi sân. */
const NOISE = createNoise();

function createNoise(): THREE.DataTexture {
  let state = 41;
  const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE).map(() => (state = (state * 16807) % 2147483647) % 256);
  const texture = new THREE.DataTexture(data, NOISE_SIZE, NOISE_SIZE, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Tải dải ảnh vân và xếp thành texture nhiều lớp. */
export async function loadSurfaces(): Promise<THREE.DataArrayTexture> {
  const image = await new THREE.ImageLoader().loadAsync(publicUrl('/assets/surfaces.webp'));
  const canvas = document.createElement('canvas');
  const size = (canvas.width = image.width);
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('surfaceMaterial: 2D canvas is not available');
  ctx.drawImage(image, 0, 0);
  const texture = new THREE.DataArrayTexture(ctx.getImageData(0, 0, size, size * COUNT).data, size, size, COUNT);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const list = (key: 'scale' | 'bump' | 'tone'): string => SURFACE_IDS.map((id) => SURFACES[id][key].toFixed(3)).join(', ');
const color = (hex: number): string => new THREE.Color(hex).toArray().map((value) => value.toFixed(4)).join(', ');

export class SurfaceMaterial extends THREE.MeshStandardMaterial {
  /** Là thuộc tính của material để `disposeObject` dọn cùng sân. */
  readonly detail: THREE.DataArrayTexture;
  readonly paths: THREE.Texture | null;
  private readonly options: SurfaceOptions;

  constructor(options: SurfaceOptions, parameters: THREE.MeshStandardMaterialParameters) {
    super({ metalness: 0, envMapIntensity: ENVIRONMENT.intensity, ...parameters });
    this.options = options;
    this.detail = options.detail;
    this.paths = options.paths?.map ?? null;
  }

  override customProgramCacheKey(): string {
    const { surface, sway, paths, root, fade } = this.options;
    return `surface:${surface}:${sway}:${paths?.size}:${root?.height}:${fade}`;
  }

  override onBeforeCompile(shader: THREE.WebGLProgramParametersWithUniforms): void {
    const { surface, sway, paths, clock, clouds, moss, root, bend, fade } = this.options;
    const isBlade = sway === 'blade';
    shader.uniforms.uDetail = { value: this.detail };
    shader.uniforms.uTime = clock;
    shader.uniforms.uClouds = clouds;
    shader.uniforms.uMoss = moss;
    shader.uniforms.uNoise = { value: NOISE };
    if (root) shader.uniforms.uGround = { value: root.map };
    if (isBlade) {
      shader.uniforms.uBend = bend.map;
      shader.uniforms.uBendSize = bend.size;
    }
    if (paths) shader.uniforms.uPaths = { value: paths.map };
    // Gió: hai nhịp lệch nhau theo vị trí, nên cả vùng không lay đều tăm tắp.
    const wind = sway && /* glsl */ `
      float gust = sin(uTime * ${WIND.speed.toFixed(2)} + place.x * 0.35 + place.z * 0.22) + 0.45 * sin(uTime * ${(WIND.speed * 2.7).toFixed(2)} + place.x * 1.7 + place.z * 1.3);
      transformed.xz += vec2(1.0, 0.35) * gust * ${isBlade ? `${WIND.blade.toFixed(3)} * min(place.y * place.y, 2.0)` : WIND.crown.toFixed(3)};`;
    // Người đi qua hoặc đòn đánh đè cỏ ngả ra và thấp xuống. 127 là không bị đẩy, xem InfluenceField.
    const press = isBlade && /* glsl */ `
      vec2 push = (texture2D(uBend, place.xz / uBendSize + 0.5).rg * 255.0 - 127.0) / 127.0;
      transformed.xz += push * place.y * ${GRASS_BEND.lean.toFixed(3)};
      transformed.y -= length(push) * place.y * ${GRASS_BEND.flatten.toFixed(3)};`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\nvarying vec3 vPlace;${isBlade ? '\nuniform sampler2D uBend;\nuniform float uBendSize;' : ''}`)
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        vec3 place = (modelMatrix * vec4(transformed, 1.0)).xyz;
        ${wind ?? ''}
        ${press || ''}
        vPlace = place;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform mediump sampler2DArray uDetail;
        ${paths ? 'uniform sampler2D uPaths;' : ''}
        varying vec3 vPlace;
        uniform float uTime;
        uniform vec3 uClouds;
        uniform vec4 uMoss;
        ${root ? 'uniform sampler2D uGround;' : ''}
        uniform sampler2D uNoise;
        // Nhiễu giá trị đọc từ ảnh: GPU tự nội suy giữa các ô nên luôn liền mạch. Băm bằng sin() trong shader thì có máy lộ ô vuông.
        float cloudNoise(vec2 p) {
          vec2 cell = floor(p), f = fract(p);
          return textureLod(uNoise, (cell + f * f * (3.0 - 2.0 * f) + 0.5) / ${NOISE_SIZE}.0, 0.0).r;
        }
        const float SCALE[${COUNT}] = float[](${list('scale')});
        const float BUMP[${COUNT}] = float[](${list('bump')});
        const float TONE[${COUNT}] = float[](${list('tone')});
        /** Chiếu theo trục mà mặt phẳng quay về nhiều nhất. Mặt phẳng hẳn nên không cần trộn ba hướng. */
        vec2 project(vec3 facing, int layer, out vec3 along, out vec3 across) {
          if (facing.y > facing.x && facing.y > facing.z) {
            // Thớ gỗ của mặt nằm ngang chạy theo x, sợi rơm trên mái chạy xuôi theo z.
            if (layer == 2) { along = vec3(1.0, 0.0, 0.0); across = vec3(0.0, 0.0, 1.0); return vPlace.xz; }
            along = vec3(0.0, 0.0, 1.0); across = vec3(1.0, 0.0, 0.0); return vPlace.zx;
          }
          across = vec3(0.0, 1.0, 0.0);
          if (facing.x > facing.z) { along = vec3(0.0, 0.0, 1.0); return vPlace.zy; }
          along = vec3(1.0, 0.0, 0.0); return vPlace.xy;
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        ${surface ? `int layer = ${SURFACE_IDS.indexOf(surface)};` : /* glsl */ `
        int layer = ${COUNT};
        ${fade ? '' : `#ifdef USE_COLOR_ALPHA
          layer = int(vColor.a * ${COUNT}.0 + 0.5);
        #endif`}`}
        bool isPlain = layer >= ${COUNT};
        int cell = isPlain ? 0 : layer;
        vec3 along, across;
        vec2 spot = project(abs(cross(dFdx(vPlace), dFdy(vPlace))), cell, along, across);
        vec3 detail = texture(uDetail, vec3(spot * SCALE[cell], float(cell))).xyz * 2.0 - 1.0;
        float bump = isPlain ? 0.0 : BUMP[cell];
        float tone = isPlain ? 0.0 : TONE[cell] * detail.z;
        ${paths ? /* glsl */ `
        float worn = texture2D(uPaths, vec2(vPlace.x, -vPlace.z) / ${paths.size.toFixed(1)} + 0.5).r;
        if (worn > 0.02) {
          vec3 dirt = texture(uDetail, vec3(vPlace.zx * SCALE[3], 3.0)).xyz * 2.0 - 1.0;
          // Cỏ nhô cao thì lấn ra đất, nên mép đường lởm chởm như thật thay vì một đường viền.
          float mask = smoothstep(0.36, 0.6, worn + detail.z * 0.24 - dirt.z * 0.1);
          vec3 earth = mix(vec3(${color(PATH.rim)}), vec3(${color(PATH.color)}), smoothstep(0.4, 0.95, worn)) * diffuse; // Cùng màu nhuộm với cả sân, để đêm tối đều.
          #ifdef USE_COLOR
            earth *= vColor.rgb;
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, earth, mask);
          detail.xy = mix(detail.xy, dirt.xy, mask);
          bump = mix(bump, BUMP[3], mask);
          tone = mix(tone, TONE[3] * dirt.z, mask);
        }` : ''}
        diffuseColor.rgb *= 1.0 + tone;
        // Rêu: mặt đá (ô vân 0) nằm cao hơn sàn và ngửa lên trời, mép loang theo nhiễu.
        if (uMoss.w > 0.0 && layer == 0 && vPlace.y > 0.12) {
          float upward = normalize(cross(dFdx(vPlace), dFdy(vPlace))).y;
          float patchy = cloudNoise(vPlace.xz * 3.2) * 0.65 + cloudNoise(vPlace.xz * 9.0 + 5.0) * 0.35;
          float cover = smoothstep(0.55, 0.74, upward + (patchy - 0.5) * 0.9) * uMoss.w;
          diffuseColor.rgb = mix(diffuseColor.rgb, uMoss.rgb * diffuse * (0.75 + patchy * 0.6), cover);
        }
        ${root ? /* glsl */ `
        if (max(abs(vPlace.x), abs(vPlace.z)) < ${root.half.toFixed(2)}) {
          vec3 soil = texture2D(uGround, vec2(vPlace.x, -vPlace.z) / ${root.tile.toFixed(2)} + 0.5).rgb * diffuse;
          diffuseColor.rgb = mix(soil, diffuseColor.rgb, smoothstep(0.02, ${root.height.toFixed(3)}, vPlace.y));
        }` : ''}
        // Bóng mây: hai lớp nhiễu trôi theo gió. Chỗ râm ngả lam nhẹ.
        if (uClouds.x > 0.0) {
          vec2 drift = (vPlace.xz + vec2(1.0, 0.35) * uTime * uClouds.z) * uClouds.y;
          float cover = smoothstep(0.44, 0.62, cloudNoise(drift) * 0.7 + cloudNoise(drift * 2.3 + 11.0) * 0.3);
          diffuseColor.rgb *= 1.0 - cover * uClouds.x * vec3(1.0, 0.85, 0.6);
        }`)
      // Chỗ lõm giữ bụi nên nhám hơn chỗ lồi.
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - tone * 0.35, 0.3, 1.0);`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        normal = normalize(normal + mat3(viewMatrix) * (along * detail.x + across * detail.y) * bump);`);
  }
}

/** Màu nắng hoặc trăng, và độ sáng của mặt nước. Dùng chung cho mọi mặt nước của sân, đổi được khi trời tối. */
export interface WaterLight {
  sun: { value: THREE.Color };
  tint: { value: THREE.Color };
}

/** Mặt nước. Kênh đỏ của màu đỉnh là độ sâu: 0 ở mép, 1 ở giữa. */
export function createWaterMaterial(detail: THREE.DataArrayTexture, clock: SurfaceClock, sunFrom: readonly [number, number, number], light: WaterLight): THREE.ShaderMaterial {
  const { sparkle, drift } = WATER;
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexColors: true, fog: true,
    vertexShader: /* glsl */ `
      #include <color_pars_vertex>
      #include <fog_pars_vertex>
      varying vec3 vPlace;
      void main() {
        #include <color_vertex>
        vec4 place = modelMatrix * vec4(position, 1.0);
        vPlace = place.xyz;
        vec4 mvPosition = viewMatrix * place;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <color_pars_fragment>
      #include <fog_pars_fragment>
      uniform mediump sampler2DArray uDetail;
      uniform float uTime;
      uniform vec3 uSun;
      uniform vec3 uSunColor;
      uniform vec3 uTint;
      varying vec3 vPlace;
      // Nắng thật chiếu từ phía sau camera nên không phản chiếu vào mắt. Lấp lánh dùng hướng riêng, từ phía xa.
      const vec3 GLINT = vec3(-0.25, 0.79, -0.56);
      vec3 ripple(vec2 at) { return texture(uDetail, vec3(at, 7.0)).xyz * 2.0 - 1.0; }
      void main() {
        float depth = vColor.r;
        vec3 a = ripple(vPlace.xz * ${SURFACES.water.scale.toFixed(3)} + uTime * vec2(${drift[0]}, ${drift[1]}));
        vec3 b = ripple(vPlace.zx * ${(SURFACES.water.scale * 1.9).toFixed(3)} + uTime * vec2(${drift[1]}, ${drift[0]}) * 1.7);
        vec2 slope = (a.xy + b.xy) * ${(SURFACES.water.bump * 0.32).toFixed(3)};
        vec3 normal = normalize(vec3(slope.x, 1.0, slope.y));
        vec3 view = normalize(cameraPosition - vPlace);
        vec3 color = mix(vec3(${color(WATER.shallow)}), vec3(${color(WATER.deep)}), smoothstep(0.05, 0.95, depth + a.z * 0.12));
        color *= 0.85 + 0.35 * max(0.0, dot(normal, uSun)) + (a.z + b.z) * 0.09;
        // Nhìn càng xiên càng thấy trời ấm hắt lên.
        color = mix(color, uSunColor * 0.55, pow(1.0 - max(0.0, dot(normal, view)), 4.0));
        // Bọt ở mép, nhấp nhô ra vào.
        float edge = depth + b.z * 0.05 + sin(uTime * 0.9 + vPlace.x * 1.3) * 0.012;
        color = mix(color, vec3(${color(WATER.foam)}), smoothstep(0.06, 0.02, edge) * 0.6);
        color *= uTint;
        float glint = pow(max(0.0, dot(reflect(-GLINT, normal), view)), ${sparkle.sharpness.toFixed(1)});
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        // Cộng sau tone mapping, để đốm nắng vượt mức 1 và có quầng sáng.
        gl_FragColor.rgb += uSunColor * glint * ${sparkle.strength.toFixed(2)};
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  material.uniforms.uDetail = { value: detail };
  material.uniforms.uTime = clock;
  material.uniforms.uSun = { value: new THREE.Vector3(...sunFrom).normalize() };
  material.uniforms.uSunColor = light.sun;
  material.uniforms.uTint = light.tint;
  return material;
}

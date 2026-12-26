/**
 * @file Đường vẽ của cả game: vẽ cảnh vào một ảnh đệm có khử răng cưa, thêm quầng sáng rồi đưa ra canvas. Giữ luôn mức đồ hoạ và ảnh phản chiếu môi trường.
 * `SandboxEngine` sở hữu và gọi `render` thay cho renderer. Số liệu ở src/data/graphics.ts.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';
import { BLOOM, GRAPHICS, TONE, type GraphicsId } from '../../data/graphics';

const TONE_CURVES = { neutral: THREE.NeutralToneMapping, aces: THREE.ACESFilmicToneMapping } as const;
/** Số mẫu khử răng cưa của ảnh đệm. */
const SAMPLES = 4;
/** Làm mờ ảnh môi trường trước khi lọc, để không có đốm sáng lạ trên đá. */
const ENVIRONMENT_BLUR = 0.04;

/**
 * Ảnh đệm mang màu sRGB và được đánh dấu `isXRRenderTarget`, là cách Three.js vẽ vào ảnh đệm giống hệt vẽ ra canvas: tone
 * mapping theo từng material, và trộn màu trong sRGB. Nhờ vậy cảnh vật có tone mapping mà nhân vật và chiêu giữ nguyên màu.
 * Dùng `EffectComposer` với `OutputPass` thì tone mapping phủ lên tất cả, và mọi chiêu trong suốt đổi độ sáng.
 * Nâng phiên bản Three.js thì kiểm tra lại cờ này trong WebGLPrograms.js.
 */
export class GraphicsPipeline {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
  private readonly copy = new FullScreenQuad(new THREE.ShaderMaterial({
    ...CopyShader, uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms), depthTest: false, depthWrite: false,
  }));
  private environment: THREE.WebGLRenderTarget | null = null;
  private quality = GRAPHICS.high;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    renderer.toneMapping = TONE_CURVES[TONE.curve];
    renderer.toneMappingExposure = TONE.exposure;
    // Mỗi khung hình có nhiều lượt vẽ, nên số liệu được gom lại rồi mới đặt về 0.
    renderer.info.autoReset = false;
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, samples: SAMPLES, stencilBuffer: true, colorSpace: THREE.SRGBColorSpace,
      // Không ai đọc lại độ sâu và stencil. Để Three.js chép chúng ra thì trên Windows mỗi khung hình chậm thêm hơn 10 ms.
      resolveDepthBuffer: false, resolveStencilBuffer: false,
    });
    Object.assign(this.target, { isXRRenderTarget: true });
    this.bloom.renderToScreen = true;
  }

  /** Ánh sáng và phản chiếu của môi trường. Null khi chưa gọi `bakeEnvironment`. */
  get environmentMap(): THREE.Texture | null {
    return this.environment?.texture ?? null;
  }

  setQuality(id: GraphicsId): void {
    this.quality = GRAPHICS[id];
  }

  /** Độ sáng của riêng cảnh vật, so với bình thường. Thứ không đi qua tone mapping thì không đổi. */
  setExposure(scale: number): void {
    this.renderer.toneMappingExposure = TONE.exposure * scale;
  }

  /** Vẽ ảnh môi trường. Gọi lại sau khi mất WebGL context, vì ảnh này chỉ nằm trên GPU. */
  bakeEnvironment(): THREE.Texture {
    const generator = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environment?.dispose();
    this.environment = generator.fromScene(room, ENVIRONMENT_BLUR);
    room.dispose();
    generator.dispose();
    return this.environment.texture;
  }

  /** Mọi thứ đang có trong `scene`, trừ `scenery`, giữ nguyên màu gốc: không đi qua tone mapping. */
  keepColors(scene: THREE.Scene, ...scenery: readonly THREE.Object3D[]): void {
    for (const child of scene.children) {
      if (scenery.includes(child)) continue;
      child.traverse((object) => {
        const { material } = object as THREE.Mesh;
        for (const each of Array.isArray(material) ? material : [material]) if (each) each.toneMapped = false;
      });
    }
  }

  setSize(width: number, height: number): void {
    const { renderer, target } = this;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality.pixelRatio));
    renderer.setSize(width, height, false);
    const { x, y } = renderer.getDrawingBufferSize(new THREE.Vector2());
    target.setSize(x, y);
    // Tắt quầng sáng thì trả lại bộ nhớ của các ảnh đệm của nó.
    if (this.quality.hasBloom) this.bloom.setSize(x, y);
    else this.bloom.setSize(2, 2);
  }

  /** Compile shader đúng như lúc vẽ vào ảnh đệm. */
  compile(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.setRenderTarget(this.target);
    this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(null);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const { renderer, target, bloom, copy } = this;
    renderer.info.reset();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    // Ảnh đệm đã là màu cuối cùng, nên các lượt sau chép nguyên giá trị.
    const { toneMapping, outputColorSpace } = renderer;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    if (this.quality.hasBloom) bloom.render(renderer, target, target, 0, false);
    else {
      const material = copy.material as THREE.ShaderMaterial;
      material.uniforms.tDiffuse.value = target.texture;
      copy.render(renderer);
    }
    renderer.toneMapping = toneMapping;
    renderer.outputColorSpace = outputColorSpace;
  }

  dispose(): void {
    this.target.dispose();
    this.bloom.dispose();
    (this.copy.material as THREE.ShaderMaterial).dispose();
    this.copy.dispose();
    this.environment?.dispose();
    this.environment = null;
  }
}

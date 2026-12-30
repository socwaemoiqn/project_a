/**
 * @file Bóng soi trên sàn của sân Tâm Hải: vẽ thêm một lượt những gì đứng trên sàn (nhân vật, Tâm ma, hiệu ứng) lật xuống dưới, rồi phủ mờ lên mặt đài và mặt nước.
 * Không dùng `Reflector` của Three.js, vì sprite ngả về phía camera nên gương phẳng làm bóng của chúng bẹp mất; ở đây phép lật được xô nghiêng bù lại. `mindSeaModel.ts` tạo nó.
 */
import * as THREE from 'three';
import { MIND_SEA } from '../../data/mindSea';

/** Cạnh ảnh bóng soi. */
const PIXELS = 768;
/** Cạnh tấm phủ, đủ kín khung hình. */
const SIZE = 70;
/** Phải bằng `PITCH_FACTOR` trong ModularCharacterRig: sprite ngả ra sau chừng này phần góc nhìn xuống của camera. */
const PITCH_FACTOR = 0.45;

export interface MirrorFloor {
  mesh: THREE.Mesh;
  /** @param radius mép đài: trong là đá soi mờ, ngoài là nước soi rõ */
  update: (time: number, radius: number) => void;
  dispose: () => void;
}

/** @param own nhánh scene của chính sân, không soi vào bóng */
export function createMirrorFloor(own: THREE.Object3D): MirrorFloor {
  const target = new THREE.WebGLRenderTarget(PIXELS, PIXELS, { stencilBuffer: true }); // Bóng xuyên quái của nhân vật cần stencil.
  const virtual = new THREE.PerspectiveCamera();
  virtual.matrixAutoUpdate = virtual.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4();
  const forward = new THREE.Vector3();
  const clearColor = new THREE.Color();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      tMirror: { value: target.texture }, uTime: { value: 0 }, uRadius: { value: MIND_SEA.radius },
      uStrength: { value: new THREE.Vector2(MIND_SEA.reflection.floor, MIND_SEA.reflection.water) },
    },
    vertexShader: /* glsl */ `
      varying vec4 vClip;
      varying vec2 vFloor;
      void main() {
        vFloor = (modelMatrix * vec4(position, 1.0)).xz;
        gl_Position = vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMirror;
      uniform float uTime, uRadius;
      uniform vec2 uStrength;
      varying vec4 vClip;
      varying vec2 vFloor;
      void main() {
        float outside = smoothstep(uRadius - 0.1, uRadius + 0.6, length(vFloor));
        vec2 at = vClip.xy / vClip.w * 0.5 + 0.5;
        // Mặt nước gợn làm bóng rung, mặt đài thì phẳng như gương.
        at.x += sin(vFloor.y * 7.0 + uTime * 1.6) * mix(0.0006, 0.004, outside);
        vec4 mirrored = texture2D(tMirror, at);
        gl_FragColor = vec4(mirrored.rgb, mirrored.a * mix(uStrength.x, uStrength.y, outside));
        #include <colorspace_fragment>
      }
    `,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), material);
  mesh.position.y = 0.004; // Trên mặt đài, dưới dấu trên sàn và vùng cảnh báo.
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;

  mesh.onBeforeRender = (renderer, scene, camera) => {
    camera.getWorldDirection(forward);
    const lean = Math.tan(Math.asin(THREE.MathUtils.clamp(-forward.y, -1, 1)) * PITCH_FACTOR);
    const flat = Math.hypot(forward.x, forward.z) || 1;
    const shearX = (-2 * lean * forward.x) / flat;
    const shearZ = (-2 * lean * forward.z) / flat;
    flip.set(1, shearX, 0, 0, 0, -1, 0, 0, 0, shearZ, 1, 0, 0, 0, 0, 1);
    virtual.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip);
    virtual.matrixWorld.copy(virtual.matrixWorldInverse).invert();
    virtual.projectionMatrix.copy(camera.projectionMatrix);
    virtual.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    virtual.layers.mask = camera.layers.mask;

    const previousTarget = renderer.getRenderTarget();
    const background = (scene as THREE.Scene).background;
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.getClearColor(clearColor);
    const clearAlpha = renderer.getClearAlpha();
    own.visible = mesh.visible = false;
    (scene as THREE.Scene).background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, virtual);
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(clearColor, clearAlpha);
    renderer.shadowMap.autoUpdate = shadows;
    (scene as THREE.Scene).background = background;
    own.visible = mesh.visible = true;
  };

  return {
    mesh,
    update: (time, radius) => {
      material.uniforms.uTime.value = time;
      material.uniforms.uRadius.value = radius;
    },
    dispose: () => target.dispose(),
  };
}

/**
 * @file Giải phóng tài nguyên GPU của cả một nhánh scene.
 * `SandboxEngine` dùng khi đóng game, `ArenaBuilder` dùng khi thay sân vẽ bằng code bằng sân nạp từ file.
 */
import * as THREE from 'three';

/** Dispose geometry, material và texture của material nằm dưới `root`. */
export function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
    if (object instanceof THREE.InstancedMesh) object.dispose();
    // Mọi `Sprite` dùng chung một geometry của Three.js.
    if (object instanceof THREE.Mesh) (object.geometry as THREE.BufferGeometry).dispose();
    const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      // Ảnh của một ảnh đệm (như phản chiếu môi trường) dùng chung cho nhiều sân, nơi tạo ra nó tự dọn.
      for (const value of Object.values(material)) if (value instanceof THREE.Texture && !value.isRenderTargetTexture) value.dispose();
      // Texture của ShaderMaterial nằm trong uniforms, không phải thuộc tính trực tiếp của material.
      if (material instanceof THREE.ShaderMaterial) {
        for (const { value } of Object.values(material.uniforms)) if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
  root.clear();
}

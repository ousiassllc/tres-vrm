import type { Object3D, Material, BufferGeometry, Texture } from 'three';

function disposeMaterial(mat: Material): void {
  for (const [, value] of Object.entries(mat)) {
    if (value && typeof value === 'object' && 'isTexture' in value && value.isTexture) {
      try {
        (value as Texture).dispose();
      } catch {
        // noop
      }
    }
  }
  try {
    mat.dispose();
  } catch {
    // noop
  }
}

export function disposeObject3D(root: Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    const mesh = obj as Object3D & {
      geometry?: BufferGeometry;
      material?: Material | Material[];
    };
    if (mesh.geometry) {
      try {
        mesh.geometry.dispose();
      } catch {
        // noop
      }
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) disposeMaterial(m);
    }
  });
  if (root.parent) root.parent.remove(root);
}

export function safeDispose<T extends { dispose?: () => void }>(target: T | null | undefined): void {
  if (!target) return;
  try {
    target.dispose?.();
  } catch {
    // noop
  }
}

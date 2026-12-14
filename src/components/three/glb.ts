import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** the stage lights are strong: this keeps the CLAAS green and the straw from washing out */
const TONE: Record<string, THREE.Color> = {
  CP_lime: new THREE.Color().setRGB(0.55, 0.53, 0.17),
  CP_straw: new THREE.Color().setRGB(0.6, 0.54, 0.42),
};

/** loads the Blender models; nothing is added once the explorer is gone */
export function models() {
  let gone = false;
  const lenses: THREE.MeshStandardMaterial[] = [];
  return {
    lenses,
    load(url: string, use: (part: (n: string) => THREE.Object3D, scene: THREE.Group) => void) {
      new GLTFLoader().load(url, ({ scene }) => {
        scene.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (gone) {
            mesh.geometry.dispose();
            mat.dispose();
            return;
          }
          mesh.castShadow = mesh.receiveShadow = true;
          if (["CP_decal", "CP_label", "CP_glass"].includes(mat.name)) mesh.castShadow = false;
          mat.envMapIntensity = 0.85;
          if (TONE[mat.name] && !mat.userData.toned) {
            mat.userData.toned = true; // the paint is shared by many parts
            mat.color.multiply(TONE[mat.name]);
          }
          if (mat.name === "CP_concrete") mat.color.setScalar(0.42); // weathered, so the zinc stays the brightest thing
          for (const tex of [mat.map, mat.roughnessMap]) if (tex) tex.anisotropy = 8;
          if (mat.name === "CP_art") mat.color.setScalar(0.5); // keeps the pale control face behind the white copy
          if (mat.name === "CP_lens") lenses.push(mat);
        });
        if (!gone) use((n) => scene.getObjectByName(n)!, scene);
      });
    },
    blink(time: number) {
      for (const l of lenses) l.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(time * 4));
    },
    stop() {
      gone = true;
    },
  };
}

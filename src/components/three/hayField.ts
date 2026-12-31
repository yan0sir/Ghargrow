import * as THREE from "three";

/**
 * The field from the category stage (scripts/claas/field_turn.py) for a live scene: a mown strip of cut hay running
 * along x, with alfalfa standing on both sides. The ground is two repeating pictures (scripts/claas/field_tiles.py),
 * with real leaves along the edges of the strip. Measured in metres; the group is scaled to suit the machine on it.
 */
const TILE = 7;
const REACH = 70;
/** brings the scene's light back to what the pictures were rendered in; part of it glows so that shadows stay soft */
const SUNLIT = new THREE.Color().setRGB(0.76, 0.88, 1.16); // cooler, as the scene's sun is warm
const GLOW = 0.36;

export function hayField(small: boolean) {
  const loader = new THREE.TextureLoader();
  const ground = (name: string) => {
    const tex = loader.load(`/media/planner/${name}.webp`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    const mat = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex });
    mat.color.copy(SUNLIT);
    mat.emissive.setScalar(GLOW);
    return mat;
  };
  const hay = ground("hay");
  const green = ground("alfalfa");
  const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  leaf.color.setRGB(0.93, 1.02, 1.4);
  // both faces of a leaf are lit from the sky; by default the underside would turn black
  leaf.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;");
  };

  /** a flat stretch of ground whose picture keeps its real size */
  const sheet = (z0: number, z1: number, y: number, mat: THREE.Material) => {
    const g = new THREE.PlaneGeometry(REACH * 2, z1 - z0).rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const mid = (z0 + z1) / 2;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / TILE, (pos.getZ(i) + mid) / TILE);
    const m = new THREE.Mesh(g, mat);
    m.position.set(0, y, mid);
    m.receiveShadow = true;
    return m;
  };

  /** pointed leaves leaning every way, thickest where the alfalfa meets the strip */
  const leaves = (half: number) => {
    const n = small ? 22000 : 46000;
    const at = new Float32Array(n * 12);
    const up = new Float32Array(n * 12);
    const col = new Float32Array(n * 12);
    const idx = new Uint32Array(n * 6);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < n; i++) {
      const x = (rnd() - 0.5) * 2 * 26 * (0.35 + 0.65 * rnd());
      const z = (half + rnd() * 0.22 + 9 * rnd() ** 2.6) * (rnd() < 0.5 ? -1 : 1);
      const t = rnd() * 6.283;
      const len = 0.19 * (0.6 + 0.7 * rnd());
      const y = 0.54 * (0.12 + 0.82 * rnd());
      const tip = y + len * 0.5 * rnd();
      const [dx, dz] = [Math.cos(t) * len, Math.sin(t) * len];
      const [sx, sz] = [-Math.sin(t) * 0.036, Math.cos(t) * 0.036];
      at.set([x, y * 0.9, z, x + dx / 2 + sx, (y + tip) / 2, z + dz / 2 + sz, x + dx, tip, z + dz, x + dx / 2 - sx, (y + tip) / 2, z + dz / 2 - sz], i * 12);
      const k = 0.6 * rnd() + 0.4 * (y / 0.54);
      for (let v = 0; v < 4; v++) {
        up.set([0, 1, 0], (i * 4 + v) * 3);
        col.set([1.9 * (0.032 + 0.138 * k), 1.9 * (0.08 + 0.22 * k), 1.9 * (0.013 + 0.037 * k)], (i * 4 + v) * 3);
      }
      idx.set([0, 1, 2, 0, 2, 3].map((v) => v + i * 4), i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(up, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, leaf);
    m.receiveShadow = true;
    return m;
  };

  const group = new THREE.Group();
  const clear = () => {
    for (const o of [...group.children]) {
      (o as THREE.Mesh).geometry.dispose();
      group.remove(o);
    }
  };
  return {
    group,
    /** lays the field out for a machine: half the strip's width, and the size of a metre in the scene */
    lay(half: number, metre: number) {
      clear();
      group.scale.setScalar(metre);
      group.add(sheet(-half - 0.3, half + 0.3, 0, hay), sheet(half + 0.12, REACH, 0.26, green), sheet(-REACH, -half - 0.12, 0.26, green), leaves(half));
    },
    dispose() {
      clear();
      for (const m of [hay, green]) {
        m.map?.dispose();
        m.dispose();
      }
      leaf.dispose();
    },
  };
}

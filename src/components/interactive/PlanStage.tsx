"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { hayField } from "@/components/three/hayField";
import { BUILD, shortPivotRig, type Rig, type RigKind } from "@/components/product/rigs";

/**
 * The planner's 3D view: one suggested machine at a time, turning slowly and free to drag round.
 * It uses the same models as the product pages (product/rigs.ts), held on their overview.
 * It stands in the same field as the category stage further up the page (CategoryAccordion.tsx), which turns with it.
 * Whatever its size, the machine is framed from its own bounds so that no angle it shows is cropped;
 * pivots, which are far longer than they are high, swing gently side-on instead of turning right round.
 */
type Shown = { rig: Rig; table: THREE.Group; ready: boolean; long: boolean; angle: number; box: THREE.Box3; dir: THREE.Vector3 };

/** the Blender parts of a machine (the rigs add effects of their own, which must not count towards its size) */
const isPart = (o: THREE.Object3D) => {
  const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
  if (!(o as THREE.Mesh).isMesh || Array.isArray(mat) || !mat?.name.startsWith("CP_")) return false;
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
};

export default function PlanStage({ kind, name, hint, loading }: { kind: RigKind; name: string; hint: string; loading: string }) {
  const host = useRef<HTMLDivElement>(null);
  const show = useRef<((k: RigKind) => void) | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // no WebGL: the list beside it still says it all
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.add(new THREE.HemisphereLight(0xf4f1e6, 0x3a4320, 0.6));
    const key = new THREE.DirectionalLight(0xfff4e0, 2.6);
    key.position.set(6, 10, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 45 });
    scene.add(key);
    const field = hayField(window.matchMedia("(max-width: 767px)").matches);
    scene.add(field.group);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** how far above the ground the camera looks from: high enough that only field shows behind the machine */
    const ABOVE = (26 * Math.PI) / 180;
    let now: Shown | null = null;
    let drag = 0,
      spin = 0;

    const drop = (s: Shown) => {
      s.rig.dispose?.();
      scene.remove(s.table);
      s.table.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        for (const x of mats) {
          const std = x as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.roughnessMap?.dispose();
          std.normalMap?.dispose();
          x.dispose();
        }
      });
    };

    show.current = (k) => {
      if (now) drop(now);
      const rig = k === "pivot" ? shortPivotRig() : BUILD[k]();
      const table = new THREE.Group();
      table.scale.setScalar(rig.scale);
      rig.root.position.copy(rig.offset);
      table.add(rig.root);
      table.visible = false;
      scene.add(table);
      const pose = rig.poses[0];
      const dir = pose.pos.clone().sub(pose.tgt.clone().multiplyScalar(rig.scale));
      dir.setY(0).normalize().multiplyScalar(Math.cos(ABOVE)).setY(Math.sin(ABOVE));
      field.group.visible = false;
      now = { rig, table, ready: false, long: false, angle: 0, box: new THREE.Box3(), dir };
      drag = spin = 0;
      setReady(false);
    };

    /** the closest the camera can stand with every angle the machine shows still inside the frame */
    const frame = (s: Shown) => {
      const mid = s.box.getCenter(new THREE.Vector3());
      const at = new THREE.Vector3(0, mid.y, 0);
      const pts: THREE.Vector3[] = [];
      const y = new THREE.Vector3(0, 1, 0);
      const turns = s.long ? [-0.3, 0, 0.3] : Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
      for (const a of turns)
        for (let i = 0; i < 8; i++)
          pts.push(new THREE.Vector3(i & 1 ? s.box.max.x : s.box.min.x, i & 2 ? s.box.max.y : s.box.min.y, i & 4 ? s.box.max.z : s.box.min.z).applyAxisAngle(y, a));
      const p = new THREE.Vector3();
      let near = 1,
        far = 200;
      for (let n = 0; n < 18; n++) {
        const d = (near + far) / 2;
        camera.position.copy(at).addScaledVector(s.dir, d);
        camera.lookAt(at);
        camera.updateMatrixWorld();
        const fits = pts.every((q) => {
          p.copy(q).applyMatrix4(camera.matrixWorldInverse);
          if (p.z > -0.2) return false;
          p.applyMatrix4(camera.projectionMatrix);
          return Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.94;
        });
        if (fits) far = d;
        else near = d;
      }
      camera.position.copy(at).addScaledVector(s.dir, far);
      camera.lookAt(at);
    };

    const size = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (now?.ready) frame(now);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let held = false,
      lastX = 0;
    const down = (e: PointerEvent) => {
      held = true;
      lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      drag += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    };
    const up = () => (held = false);
    const keys = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      drag += e.key === "ArrowLeft" ? -0.25 : 0.25;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", keys);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const clock = new THREE.Clock();
    const zero = [0, 0, 0, 0, 0];
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      if (!visible || !now) return;
      const s = now;
      s.rig.update({ time: clock.elapsedTime, dt: still ? 0 : dt, f: 0, e: zero, outs: zero, o: 0 });
      if (!s.ready) {
        // the file has arrived once its parts are in the scene
        const parts: THREE.Object3D[] = [];
        s.table.visible = true;
        s.table.rotation.y = 0;
        s.table.updateMatrixWorld(true);
        s.rig.root.traverse((o) => void (isPart(o) && parts.push(o)));
        if (!parts.length) {
          s.table.visible = false;
          renderer.render(scene, camera);
          return;
        }
        for (const o of parts) s.box.union(new THREE.Box3().setFromObject(o));
        // turn about its own middle, standing on the floor
        const mid = s.box.getCenter(new THREE.Vector3());
        const move = new THREE.Vector3(-mid.x, -s.box.min.y, -mid.z);
        s.rig.root.position.addScaledVector(move, 1 / s.rig.scale);
        s.box.translate(move);
        const d = s.box.getSize(new THREE.Vector3());
        s.long = d.x > 5 * Math.max(d.y, d.z);
        s.ready = true;
        frame(s);
        const metre = camera.position.length() / 15;
        field.lay(d.z / 2 / metre + 1.7, metre);
        field.group.visible = true;
        setReady(true);
      }
      if (!still && !held) spin += dt;
      s.table.rotation.y = drag + (s.long ? Math.sin(spin * 0.35) * 0.3 : spin * 0.35);
      field.group.rotation.y = s.table.rotation.y;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      show.current = null;
      if (now) drop(now);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", keys);
      field.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    show.current?.(kind);
  }, [kind]);

  return (
    <div
      ref={host}
      tabIndex={0}
      role="img"
      aria-label={`${name}. ${hint}`}
      className="relative size-full cursor-grab rounded-card [&_canvas]:rounded-[inherit] touch-pan-y border border-ink-900/15 bg-[#56743a] select-none focus-visible:-outline-offset-4! focus-visible:outline-2 focus-visible:outline-sand-50 active:cursor-grabbing"
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 rounded-b-[inherit] bg-linear-to-t from-ink-900/80 to-transparent" />
      {/* green dots centred on the corners, half in and half out, as on the category stage */}
      {["-start-[7px] -top-[7px]", "-end-[7px] -top-[7px]", "-start-[7px] -bottom-[7px]", "-end-[7px] -bottom-[7px]"].map((p) => (
        <span key={p} aria-hidden className={`absolute size-3 rounded-full bg-green-700 ${p}`} />
      ))}
      <p aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-mono text-[13px] text-sand-50">
        {ready ? hint : loading}
      </p>
    </div>
  );
}

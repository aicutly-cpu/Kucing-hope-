// HOPE extension — SET "hopeHouse": the grandfather's small old house. Living room (L), hall, wardrobe room (W) with the
// loose floorboard and the hidden cavity, and his bedroom (K). Plastered walls over a wooden wainscot, plank floors,
// a ceiling that casts no shadow (so the look's key light still reaches the room, as through the windows).
// Animated parts are driven by keyframe tracks in the shot's setParams (pure functions of the local frame):
//   doorFront / doorK / doorW: 0 = shut .. 1 = open    plank: 0 = flat .. 1 = lifted    clock: minute-hand turns
import * as THREE from "three";
import { evalTrack, type Key } from "../core/ease";
import { rng } from "../core/rng";
import type { Vfx } from "../vfx";
import * as Y from "../../hope/layout";

export type HouseParams = {
  /** "day" | "dusk" | "night": window colours and the table lamp */
  time: "day" | "dusk" | "night";
  rainOnWindows: boolean;
  doorFront?: Key[]; doorK?: Key[]; doorW?: Key[]; plank?: Key[]; clock?: Key[];
  /** show the cavity under the loose plank lit from inside (the under-floor reveal) */
  cavityLight?: number;
};
export const HOUSE_DEFAULTS: HouseParams = { time: "day", rainOnWindows: false };

const tex = (w: number, h: number, repeat: [number, number], draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
};
const planks = (seed: number) => tex(512, 512, [1, 1], (g) => {
  const r = rng(seed), base = ["#9a6a3c", "#a8774a", "#8f5f34", "#b0804f"];
  for (let i = 0; i < 8; i++) {
    g.fillStyle = base[Math.floor(r() * base.length)]; g.fillRect(i * 64, 0, 64, 512);
    g.fillStyle = "rgba(60,35,15,0.18)"; for (let k = 0; k < 6; k++) g.fillRect(i * 64 + r() * 60, 0, 2, 512);
    g.fillStyle = "#4a2e18"; g.fillRect(i * 64, 0, 3, 512);
    const cut = r() * 512; g.fillRect(i * 64, cut, 64, 3);
  }
});
const plaster = (color: string, seed: number) => tex(256, 256, [1, 1], (g) => {
  const r = rng(seed); g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${(r() * 0.05).toFixed(3)})`; g.fillRect(r() * 256, r() * 256, 3 + r() * 8, 3 + r() * 8); }
  // faint vertical wallpaper stripes
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(120,90,60,0.06)"; g.fillRect(x, 0, 10, 256); }
});

export const buildHopeHouse = (scene: THREE.Scene, p: HouseParams, seed: number): Vfx[] => {
  const root = new THREE.Group(); root.name = "hopeHouse"; scene.add(root);
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
  const wallTex = plaster("#e7d9c0", seed), wall = std({ map: wallTex }), wainscot = std({ color: "#6e4a2e" }), trim = std({ color: "#4e321e" });
  const floorTex = planks(seed + 1); floorTex.repeat.set(5, 5);
  const floorM = std({ map: floorTex, roughness: 0.75 }), ceilM = std({ color: "#d8ccb6" });
  const add = (o: THREE.Object3D, parent: THREE.Object3D = root) => { parent.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, cast = true, parent: THREE.Object3D = root) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true;
    return add(mesh, parent) as THREE.Mesh;
  };
  const T = Y.T, H = Y.H;

  // ---- floor (one slab, with a hole for the loose plank in W) and the cavity under it
  const slab = (x0: number, x1: number, z0: number, z1: number) => {
    const m = box(x1 - x0, 0.4, z1 - z0, floorM, (x0 + x1) / 2, -0.2, (z0 + z1) / 2, false);
    const t = floorTex.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / 6, (z1 - z0) / 6); m.material = std({ map: t, roughness: 0.75 });
  };
  const P = Y.PLANK;
  slab(-16, 24, -20, -8);              // bedroom K strip (and beyond, under nothing)
  slab(-16, 10, -8, 8);                // living room + hall
  slab(10, P.x0, -8, 8); slab(P.x1, 24, -8, 8); slab(P.x0, P.x1, -8, P.z0); slab(P.x0, P.x1, P.z1, 8);
  const cavM = std({ color: "#3a2a1e" }), D = Y.CAVITY_DEPTH;
  box(1.6, 0.1, 4.4, cavM, (P.x0 + P.x1) / 2, -D - 0.05, (P.z0 + P.z1) / 2, false);
  box(0.1, D, 4.4, cavM, P.x0 - 0.2, -D / 2, (P.z0 + P.z1) / 2, false); box(0.1, D, 4.4, cavM, P.x1 + 0.2, -D / 2, (P.z0 + P.z1) / 2, false);
  box(1.6, D, 0.1, cavM, (P.x0 + P.x1) / 2, -D / 2, P.z0 - 0.2, false); box(1.6, D, 0.1, cavM, (P.x0 + P.x1) / 2, -D / 2, P.z1 + 0.2, false);
  const cavLight = new THREE.PointLight("#ffcf8a", (p.cavityLight ?? 0) * 8, 5, 2); cavLight.position.set((P.x0 + P.x1) / 2, -0.7, (P.z0 + P.z1) / 2); add(cavLight);
  // the loose plank: hinged on its x1 edge (the wardrobe side); the x0 edge, where the thief kneels, lifts up
  const plankPivot = add(new THREE.Group()) as THREE.Group; plankPivot.position.set(P.x1, 0, (P.z0 + P.z1) / 2);
  const pt = floorTex.clone(); pt.needsUpdate = true; pt.repeat.set(0.2, 0.7);
  const plank = box(P.x1 - P.x0 - 0.04, 0.36, P.z1 - P.z0 - 0.04, std({ map: pt, color: "#d0b090", roughness: 0.75 }), -(P.x1 - P.x0) / 2, -0.18, 0, true, plankPivot);
  plank.name = "loosePlank";
  // ceiling: never blocks the key light
  const ceil = box(40, 0.3, 28, ceilM, 4, H + 0.15, -6, false); ceil.receiveShadow = false;

  // ---- walls: a wall is plaster above a wainscot band; openings are left out by splitting segments
  const wallX = (x: number, z0: number, z1: number) => { // a wall along z at x
    if (z1 - z0 < 0.01) return;
    box(T, H, z1 - z0, wall, x, H / 2, (z0 + z1) / 2, false);
    box(T + 0.08, 3, z1 - z0, wainscot, x, 1.5, (z0 + z1) / 2, false);
    box(T + 0.14, 0.2, z1 - z0, trim, x, 3.05, (z0 + z1) / 2, false);
  };
  const wallZ = (z: number, x0: number, x1: number) => {
    if (x1 - x0 < 0.01) return;
    box(x1 - x0, H, T, wall, (x0 + x1) / 2, H / 2, z, false);
    box(x1 - x0, 3, T + 0.08, wainscot, (x0 + x1) / 2, 1.5, z, false);
    box(x1 - x0, 0.2, T + 0.14, trim, (x0 + x1) / 2, 3.05, z, false);
  };
  const lintelX = (x: number, z0: number, z1: number, y0: number) => box(T, H - y0, z1 - z0, wall, x, (H + y0) / 2, (z0 + z1) / 2, false);
  const lintelZ = (z: number, x0: number, x1: number, y0: number) => box(x1 - x0, H - y0, T, wall, (x0 + x1) / 2, (H + y0) / 2, z, false);
  const frameZ = (z: number, x0: number, x1: number, y1: number) => { box(0.3, y1, T + 0.2, trim, x0 - 0.15, y1 / 2, z); box(0.3, y1, T + 0.2, trim, x1 + 0.15, y1 / 2, z); box(x1 - x0 + 0.6, 0.3, T + 0.2, trim, (x0 + x1) / 2, y1 + 0.15, z); };
  const frameX = (x: number, z0: number, z1: number, y1: number) => { box(T + 0.2, y1, 0.3, trim, x, y1 / 2, z0 - 0.15); box(T + 0.2, y1, 0.3, trim, x, y1 / 2, z1 + 0.15); box(T + 0.2, 0.3, z1 - z0 + 0.6, trim, x, y1 + 0.15, (z0 + z1) / 2); };

  // living room L
  const wl = Y.WINDOW_L, dh = 7.5;
  wallX(Y.L.x0, Y.L.z0, wl.z0); wallX(Y.L.x0, wl.z1, Y.L.z1);
  box(T, wl.y0, wl.z1 - wl.z0, wall, Y.L.x0, wl.y0 / 2, (wl.z0 + wl.z1) / 2, false); box(T + 0.08, 3, wl.z1 - wl.z0, wainscot, Y.L.x0, 1.5, (wl.z0 + wl.z1) / 2, false);
  lintelX(Y.L.x0, wl.z0, wl.z1, wl.y1);
  const fd = Y.DOOR_FRONT, kd = Y.DOOR_K;
  wallZ(Y.L.z1, Y.L.x0, fd.hinge[0]); wallZ(Y.L.z1, fd.hinge[0] + fd.width, Y.L.x1); lintelZ(Y.L.z1, fd.hinge[0], fd.hinge[0] + fd.width, dh); frameZ(Y.L.z1, fd.hinge[0], fd.hinge[0] + fd.width, dh);
  wallZ(Y.L.z0, Y.L.x0, kd.hinge[0]); wallZ(Y.L.z0, kd.hinge[0] + kd.width, Y.HALL.x1 + 14); lintelZ(Y.L.z0, kd.hinge[0], kd.hinge[0] + kd.width, dh); frameZ(Y.L.z0, kd.hinge[0], kd.hinge[0] + kd.width, dh);
  wallX(Y.L.x1, Y.L.z0, Y.HALL.z0); wallX(Y.L.x1, Y.HALL.z1, Y.L.z1); lintelX(Y.L.x1, Y.HALL.z0, Y.HALL.z1, 8);
  // hall
  wallZ(Y.HALL.z0, Y.HALL.x0, Y.HALL.x1); wallZ(Y.HALL.z1, Y.HALL.x0, Y.HALL.x1);
  // wardrobe room W (its back wall z = -8 is shared with the long wall above; its window is cut below)
  const wd = Y.DOOR_W;
  wallX(Y.W.x0, Y.W.z0, wd.hinge[1]); wallX(Y.W.x0, wd.hinge[1] + wd.width, Y.W.z1); lintelX(Y.W.x0, wd.hinge[1], wd.hinge[1] + wd.width, dh); frameX(Y.W.x0, wd.hinge[1], wd.hinge[1] + wd.width, dh);
  wallX(Y.W.x1, Y.W.z0, Y.W.z1); wallZ(Y.W.z1, Y.W.x0, Y.W.x1);
  // bedroom K
  wallX(Y.K.x0, Y.K.z0, Y.K.z1); wallX(Y.K.x1, Y.K.z0, Y.K.z1); wallZ(Y.K.z0, Y.K.x0, Y.K.x1);

  // ---- windows: a glowing pane behind a wooden frame with a cross
  const sky = p.time === "night" ? "#1a2a4a" : p.time === "dusk" ? "#e8935a" : p.rainOnWindows ? "#9aa6b8" : "#cfe0f0";
  const paneM = new THREE.MeshBasicMaterial({ map: tex(128, 128, [1, 1], (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, sky); grd.addColorStop(1, p.time === "night" ? "#0c1426" : "#e8eef4"); g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    if (p.rainOnWindows) { const r = rng(seed + 9); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1.5; for (let i = 0; i < 40; i++) { const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 8 + r() * 10); g.stroke(); } }
    if (p.time === "night") { g.fillStyle = "#f4f0d8"; g.beginPath(); g.arc(92, 30, 10, 0, Math.PI * 2); g.fill(); }
  }), toneMapped: false });
  const windowOn = (axis: "x" | "z", at: number, a0: number, a1: number, y0: number, y1: number, inward: number) => {
    const w = a1 - a0, h = y1 - y0, c = (a0 + a1) / 2, cy = (y0 + y1) / 2;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneM);
    if (axis === "x") { pane.position.set(at + inward * 0.05, cy, c); pane.rotation.y = inward > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { pane.position.set(c, cy, at + inward * 0.25); pane.rotation.y = inward > 0 ? 0 : Math.PI; }
    add(pane);
    const fm = trim, th = 0.25;
    if (axis === "x") {
      const x = at + inward * 0.12;
      box(0.2, h + th * 2, th, fm, x, cy, a0 - th / 2); box(0.2, h + th * 2, th, fm, x, cy, a1 + th / 2);
      box(0.2, th, w, fm, x, y0 - th / 2, c); box(0.2, th, w, fm, x, y1 + th / 2, c);
      box(0.12, h, 0.12, fm, x, cy, c); box(0.12, 0.12, w, fm, x, cy, c);
      box(0.6, 0.15, w + 0.6, fm, x + inward * 0.2, y0 - 0.3, c); // sill
    } else {
      const z = at + inward * 0.32;
      box(th, h + th * 2, 0.2, fm, a0 - th / 2, cy, z); box(th, h + th * 2, 0.2, fm, a1 + th / 2, cy, z);
      box(w, th, 0.2, fm, c, y0 - th / 2, z); box(w, th, 0.2, fm, c, y1 + th / 2, z);
      box(0.12, h, 0.12, fm, c, cy, z); box(w, 0.12, 0.12, fm, c, cy, z);
    }
    // curtains
    const cur = std({ color: "#8a3a3a" });
    if (axis === "x") { const x = at + inward * 0.35; box(0.15, h + 1, 0.9, cur, x, cy + 0.3, a0 - 0.5); box(0.15, h + 1, 0.9, cur, x, cy + 0.3, a1 + 0.5); }
    else { const z = at + inward * 0.45; box(0.9, h + 1, 0.15, cur, a0 - 0.5, cy + 0.3, z); box(0.9, h + 1, 0.15, cur, a1 + 0.5, cy + 0.3, z); }
  };
  windowOn("x", Y.L.x0, wl.z0, wl.z1, wl.y0, wl.y1, 1);
  windowOn("z", Y.K.z0, Y.WINDOW_K.x0, Y.WINDOW_K.x1, Y.WINDOW_K.y0, Y.WINDOW_K.y1, 1);
  windowOn("z", Y.W.z0, Y.WINDOW_W.x0, Y.WINDOW_W.x1, Y.WINDOW_W.y0, Y.WINDOW_W.y1, 1);

  // ---- furniture: living room
  const fabric = std({ color: "#6b7f5a" }), fabricDark = std({ color: "#55684a" }), wood = std({ color: "#7a5232" }), woodDark = std({ color: "#5a3a22" });
  const chair = new THREE.Group(); add(chair); chair.position.set(Y.ARMCHAIR.x, 0, Y.ARMCHAIR.z); chair.rotation.y = THREE.MathUtils.degToRad(Y.ARMCHAIR.yaw);
  box(3.0, Y.ARMCHAIR.seat - 0.1, 2.8, fabricDark, 0, (Y.ARMCHAIR.seat - 0.1) / 2, 0.6, true, chair);      // seat block
  box(3.0, 0.3, 2.8, fabric, 0, Y.ARMCHAIR.seat - 0.15, 0.6, true, chair);                                // cushion
  box(3.0, 3.6, 0.7, fabric, 0, 2.6, -0.95, true, chair);                                                 // back
  for (const s of [-1, 1]) box(0.5, 2.2, 3.0, fabricDark, s * 1.75, 1.1, 0.4, true, chair);                // arms
  const side = box(1.4, 2.4, 1.4, wood, Y.ARMCHAIR.x + 2.8, 1.2, Y.ARMCHAIR.z - 0.6);
  side.name = "sideTable";
  box(0.4, 0.4, 0.4, std({ color: "#f2f0ea" }), Y.ARMCHAIR.x + 2.8, 2.6, Y.ARMCHAIR.z - 0.6); // tea cup
  // sofa (faces +z)
  const S = Y.SOFA;
  box(S.width, 1.3, S.depth, fabric, S.x, 0.65, S.z); box(S.width, 2.4, 0.7, fabric, S.x, 2.2, S.z - S.depth / 2 + 0.35);
  for (const s of [-1, 1]) box(0.6, 2.0, S.depth, fabricDark, S.x + s * (S.width / 2 - 0.3), 1.0, S.z);
  // coffee table (the cat fits under it)
  const TB = Y.TABLE;
  box(TB.w, 0.2, TB.d, wood, TB.x, TB.h - 0.1, TB.z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.2, TB.h - 0.2, 0.2, woodDark, TB.x + sx * (TB.w / 2 - 0.2), (TB.h - 0.2) / 2, TB.z + sz * (TB.d / 2 - 0.2));
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), std({ map: tex(128, 128, [1, 1], (g) => { g.fillStyle = "#8a3a34"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#e0c890"; g.lineWidth = 4; g.strokeRect(10, 10, 108, 108); g.strokeRect(24, 24, 80, 80); }) }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(-7, 0.02, 3.4); rug.receiveShadow = true; add(rug);
  // bookshelf against the right wall (x = 0), front part of the room
  box(1.2, 7, 3.6, woodDark, -0.8, 3.5, 5.6);
  const r = rng(seed + 3);
  for (let shelf = 0; shelf < 3; shelf++) for (let b = 0; b < 6; b++) box(0.9, 1.2 + r() * 0.5, 0.4, std({ color: ["#8a3a3a", "#3a5a8a", "#c8a04a", "#4a7a4a", "#6a4a7a"][Math.floor(r() * 5)] }), -1.0, 1.3 + shelf * 2.2, 4.1 + b * 0.55, true);
  // floor lamp by the window: a warm light in the day and dusk scenes, off at night
  box(0.2, 6, 0.2, woodDark, -14.6, 3, 6.4); const shade = box(1.4, 1.2, 1.4, std({ color: "#f0dcb0", emissive: new THREE.Color("#ffcf80"), emissiveIntensity: p.time === "night" ? 0 : 0.6 }), -14.6, 6.4, 6.4, false);
  shade.name = "lampShade";
  if (p.time !== "night") { const lamp = new THREE.PointLight("#ffcf8a", p.time === "dusk" ? 18 : 8, 22, 1.6); lamp.position.set(-14.4, 6.2, 5.6); add(lamp); }
  // the late wife's photo above the armchair: a portrait of a smiling blocky woman with white hair in a bun
  const photo = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 0.15), [trim, trim, trim, trim, new THREE.MeshStandardMaterial({ roughness: 0.6, map: tex(256, 320, [1, 1], (g) => {
    g.fillStyle = "#5a3a22"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#e8dcc0"; g.fillRect(20, 20, 216, 280);
    g.fillStyle = "#c9b48a"; g.fillRect(20, 20, 216, 280);
    g.fillStyle = "#7a5a9a"; g.fillRect(58, 210, 140, 90);              // blouse
    g.fillStyle = "#e9c6a0"; g.beginPath(); g.roundRect(78, 96, 100, 118, 26); g.fill(); // head
    g.fillStyle = "#f2f0ea"; g.beginPath(); g.ellipse(128, 96, 56, 30, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(128, 60, 22, 0, Math.PI * 2); g.fill(); // white hair + bun
    g.fillStyle = "#111"; g.beginPath(); g.arc(108, 146, 7, 0, Math.PI * 2); g.arc(148, 146, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#111"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(110, 184); g.quadraticCurveTo(128, 198, 146, 184); g.stroke();
    g.fillStyle = "rgba(0,0,0,0.85)"; g.fillRect(180, 26, 50, 12);     // black mourning ribbon in the corner
  }) }), trim]);
  photo.position.set(Y.PHOTO.x, Y.PHOTO.y, Y.PHOTO.z); add(photo);
  // wall clock with hands
  const clock = new THREE.Group(); clock.position.set(Y.CLOCK.x, Y.CLOCK.y, Y.CLOCK.z); add(clock);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 24), [std({ color: "#3a2414" }), std({ map: tex(128, 128, [1, 1], (g) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#222"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(64 + Math.sin(a) * 50 - 3, 64 - Math.cos(a) * 50 - 3, 6, 6); } }) }), std({ color: "#3a2414" })]);
  dial.rotation.x = Math.PI / 2; clock.add(dial);
  const handM = std({ color: "#111111" });
  const minute = new THREE.Group(), hour = new THREE.Group(); clock.add(minute, hour); minute.position.z = hour.position.z = 0.1;
  const mh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.04), handM); mh.position.y = 0.33; minute.add(mh);
  const hh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.04), handM); hh.position.y = 0.22; hour.add(hh);

  // ---- wardrobe room W
  const WR = Y.WARDROBE, wardrobe = std({ color: "#5e3b22" }), wardrobeLight = std({ color: "#734a2c" });
  box(WR.x1 - WR.x0, WR.h, WR.z1 - WR.z0, wardrobe, (WR.x0 + WR.x1) / 2, WR.h / 2, (WR.z0 + WR.z1) / 2);
  for (const s of [-1, 1]) box(0.1, WR.h - 1.2, (WR.z1 - WR.z0) / 2 - 0.4, wardrobeLight, WR.x0 - 0.05, WR.h / 2, (WR.z0 + WR.z1) / 2 + s * ((WR.z1 - WR.z0) / 4));
  for (const s of [-1, 1]) box(0.2, 0.9, 0.2, std({ color: "#c9a24a", metalness: 0.6, roughness: 0.4 }), WR.x0 - 0.15, 4.6, (WR.z0 + WR.z1) / 2 + s * 0.4);
  box(3.2, 3.4, 1.8, wardrobeLight, 13.4, 1.7, 6.4); // dresser
  box(0.6, 1.4, 0.4, std({ color: "#d8c8a0" }), 12.6, 4.1, 6.4); // small framed picture on the dresser
  box(2.0, 1.6, 2.0, wood, 16.2, 0.8, 5.2); box(2.0, 2.6, 0.3, wood, 16.2, 2.9, 6.05); // a plain chair

  // ---- bedroom K
  const B = Y.BED, bedW = B.x1 - B.x0, bedL = B.z1 - B.z0, bx = (B.x0 + B.x1) / 2, bz = (B.z0 + B.z1) / 2;
  box(bedW, B.top - 0.5, bedL, woodDark, bx, (B.top - 0.5) / 2, bz); box(bedW - 0.2, 0.5, bedL - 0.2, std({ color: "#ece6da" }), bx, B.top - 0.25, bz);
  box(bedW, 3.6, 0.4, woodDark, bx, 1.8, B.z0 - 0.2); // headboard
  box(3.2, 0.6, 1.6, std({ color: "#f6f2ea" }), bx, B.top + 0.3, B.z0 + 1.1); // pillow
  box(1.6, 2.0, 1.6, wood, B.x1 + 1.4, 1.0, B.z0 + 1.0); // nightstand
  const nl = box(0.8, 0.9, 0.8, std({ color: "#f0dcb0", emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 0.0 }), B.x1 + 1.4, 2.45, B.z0 + 1.0);
  nl.name = "nightLamp";

  // ---- doors: hinged slabs with a knob; the wardrobe-room door carries claw scratches on its hall side
  const doorTex = (scratched: boolean) => tex(256, 384, [1, 1], (g) => {
    g.fillStyle = "#7a5232"; g.fillRect(0, 0, 256, 384);
    g.strokeStyle = "#5a3a22"; g.lineWidth = 6; g.strokeRect(28, 28, 200, 140); g.strokeRect(28, 200, 200, 160);
    if (scratched) {
      const rr = rng(seed + 21); g.strokeStyle = "rgba(235,205,160,0.95)"; g.lineCap = "round";
      for (let i = 0; i < 26; i++) { const x = 70 + rr() * 116, y = 270 + rr() * 90; g.lineWidth = 2 + rr() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rr() - 0.5) * 12, y + 22 + rr() * 26); g.stroke(); }
    }
  });
  const makeDoor = (width: number, height: number, scratchedSide: "front" | "back" | "none") => {
    const plainFace = std({ map: doorTex(false) }), scratchedFace = std({ map: doorTex(true) }), edge = std({ color: "#5a3a22" });
    const front = scratchedSide === "front" ? scratchedFace : plainFace, back = scratchedSide === "back" ? scratchedFace : plainFace;
    // geometry spans +x from the hinge; +z face = "front"
    const pivot = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.25), [edge, edge, edge, edge, front, back]);
    slab.position.set(width / 2, height / 2, 0); slab.castShadow = true; slab.receiveShadow = true; pivot.add(slab);
    const knobM = std({ color: "#c9a24a", metalness: 0.7, roughness: 0.35 });
    for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), knobM); k.position.set(width - 0.45, 3.6, s * 0.22); pivot.add(k); }
    return pivot;
  };
  const doorFront = makeDoor(fd.width, fd.height, "none"); doorFront.position.set(fd.hinge[0], 0, fd.hinge[1]); add(doorFront);
  const doorK = makeDoor(kd.width, kd.height, "none"); doorK.position.set(kd.hinge[0], 0, kd.hinge[1]); add(doorK);
  // W door lies along +z from its hinge: rotate the pivot so local +x points to world +z; local +z (front) then points to world -x = the hall side
  const doorW = makeDoor(wd.width, wd.height, "front"); doorW.position.set(wd.hinge[0], 0, wd.hinge[1]); add(doorW);
  const base = { W: -Math.PI / 2 };
  doorW.rotation.y = base.W;

  const tr = (k: Key[] | undefined, f: number, d = 0) => (k && k.length ? evalTrack(k, f) : d);
  const d2r = Math.PI / 180;
  const fx: Vfx = {
    object: new THREE.Group(),
    update: (f) => {
      doorFront.rotation.y = tr(p.doorFront, f) * 95 * d2r;            // opens into the room (-z)
      doorK.rotation.y = tr(p.doorK, f) * 95 * d2r;                    // opens into K (-z)
      doorW.rotation.y = base.W + tr(p.doorW, f) * 100 * d2r;          // opens into W (+x)
      plankPivot.rotation.z = -tr(p.plank, f) * 72 * d2r;              // lifts its free (-x) edge, hinged on x1
      const turns = tr(p.clock, f, 0.35);
      minute.rotation.z = -turns * Math.PI * 2; hour.rotation.z = -(turns / 12 + 0.6) * Math.PI * 2;
      cavLight.intensity = (p.cavityLight ?? 0) * 8;
    },
  };
  return [fx];
};

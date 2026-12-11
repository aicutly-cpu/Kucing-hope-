// HOPE extension — story props built from hard-edged primitives. A prop is { object, update(localFrame, tracks) }.
// Tracks are kind-specific scalar channels already evaluated for the frame (e.g. { lid: 0.7 }). Pure and seekable.
import * as THREE from "three";
import { Registry } from "../core/registry";

export type BuiltProp = { object: THREE.Object3D; update?: (f: number, tracks: Record<string, number>) => void };
export type PropBuilder = (params: Record<string, unknown>) => BuiltProp;
export const propKinds = new Registry<PropBuilder>("prop");

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
};
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};

let TAG: THREE.CanvasTexture | null = null;
const tagTex = () => TAG ?? (TAG = canvasTex(256, 160, (g) => {
  const grd = g.createLinearGradient(0, 0, 256, 160); grd.addColorStop(0, "#f7d774"); grd.addColorStop(0.5, "#d9a92e"); grd.addColorStop(1, "#b98a1c");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = "#8a6412"; g.lineWidth = 8; g.strokeRect(8, 8, 240, 144);
  g.fillStyle = "#3a2608"; g.font = "bold 92px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("HOPE", 128, 86);
}));

/** The thick maroon collar with the gold HOPE tag. The hidden camera sits on the INSIDE of the band under the chin:
 *  invisible while the collar is worn, revealed when it is taken off and turned over. */
export const buildCollar = () => {
  const g = new THREE.Group();
  g.name = "collar";
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.1, 8, 20), std("#7a1f2b", { roughness: 0.7 }));
  band.scale.set(1, 0.92, 1.6); band.castShadow = true;
  g.add(band);
  // stitching studs on the outside
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, s = box(0.05, 0.05, 0.05, std("#c9a24a", { metalness: 0.6, roughness: 0.4 }), Math.cos(a) * 0.55, Math.sin(a) * 0.5, 0.1);
    g.add(s);
  }
  // ring + gold tag hanging at the front bottom
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), std("#d9a92e", { metalness: 0.7, roughness: 0.35 }));
  ring.position.set(0, -0.56, 0.12); g.add(ring);
  const tagM = std("#d9a92e", { metalness: 0.5, roughness: 0.4 }), face = new THREE.MeshStandardMaterial({ map: tagTex(), metalness: 0.4, roughness: 0.4 });
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.04), [tagM, tagM, tagM, tagM, face, tagM]);
  tag.position.set(0, -0.75, 0.13); tag.castShadow = true; g.add(tag);
  // hidden camera module on the inner side of the band (toward the neck), lens facing forward
  const cam = new THREE.Group(); cam.name = "hiddenCamera";
  cam.add(box(0.34, 0.2, 0.16, std("#121418", { roughness: 0.4, metalness: 0.3 })));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), std("#1d4fbf", { emissive: new THREE.Color("#2a6cff"), emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.15 }));
  lens.rotation.x = Math.PI / 2; lens.position.set(-0.06, 0, 0.09); cam.add(lens);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: new THREE.Color("#ff2020"), emissiveIntensity: 0 }));
  led.name = "led"; led.position.set(0.1, 0.04, 0.085); cam.add(led);
  cam.position.set(0, -0.3, 0.02);
  g.add(cam);
  return g;
};
/** the camera's red LED blinks once a second (pure function of the frame) */
export const collarBlink = (collar: THREE.Object3D, f: number, on = true) => {
  const led = collar.getObjectByName("led") as THREE.Mesh | undefined;
  if (!led) return;
  const lit = on && Math.floor(f) % 30 < 15;
  (led.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 3 : 0.05;
};

propKinds.add("collar", () => {
  const g = buildCollar();
  return { object: g, update: (f, t) => collarBlink(g, f, (t.led ?? 1) > 0.5) };
});

// a wooden strongbox with iron corners; "lid" 0 = shut, 1 = open; "glow" lights the money inside
propKinds.add("moneyBox", () => {
  const g = new THREE.Group(), wood = std("#5a3a22"), iron = std("#2c2c30", { metalness: 0.6, roughness: 0.5 });
  const W = 1.0, H = 0.62, D = 1.5, T = 0.08;
  g.add(box(W, T, D, wood, 0, T / 2, 0));
  g.add(box(T, H, D, wood, W / 2 - T / 2, H / 2, 0), box(T, H, D, wood, -W / 2 + T / 2, H / 2, 0));
  g.add(box(W, H, T, wood, 0, H / 2, D / 2 - T / 2), box(W, H, T, wood, 0, H / 2, -D / 2 + T / 2));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.12, H + 0.02, 0.12, iron, sx * (W / 2 - 0.04), H / 2, sz * (D / 2 - 0.04)));
  // banknote bundles: Indonesian red notes with a pale paper band
  const note = std("#d9576b", { roughness: 0.9 }), bandM = std("#f2ead8");
  for (let i = 0; i < 6; i++) {
    const x = (i % 2 ? 0.2 : -0.2), z = -0.45 + Math.floor(i / 2) * 0.45, stack = new THREE.Group();
    stack.add(box(0.36, 0.34, 0.4, note, 0, 0.17, 0), box(0.37, 0.35, 0.08, bandM, 0, 0.17, 0));
    stack.position.set(x, T, z); g.add(stack);
  }
  const glow = new THREE.PointLight("#ffd28a", 0, 4, 2); glow.position.set(0, 0.9, 0); g.add(glow);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, H, -D / 2); g.add(lidPivot);
  const lid = new THREE.Group(); lidPivot.add(lid);
  lid.add(box(W + 0.04, T * 1.4, D + 0.04, wood, 0, T * 0.7, D / 2), box(0.2, 0.16, 0.06, iron, 0, -0.02, D + 0.02));
  return {
    object: g,
    update: (_f, t) => {
      lidPivot.rotation.x = -(t.lid ?? 0) * THREE.MathUtils.degToRad(110);
      glow.intensity = (t.glow ?? 0) * 6;
    },
  };
});

propKinds.add("towel", () => {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(128, 128, (g) => {
    g.fillStyle = "#e9dfc9"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#7da0c4"; g.fillRect(0, 18, 128, 10); g.fillRect(0, 100, 128, 10);
  }) });
  const g = new THREE.Group();
  g.add(box(1.5, 0.1, 1.1, m, 0, 0.55, 0), box(0.1, 0.55, 1.1, m, 0.75, 0.3, 0), box(0.1, 0.55, 1.1, m, -0.75, 0.3, 0));
  return { object: g };
});

propKinds.add("crowbar", () => {
  const g = new THREE.Group(), m = std("#2a2a2e", { metalness: 0.7, roughness: 0.4 }), red = std("#8a1c1c");
  g.add(box(0.1, 1.5, 0.1, m, 0, -0.55, 0), box(0.1, 0.1, 0.32, m, 0, -1.3, 0.12), box(0.13, 0.5, 0.13, red, 0, 0, 0));
  return { object: g };
});

propKinds.add("bowl", () => {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.3, 20), std("#3b6fb5")); outer.position.y = 0.15; outer.castShadow = true;
  const food = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20), std("#8a5a32")); food.position.y = 0.28;
  g.add(outer, food);
  return { object: g };
});

propKinds.add("puddle", (p) => {
  const r = (p.radius as number) ?? 1.6;
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({ color: "#3a4352", roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.62, 1); m.position.y = 0.025; m.receiveShadow = true;
  return { object: m };
});

/** a phone-sized black box with a glowing screen (not used by the storyboard; kept for later edits) */
propKinds.add("cube", (p) => {
  const s = (p.size as [number, number, number]) ?? [0.5, 0.5, 0.5];
  return { object: box(s[0], s[1], s[2], std((p.color as string) ?? "#888888", { emissive: new THREE.Color((p.emissive as string) ?? "#000000"), emissiveIntensity: (p.emissiveIntensity as number) ?? 0 })) };
});

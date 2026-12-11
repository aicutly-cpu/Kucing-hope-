// HOPE extension — a four-legged blocky kitten (NOT a humanoid). Units are studs; feet at y = 0, facing +Z.
// Proportions are stylised for a phone screen: about 1.45 studs to the top of the ears next to a 5.16-stud avatar.
// Every transform is a pure function of the pose passed in (seekable, no state carried between frames).
import * as THREE from "three";
import { evalTrack, type Key } from "../core/ease";
import { Registry } from "../core/registry";
import { buildCollar } from "./props";

export type CatPose = Record<string, number>;
export type CatClip = { loop?: boolean; period?: number; tracks: Record<string, Key[]> };
export const catClips = new Registry<CatClip>("cat clip");
export type CatEyes = "open" | "closed" | "happy";

const FUR = "#e58a33", FUR_DARK = "#b45a1a", WHITE = "#f6efe4", PINK = "#f0a0a8", INK = "#141010";
const d2r = Math.PI / 180;

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
// tabby stripes across a side; `belly` paints the lower part white
const furTex = (stripes: number, belly: number, seed: number) => canvas(256, 256, (g) => {
  g.fillStyle = FUR; g.fillRect(0, 0, 256, 256);
  g.fillStyle = FUR_DARK;
  for (let i = 0; i < stripes; i++) {
    const x = ((i + 0.5) / stripes) * 256 + Math.sin(i * 7.3 + seed) * 8;
    g.beginPath(); g.moveTo(x - 10, 0); g.lineTo(x + 10, 0); g.lineTo(x + 4, 256 * (1 - belly) * 0.9); g.lineTo(x - 4, 256 * (1 - belly) * 0.9); g.closePath(); g.fill();
  }
  if (belly > 0) { g.fillStyle = WHITE; g.fillRect(0, 256 * (1 - belly), 256, 256 * belly); }
});
const plain = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
const furMat = (stripes: number, belly: number, seed: number) => new THREE.MeshStandardMaterial({ map: furTex(stripes, belly, seed), roughness: 0.95 });

// face decal of the head's front: big round eyes, small pink nose, a "w" mouth and whiskers
const FACE_CACHE = new Map<string, THREE.CanvasTexture>();
const faceTex = (eyes: CatEyes, lx: number, ly: number, glow: boolean) => {
  const key = `${eyes}${lx.toFixed(2)},${ly.toFixed(2)}${glow ? "g" : ""}`;
  const hit = FACE_CACHE.get(key);
  if (hit) return hit;
  const t = canvas(256, 256, (g) => {
    g.fillStyle = FUR; g.fillRect(0, 0, 256, 256);
    // white muzzle
    g.fillStyle = WHITE; g.beginPath(); g.ellipse(128, 196, 70, 52, 0, 0, Math.PI * 2); g.fill();
    // forehead stripes ("M" mark)
    g.fillStyle = FUR_DARK;
    for (const x of [96, 128, 160]) { g.beginPath(); g.moveTo(x - 7, 0); g.lineTo(x + 7, 0); g.lineTo(x, 46); g.closePath(); g.fill(); }
    g.lineWidth = 7; g.lineCap = "round"; g.strokeStyle = INK;
    for (const ex of [78, 178]) {
      if (eyes === "open") {
        g.fillStyle = glow ? "#d8ff7a" : "#8fd14f"; g.beginPath(); g.ellipse(ex, 112, 30, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = INK; g.beginPath(); g.ellipse(ex + lx * 400, 114 + ly * 400, 10, 25, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(ex - 10 + lx * 400, 100 + ly * 400, 7, 0, Math.PI * 2); g.fill();
      } else if (eyes === "closed") {
        g.beginPath(); g.moveTo(ex - 24, 112); g.quadraticCurveTo(ex, 124, ex + 24, 112); g.stroke();
      } else {
        g.beginPath(); g.moveTo(ex - 24, 118); g.quadraticCurveTo(ex, 94, ex + 24, 118); g.stroke();
      }
    }
    g.fillStyle = PINK; g.beginPath(); g.moveTo(114, 166); g.lineTo(142, 166); g.lineTo(128, 182); g.closePath(); g.fill();
    g.lineWidth = 5; g.beginPath(); g.moveTo(128, 182); g.lineTo(128, 196); g.moveTo(104, 198); g.quadraticCurveTo(116, 212, 128, 196); g.quadraticCurveTo(140, 212, 152, 198); g.stroke();
    g.lineWidth = 3; g.strokeStyle = "rgba(20,16,16,0.75)";
    for (const s of [-1, 1]) for (const dy of [-8, 6]) { g.beginPath(); g.moveTo(128 + s * 50, 192 + dy * 0.3); g.lineTo(128 + s * 126, 182 + dy * 1.6); g.stroke(); }
  });
  FACE_CACHE.set(key, t);
  return t;
};

const BODY = new THREE.BoxGeometry(0.92, 0.72, 1.62);
const HEAD = new THREE.BoxGeometry(1.0, 0.86, 0.82);
const LEG = new THREE.BoxGeometry(0.28, 0.56, 0.28);
const PAW = new THREE.BoxGeometry(0.3, 0.14, 0.34);
const EAR = new THREE.ConeGeometry(0.2, 0.34, 4);
const TAIL = new THREE.BoxGeometry(0.2, 0.2, 0.62);

export class Cat {
  readonly root = new THREE.Group();
  private body = new THREE.Group();     // pivot at the rear hips: bodyPitch rears the cat up
  private head = new THREE.Group();
  private legs: Record<"FL" | "FR" | "BL" | "BR", THREE.Group>;
  private tail: THREE.Group[] = [];
  private faceMat: THREE.MeshStandardMaterial;
  private faceKey = "";
  readonly collar: THREE.Group;

  constructor(seed = 1) {
    this.root.rotation.order = "YXZ";
    const shadow = (m: THREE.Mesh) => { m.castShadow = true; m.receiveShadow = true; return m; };
    const side = furMat(5, 0.32, seed), top = furMat(5, 0, seed + 1), belly = plain(WHITE), front = furMat(2, 0.4, seed + 2);
    // body: pivot at the back hips (y 0.56, z -0.62)
    this.body.position.set(0, 0.56, -0.62);
    this.root.add(this.body);
    const torso = shadow(new THREE.Mesh(BODY, [side, side, top, belly, front, front]));
    torso.position.set(0, 0.34, 0.62);
    this.body.add(torso);
    // head on a neck pivot at the front top of the body
    this.head.position.set(0, 0.58, 1.3);
    this.head.rotation.order = "YXZ";
    this.body.add(this.head);
    this.faceMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const headSide = furMat(3, 0.3, seed + 3), headTop = furMat(4, 0, seed + 4);
    const headMesh = shadow(new THREE.Mesh(HEAD, [headSide, headSide, headTop, plain(WHITE), this.faceMat, headSide]));
    headMesh.position.set(0, 0.18, 0.26);
    this.head.add(headMesh);
    for (const s of [-1, 1]) {
      const ear = shadow(new THREE.Mesh(EAR, plain(FUR)));
      ear.position.set(s * 0.3, 0.74, 0.22); ear.rotation.set(0, Math.PI / 4, s * -0.18);
      this.head.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), plain(PINK));
      inner.position.set(s * 0.3, 0.7, 0.33); inner.rotation.set(0.25, Math.PI / 4, s * -0.18);
      this.head.add(inner);
    }
    // collar sits on the neck, just behind the head
    this.collar = buildCollar();
    this.collar.position.set(0, 0.0, 0.1);
    this.head.add(this.collar);
    // legs: pivots at the top of each leg; white socks on the lower half
    const legMat = new THREE.MeshStandardMaterial({ map: canvas(64, 128, (g) => { g.fillStyle = FUR; g.fillRect(0, 0, 64, 128); g.fillStyle = WHITE; g.fillRect(0, 70, 64, 58); }), roughness: 0.95 });
    const mk = (x: number, z: number, parent: THREE.Object3D, y: number) => {
      const p = new THREE.Group(); p.position.set(x, y, z);
      const leg = shadow(new THREE.Mesh(LEG, legMat)); leg.position.y = -0.28; p.add(leg);
      const paw = shadow(new THREE.Mesh(PAW, plain(WHITE))); paw.position.set(0, -0.5, 0.04); p.add(paw);
      parent.add(p);
      return p;
    };
    // the front legs hang from the body; the back legs from the hip pivot itself
    this.legs = {
      FL: mk(0.3, 1.22, this.body, 0.06), FR: mk(-0.3, 1.22, this.body, 0.06),
      BL: mk(0.3, 0.02, this.body, 0.06), BR: mk(-0.3, 0.02, this.body, 0.06),
    };
    // tail: three segments, each a child of the previous, rising from the back
    let parent: THREE.Object3D = this.body;
    const tailMat = furMat(3, 0, seed + 5);
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0.55 : 0, i === 0 ? -0.18 : -0.56);
      const m = shadow(new THREE.Mesh(TAIL, i === 2 ? plain(FUR_DARK) : tailMat)); m.position.z = -0.28; seg.add(m);
      parent.add(seg); this.tail.push(seg); parent = seg;
    }
    this.setFace("open", [0, 0], 0);
  }

  setFace(eyes: CatEyes, look: [number, number], glow: number) {
    const key = eyes + look.join(",") + (glow > 0.01 ? "g" : "");
    if (key === this.faceKey) return;
    this.faceKey = key;
    this.faceMat.map = faceTex(eyes, look[0], look[1], glow > 0.01);
    this.faceMat.emissive = new THREE.Color(glow > 0.01 ? "#6a8a20" : "#000000");
    this.faceMat.emissiveIntensity = glow;
    this.faceMat.emissiveMap = glow > 0.01 ? this.faceMat.map : null;
    this.faceMat.needsUpdate = true;
  }

  /** channels (degrees / studs): bodyPitch (+ = rears up), rootY, headYaw, headPitch (+ = down), headRoll,
   *  FL/FR/BL/BR (leg pitch, + = forward), tailPitch (+ = up), tailYaw, tailCurl */
  setPose(p: CatPose) {
    const v = (k: string, d = 0) => p[k] ?? d;
    this.body.rotation.x = -v("bodyPitch") * d2r;
    this.body.position.y = 0.56 + v("rootY");
    this.head.rotation.set(v("headPitch") * d2r, v("headYaw") * d2r, v("headRoll") * d2r, "YXZ");
    for (const k of ["FL", "FR", "BL", "BR"] as const) this.legs[k].rotation.x = -v(k) * d2r;
    const up = v("tailPitch", 35), curl = v("tailCurl", 12), yaw = v("tailYaw");
    this.tail.forEach((s, i) => { s.rotation.set((i === 0 ? up : curl) * d2r, (i === 0 ? yaw : yaw * 0.4) * d2r, 0, "YXZ"); });
  }

  /** attachment point under the chin, on the collar (for a hand that holds the collar) */
  neckAnchor() {
    const a = new THREE.Object3D();
    a.position.set(0, -0.15, 0.3);
    this.head.add(a);
    return a;
  }
}

/** pose of a cat clip at local frame f */
export const evalCatClip = (id: string, f: number): CatPose => {
  const c = catClips.get(id);
  const lf = c.loop && c.period ? ((f % c.period) + c.period) % c.period : f;
  const pose: CatPose = {};
  for (const [name, keys] of Object.entries(c.tracks)) pose[name] = evalTrack(keys, lf);
  return pose;
};
export const CAT_STRIDE: Record<string, number> = { catWalk: 1.5, catTrot: 2.2 };

catClips.add("catStand", { tracks: {} });
catClips.add("catWalk", {
  loop: true, period: 16,
  tracks: {
    FL: [{ f: 0, v: 28 }, { f: 8, v: -28, ease: "sine" }, { f: 16, v: 28, ease: "sine" }],
    BR: [{ f: 0, v: 28 }, { f: 8, v: -28, ease: "sine" }, { f: 16, v: 28, ease: "sine" }],
    FR: [{ f: 0, v: -28 }, { f: 8, v: 28, ease: "sine" }, { f: 16, v: -28, ease: "sine" }],
    BL: [{ f: 0, v: -28 }, { f: 8, v: 28, ease: "sine" }, { f: 16, v: -28, ease: "sine" }],
    tailPitch: [{ f: 0, v: 55 }], tailYaw: [{ f: 0, v: -10 }, { f: 8, v: 10, ease: "sine" }, { f: 16, v: -10, ease: "sine" }],
  },
});
catClips.add("catTrot", {
  loop: true, period: 10,
  tracks: {
    FL: [{ f: 0, v: 36 }, { f: 5, v: -36, ease: "sine" }, { f: 10, v: 36, ease: "sine" }],
    BR: [{ f: 0, v: 36 }, { f: 5, v: -36, ease: "sine" }, { f: 10, v: 36, ease: "sine" }],
    FR: [{ f: 0, v: -36 }, { f: 5, v: 36, ease: "sine" }, { f: 10, v: -36, ease: "sine" }],
    BL: [{ f: 0, v: -36 }, { f: 5, v: 36, ease: "sine" }, { f: 10, v: -36, ease: "sine" }],
    tailPitch: [{ f: 0, v: 70 }],
  },
});
// sitting: the front rises, the back legs fold forward under the body, the front legs stay vertical
catClips.add("catSit", { tracks: { bodyPitch: [{ f: 0, v: 0 }, { f: 6, v: 32, ease: "smooth" }], FL: [{ f: 0, v: 0 }, { f: 6, v: 32, ease: "smooth" }], FR: [{ f: 0, v: 0 }, { f: 6, v: 32, ease: "smooth" }], BL: [{ f: 0, v: 0 }, { f: 6, v: 110, ease: "smooth" }], BR: [{ f: 0, v: 0 }, { f: 6, v: 110, ease: "smooth" }], rootY: [{ f: 0, v: 0 }, { f: 6, v: -0.26, ease: "smooth" }], headPitch: [{ f: 0, v: 0 }, { f: 6, v: -24, ease: "smooth" }], tailPitch: [{ f: 0, v: 35 }, { f: 6, v: -30, ease: "smooth" }], tailCurl: [{ f: 0, v: -30 }] } });
// curled up small on the ground, wet and cold (first shots)
catClips.add("catCurl", { tracks: { rootY: [{ f: 0, v: -0.46 }], FL: [{ f: 0, v: 80 }], FR: [{ f: 0, v: 80 }], BL: [{ f: 0, v: -80 }], BR: [{ f: 0, v: -80 }], headPitch: [{ f: 0, v: 18 }], tailPitch: [{ f: 0, v: -10 }], tailYaw: [{ f: 0, v: 50 }], tailCurl: [{ f: 0, v: 0 }] } });
// lifting the head from a curl to look up (frames 0-8)
catClips.add("catLookUp", { tracks: { headPitch: [{ f: 0, v: 18 }, { f: 8, v: -22, ease: "smooth" }] } });
// carried in the arms: legs dangle, tail hangs
catClips.add("catHeld", { tracks: { FL: [{ f: 0, v: 18 }], FR: [{ f: 0, v: 12 }], BL: [{ f: 0, v: -10 }], BR: [{ f: 0, v: -16 }], tailPitch: [{ f: 0, v: -55 }], tailCurl: [{ f: 0, v: 8 }] } });
// lying on a lap, legs tucked
catClips.add("catLoaf", { tracks: { rootY: [{ f: 0, v: -0.4 }], FL: [{ f: 0, v: 85 }], FR: [{ f: 0, v: 85 }], BL: [{ f: 0, v: -85 }], BR: [{ f: 0, v: -85 }], tailPitch: [{ f: 0, v: -5 }], tailYaw: [{ f: 0, v: 60 }] } });
// standing up on the back legs to scratch a door: front paws alternate up and down
catClips.add("catScratch", {
  loop: true, period: 10,
  tracks: {
    bodyPitch: [{ f: 0, v: 62 }], BL: [{ f: 0, v: -62 }], BR: [{ f: 0, v: -62 }], headPitch: [{ f: 0, v: 40 }],
    FL: [{ f: 0, v: 40 }, { f: 5, v: 10, ease: "sine" }, { f: 10, v: 40, ease: "sine" }],
    FR: [{ f: 0, v: 10 }, { f: 5, v: 40, ease: "sine" }, { f: 10, v: 10, ease: "sine" }],
    tailPitch: [{ f: 0, v: -20 }], tailYaw: [{ f: 0, v: 14 }, { f: 5, v: -14, ease: "sine" }, { f: 10, v: 14, ease: "sine" }],
  },
});
// sniffing the floor: nose down, head sweeps slowly
catClips.add("catSniff", { loop: true, period: 30, tracks: { headPitch: [{ f: 0, v: 42 }], headYaw: [{ f: 0, v: -18 }, { f: 15, v: 18, ease: "sine" }, { f: 30, v: -18, ease: "sine" }], FL: [{ f: 0, v: -8 }], FR: [{ f: 0, v: -8 }], tailPitch: [{ f: 0, v: 60 }] } });
// low crouch, peeking (hiding behind furniture)
catClips.add("catCrouch", { tracks: { rootY: [{ f: 0, v: -0.22 }], BL: [{ f: 0, v: -30 }], BR: [{ f: 0, v: -30 }], FL: [{ f: 0, v: 24 }], FR: [{ f: 0, v: 24 }], headPitch: [{ f: 0, v: -8 }], tailPitch: [{ f: 0, v: 0 }] } });
// rubbing the head against a hand: eyes closed is set separately
catClips.add("catNuzzle", { loop: true, period: 24, tracks: { headRoll: [{ f: 0, v: -14 }, { f: 12, v: 14, ease: "sine" }, { f: 24, v: -14, ease: "sine" }], headPitch: [{ f: 0, v: -12 }], tailPitch: [{ f: 0, v: 70 }], tailCurl: [{ f: 0, v: -25 }] } });
// turning the head toward someone (to the cat's left)
catClips.add("catTurnLeft", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 5, v: 40, ease: "snap" }] } });
catClips.add("catTurnRight", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 5, v: -40, ease: "snap" }] } });
// the final look: head turns over the right shoulder (toward a camera behind and to the right)
catClips.add("catLookBackR", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 12, v: -88, ease: "smooth" }], headPitch: [{ f: 0, v: 0 }, { f: 12, v: -6, ease: "smooth" }], tailPitch: [{ f: 0, v: 60 }] } });
// the final look: head turns to the camera over the shoulder
catClips.add("catLookBack", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 10, v: 70, ease: "smooth" }], headPitch: [{ f: 0, v: 0 }, { f: 10, v: -6, ease: "smooth" }] } });

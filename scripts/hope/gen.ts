// HOPE — shot generator. Writes the render inputs for the Final composition from the approved 39-shot storyboard.
//   npx tsx scripts/hope/gen.ts
// Reads   projects/hope/words.json (word times), projects/hope/cast.json
// Writes  projects/hope/final.json       1080x1920, 30 fps, 3230 frames (main render)
//         projects/hope/final_720.json   720x1280 fallback (same shots)
//         projects/hope/storyboard.json  one frame per shot (39 frames) for a quick visual check
//         projects/hope/shotlist.json    shot id, start/end frame and seconds, for the docs and the audio mix
// Cuts follow the storyboard times and snap to the nearest word onset (cuts and caption switches share a frame).
// The narration text is never changed: captions are the script words in order, punctuation stripped.
import fs from "node:fs";
import path from "node:path";
import { shotsFile } from "../../src/schema/shots";
import * as Y from "../../src/hope/layout";

const DIR = "projects/hope", FPS = 30, TOTAL = 3230;
const { words } = JSON.parse(fs.readFileSync(path.join(DIR, "words.json"), "utf8")) as { words: { w: string; t: number; end: number }[] };
const cast = JSON.parse(fs.readFileSync(path.join(DIR, "cast.json"), "utf8"));

type V3 = [number, number, number];
type Key = { u: number; pos: V3; target: V3; ease?: string };
type Body = Record<string, any> & { set: string; look: string; actors: any[]; cam: Key[]; fov?: number };
type Def = { id: string; t: number; make: (n: number) => Body };

// ---------------------------------------------------------------- helpers
const KAKEK = "kakek", MALING = "pencuri";
const kakek = (o: Record<string, any>) => ({ character: KAKEK, ...o });
const maling = (o: Record<string, any>) => ({ character: MALING, ...o });
const push = (a: V3, at: V3, b: V3, bt: V3, ease = "linear"): Key[] => [{ u: 0, pos: a, target: at }, { u: 1, pos: b, target: bt, ease }];
const RAIN = (centre: V3) => ({ type: "rain", centre, box: [40, 28, 34], count: 2600 });
const SEAT = Y.ARMCHAIR;
const seated = (extra: Record<string, any> = {}) => kakek({ pos: [SEAT.x, SEAT.z], yaw: SEAT.yaw, clips: [{ clip: "sit", at: 0 }, ...(extra.clips ?? [])], ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== "clips")) });
const LAP = { actor: 0, offset: [0, 2.25, 1.35] as V3 };
const day = { time: "day", rainOnWindows: true };
const dusk = { time: "dusk", rainOnWindows: false };
const night = { time: "night", rainOnWindows: false };
const STREET = { flames: false, houses: { lit: 0.55 } };
const STREET_NIGHT = { flames: false, houses: { lit: 0.18 } };
const CAT_ON_STREET: [number, number] = [-7, -10];

// ---------------------------------------------------------------- the 39 approved shots (t = storyboard start, seconds)
const DEFS: Def[] = [
  // ===== BABAK 1 — HUJAN
  { id: "S01_jalan_hujan", t: 0.0, make: (n) => ({
    set: "waterStreet", setParams: STREET, look: "RAIN_STREET",
    actors: [kakek({ pos: [-5, 4], path: [{ f: 0, pos: [-5, 4] }, { f: n - 1, pos: [-5.3, 1.2] }], clips: [{ clip: "walk", at: 0 }], faces: [{ f: 0, v: "blank" }] })],
    cats: [{ pos: CAT_ON_STREET, yaw: 30, clips: [{ clip: "catCurl", at: 0 }], eyes: [{ f: 0, v: "closed" }], wet: true }],
    props: [{ kind: "puddle", pos: [CAT_ON_STREET[0], 0, CAT_ON_STREET[1]], params: { radius: 1.8 } }],
    vfx: [RAIN([-4, 13, -2]), { type: "lightning", at: [4], intensity: 5 }],
    cam: push([5, 10, 22], [-5, 2, -6], [4, 8.6, 18], [-5, 2.2, -6]),
  }) },
  { id: "S02_kakek_berjalan", t: 1.4, make: (n) => ({
    set: "waterStreet", setParams: STREET, look: "RAIN_STREET",
    actors: [kakek({ pos: [-5.3, 1.2], path: [{ f: 0, pos: [-5.3, 1.2] }, { f: n - 1, pos: [-6.2, -5.8] }], clips: [{ clip: "walk", at: 0 }], faces: [{ f: 0, v: "blank" }] })],
    cats: [{ pos: CAT_ON_STREET, yaw: 30, clips: [{ clip: "catCurl", at: 0 }], eyes: [{ f: 0, v: "closed" }] }],
    props: [{ kind: "puddle", pos: [CAT_ON_STREET[0], 0, CAT_ON_STREET[1]], params: { radius: 1.8 } }],
    vfx: [RAIN([-5, 13, -2])],
    cam: push([2.2, 4.6, 3.2], [-5.4, 3.4, 0.4], [1.2, 4.6, -3.0], [-6.2, 3.4, -5.4]),
  }) },
  { id: "S03_menemukan_kucing", t: 3.8, make: (n) => ({
    set: "waterStreet", setParams: STREET, look: "RAIN_STREET",
    actors: [kakek({ pos: [-6.4, -6.6], yaw: 185, clips: [{ clip: "lookDown", at: 4 }], faces: [{ f: 0, v: "worried" }] })],
    cats: [{ pos: CAT_ON_STREET, yaw: 20, clips: [{ clip: "catCurl", at: 0 }, { clip: "catLookUp", at: Math.round(n * 0.55) }], eyes: [{ f: 0, v: "closed" }, { f: Math.round(n * 0.55) + 4, v: "open" }], look: [0, -0.02] }],
    props: [{ kind: "puddle", pos: [CAT_ON_STREET[0], 0, CAT_ON_STREET[1]], params: { radius: 1.8 } }],
    vfx: [RAIN([-6, 12, -8])],
    cam: push([-4.4, 6.0, -3.4], [-7, 0.6, -10], [-4.9, 5.3, -4.6], [-7, 0.5, -10]),
  }) },
  { id: "S04_iba_mengangkat", t: 6.0, make: (n) => ({
    set: "waterStreet", setParams: STREET, look: "RAIN_STREET",
    actors: [kakek({ pos: [-6.9, -7.6], yaw: 180, clips: [{ clip: "pickUp", at: 10 }], faces: [{ f: 0, v: "sadSoft" }, { f: 36, v: "gentleSmile" }] })],
    cats: [{ pos: [-6.9, -9.6], yaw: 0, clips: [{ clip: "catCurl", at: 0 }, { clip: "catHeld", at: 20 }], eyes: [{ f: 0, v: "open" }],
      heldBy: { actor: 0, offset: [0, 2.7, 1.25], yaw: 90, at: 20, blend: 14 } }],
    props: [{ kind: "puddle", pos: [-6.9, 0, -9.6], params: { radius: 1.6 } }],
    vfx: [RAIN([-7, 12, -10])],
    cam: push([-6.6, 3.4, -14.2], [-6.9, 3.6, -8], [-6.7, 3.9, -13.2], [-6.9, 3.8, -8]),
  }) },
  { id: "S05_pulang", t: 8.0, make: (n) => ({
    set: "waterStreet", setParams: { flames: false, houses: { lit: 0.8 } }, look: "RAIN_STREET",
    actors: [kakek({ pos: [-6.9, -8.5], path: [{ f: 0, pos: [-6.9, -8.5] }, { f: n - 1, pos: [-6.4, -20] }], clips: [{ clip: "walk", at: 0 }, { clip: "holdChest", at: 0 }], faces: [{ f: 0, v: "gentleSmile" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catHeld", at: 0 }], eyes: [{ f: 0, v: "closed" }], heldBy: { actor: 0, offset: [0, 2.7, 1.2], yaw: 90 } }],
    vfx: [RAIN([-6, 13, -14])],
    cam: push([-2.0, 7.0, 1.0], [-6.6, 3.0, -13], [-2.8, 6.4, -2.0], [-6.5, 3.0, -16]),
  }) },

  // ===== BABAK 2 — HANGAT
  { id: "S06_sendirian_foto", t: 11.5, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ faces: [{ f: 0, v: "sadSoft" }], look: [0, 0.03] })],
    cam: push([-9.2, 5.0, 3.0], [-11, 4.4, -5], [-10.7, 6.5, -2.4], [-11, 6.8, -7.8], "smooth"),
  }) },
  { id: "S07_mengeringkan", t: 15.3, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ clips: [{ clip: "rubLap", at: 0 }], faces: [{ f: 0, v: "worried" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catLoaf", at: 0 }], eyes: [{ f: 0, v: "closed" }], heldBy: { ...LAP } }],
    props: [{ kind: "towel", attach: { cat: 0 }, pos: [0, 0.55, 0.15], keys: [{ f: 0, pos: [0.06, 0.55, 0.15] }, { f: 7, pos: [-0.06, 0.55, 0.15], ease: "sine" }, { f: 14, pos: [0.06, 0.55, 0.15], ease: "sine" }, { f: 21, pos: [-0.06, 0.55, 0.15], ease: "sine" }, { f: 28, pos: [0.06, 0.55, 0.15], ease: "sine" }, { f: 35, pos: [-0.06, 0.55, 0.15], ease: "sine" }, { f: 42, pos: [0.06, 0.55, 0.15], ease: "sine" }, { f: 49, pos: [-0.06, 0.55, 0.15], ease: "sine" }, { f: 56, pos: [0.06, 0.55, 0.15], ease: "sine" }, { f: 63, pos: [-0.06, 0.55, 0.15], ease: "sine" }, { f: 70, pos: [0.06, 0.55, 0.15], ease: "sine" }, { f: 77, pos: [-0.06, 0.55, 0.15], ease: "sine" }] }],
    cam: push([-9.0, 4.0, 1.6], [-10.8, 2.8, -4.2], [-9.4, 3.8, 0.4], [-10.8, 2.8, -4.2]),
  }) },
  { id: "S08_dua_sahabat", t: 17.8, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ clips: [{ clip: "petLoop", at: 0 }], faces: [{ f: 0, v: "gentleSmile" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catLoaf", at: 0 }, { clip: "catNuzzle", at: 6 }], eyes: [{ f: 0, v: "happy" }], heldBy: { ...LAP } }],
    cam: push([-5.8, 4.8, 3.6], [-10.8, 3.4, -4.4], [-6.8, 4.6, 2.2], [-10.8, 3.4, -4.4], "smooth"),
  }) },
  { id: "S09_insert_kalung", t: 20.6, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ clips: [{ clip: "lapHold", at: 0 }], faces: [{ f: 0, v: "curious" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catLoaf", at: 0 }, { clip: "catLookUp", at: 0 }], eyes: [{ f: 0, v: "open" }], heldBy: { ...LAP } }],
    // close on the tag under the cat's chin (lap cat ≈ (-10.6, 2.25, -3.9), facing yaw 15)
    fov: 30, cam: push([-10.0, 2.75, -1.55], [-10.45, 2.25, -3.2], [-10.15, 2.6, -2.0], [-10.45, 2.2, -3.25]),
    motionBlur: "off",
  }) },
  { id: "S10_tag_hope", t: 23.0, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ clips: [{ clip: "lapHold", at: 0 }, { clip: "examine", at: 4 }], faces: [{ f: 0, v: "curious" }, { f: 30, v: "gentleSmile" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catLoaf", at: 0 }, { clip: "catTurnLeft", at: 8 }], eyes: [{ f: 0, v: "open" }], heldBy: { ...LAP } }],
    fov: 34, cam: push([-9.2, 3.2, -1.2], [-10.5, 2.4, -3.4], [-9.5, 3.0, -1.8], [-10.5, 2.35, -3.4]),
  }) },
  { id: "S11_memanggil_hope", t: 25.2, make: (n) => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ faces: [{ f: 0, v: "bigHappy" }], talk: [[6, 16], [22, 34], [40, 52]] })],
    cats: [{ pos: [-8.2, -0.6], yaw: 150, clips: [{ clip: "catSit", at: 0 }, { clip: "catTurnRight", at: Math.round(n * 0.35) }], eyes: [{ f: 0, v: "open" }] }],
    cam: push([-5.2, 3.0, 3.8], [-9.6, 2.4, -3.0], [-5.8, 3.0, 2.8], [-9.6, 2.4, -3.0]),
  }) },

  // ===== BABAK 3 — MISTERI
  { id: "S12_menjelajah", t: 28.3, make: (n) => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [],
    cats: [{ pos: [-13, 4.2], path: [{ f: 0, pos: [-13, 4.2] }, { f: n - 1, pos: [-3.2, 3.6] }], clips: [{ clip: "catWalk", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    shadow: { focus: [-8, 1, 4], extent: 12 },
    cam: push([-12, 1.5, 7.4], [-12.6, 0.9, 4.0], [-3.6, 1.5, 7.2], [-3.0, 0.9, 3.6]),
  }) },
  { id: "S13_bersembunyi", t: 32.1, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [],
    cats: [{ pos: [-3.6, -0.9], yaw: 110, clips: [{ clip: "catCrouch", at: 0 }, { clip: "catTurnLeft", at: 20 }], eyes: [{ f: 0, v: "open" }], look: [0.02, 0] }],
    shadow: { focus: [-4, 1, 0], extent: 8 },
    cam: push([-0.9, 1.8, 4.6], [-3.6, 1.0, -0.6], [-1.3, 1.6, 3.6], [-3.6, 1.0, -0.7]),
  }) },
  { id: "S14_muncul_bawah_meja", t: 34.5, make: (n) => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [kakek({ pos: [-10.5, -1.6], yaw: 20, clips: [{ clip: "search", at: 0 }], faces: [{ f: 0, v: "curious" }] })],
    cats: [{ pos: [-7, 4.2], path: [{ f: 0, pos: [-7, 4.0] }, { f: 8, pos: [-7, 4.0] }, { f: n - 1, pos: [-6.4, 6.6] }], clips: [{ clip: "catWalk", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    cam: push([-5.4, 1.9, 7.5], [-6.9, 1.4, 4.4], [-5.7, 1.8, 7.4], [-6.7, 1.4, 5.0]),
  }) },
  { id: "S15_kakek_menoleh", t: 36.5, make: (n) => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [kakek({ pos: [-6, -2.2], yaw: 0, clips: [{ clip: "turnLeft", at: Math.round(n * 0.3) }], faces: [{ f: 0, v: "neutralTalk" }, { f: Math.round(n * 0.3), v: "curious" }] })],
    cam: push([-6.2, 4.8, 4.4], [-6, 4.2, -2.2], [-6.1, 4.7, 3.2], [-6, 4.3, -2.2]),
  }) },
  { id: "S16_menggaruk_pintu", t: 39.0, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [],
    cats: [{ pos: [8.5, 0.3], yaw: 90, clips: [{ clip: "catScratch", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    shadow: { focus: [8, 1, 0], extent: 8 },
    cam: push([1.2, 4.2, 1.6], [9.5, 2.0, 0.2], [3.4, 3.6, 1.2], [9.5, 2.0, 0.2]),
  }) },
  { id: "S17_insert_cakar", t: 41.5, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [kakek({ pos: [4.2, -1.4], yaw: 90, faces: [{ f: 0, v: "curious" }] })],
    cats: [{ pos: [8.5, 0.3], yaw: 90, clips: [{ clip: "catScratch", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    shadow: { focus: [8, 1, 0], extent: 8 }, fov: 36,
    cam: push([8.0, 1.5, 2.4], [9.85, 1.3, -0.2], [7.0, 2.2, 3.0], [9.4, 1.6, -0.4]),
  }) },
  { id: "S18_berjam_jam", t: 44.4, make: (n) => ({
    set: "hopeHouse", setParams: { ...dusk, clock: [{ f: 0, v: 0.2 }, { f: n, v: 3.4 }] }, look: "HOME_DUSK",
    actors: [],
    cats: [{ pos: [8.5, 0.3], yaw: 90, clips: [{ clip: "catScratch", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    lights: [
      { pos: [-14, 6.5, 2], color: "#cfe0ff", intensity: 18, distance: 26, keys: [{ f: 0, v: 18 }, { f: n, v: 0 }] },
      { pos: [-14, 5.5, 2], color: "#ff9a4a", intensity: 0, distance: 26, keys: [{ f: 0, v: 0 }, { f: n, v: 24 }] },
    ],
    cam: push([-6.5, 5.2, 6.4], [2.5, 3.6, -4.0], [-5.6, 5.0, 5.6], [3.0, 3.4, -3.6]),
  }) },
  { id: "S19_pintu_dibuka", t: 48.0, make: (n) => ({
    set: "hopeHouse", setParams: { ...dusk, doorW: [{ f: 0, v: 0 }, { f: 8, v: 0 }, { f: 30, v: 1, ease: "smooth" }] }, look: "HOME_DUSK",
    actors: [kakek({ pos: [7.6, -1.5], yaw: 90, clips: [{ clip: "openDoor", at: 4 }], faces: [{ f: 0, v: "curious" }, { f: 30, v: "gentleSmile" }] })],
    cats: [{ pos: [8.6, 0.9], yaw: 90, path: [{ f: 0, pos: [8.6, 0.9] }, { f: 30, pos: [8.6, 0.9] }, { f: n - 1, pos: [13.5, 0.6] }], clips: [{ clip: "catSit", at: 0 }, { clip: "catStand", at: 30 }, { clip: "catTrot", at: 30 }], eyes: [{ f: 0, v: "open" }] }],
    cam: push([2.8, 5.0, 2.0], [10.5, 3.0, -0.2], [3.8, 4.8, 1.6], [11, 2.8, -0.2]),
  }) },
  { id: "S20_kamar_lemari", t: 51.0, make: () => ({
    set: "hopeHouse", setParams: { ...dusk, doorW: [{ f: 0, v: 1 }] }, look: "HOME_DUSK",
    actors: [],
    cats: [{ pos: [19.0, -3.2], yaw: 90, clips: [{ clip: "catSniff", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    props: [{ kind: "moneyBox", pos: [Y.MONEYBOX.x, Y.MONEYBOX.y, Y.MONEYBOX.z] }],
    shadow: { focus: [19, 1, -3], extent: 10 },
    cam: push([13.6, 4.4, 3.6], [20, 1.4, -3.0], [15.0, 3.8, 2.2], [20, 1.2, -3.1]),
  }) },
  { id: "S21_di_bawah_lantai", t: 53.5, make: () => ({
    set: "hopeHouse", setParams: { ...dusk, doorW: [{ f: 0, v: 1 }], cavityLight: 1 }, look: "HOME_DUSK",
    actors: [],
    cats: [{ pos: [19.0, -3.2], yaw: 90, clips: [{ clip: "catSniff", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    props: [{ kind: "moneyBox", pos: [Y.MONEYBOX.x, Y.MONEYBOX.y, Y.MONEYBOX.z], tracks: { glow: [{ f: 0, v: 0.4 }, { f: 60, v: 1 }] } }],
    lights: [{ pos: [19.8, -0.8, -2.0], color: "#ffd08a", intensity: 6, distance: 4 }],
    fov: 44,
    camKeys: [
      { u: 0, pos: [17.2, 3.6, -0.6], target: [19.6, 0.4, -3.2] },
      { u: 0.45, pos: [19.8, 0.9, -1.5], target: [19.8, -1.3, -3.4], ease: "easeInOutSine" },
      { u: 1, pos: [19.8, -0.75, -1.5], target: [19.8, -1.45, -3.5], ease: "easeOutSine" },
    ],
    motionBlur: "off",
  }) },

  // ===== BABAK 4 — MALAM
  { id: "S22_rumah_malam", t: 56.7, make: () => ({
    set: "waterStreet", setParams: STREET_NIGHT, look: "NIGHT_STREET",
    actors: [],
    cam: push([6, 6, 10], [-14, 5, -20], [5, 5.6, 7], [-14, 5, -20]),
  }) },
  { id: "S23_pencuri_masuk", t: 58.4, make: (n) => ({
    set: "hopeHouse", setParams: { ...night, doorFront: [{ f: 0, v: 0 }, { f: 18, v: 1, ease: "smooth" }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [-12, 10], path: [{ f: 0, pos: [-12, 10.5] }, { f: 16, pos: [-12, 10.5] }, { f: n - 1, pos: [-12, 5.6] }], clips: [{ clip: "sneak", at: 0 }], faces: [{ f: 0, v: "sneaky" }] })],
    props: [{ kind: "cube", pos: [-12, 4, 11.5], params: { size: [8, 9, 0.2], color: "#24345a", emissive: "#3a5088", emissiveIntensity: 0.9 } }],
    lights: [{ pos: [-12, 6, 13], color: "#8fa8e8", intensity: 30, distance: 16 }],
    cam: push([-7.6, 4.2, -1.4], [-12, 3.6, 7.2], [-8.2, 4.0, 0.2], [-12, 3.6, 7.0]),
  }) },
  { id: "S24_langsung_menuju", t: 60.6, make: (n) => ({
    set: "hopeHouse", setParams: { ...night, doorFront: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [-13, 4], path: [{ f: 0, pos: [-13, 4] }, { f: Math.round(n * 0.3), pos: [-12.6, -2.6] }, { f: n - 1, pos: [-2.4, -2.4] }], clips: [{ clip: "walk", at: 0 }], faces: [{ f: 0, v: "alert" }] })],
    cam: push([-6.4, 4.6, 6.4], [-12.6, 3.0, 0.4], [-1.4, 4.6, 3.6], [-3.4, 3.0, -2.4]),
  }) },
  { id: "S25_pintu_bergores", t: 62.8, make: () => ({
    set: "hopeHouse", setParams: night, look: "HOME_NIGHT",
    actors: [maling({ pos: [7.6, 0.6], yaw: 90, clips: [{ clip: "lookDown", at: 6 }], faces: [{ f: 0, v: "sneaky" }] })],
    shadow: { focus: [8, 1, 0], extent: 8 },
    cam: push([5.6, 3.0, 3.4], [9.7, 1.6, -0.2], [6.4, 2.6, 2.8], [9.8, 1.4, -0.3]),
  }) },
  { id: "S26_mencongkel_papan", t: 65.3, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 0 }, { f: 22, v: 0 }, { f: 44, v: 1, ease: "backOut" }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [17.2, -3.4], yaw: 90, clips: [{ clip: "kneel", at: 0 }, { clip: "pry", at: 6 }], faces: [{ f: 0, v: "sneaky" }] })],
    props: [{ kind: "crowbar", attach: { actor: 0, hand: "R" }, pos: [0, 0, 0], rot: [-70, 0, 0] }, { kind: "moneyBox", pos: [Y.MONEYBOX.x, Y.MONEYBOX.y, Y.MONEYBOX.z] }],
    lights: [{ pos: [18.6, 3, -1], color: "#8fa8e8", intensity: 8, distance: 10 }],
    shadow: { focus: [18.5, 1, -3.4], extent: 8 },
    cam: push([17.4, 2.8, 0.8], [19.2, 0.6, -3.2], [17.8, 2.4, 0.2], [19.3, 0.5, -3.3]),
  }) },
  { id: "S27_kotak_uang", t: 67.5, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }], cavityLight: 0.6 }, look: "HOME_NIGHT",
    actors: [maling({ pos: [17.2, -3.4], yaw: 90, clips: [{ clip: "kneel", at: 0 }, { clip: "carryLow", at: 0 }], faces: [{ f: 0, v: "sneaky" }] })],
    props: [{ kind: "moneyBox", pos: [Y.MONEYBOX.x, Y.MONEYBOX.y, Y.MONEYBOX.z], tracks: { lid: [{ f: 0, v: 0 }, { f: 6, v: 0 }, { f: 24, v: 1, ease: "smooth" }], glow: [{ f: 0, v: 0 }, { f: 10, v: 0 }, { f: 26, v: 1, ease: "smooth" }] } }],
    fov: 40,
    cam: push([18.6, 3.4, -1.6], [19.8, -1.2, -3.4], [18.9, 2.6, -2.0], [19.8, -1.3, -3.4]),
  }) },
  { id: "S28_menoleh_ke_hope", t: 70.0, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }], cavityLight: 0.6 }, look: "HOME_NIGHT",
    actors: [maling({ pos: [17.2, -3.4], yaw: 90, clips: [{ clip: "kneel", at: 0 }, { clip: "turnRight", at: 10 }], faces: [{ f: 0, v: "sneaky" }] })],
    cats: [{ pos: [20.6, 1.6], yaw: -110, clips: [{ clip: "catSit", at: 0 }], eyes: [{ f: 0, v: "open" }] }],
    props: [{ kind: "moneyBox", pos: [Y.MONEYBOX.x, Y.MONEYBOX.y, Y.MONEYBOX.z], tracks: { lid: [{ f: 0, v: 1 }], glow: [{ f: 0, v: 1 }] } }],
    cam: push([15.0, 4.6, -5.8], [20.4, 1.4, 1.4], [15.6, 4.3, -5.0], [20.5, 1.3, 1.6]),
  }) },
  { id: "S29_mengelus_akrab", t: 72.5, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [18.4, 2.2], yaw: 90, clips: [{ clip: "kneel", at: 0 }, { clip: "petLoop", at: 6 }], faces: [{ f: 0, v: "sneaky" }] })],
    cats: [{ pos: [20.7, 2.2], yaw: -90, clips: [{ clip: "catSit", at: 0 }, { clip: "catNuzzle", at: 10 }], eyes: [{ f: 0, v: "open" }, { f: 14, v: "happy" }] }],
    lights: [{ pos: [19.6, 4, 5], color: "#8fa8e8", intensity: 10, distance: 12 }],
    shadow: { focus: [19.5, 1, 2.2], extent: 7 },
    cam: push([19.4, 2.6, 6.4], [19.6, 1.7, 2.2], [19.5, 2.3, 5.2], [19.7, 1.6, 2.2], "smooth"),
  }) },
  { id: "S30_melepas_kalung", t: 76.7, make: (n) => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [18.4, 2.2], yaw: 90, clips: [{ clip: "kneel", at: 0 }, { clip: "petLoop", at: 0 }, { clip: "examine", at: Math.round(n * 0.45) }], faces: [{ f: 0, v: "sneaky" }] })],
    cats: [{ pos: [20.7, 2.2], yaw: -90, clips: [{ clip: "catSit", at: 0 }], eyes: [{ f: 0, v: "open" }], collarUntil: Math.round(n * 0.45) }],
    props: [{ kind: "collar", attach: { actor: 0, hand: "R" }, pos: [0, 0.1, 0.3], rot: [0, 90, 0], show: [Math.round(n * 0.45), 100000] }],
    lights: [{ pos: [19.6, 3, 4], color: "#8fa8e8", intensity: 10, distance: 10 }],
    fov: 34, shadow: { focus: [19.8, 1, 2.2], extent: 6 },
    cam: push([18.4, 2.0, 4.2], [20.3, 1.3, 2.2], [18.8, 1.9, 3.7], [20.2, 1.4, 2.2]),
  }) },
  { id: "S31_kamera_terungkap", t: 80.6, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [18.1, 1.0], yaw: 90, clips: [{ clip: "kneel", at: 0 }, { clip: "examine", at: 0 }], faces: [{ f: 0, v: "sneaky" }] })],
    props: [{ kind: "collar", pos: [19.5, 2.3, 2.4], keys: [{ f: 0, rot: [80, 150, 0] }, { f: 20, rot: [0, 0, 0], ease: "smooth" }] }],
    lights: [{ pos: [19.5, 3.2, 4.2], color: "#b0c4f0", intensity: 6, distance: 6 }],
    fov: 32, motionBlur: "off",
    cam: push([19.5, 2.7, 4.8], [19.5, 2.2, 2.4], [19.5, 2.55, 4.2], [19.5, 2.15, 2.4]),
  }) },
  { id: "S32_lensa_led", t: 83.0, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [],
    props: [{ kind: "collar", pos: [19.5, 2.3, 2.4] }],
    lights: [{ pos: [19.6, 2.8, 3.6], color: "#b0c4f0", intensity: 4, distance: 4 }],
    fov: 26, motionBlur: "off", shadow: { focus: [19.5, 2, 2.4], extent: 3 },
    cam: push([19.62, 2.2, 3.55], [19.44, 2.0, 2.5], [19.58, 2.12, 3.25], [19.44, 2.0, 2.5]),
  }) },

  // ===== BABAK 5 — REVEAL
  { id: "S33_whip_berdampingan", t: 85.1, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [17.4, 0.8], yaw: 120, clips: [{ clip: "examine", at: 0 }], faces: [{ f: 0, v: "smug" }] })],
    cats: [{ pos: [18.9, 2.4], yaw: -150, clips: [{ clip: "catSit", at: 0 }], eyes: [{ f: 0, v: "open" }], collar: false }],
    props: [{ kind: "collar", attach: { actor: 0, hand: "R" }, pos: [0, 0.1, 0.3], rot: [0, 90, 0] }],
    camKeys: [
      { u: -0.15, pos: [12.5, 5.5, 5.5], target: [14.0, 3.0, -4.0] },
      { u: 0.12, pos: [12.5, 5.5, 5.5], target: [18, 2.6, 0.8], ease: "easeOutQuart" },
      { u: 1, pos: [13.3, 5.2, 4.8], target: [18, 2.6, 0.8] },
    ],
  }) },
  { id: "S34_hope_digendong", t: 86.9, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [16.6, 1.6], yaw: 130, clips: [{ clip: "holdChest", at: 0 }], faces: [{ f: 0, v: "smug" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catHeld", at: 0 }, { clip: "catNuzzle", at: 20 }], eyes: [{ f: 0, v: "happy" }], collar: false, heldBy: { actor: 0, offset: [0, 2.75, 1.25], yaw: 90 } }],
    lights: [{ pos: [15, 5, 6], color: "#8fa8e8", intensity: 12, distance: 14 }],
    cam: push([13.8, 4.8, 6.4], [16.6, 3.6, 1.6], [14.4, 4.6, 5.4], [16.6, 3.7, 1.6], "smooth"),
  }) },
  { id: "S35_rekaman_kalung", t: 89.9, make: () => ({
    set: "hopeHouse", setParams: day, look: "HOME_WARM",
    actors: [seated({ clips: [{ clip: "lapHold", at: 0 }], faces: [{ f: 0, v: "gentleSmile" }] })],
    fov: 70,
    camKeys: [
      { u: 0, pos: [-8.4, 1.25, 1.2], target: [-11, 3.0, -5] },
      { u: 0.45, pos: [-6.0, 1.25, 0.6], target: [-10.6, 2.6, -5], ease: "linear" },
      { u: 1, pos: [-2.0, 1.25, 0.2], target: [6, 1.4, 0], ease: "easeInOutSine" },
    ],
    shake: [{ f0: 0, f1: 200, ampDeg: [0.5, 0.7], mode: "random" }],
  }) },
  { id: "S36_siluet_petir", t: 93.5, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorW: [{ f: 0, v: 1 }], plank: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [maling({ pos: [15, -5.4], yaw: 0, clips: [{ clip: "carryLow", at: 0 }], faces: [{ f: 0, v: "smug" }] })],
    cats: [{ pos: [0, 0], clips: [{ clip: "catSit", at: 0 }], eyes: [{ f: 0, v: "open" }], collar: false, eyeGlow: 0.5, heldBy: { actor: 0, offset: [0, 2.95, 1.35] } }],
    props: [{ kind: "moneyBox", attach: { actor: 0 }, pos: [0, 2.15, 1.4], params: {}, tracks: { lid: [{ f: 0, v: 0 }] } }],
    vfx: [{ type: "lightning", at: [24, 78], intensity: 7, from: [15, 18, -40] }],
    cam: push([15, 2.4, 2.6], [15, 3.6, -5], [15, 2.6, 1.6], [15, 3.6, -5]),
  }) },
  { id: "S37_kakek_tidur", t: 97.3, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorK: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [kakek({ pos: [(Y.BED.x0 + Y.BED.x1) / 2, -14.1], y: Y.BED.top + 0.5, pitch: -90, yaw: 0, clips: [{ clip: "lie", at: 0 }], faces: [{ f: 0, v: "sleepSmile" }], blink: false })],
    props: [
      { kind: "cube", pos: [(Y.BED.x0 + Y.BED.x1) / 2, Y.BED.top + 1.25, -14.7], params: { size: [4.8, 0.5, 5.2], color: "#5f7fa8" } },
      { kind: "bowl", pos: [Y.BOWL.x, 0, Y.BOWL.z] },
    ],
    lights: [{ pos: [-12, 6, -17], color: "#9fb4e8", intensity: 10, distance: 12 }],
    shadow: { focus: [-13, 2, -16], extent: 8 },
    cam: push([-9.6, 7.0, -15.6], [-13.1, 2.4, -18.2], [-10.4, 6.4, -16.4], [-13.1, 2.4, -18.4], "smooth"),
  }) },
  { id: "S38_mundur_ke_pintu", t: 101.4, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorK: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [kakek({ pos: [(Y.BED.x0 + Y.BED.x1) / 2, -14.1], y: Y.BED.top + 0.5, pitch: -90, yaw: 0, clips: [{ clip: "lie", at: 0 }], faces: [{ f: 0, v: "sleepSmile" }], blink: false })],
    props: [
      { kind: "cube", pos: [(Y.BED.x0 + Y.BED.x1) / 2, Y.BED.top + 1.25, -14.7], params: { size: [4.8, 0.5, 5.2], color: "#5f7fa8" } },
      { kind: "bowl", pos: [Y.BOWL.x, 0, Y.BOWL.z] },
    ],
    lights: [{ pos: [-12, 6, -17], color: "#9fb4e8", intensity: 10, distance: 12 }],
    cam: push([-11.0, 6.2, -15.8], [-13.1, 2.4, -18.2], [-13.6, 5.8, -16.6], [-6.0, 3.4, -8.0], "smooth"),
  }) },
  { id: "S39_hope_di_ambang", t: 104.5, make: () => ({
    set: "hopeHouse", setParams: { ...night, doorK: [{ f: 0, v: 1 }] }, look: "HOME_NIGHT",
    actors: [],
    cats: [{ pos: [-6.0, -7.4], yaw: -60, clips: [{ clip: "catStand", at: 0 }, { clip: "catLookBackR", at: 14 }], eyes: [{ f: 0, v: "open" }], collar: false, eyeGlow: 0.85, blink: false }],
    lights: [{ pos: [-6, 5, -4], color: "#8fa8e8", intensity: 14, distance: 14 }],
    shadow: { focus: [-6, 1, -7.5], extent: 6 },
    cam: push([-8.8, 2.5, -13.4], [-6.0, 1.3, -7.6], [-8.2, 2.2, -12.0], [-6.0, 1.3, -7.6], "smooth"),
  }) },
];

// ---------------------------------------------------------------- timing: storyboard times snapped to word onsets
const onsets = words.map((w) => Math.round(w.t * FPS));
const snap = (t: number) => {
  const f = Math.round(t * FPS);
  if (f === 0) return 0;
  let best = f, d = 1e9;
  for (const o of onsets) if (Math.abs(o - f) < d) { d = Math.abs(o - f); best = o; }
  return d <= 10 ? best : f;   // within 1/3 s
};
const starts = DEFS.map((d) => snap(d.t));
starts.forEach((s, i) => { if (i && s <= starts[i - 1]) throw new Error(`${DEFS[i].id}: cut at ${s} is not after ${starts[i - 1]}`); });
if (DEFS.length !== 39) throw new Error(`expected 39 shots, got ${DEFS.length}`);

const shots = DEFS.map((d, i) => {
  const start = starts[i], frames = (i + 1 < starts.length ? starts[i + 1] : TOTAL) - start;
  if (frames < 20) throw new Error(`${d.id}: only ${frames} frames`);
  const b = d.make(frames);
  const { cam, camKeys, fov, shake, ...rest } = b as any;
  const keys = (camKeys ?? cam) as Key[];
  return {
    id: d.id, frames, ...rest,
    camera: { ...(fov ? { fov } : {}), keys: keys.map((k) => ({ f: Math.round(k.u * (frames - 1)), pos: k.pos, target: k.target, ...(k.ease ? { ease: k.ease } : {}) })), ...(shake ? { shake } : {}) },
  };
});

// ---------------------------------------------------------------- captions: every script word, in order
const captionText = (w: string) => {
  const bare = w.replace(/[^\p{L}\p{N}'’-]/gu, "");
  if (bare === "HOPE") return "HOPE";           // the word written on the tag, as in the script
  if (bare.toLowerCase() === "hope") return "Hope";
  return bare.toLowerCase();
};
const captions = words.map((w, i) => ({ w: captionText(w.w), f: i === 0 ? 0 : Math.round(w.t * FPS) }));
// guard: the caption stream must reproduce the script word for word (apart from case and punctuation)
const script = fs.readFileSync(path.join(DIR, "script.txt"), "utf8").split(/\s+/).filter(Boolean);
if (script.length !== captions.length) throw new Error(`script has ${script.length} words, captions ${captions.length}`);
script.forEach((w, i) => { if (captionText(w).toLowerCase() !== captions[i].w.toLowerCase()) throw new Error(`caption ${i} "${captions[i].w}" != script "${w}"`); });

const at = (id: string) => starts[DEFS.findIndex((d) => d.id === id)];
const overlays = [
  { type: "rec", from: at("S35_rekaman_kalung"), to: at("S36_siluet_petir"), label: "CAM-01  •  HOPE" },
  { type: "flash", from: at("S31_kamera_terungkap") + 20, to: at("S31_kamera_terungkap") + 26 },
];

const write = (name: string, width: number, height: number, scale: number) => {
  const file = shotsFile.parse({ fps: FPS, width, height, shots, cast });
  const total = file.shots.reduce((n, s) => n + s.frames, 0);
  if (total !== TOTAL) throw new Error(`total ${total} != ${TOTAL}`);
  fs.writeFileSync(path.join(DIR, name), JSON.stringify({ shots: file, captions, audio: "audio/hope_mix.wav", scale, overlays }));
};
write("final.json", 1080, 1920, 1);
write("final_720.json", 720, 1280, 1);
// storyboard: one frame per shot, from the middle of each shot
const board = shotsFile.parse({ fps: FPS, width: 540, height: 960, cast, shots: shots.map((s: any) => ({ ...s, frames: 1, startAt: Math.floor(s.frames / 2), motionBlur: "off" })) });
fs.writeFileSync(path.join(DIR, "storyboard.json"), JSON.stringify({ shots: board, captions: [], scale: 1 }));
const list = shots.map((s: any, i: number) => ({ n: i + 1, id: s.id, start: starts[i], end: starts[i] + s.frames, t0: +(starts[i] / FPS).toFixed(2), t1: +((starts[i] + s.frames) / FPS).toFixed(2), set: s.set, look: s.look }));
fs.writeFileSync(path.join(DIR, "shotlist.json"), JSON.stringify(list, null, 1));
console.log(`39 shots, ${captions.length} captions, ${TOTAL} frames (${(TOTAL / FPS).toFixed(2)} s) -> final.json, final_720.json, storyboard.json, shotlist.json`);
for (const l of list) console.log(`${String(l.n).padStart(2)} ${l.id.padEnd(24)} ${String(l.start).padStart(4)}-${String(l.end).padStart(4)}  ${l.t0}-${l.t1}s  ${l.set}/${l.look}`);

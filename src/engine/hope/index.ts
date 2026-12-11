// HOPE extension — registers the project's set, looks and effects with the engine registries.
// Looks below are first estimates, NOT calibrated against a rendered reference frame (no renderer was available
// where they were written). Tune them after the first preview render.
import * as THREE from "three";
import { looks, type LookPreset } from "../looks";
import { sets } from "../sets";
import { vfx } from "../vfx";
import { buildHopeHouse, HOUSE_DEFAULTS, type HouseParams } from "./house";
import "./cat";
import "./props";

sets.add("hopeHouse", (scene, p, seed) => buildHopeHouse(scene, { ...HOUSE_DEFAULTS, ...(p as Partial<HouseParams>) }, seed));

const grade = (o: Partial<{ saturation: number; contrast: number; gain: [number, number, number] }> = {}) => ({ saturation: o.saturation ?? 1, contrast: o.contrast ?? 1, lift: [0, 0, 0] as [number, number, number], gain: o.gain ?? [1, 1, 1] as [number, number, number], gamma: 1, vignette: 0 });
const sky = (top: string, horizon: string) => ({ top, horizon, gradientHeight: 0.5, haze: horizon, hazeHeight: 0.03, cloudLight: horizon, cloudDark: top, cloudCover: 0, cloudScale: 1, cloudSeed: 2 });
const add = (id: string, l: LookPreset) => looks.add(id, { shadowMapSize: 2048, ...l });

add("RAIN_STREET", {
  sky: sky("#5d6677", "#7d8696"), fog: { color: "#6f7888", density: 0.016 },
  lights: { hemi: { sky: "#b4bfd2", ground: "#4a4f58", intensity: 1.55 }, key: { color: "#dfe6f2", intensity: 0.8, from: [0.2, 1, 0.5], shadow: true } },
  post: { toneMapping: "none", exposure: 1, bloom: { strength: 0.12, radius: 0.5, threshold: 0.95 }, grade: grade({ saturation: 0.82, contrast: 0.95, gain: [0.95, 0.98, 1.05] }) },
});
add("HOME_WARM", {
  sky: sky("#2a1e16", "#3a2a20"), fog: { color: "#3a2a20", density: 0.0015 },
  lights: { hemi: { sky: "#fff0dc", ground: "#6b5040", intensity: 1.2 }, key: { color: "#ffe6c4", intensity: 1.9, from: [-1, 0.75, 0.35], shadow: true } },
  post: { toneMapping: "none", exposure: 1, bloom: { strength: 0.22, radius: 0.6, threshold: 0.95 }, grade: grade({ saturation: 1.05, gain: [1.06, 1.0, 0.92] }) },
});
add("HOME_DUSK", {
  sky: sky("#2a1810", "#3a2014"), fog: { color: "#3a2014", density: 0.0015 },
  lights: { hemi: { sky: "#f0c8a8", ground: "#503028", intensity: 0.95 }, key: { color: "#ffa860", intensity: 2.2, from: [-1, 0.35, 0.2], shadow: true } },
  post: { toneMapping: "none", exposure: 1, bloom: { strength: 0.3, radius: 0.6, threshold: 0.92 }, grade: grade({ saturation: 1.08, gain: [1.1, 0.97, 0.86] }) },
});
add("HOME_NIGHT", {
  sky: sky("#05070d", "#0a0e18"), fog: { color: "#0a0e18", density: 0.003 },
  lights: { hemi: { sky: "#6a7aa8", ground: "#141822", intensity: 0.8 }, key: { color: "#9fb4e8", intensity: 1.35, from: [-1, 0.6, 0.3], shadow: true } },
  post: { toneMapping: "none", exposure: 1, bloom: { strength: 0.4, radius: 0.6, threshold: 0.85 }, grade: grade({ saturation: 0.85, contrast: 1.05, gain: [0.92, 0.97, 1.12] }) },
});
add("NIGHT_STREET", {
  sky: sky("#070b18", "#1a2440"), fog: { color: "#121a2e", density: 0.011 },
  lights: { hemi: { sky: "#4a5a88", ground: "#0c0e14", intensity: 0.85 }, key: { color: "#a8bce8", intensity: 1.2, from: [0.4, 0.8, -0.4], shadow: true } },
  post: { toneMapping: "none", exposure: 1, bloom: { strength: 0.5, radius: 0.7, threshold: 0.85 }, grade: grade({ saturation: 0.9, gain: [0.92, 0.96, 1.1] }) },
});

// ---------------------------------------------------------------- lightning
// A cold directional light (and a sky-wide fill) that flashes twice at each frame in `at`: a pure function of the frame.
vfx.add("lightning", (p) => {
  const at: number[] = p.at ?? [], power = p.intensity ?? 5;
  const g = new THREE.Group();
  const key = new THREE.DirectionalLight(p.color ?? "#dfe8ff", 0); key.position.set(...((p.from ?? [-20, 30, 10]) as [number, number, number])); g.add(key);
  const fill = new THREE.HemisphereLight("#cfdcff", "#202430", 0); g.add(fill);
  const env = (f: number) => {
    let v = 0;
    for (const a of at) { const t = f - a; if (t >= 0 && t < 14) v = Math.max(v, t < 2 ? 1 : t < 4 ? 0.25 : t < 6 ? 0.85 : Math.exp(-(t - 6) / 2.5) * 0.6); }
    return v;
  };
  return { object: g, update: (f) => { const e = env(Math.floor(f)); key.intensity = e * power; fill.intensity = e * power * 0.35; } };
});

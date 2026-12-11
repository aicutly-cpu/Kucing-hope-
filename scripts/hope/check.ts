// HOPE — static check of projects/hope/final.json against the names the engine registers (no browser needed).
//   npx tsx scripts/hope/check.ts
// Finds misspelled clips, cat clips, expressions, sets, looks, props and effects before a long render starts.
import fs from "node:fs";
const src = (p: string) => fs.readFileSync(p, "utf8");
const grab = (text: string, re: RegExp) => new Set([...text.matchAll(re)].map((m) => m[1]));
const clips = grab(src("src/engine/anim/clips.ts"), /clips\.add\("([^"]+)"/g);
const catClips = grab(src("src/engine/hope/cat.ts"), /catClips\.add\("([^"]+)"/g);
const props = grab(src("src/engine/hope/props.ts"), /propKinds\.add\("([^"]+)"/g);
const sets = new Set([...grab(src("src/engine/sets/index.ts"), /sets\.add\("([^"]+)"/g), ...grab(src("src/engine/hope/index.ts"), /sets\.add\("([^"]+)"/g)]);
const looks = new Set([...grab(src("src/engine/looks/index.ts"), /looks\.add\("([^"]+)"/g), ...grab(src("src/engine/hope/index.ts"), /add\("([A-Z_]+)"/g)]);
const fx = new Set([...grab(src("src/engine/vfx/index.ts"), /vfx\.add\("([^"]+)"/g), ...grab(src("src/engine/hope/index.ts"), /vfx\.add\("([^"]+)"/g)]);
const faces = grab(src("src/engine/avatar/faces.ts"), /^\s+([a-zA-Z]+): \{ eyes:/gm);
const errors: string[] = [];
for (const file of ["projects/hope/final.json", "projects/hope/final_720.json"]) {
  const { shots } = JSON.parse(src(file));
  for (const s of shots.shots) {
    const where = `${file} ${s.id}`;
    if (!sets.has(s.set)) errors.push(`${where}: set ${s.set}`);
    if (!looks.has(s.look)) errors.push(`${where}: look ${s.look}`);
    for (const a of s.actors) {
      for (const c of a.clips ?? []) if (!clips.has(c.clip)) errors.push(`${where}: clip ${c.clip}`);
      for (const f of a.faces ?? []) if (!faces.has(f.v)) errors.push(`${where}: expression ${f.v}`);
      if (!shots.cast[a.character]) errors.push(`${where}: character ${a.character}`);
    }
    for (const c of s.cats ?? []) for (const k of c.clips ?? []) if (!catClips.has(k.clip)) errors.push(`${where}: cat clip ${k.clip}`);
    for (const p of s.props ?? []) if (!props.has(p.kind)) errors.push(`${where}: prop ${p.kind}`);
    for (const v of s.vfx ?? []) if (!fx.has(v.type)) errors.push(`${where}: vfx ${v.type}`);
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`names ok: ${clips.size} clips, ${catClips.size} cat clips, ${faces.size} expressions, ${props.size} props, ${sets.size} sets, ${looks.size} looks, ${fx.size} effects`);

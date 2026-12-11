// Animation clips as keyframe data (degrees, frames at 30 fps) and a seekable evaluator.
// Conventions: shoulderPitch 0 = arm down, 90 = forward, 180 = up; shoulderRoll 0 = against body, 90 = straight out;
// hipPitch + = leg forward; headYaw + = to the left of the character; headPitch + = down; torsoPitch + = lean forward.
// Wrist channels: L.handPitch/Yaw/Roll and R.handPitch/Yaw/Roll (degrees; zero = neutral wrist).
// Timings measured on the reference (reconstruction report D, section 8); rig-space angles are estimates.
import { evalTrack, Key } from "../core/ease";
import { Registry } from "../core/registry";

export type Pose = Record<string, number>;
export type Clip = { loop?: boolean; period?: number; tracks: Record<string, Key[]> };

export const clips = new Registry<Clip>("clip");
const both = (name: string, keys: Key[]) => ({ ["L." + name]: keys, ["R." + name]: keys });

clips.add("rest", { tracks: {} });
clips.add("shrugOut", { tracks: both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 40, ease: "backOut" }, { f: 3, v: 42 }, { f: 15, v: 35, ease: "settle" }]) });
clips.add("wave", {
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 165, ease: "snap" }, { f: 26, v: 165 }, { f: 28, v: 0, ease: "snap" }],
    "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 72, ease: "snap" }, { f: 8.75, v: 24, ease: "sine" }, { f: 14.5, v: 72, ease: "sine" }, { f: 20.25, v: 24, ease: "sine" }, { f: 26, v: 72, ease: "sine" }, { f: 28, v: 0, ease: "snap" }],
  },
});
clips.add("handUpQuick", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 2, v: 120, ease: "snap" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 2, v: 15, ease: "snap" }] } });
clips.add("pointUp", {
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 2, v: 135, ease: "snap" }, { f: 3, v: 145, ease: "backOut" }, { f: 5, v: 140 }, { f: 18, v: 140 }, { f: 20, v: 0, ease: "snap" }],
    "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 20, ease: "snap" }, { f: 18, v: 20 }, { f: 20, v: 0, ease: "snap" }],
  },
});
clips.add("armsUp", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 2, v: 160, ease: "backOut" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 20, ease: "snap" }]) } });
clips.add("castForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 7, v: 95, ease: "snap" }, { f: 9, v: 90 }], torsoPitch: [{ f: 0, v: 0 }, { f: 9, v: 0 }, { f: 11, v: -10, ease: "snap" }] } });
clips.add("castUpBoth", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 4, v: 150, ease: "snap" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 4, v: 25, ease: "snap" }]) } });
clips.add("reachForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 62, ease: "snap" }] } }); // arm held forward and down, as in S24
clips.add("presentPlate", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 14, v: 80, ease: "smooth" }] } });
clips.add("cheerLoop", {
  loop: true, period: 12,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: 150 }, { f: 6, v: 175, ease: "sine" }, { f: 12, v: 150, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 175 }, { f: 6, v: 150, ease: "sine" }, { f: 12, v: 175, ease: "sine" }],
    ...both("shoulderRoll", [{ f: 0, v: 20 }]),
    rootY: [{ f: 0, v: 0 }, { f: 3, v: 0.15, ease: "sine" }, { f: 6, v: 0, ease: "sine" }, { f: 9, v: 0.15, ease: "sine" }, { f: 12, v: 0, ease: "sine" }],
  },
});
clips.add("walk", {
  loop: true, period: 20,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: -30 }, { f: 10, v: 30, ease: "sine" }, { f: 20, v: -30, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 30 }, { f: 10, v: -30, ease: "sine" }, { f: 20, v: 30, ease: "sine" }],
    "L.hipPitch": [{ f: 0, v: 35 }, { f: 10, v: -35, ease: "sine" }, { f: 20, v: 35, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -35 }, { f: 10, v: 35, ease: "sine" }, { f: 20, v: -35, ease: "sine" }],
  },
});
clips.add("runLeaning", {
  loop: true, period: 14,
  tracks: {
    torsoPitch: [{ f: 0, v: 28 }], ...both("shoulderPitch", [{ f: 0, v: -40 }]), headPitch: [{ f: 0, v: -25 }],
    "L.hipPitch": [{ f: 0, v: 55 }, { f: 7, v: -55, ease: "sine" }, { f: 14, v: 55, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -55 }, { f: 7, v: 55, ease: "sine" }, { f: 14, v: -55, ease: "sine" }],
  },
});

// ---------------------------------------------------------------- HOPE additions (rig-space angles are estimates)
// sitting on a chair: legs forward, body lowered 0.3 studs (feet hang in front of the seat, the classic blocky sit)
clips.add("sit", { tracks: { ...both("hipPitch", [{ f: 0, v: 90 }]), rootY: [{ f: 0, v: -0.3 }] } });
// kneeling (jongkok): sitting back on the heels, legs folded behind along the floor, torso upright and a little forward
clips.add("crouch", { tracks: { ...both("hipPitch", [{ f: 0, v: 0 }, { f: 6, v: -90, ease: "smooth" }]), rootY: [{ f: 0, v: 0 }, { f: 6, v: -1.5, ease: "smooth" }], torsoPitch: [{ f: 0, v: 0 }, { f: 6, v: 10, ease: "smooth" }] } });
clips.add("kneel", { tracks: { ...both("hipPitch", [{ f: 0, v: -90 }]), rootY: [{ f: 0, v: -1.5 }], torsoPitch: [{ f: 0, v: 10 }] } });
// carrying something small against the chest with both hands
clips.add("holdChest", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 4, v: 62, ease: "snap" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 4, v: -12, ease: "snap" }]), ...both("handPitch", [{ f: 0, v: 0 }, { f: 4, v: -20, ease: "snap" }]) } });
// bending down and lifting something off the ground with both hands (frames 0-10 down, 10-24 up to the chest)
clips.add("pickUp", {
  tracks: {
    torsoPitch: [{ f: 0, v: 0 }, { f: 10, v: 42, ease: "smooth" }, { f: 24, v: 0, ease: "smooth" }],
    ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 10, v: 55, ease: "smooth" }, { f: 24, v: 62, ease: "smooth" }]),
    ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 10, v: -6 }, { f: 24, v: -12, ease: "smooth" }]),
    headPitch: [{ f: 0, v: 0 }, { f: 10, v: 20, ease: "smooth" }, { f: 24, v: 6, ease: "smooth" }],
  },
});
// seated, both hands rubbing something on the lap (towel)
clips.add("rubLap", {
  loop: true, period: 14,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: 40 }, { f: 7, v: 52, ease: "sine" }, { f: 14, v: 40, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 52 }, { f: 7, v: 40, ease: "sine" }, { f: 14, v: 52, ease: "sine" }],
    ...both("shoulderRoll", [{ f: 0, v: -14 }]), ...both("handPitch", [{ f: 0, v: -35 }]), headPitch: [{ f: 0, v: 16 }],
  },
});
// seated, both hands resting around something on the lap
clips.add("lapHold", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 38 }]), ...both("shoulderRoll", [{ f: 0, v: -12 }]), ...both("handPitch", [{ f: 0, v: -30 }]) } });
// right hand reaching to the front of the chest / a small object held up to look at (the collar tag)
clips.add("examine", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 6, v: 70, ease: "smooth" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 6, v: -18, ease: "smooth" }], "R.handPitch": [{ f: 0, v: 0 }, { f: 6, v: -25, ease: "smooth" }], headPitch: [{ f: 0, v: 0 }, { f: 6, v: 12, ease: "smooth" }] } });
// stroking: the right hand moves back and forth low in front (petting a cat)
clips.add("petLoop", {
  loop: true, period: 20,
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 48 }, { f: 10, v: 64, ease: "sine" }, { f: 20, v: 48, ease: "sine" }],
    "R.shoulderRoll": [{ f: 0, v: -10 }], "R.handPitch": [{ f: 0, v: -40 }, { f: 10, v: -25, ease: "sine" }, { f: 20, v: -40, ease: "sine" }],
  },
});
// both hands low in front pulling something up (prying the floorboard), torso bent
clips.add("pry", {
  tracks: {
    torsoPitch: [{ f: 0, v: 30 }, { f: 10, v: 34 }, { f: 18, v: 22, ease: "snap" }],
    "R.shoulderPitch": [{ f: 0, v: 40 }, { f: 10, v: 30, ease: "smooth" }, { f: 18, v: 70, ease: "snap" }],
    "L.shoulderPitch": [{ f: 0, v: 50 }, { f: 18, v: 55 }],
    ...both("shoulderRoll", [{ f: 0, v: -8 }]), headPitch: [{ f: 0, v: 18 }],
  },
});
// opening a door: the right arm reaches forward and swings outward
clips.add("openDoor", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 6, v: 75, ease: "snap" }, { f: 30, v: 60, ease: "smooth" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 6, v: 0 }, { f: 30, v: 45, ease: "smooth" }] } });
// slow head turn to one side and back, as when looking for something
clips.add("search", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 12, v: 35, ease: "smooth" }, { f: 30, v: 35 }, { f: 44, v: -30, ease: "smooth" }, { f: 60, v: -30 }] } });
// a quick turn of the head toward a sound (to the character's left)
clips.add("turnLeft", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 4, v: 48, ease: "snap" }], headPitch: [{ f: 0, v: 0 }, { f: 4, v: -4, ease: "snap" }] } });
clips.add("turnRight", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 4, v: -48, ease: "snap" }], headPitch: [{ f: 0, v: 0 }, { f: 4, v: -4, ease: "snap" }] } });
// looking down at something low in front
clips.add("lookDown", { tracks: { headPitch: [{ f: 0, v: 0 }, { f: 5, v: 28, ease: "smooth" }] } });
// carrying a box low in front with both hands (the thief at the end)
clips.add("carryLow", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 4, v: 48, ease: "snap" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 4, v: -10, ease: "snap" }]), ...both("handPitch", [{ f: 0, v: -10 }]) } });
// a creeping walk: slower stride, knees and arms tight, torso low
clips.add("sneak", {
  loop: true, period: 26,
  tracks: {
    torsoPitch: [{ f: 0, v: 16 }], headPitch: [{ f: 0, v: -10 }],
    "L.shoulderPitch": [{ f: 0, v: 10 }, { f: 13, v: 34, ease: "sine" }, { f: 26, v: 10, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 34 }, { f: 13, v: 10, ease: "sine" }, { f: 26, v: 34, ease: "sine" }],
    "L.hipPitch": [{ f: 0, v: 28 }, { f: 13, v: -24, ease: "sine" }, { f: 26, v: 28, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -24 }, { f: 13, v: 28, ease: "sine" }, { f: 26, v: -24, ease: "sine" }],
  },
});
// lying flat (used together with the actor's "pitch": -90); the arms rest along the body
clips.add("lie", { tracks: {} });

/** pose of a clip at local frame f (frames since the clip started). Pure and seekable. */
export const evalClip = (id: string, f: number): Pose => {
  const c = clips.get(id);
  const lf = c.loop && c.period ? ((f % c.period) + c.period) % c.period : f;
  const pose: Pose = {};
  for (const [name, keys] of Object.entries(c.tracks)) pose[name] = evalTrack(keys, lf);
  return pose;
};

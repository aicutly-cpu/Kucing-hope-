// HOPE — the grandfather's house, in studs (1 stud ≈ 33 cm; a person is 5.16 studs tall). Plain data, no Three.js:
// the house set builds from it and the shot generator stages actors and cameras with it. Ground (floor) is y = 0.
//
//                 z = -20  ┌──────────── K (kakek's bedroom) ───────┐
//                          │ bed (x -15.6..-10.6)        window      │
//                 z = -8   ├────[door K x -8..-4]─────────────────────┤ ··· hall ··· ┌──── W (wardrobe room) ───────┐
//                          │ L (living room)                  opening x=0 ├──────────┤[door W at x=10] wardrobe x 21.4..24
//                 z = +8   └──[front door x -14..-10]─────────────┘                 └──────────────────────────────┘
export const H = 10;           // wall height
export const T = 0.4;          // wall thickness
export const L = { x0: -16, x1: 0, z0: -8, z1: 8 };
export const K = { x0: -16, x1: -2, z0: -20, z1: -8 };
export const HALL = { x0: 0, x1: 10, z0: -3, z1: 3 };
export const W = { x0: 10, x1: 24, z0: -8, z1: 8 };

export const DOOR_FRONT = { hinge: [-14, 8] as [number, number], width: 4, height: 7.5 };   // along +x from the hinge
export const DOOR_K = { hinge: [-8, -8] as [number, number], width: 4, height: 7.5 };        // along +x from the hinge
export const DOOR_W = { hinge: [10, -2.5] as [number, number], width: 5, height: 7.5 };      // along +z from the hinge

export const WINDOW_L = { x: -16, z0: -1, z1: 5, y0: 3.4, y1: 8 };
export const WINDOW_K = { z: -20, x0: -9, x1: -5, y0: 3.6, y1: 7.6 };
export const WINDOW_W = { z: -8, x0: 13, x1: 17, y0: 3.6, y1: 7.6 };

export const ARMCHAIR = { x: -11, z: -5.2, yaw: 15, seat: 1.2 };          // kakek sits here: actor pos = seat centre
export const SOFA = { x: -7, z: 1.2, width: 7, depth: 2.6 };              // faces +z
export const TABLE = { x: -7, z: 4.6, w: 3.6, d: 1.8, h: 2.1 };           // the cat can walk under it
export const PHOTO = { x: -11, y: 6.8, z: -7.78 };                        // the late wife's photo, above the armchair
export const CLOCK = { x: -1.4, y: 7.6, z: -7.78 };
export const WARDROBE = { x0: 21.4, x1: 24, z0: -6.5, z1: -0.5, h: 9 };
export const PLANK = { x0: 19.2, x1: 20.4, z0: -5.4, z1: -1.4 };          // the loose floorboard in front of the wardrobe; hinged on x1
export const CAVITY_DEPTH = 1.8;                                          // under the floor
export const MONEYBOX = { x: 19.8, y: -1.78, z: -3.4 };                   // its base sits on the cavity floor
export const BED = { x0: -15.6, x1: -10.6, z0: -19.6, z1: -12, top: 1.6 }; // mattress top height
export const BOWL = { x: -9.6, z: -12.6 };

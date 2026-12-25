// Original characters, built in code from simple shapes: big head, big hands,
// chunky limbs. Every part hangs off a named joint, so the animation in
// characters.ts drives them directly and nothing can tear or stretch.
// A Look is plain data, which is also the starting point for create-a-player.
import * as THREE from 'three';

export type Hair = 'spiky' | 'ponytail' | 'buzz' | 'afro' | 'bun' | 'bald';
export interface Look {
  skin: number; hair: Hair; hairColor: number;
  shirt: number; trim: number; shorts: number; skirt?: boolean; shoes: number; socks: number;
  headband?: number; visor?: number; shades?: boolean; beard?: boolean; mustache?: boolean;
  brows: 'fierce' | 'calm' | 'raised'; build: number; // build: 0.85 slim .. 1.2 heavy
  height: number; // feet, on court
  paddle: number;
}

export const LOOKS: Record<string, Look> = {
  // The player: spiky blond hair, headband, white and purple kit.
  hero: { skin: 0xd9955a, hair: 'spiky', hairColor: 0xe0b23c, shirt: 0xf6f4ff, trim: 0x6d28d9, shorts: 0x5b21b6, shoes: 0xffffff, socks: 0xffffff, headband: 0xffffff, brows: 'fierce', build: 1.05, height: 7, paddle: 0xffd21e },
  // The Banger: heavy, red kit, buzz cut, beard.
  banger: { skin: 0xb9713f, hair: 'buzz', hairColor: 0x1c1410, shirt: 0xe02d2d, trim: 0x1a1a1a, shorts: 0x1a1a1a, shoes: 0xe02d2d, socks: 0x1a1a1a, beard: true, brows: 'fierce', build: 1.2, height: 7.3, paddle: 0xff5a1e },
  // Dink Master: slim, pink top, visor and ponytail.
  dinker: { skin: 0xc98850, hair: 'ponytail', hairColor: 0x4a2a14, shirt: 0xff3d9a, trim: 0xffffff, shorts: 0xffffff, skirt: true, shoes: 0xffffff, socks: 0xff9ccb, visor: 0xffffff, brows: 'calm', build: 0.88, height: 6.7, paddle: 0x9be7ff },
  // The Wall: tall, yellow and black, afro, shades, mustache.
  wall: { skin: 0x7a4a2a, hair: 'afro', hairColor: 0x15100c, shirt: 0xffd21e, trim: 0x15100c, shorts: 0x15100c, shoes: 0xffd21e, socks: 0xffffff, shades: true, mustache: true, brows: 'raised', build: 1.0, height: 7.5, paddle: 0x8af28a },
};

export const MODEL_HEIGHT = 1.9; // model units, head to toe
export interface Built { root: THREE.Group; bones: Record<string, THREE.Object3D>; rest: Record<string, THREE.Vector3> }

const Y = new THREE.Vector3(0, 1, 0);

export function buildCharacter(look: Look): Built {
  const mats = new Map<number, THREE.MeshLambertMaterial>();
  const mat = (c: number): THREE.MeshLambertMaterial => { let m = mats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); mats.set(c, m); } return m; };
  const bones: Record<string, THREE.Object3D> = {}, rest: Record<string, THREE.Vector3> = {};
  const bone = (name: string, parent: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D => {
    const b = new THREE.Group(); b.name = name; b.position.set(x, y, z); parent.add(b);
    bones[name] = b; rest[name] = b.position.clone();
    return b;
  };
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m);
    return m;
  };
  const ball = (r: number): THREE.SphereGeometry => new THREE.SphereGeometry(r, 12, 9);
  // A tapered limb from the joint's origin to `to`, with a rounded joint at the top.
  const limb = (parent: THREE.Object3D, to: THREE.Vector3, r0: number, r1: number, color: number): void => {
    const len = to.length();
    const m = add(parent, new THREE.CylinderGeometry(r0, r1, len, 10), color);
    m.position.copy(to).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Y, to.clone().normalize().negate());
    add(parent, ball(r0), color);
  };

  const B = look.build, root = new THREE.Group();
  const sh = 0.24 * (0.9 + 0.1 * B); // shoulder half-width

  // ---- Torso ----
  const hips = bone('Hips', root, 0, 0.86, 0);
  const spine = bone('Spine', hips, 0, 0.1, 0);
  const chest = bone('Chest', spine, 0, 0.14, 0);
  add(hips, ball(0.2), look.shorts, 0, 0, 0, 1.05 * B, 0.78, 0.85 * B);
  if (look.skirt) add(hips, new THREE.CylinderGeometry(0.17 * B, 0.32, 0.24, 14), look.shorts, 0, -0.08, 0, 1, 1, 0.85);
  add(spine, new THREE.CylinderGeometry(0.2 * B, 0.185 * B, 0.2, 12), look.shirt, 0, 0.05, 0, 1, 1, 0.8);
  add(chest, ball(0.24), look.shirt, 0, 0.1, 0, 1.08 * B, 0.95, 0.78 * B);
  add(chest, new THREE.CylinderGeometry(0.1, 0.12, 0.05, 10), look.trim, 0, 0.3, 0.01); // collar
  add(chest, new THREE.CylinderGeometry(0.075, 0.085, 0.1, 10), look.skin, 0, 0.36, 0); // neck

  // ---- Head ----
  const head = bone('Head', chest, 0, 0.4, 0);
  const R = 0.27, hy = 0.24; // head radius, centre height above the neck joint
  add(head, ball(R), look.skin, 0, hy, 0, 1, 1.04, 0.98);
  for (const s of [-1, 1]) {
    add(head, ball(0.055), look.skin, s * R * 0.98, hy - 0.02, 0, 0.5, 1, 0.8); // ears
    if (!look.shades) {
      add(head, ball(0.052), 0xffffff, s * 0.1, hy + 0.03, R * 0.9, 1, 1.15, 0.5);
      add(head, ball(0.031), 0x1b1030, s * 0.1, hy + 0.025, R * 0.9 + 0.02, 1, 1.15, 0.5);
    }
    const brow = add(head, new THREE.BoxGeometry(0.11, 0.028, 0.03), look.hairColor, s * 0.1, hy + (look.brows === 'raised' ? 0.125 : 0.105), R * 0.93);
    brow.rotation.z = s * (look.brows === 'fierce' ? 0.42 : look.brows === 'raised' ? -0.15 : 0); // fierce: inner ends down
  }
  if (look.shades) { add(head, new THREE.BoxGeometry(0.4, 0.085, 0.05), 0x0c0c14, 0, hy + 0.03, R * 0.9); add(head, new THREE.BoxGeometry(0.56, 0.03, 0.3), 0x0c0c14, 0, hy + 0.04, 0.02); }
  add(head, ball(0.04), look.skin, 0, hy - 0.04, R * 0.99, 1, 0.9, 1); // nose
  if (look.beard) add(head, ball(R * 0.96), look.hairColor, 0, hy - 0.07, 0.03, 0.96, 0.8, 0.98);
  else add(head, new THREE.BoxGeometry(0.11, 0.024, 0.02), 0x5a1a1a, 0, hy - 0.125, R * 0.9); // mouth
  if (look.beard) add(head, new THREE.BoxGeometry(0.1, 0.022, 0.02), 0xe9d0c0, 0, hy - 0.12, R * 0.97);
  if (look.mustache) add(head, new THREE.BoxGeometry(0.17, 0.04, 0.04), look.hairColor, 0, hy - 0.085, R * 0.95);
  // Hair
  const hc = look.hairColor;
  if (look.hair !== 'bald') add(head, ball(R * 1.03), hc, 0, hy + 0.05, -0.03, 1.02, 0.92, 1.0).geometry = new THREE.SphereGeometry(R * 1.03, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
  if (look.hair === 'spiky') {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2, ring = i % 2 ? 0.14 : 0.07;
      const spike = add(head, new THREE.ConeGeometry(0.075, 0.26, 5), hc, Math.cos(a) * ring, hy + R * 0.95, Math.sin(a) * ring - 0.02);
      spike.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
    }
    add(head, new THREE.ConeGeometry(0.08, 0.3, 5), hc, 0, hy + R * 1.05, -0.02);
  } else if (look.hair === 'afro') {
    add(head, ball(R * 1.28), hc, 0, hy + 0.13, -0.06, 1.05, 0.95, 1);
  } else if (look.hair === 'ponytail' || look.hair === 'bun') {
    add(head, ball(0.09), hc, 0, hy + 0.1, -R * 1.05);
    if (look.hair === 'ponytail') { add(head, ball(0.085), hc, 0, hy - 0.02, -R * 1.3, 0.9, 1.5, 0.9); add(head, ball(0.06), hc, 0, hy - 0.2, -R * 1.36, 0.9, 1.6, 0.9); }
  }
  if (look.headband !== undefined) add(head, new THREE.CylinderGeometry(R * 1.035, R * 1.035, 0.075, 16), look.headband, 0, hy + 0.14, 0);
  if (look.visor !== undefined) {
    add(head, new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.06, 16), look.visor, 0, hy + 0.15, 0);
    add(head, new THREE.CylinderGeometry(R * 0.95, R * 0.95, 0.025, 16, 1, false, -Math.PI / 2, Math.PI), look.visor, 0, hy + 0.13, R * 0.55, 1, 1, 0.75).rotation.y = Math.PI / 2;
  }

  // ---- Arms (rest pose: 45 degrees below level) ----
  const ARM = 0.27, FORE = 0.25, d = Math.SQRT1_2;
  for (const [s, S] of [[1, 'Left'], [-1, 'Right']] as const) {
    const arm = bone(`${S}Arm`, chest, s * sh, 0.2, 0);
    const fore = bone(`${S}ForeArm`, arm, s * ARM * d, -ARM * d, 0);
    const hand = bone(`${S}Hand`, fore, s * FORE * d, -FORE * d, 0);
    add(arm, ball(0.105 * B), look.shirt); // sleeve cap
    limb(arm, fore.position.clone().multiplyScalar(0.5), 0.1 * B, 0.085 * B, look.shirt);
    limb(arm, fore.position, 0.075 * B, 0.065 * B, look.skin);
    limb(fore, hand.position, 0.066 * B, 0.055, look.skin);
    const wrist = add(fore, new THREE.CylinderGeometry(0.062, 0.062, 0.06, 10), look.trim);
    wrist.position.copy(hand.position).multiplyScalar(0.82); wrist.quaternion.setFromUnitVectors(Y, hand.position.clone().normalize());
    add(hand, ball(0.085), look.skin, s * 0.03, -0.03, 0, 1, 1.1, 0.9); // big mitt
  }

  // ---- Legs ----
  const THIGH = 0.38, SHIN = 0.38;
  for (const [s, S] of [[1, 'Left'], [-1, 'Right']] as const) {
    const up = bone(`${S}UpLeg`, hips, s * 0.115 * B, -0.04, 0);
    const leg = bone(`${S}Leg`, up, 0, -THIGH, 0);
    const foot = bone(`${S}Foot`, leg, 0, -SHIN, 0);
    if (!look.skirt) limb(up, new THREE.Vector3(0, -THIGH * 0.55, 0), 0.125 * B, 0.115 * B, look.shorts);
    limb(up, leg.position, 0.105 * B, 0.08 * B, look.skin);
    limb(leg, foot.position, 0.082 * B, 0.06, look.skin);
    add(leg, new THREE.CylinderGeometry(0.066, 0.064, 0.13, 10), look.socks, 0, -SHIN + 0.09, 0);
    add(foot, ball(0.1), look.shoes, 0, -0.02, 0.07, 0.95, 0.72, 1.75); // shoe
    add(foot, new THREE.BoxGeometry(0.17, 0.03, 0.33), 0x1b1030, 0, -0.075, 0.07); // sole
  }
  return { root, bones, rest };
}

/** A paddle sized in model units; the handle runs along +Y from the origin. */
export function buildPaddle(color: number): THREE.Group {
  const g = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: 0x15101f }), face = new THREE.MeshLambertMaterial({ color });
  const part = (w: number, h: number, dpt: number, m: THREE.Material, y: number): void => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), m); p.position.y = y; g.add(p); };
  part(0.05, 0.17, 0.045, dark, 0.05);
  part(0.3, 0.38, 0.025, dark, 0.32);
  part(0.25, 0.33, 0.034, face, 0.32);
  return g;
}

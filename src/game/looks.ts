// Original characters, built in code. Realistic proportions in the style of a
// late-90s arcade tennis game: bodies are lofted from cross-sections (chest,
// waist, thigh, calf and so on), faces and hair are painted onto the head.
// Every part hangs off a named joint, so the animation in characters.ts drives
// them directly. A Look is plain data, the starting point for create-a-player.
import * as THREE from 'three';

export type Hair = 'short' | 'ponytail' | 'buzz' | 'curly' | 'bald';
export interface Look {
  female?: boolean;
  skin: number; hair: Hair; hairColor: number;
  shirt: number; trim: number; shorts: number; skirt?: boolean; shoes: number; shoeTrim: number;
  headband?: number; visor?: number; shades?: boolean; beard?: boolean; mustache?: boolean; wristbands?: number;
  build: number; // 0.9 lean .. 1.15 powerful
  height: number; // feet, on court
  paddle: number;
}

export const LOOKS: Record<string, Look> = {
  // The player: athletic, white polo with purple trim, headband.
  hero: { skin: 0xd8a47a, hair: 'short', hairColor: 0x5a3a1e, shirt: 0xf4f4f8, trim: 0x5b21b6, shorts: 0x1f2547, shoes: 0xf4f4f8, shoeTrim: 0x5b21b6, headband: 0xf4f4f8, wristbands: 0xf4f4f8, build: 1.0, height: 7.2, paddle: 0xffd21e },
  // The Banger: powerful, red and black, buzz cut and beard.
  banger: { skin: 0xb07a52, hair: 'buzz', hairColor: 0x1c1410, shirt: 0xc8202a, trim: 0x111111, shorts: 0x151515, shoes: 0x151515, shoeTrim: 0xc8202a, beard: true, wristbands: 0x111111, build: 1.15, height: 7.4, paddle: 0xff5a1e },
  // Dink Master: pink top, white skirt, visor and ponytail.
  dinker: { female: true, skin: 0xc99466, hair: 'ponytail', hairColor: 0x3a2212, shirt: 0xf0468f, trim: 0xffffff, shorts: 0xf6f6fa, skirt: true, shoes: 0xf6f6fa, shoeTrim: 0xf0468f, visor: 0xf6f6fa, wristbands: 0xf6f6fa, build: 0.9, height: 6.8, paddle: 0x9be7ff },
  // The Wall: tall and lean, yellow and black, curly hair, shades, mustache.
  wall: { skin: 0x7b4f30, hair: 'curly', hairColor: 0x120d0a, shirt: 0xf2c417, trim: 0x15100c, shorts: 0x15100c, shoes: 0xf4f4f4, shoeTrim: 0xf2c417, shades: true, mustache: true, build: 0.95, height: 7.6, paddle: 0x8af28a },
};

export const MODEL_HEIGHT = 1.8; // model units, head to toe. Court heights are a little larger than life so players read from the stands.
export interface Built { root: THREE.Group; bones: Record<string, THREE.Object3D>; rest: Record<string, THREE.Vector3> }

// A cross-section: height, half-width, half-depth, and an optional centre offset.
type Sec = [y: number, rx: number, rz: number, cx?: number, cz?: number];

// Skin a stack of elliptical cross-sections. u runs around the body with the
// seam at the back (u = 0.5 is the front, +Z); v runs bottom to top.
function loft(secsIn: Sec[], seg = 12): THREE.BufferGeometry {
  const secs = [...secsIn].sort((a, b) => a[0] - b[0]);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const y0 = secs[0][0], y1 = secs[secs.length - 1][0];
  secs.forEach(([y, rx, rz, cx = 0, cz = 0]) => {
    for (let j = 0; j <= seg; j++) {
      const u = j / seg, a = u * Math.PI * 2;
      pos.push(cx - rx * Math.sin(a), y, cz - rz * Math.cos(a));
      uv.push(u, (y - y0) / (y1 - y0 || 1));
    }
  });
  const W = seg + 1;
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  // Caps
  for (const top of [false, true]) {
    const s = secs[top ? secs.length - 1 : 0], base = (top ? secs.length - 1 : 0) * W, cen = pos.length / 3;
    pos.push(s[3] ?? 0, s[0], s[4] ?? 0); uv.push(0.5, top ? 1 : 0);
    for (let j = 0; j < seg; j++) { if (top) idx.push(base + j, cen, base + j + 1); else idx.push(base + j + 1, cen, base + j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Match normals across the seam so there is no visible line down the back.
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < secs.length; i++) {
    const a = i * W, b = a + seg;
    const x = n.getX(a) + n.getX(b), yv = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, yv, z) || 1;
    n.setXYZ(a, x / l, yv / l, z / l); n.setXYZ(b, x / l, yv / l, z / l);
  }
  return g;
}

const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const shade = (c: number, k: number): string => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;

// Paint the head: skin, hair, ears, eyes, brows, nose, mouth. The canvas wraps
// once around the head; its centre column is the middle of the face.
function headTexture(look: Look): THREE.CanvasTexture {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d')!, mid = S / 2;
  c.fillStyle = hex(look.skin); c.fillRect(0, 0, S, S);
  const g = c.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, 'rgba(255,255,255,0.06)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  const hair = hex(look.hairColor);
  // Hair: over the top and down the sides and back.
  if (look.hair !== 'bald') {
    c.fillStyle = hair;
    const fringe = look.hair === 'buzz' ? 46 : 60, side = look.hair === 'ponytail' ? 196 : look.hair === 'buzz' ? 120 : 150;
    c.fillRect(0, 0, S, fringe);
    c.fillRect(0, 0, 56, side); c.fillRect(S - 56, 0, 56, side);
    c.beginPath(); c.moveTo(56, fringe); c.lineTo(74, fringe); c.lineTo(60, 122); c.lineTo(56, 122); c.fill(); // sideburns
    c.beginPath(); c.moveTo(S - 56, fringe); c.lineTo(S - 74, fringe); c.lineTo(S - 60, 122); c.lineTo(S - 56, 122); c.fill();
  }
  // Ears
  c.fillStyle = shade(look.skin, 0.86);
  for (const x of [64, S - 64]) { c.beginPath(); c.ellipse(x, 136, 9, 17, 0, 0, Math.PI * 2); c.fill(); }
  if (look.beard) {
    c.fillStyle = hair; c.globalAlpha = 0.92;
    c.beginPath(); c.moveTo(62, 150); c.quadraticCurveTo(mid, 196, S - 62, 150); c.lineTo(S - 62, S); c.lineTo(62, S); c.fill();
    c.globalAlpha = 1;
  }
  for (const s of [-1, 1]) {
    const ex = mid + s * 23, ey = 128;
    if (!look.shades) {
      c.fillStyle = shade(look.skin, 0.8); c.beginPath(); c.ellipse(ex, ey - 1, 12, 8, 0, 0, Math.PI * 2); c.fill(); // socket shadow
      c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(ex, ey, 9, 4.6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(ex, ey, 4.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0b0b0b'; c.beginPath(); c.arc(ex, ey, 2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = shade(look.skin, 0.45); c.lineWidth = 2; c.beginPath(); c.moveTo(ex - 10, ey - 3); c.quadraticCurveTo(ex, ey - 8, ex + 10, ey - 3); c.stroke(); // upper lid
    }
    c.strokeStyle = hair; c.lineWidth = look.female ? 3 : 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ex - s * 11, ey - 14); c.quadraticCurveTo(ex, ey - 19, ex + s * 12, ey - 15); c.stroke(); // brow
  }
  if (look.shades) {
    c.fillStyle = '#0c0c14';
    for (const s of [-1, 1]) c.fillRect(mid + s * 23 - 16, 118, 32, 20);
    c.fillRect(mid - 8, 122, 16, 4); c.fillRect(40, 122, 70, 4); c.fillRect(S - 110, 122, 70, 4);
  }
  // Nose: a soft shadow down one side and under the tip
  c.strokeStyle = shade(look.skin, 0.72); c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(mid + 5, 132); c.lineTo(mid + 7, 158); c.stroke();
  c.beginPath(); c.moveTo(mid - 8, 163); c.quadraticCurveTo(mid, 168, mid + 8, 163); c.stroke();
  if (look.mustache) { c.fillStyle = hair; c.beginPath(); c.ellipse(mid, 176, 21, 6, 0, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = look.female ? '#a8434f' : shade(look.skin, 0.5); c.lineWidth = look.female ? 4.5 : 3;
  c.beginPath(); c.moveTo(mid - 14, 186); c.quadraticCurveTo(mid, 190, mid + 14, 186); c.stroke(); // mouth
  const band = look.headband ?? look.visor;
  if (band !== undefined) { c.fillStyle = hex(band); c.fillRect(0, 62, S, 22); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 80, S, 4); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

// Shirt: side panels, hem, placket and a number on the back.
function shirtTexture(look: Look, number: number): THREE.CanvasTexture {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d')!;
  c.fillStyle = hex(look.shirt); c.fillRect(0, 0, S, S);
  c.fillStyle = hex(look.trim);
  c.fillRect(27, 0, 5, S); c.fillRect(96, 0, 5, S);
  c.fillRect(62, 4, 4, 26);
  c.font = 'bold 34px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(number), 0, 62); c.fillText(String(number), S, 62); // back, across the seam
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function buildCharacter(look: Look): Built {
  const mats = new Map<number, THREE.MeshLambertMaterial>();
  const mat = (c: number): THREE.MeshLambertMaterial => { let m = mats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); mats.set(c, m); } return m; };
  const bones: Record<string, THREE.Object3D> = {}, rest: Record<string, THREE.Vector3> = {};
  const bone = (name: string, parent: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D => {
    const b = new THREE.Group(); b.name = name; b.position.set(x, y, z); parent.add(b);
    bones[name] = b; rest[name] = b.position.clone();
    return b;
  };
  const part = (parent: THREE.Object3D, secs: Sec[], material: THREE.Material | number, seg = 12): THREE.Mesh => {
    const m = new THREE.Mesh(loft(secs, seg), typeof material === 'number' ? mat(material) : material);
    parent.add(m);
    return m;
  };
  const ball = (parent: THREE.Object3D, r: number, color: number, x = 0, y = 0, z = 0): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(color)); m.position.set(x, y, z); parent.add(m);
    return m;
  };

  const B = look.build, F = !!look.female, root = new THREE.Group();
  const shW = (F ? 0.172 : 0.2) * (0.92 + 0.08 * B); // shoulder joint half-width
  const hipW = F ? 0.172 : 0.158, waist = (F ? 0.118 : 0.142) * B;
  const shirtMat = new THREE.MeshLambertMaterial({ map: shirtTexture(look, 1 + (look.shirt % 9)) });

  // ---- Torso ----
  const hips = bone('Hips', root, 0, 0.93, 0);
  const spine = bone('Spine', hips, 0, 0.11, 0);
  const chest = bone('Chest', spine, 0, 0.15, 0);
  part(hips, [[-0.13, hipW * 0.94, 0.1], [-0.05, hipW, 0.112, 0, -0.008], [0.04, hipW * 0.93, 0.102], [0.12, waist * 0.96, 0.086]], look.shorts);
  if (look.skirt) part(hips, [[-0.27, 0.3, 0.25], [-0.12, 0.215, 0.165], [0.02, hipW, 0.11], [0.1, waist * 1.06, 0.096]], look.shorts, 16);
  part(spine, [[-0.075, waist * 1.16, 0.108], [0.0, waist * 1.1, 0.1], [0.08, waist * 1.04, 0.094], [0.17, waist * 1.12, 0.1]], look.shirt); // untucked hem sits over the shorts
  const bust = F ? 0.02 : 0;
  part(chest, [[-0.03, waist * 1.1, 0.098], [0.07, (F ? 0.15 : 0.175) * B, 0.112, 0, bust], [0.17, shW + 0.03, 0.108, 0, bust * 0.5], [0.24, shW * 0.98, 0.088], [0.285, 0.085, 0.07], [0.305, 0.06, 0.058]], shirtMat);
  part(chest, [[0.285, 0.066, 0.064], [0.325, 0.058, 0.058]], look.trim, 10); // collar
  part(chest, [[0.3, 0.05, 0.052], [0.4, 0.046, 0.05]], look.skin, 10); // neck

  // ---- Head (about one-eighth of the height) ----
  const head = bone('Head', chest, 0, 0.37, 0);
  const hw = F ? 0.071 : 0.076;
  part(head, [
    [0.0, 0.03, 0.035, 0, 0.022], [0.025, hw * 0.62, 0.066, 0, 0.012], [0.06, hw * 0.86, 0.083, 0, 0.004],
    [0.1, hw * 0.98, 0.094], [0.14, hw, 0.098, 0, -0.002], [0.18, hw * 0.97, 0.097, 0, -0.004],
    [0.215, hw * 0.82, 0.084, 0, -0.006], [0.238, hw * 0.5, 0.052, 0, -0.008], [0.246, 0.012, 0.014, 0, -0.008],
  ], new THREE.MeshLambertMaterial({ map: headTexture(look) }), 16);
  ball(head, 0.015, look.skin, 0, 0.097, 0.096).scale.set(0.9, 1.5, 1.1); // nose
  // Hair volume on top of the painted hair.
  const hc = look.hairColor;
  if (look.hair !== 'bald' && look.hair !== 'buzz') {
    const k = look.hair === 'curly' ? 1.22 : 1.07, lift = look.hair === 'curly' ? 0.03 : 0.008;
    part(head, [[0.165, hw * 0.99 * k, 0.094 * k, 0, -0.018], [0.2, hw * 0.94 * k, 0.092 * k, 0, -0.016], [0.235 + lift, hw * 0.7 * k, 0.07 * k, 0, -0.014], [0.256 + lift * 1.6, 0.02, 0.02, 0, -0.012]], hc, 14);
    part(head, [[0.07, hw * 0.8 * k, 0.05, 0, -0.058], [0.12, hw * 0.96 * k, 0.062, 0, -0.05], [0.17, hw * 0.98 * k, 0.07, 0, -0.04]], hc, 12); // back of the head
  }
  if (look.hair === 'ponytail') {
    ball(head, 0.03, hc, 0, 0.185, -0.105);
    const tail = part(head, [[-0.2, 0.012, 0.012], [-0.12, 0.03, 0.026], [-0.03, 0.036, 0.03], [0.02, 0.022, 0.02]], hc, 8);
    tail.position.set(0, 0.17, -0.128); tail.rotation.x = -0.28;
  }
  if (look.visor !== undefined) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.008, 14, 1, false, 0, Math.PI), mat(look.visor));
    brim.rotation.y = -Math.PI / 2; brim.position.set(0, 0.168, 0.06); brim.scale.set(1.25, 1, 0.95); head.add(brim);
  }

  // ---- Arms (rest pose: 45 degrees below level) ----
  const ARM = 0.285, FORE = 0.255, d = Math.SQRT1_2, armR = (F ? 0.043 : 0.054) * B;
  for (const [s, S] of [[1, 'Left'], [-1, 'Right']] as const) {
    const arm = bone(`${S}Arm`, chest, s * shW, 0.225, 0);
    const fore = bone(`${S}ForeArm`, arm, s * ARM * d, -ARM * d, 0);
    const hand = bone(`${S}Hand`, fore, s * FORE * d, -FORE * d, 0);
    const tilt = Math.atan2(-s * d, -d); // turns a part built along +Y to run down the arm
    part(arm, [[-0.02, armR * 1.12, armR * 1.12], [0.06, armR * 1.2, armR * 1.22], [0.15, armR * 1.05, armR * 1.1], [ARM, armR * 0.8, armR * 0.8]], look.skin, 10).rotation.z = tilt;
    part(arm, [[-0.045, armR * 1.25, armR * 1.25], [0.03, armR * 1.42, armR * 1.42], [ARM * 0.46, armR * 1.36, armR * 1.36]], look.shirt, 10).rotation.z = tilt; // sleeve
    part(arm, [[ARM * 0.42, armR * 1.4, armR * 1.4], [ARM * 0.5, armR * 1.4, armR * 1.4]], look.trim, 10).rotation.z = tilt; // cuff
    ball(arm, armR * 1.45, look.shirt); // shoulder
    ball(fore, armR * 0.86, look.skin); // elbow
    part(fore, [[0, armR * 0.84, armR * 0.84], [0.07, armR * 0.94, armR * 0.9], [FORE, armR * 0.58, armR * 0.5]], look.skin, 10).rotation.z = tilt;
    if (look.wristbands !== undefined) part(fore, [[FORE - 0.06, armR * 0.72, armR * 0.66], [FORE - 0.015, armR * 0.68, armR * 0.6]], look.wristbands, 10).rotation.z = tilt;
    part(hand, [[-0.01, 0.022, 0.014], [0.04, 0.04, 0.017], [0.085, 0.036, 0.015], [0.115, 0.014, 0.01]], look.skin, 8).rotation.z = tilt;
  }

  // ---- Legs ----
  const THIGH = 0.43, SHIN = 0.42, legR = (F ? 0.08 : 0.088) * B;
  for (const [s, S] of [[1, 'Left'], [-1, 'Right']] as const) {
    const up = bone(`${S}UpLeg`, hips, s * hipW * 0.56, -0.06, 0);
    const leg = bone(`${S}Leg`, up, 0, -THIGH, 0);
    const foot = bone(`${S}Foot`, leg, 0, -SHIN, 0);
    part(up, [[0.04, legR * 1.08, legR * 1.12], [-0.1, legR * 1.02, legR * 1.1], [-0.28, legR * 0.82, legR * 0.9], [-THIGH, legR * 0.66, legR * 0.7]], look.skin);
    if (!look.skirt) part(up, [[0.06, legR * 1.2, legR * 1.22], [-0.08, legR * 1.2, legR * 1.26], [-0.2, legR * 1.08, legR * 1.16]], look.shorts);
    ball(leg, legR * 0.68, look.skin, 0, 0, 0.004); // knee
    part(leg, [[0, legR * 0.66, legR * 0.68], [-0.12, legR * 0.7, legR * 0.8, 0, -0.012], [-0.28, legR * 0.5, legR * 0.54], [-SHIN, legR * 0.42, legR * 0.46]], look.skin);
    part(leg, [[-SHIN + 0.1, legR * 0.5, legR * 0.54], [-SHIN - 0.01, legR * 0.48, legR * 0.52]], 0xf4f4f4, 10); // sock
    // Shoe: heel to toe, built along the foot.
    const shoe = part(foot, [[-0.075, 0.03, 0.03], [-0.03, 0.045, 0.04], [0.06, 0.05, 0.038], [0.14, 0.046, 0.03], [0.185, 0.026, 0.02]], look.shoes, 10);
    shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -0.045, 0);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.018, 0.265), mat(look.shoeTrim)); sole.position.set(0, -0.083, 0.055); foot.add(sole);
  }
  return { root, bones, rest };
}

/** A paddle sized in model units; the handle runs along +Y from the origin. */
export function buildPaddle(color: number): THREE.Group {
  const g = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: 0x15101f }), face = new THREE.MeshLambertMaterial({ color });
  const part = (w: number, h: number, dpt: number, m: THREE.Material, y: number): void => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), m); p.position.y = y; g.add(p); };
  part(0.034, 0.14, 0.03, dark, 0.03);
  part(0.215, 0.3, 0.016, dark, 0.25);
  part(0.19, 0.275, 0.022, face, 0.25);
  return g;
}

// Player characters. The models carry a simple skeleton but no animation
// clips, so all movement is generated here from the engine's state: a gait
// driven by real velocity, a ready stance, forehand, backhand, overhead and
// serve swings, a split-step, and reactions to winning or losing a rally.
// Every joint angle is eased with a spring so nothing snaps.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface CharFrame {
  x: number; y: number; vx: number; vy: number; // engine court coordinates, feet
  side: number; // -1 defends the near half, +1 the far half
  armed: boolean; charge: number; // swing button down, 0..1 charge
  hitTimer: number; // counts down from 0.25 after contact
  kind: 'drive' | 'soft' | 'lob';
  ballX: number; ballY: number; ballZ: number;
  serving: boolean; topSpeed: number;
}

type Swing = 'forehand' | 'backhand' | 'overhead' | 'serve';
const HEIGHT_FT = 7, HEAD_SCALE = 1.22;
// Pose channels, all in radians except hipY (metres in model space).
const CH = ['hipY', 'hipRoll', 'spineX', 'spineZ', 'chestY', 'headX', 'headY',
  'lThighX', 'lThighZ', 'lKnee', 'rThighX', 'rThighZ', 'rKnee',
  'lArmX', 'lArmZ', 'lElbow', 'rArmX', 'rArmZ', 'rArmY', 'rElbow', 'rWrist', 'yaw'] as const;
type Ch = typeof CH[number];
type Pose = Record<Ch, number>;
const zero = (): Pose => Object.fromEntries(CH.map((c) => [c, 0])) as Pose;

export class Character {
  readonly group = new THREE.Group();
  private bones: Record<string, THREE.Bone> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private armRest = 0; // how far below level the arms hang in the model's rest pose
  private elbowAxis = { L: new THREE.Vector3(0, -1, 0), R: new THREE.Vector3(0, 1, 0) }; // hinge that bends the forearm forward
  private pose = zero(); private vel = zero(); private target = zero();
  private phase = Math.random() * 6; private swing: Swing = 'forehand';
  private hop = 0; private mood = 0; private moodTimer = 0; private wasHit = false;
  private shadow: THREE.Mesh;
  ready = false;

  constructor(url: string, private facing: number) {
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.045;
    this.group.add(this.shadow);
    new GLTFLoader().load(url, (gltf) => this.attach(gltf.scene));
  }

  private attach(model: THREE.Object3D): void {
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (mesh.isMesh) { mesh.frustumCulled = false; (mesh.material as THREE.MeshStandardMaterial).envMapIntensity = 0; }
      const b = o as THREE.Bone;
      if (b.isBone) { this.bones[b.name] = b; this.rest[b.name] = b.position.clone(); }
    });
    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(HEIGHT_FT / size.y);
    // Models face +Z. The near player looks up-court (-Z in the scene).
    holder.rotation.y = this.facing > 0 ? Math.PI : 0;
    this.group.add(holder);
    const fore = this.rest.LeftForeArm;
    if (fore) this.armRest = Math.atan2(-fore.y, Math.abs(fore.x));
    const fwdAxis = new THREE.Vector3(0, 0, 1);
    for (const [k, n] of [['L', 'LeftForeArm'], ['R', 'RightForeArm']] as const) {
      const d = this.rest[n]?.clone().setZ(0).normalize();
      if (d) this.elbowAxis[k].crossVectors(d, fwdAxis).normalize();
    }
    this.bones.Head?.scale.setScalar(HEAD_SCALE);
    this.addPaddle();
    this.ready = true;
  }

  private addPaddle(): void {
    const hand = this.bones.RightHand;
    if (!hand) return;
    // Paddle sizes are in the model's own units (metres), oversized a little so it reads from the stands.
    const g = new THREE.Group();
    const dark = new THREE.MeshLambertMaterial({ color: 0x15101f }), face = new THREE.MeshLambertMaterial({ color: 0xffd21e });
    const part = (w: number, h: number, d: number, m: THREE.Material, y: number): void => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); p.position.y = y; g.add(p); };
    part(0.045, 0.16, 0.04, dark, 0.04);
    part(0.27, 0.36, 0.022, dark, 0.3);
    part(0.23, 0.32, 0.03, face, 0.3);
    // Handle runs out along the forearm; the hitting face looks forward in the rest pose.
    const y = this.rest.RightHand.clone().normalize();
    const x = new THREE.Vector3().crossVectors(y, new THREE.Vector3(0, 0, 1)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    g.position.copy(y).multiplyScalar(0.07);
    g.scale.setScalar(0.88);
    hand.add(g);
  }

  /** The opponent just struck the ball: a small hop to get on the toes. */
  splitStep(): void { this.hop = 1; }
  /** Won or lost the rally. */
  react(won: boolean): void { this.mood = won ? 1 : -1; this.moodTimer = won ? 1.5 : 1.3; }

  /** Debug: hold a named pose (see main.ts ?force=). */
  force: Partial<CharFrame> | null = null;

  update(f0: CharFrame, dt: number): void {
    const f = this.force ? { ...f0, ...this.force } : f0;
    this.group.position.set(f.x, 0, -f.y);
    if (!this.ready) return;
    const T = this.target;
    // Velocity in the character's own frame: forward is toward the net.
    const fwd = -f.side * f.vy, right = -f.side * f.vx;
    const speed = Math.hypot(fwd, right), a = Math.min(1, speed / Math.max(1, f.topSpeed));
    const fN = fwd / Math.max(1, f.topSpeed), rN = right / Math.max(1, f.topSpeed);
    this.phase += dt * (5 + 11 * a);
    const s = Math.sin(this.phase), c = Math.cos(this.phase);
    this.hop = Math.max(0, this.hop - dt * 5);
    if (this.moodTimer > 0 && (this.moodTimer -= dt) <= 0) this.mood = 0;

    // ---- Legs and hips: ready crouch when still, stride or shuffle when moving ----
    const crouch = 0.3 * (1 - a) + 0.12 + 0.12 * (f.armed ? 1 : 0);
    const stride = 0.85 * fN, shuffle = 0.42 * rN;
    T.lThighX = -crouch - s * stride; T.rThighX = -crouch + s * stride;
    T.lThighZ = 0.1 - s * shuffle * (rN > 0 ? 1 : 0.6); T.rThighZ = -0.1 - s * shuffle * (rN < 0 ? 1 : 0.6);
    T.lKnee = crouch * 2 + Math.max(0, c) * 1.0 * a; T.rKnee = crouch * 2 + Math.max(0, -c) * 1.0 * a;
    T.hipY = -0.045 * (crouch / 0.3) - Math.abs(s) * 0.035 * a + Math.sin(this.hop * Math.PI) * 0.07;
    T.hipRoll = s * 0.06 * a;
    T.yaw = THREE.MathUtils.clamp(-rN * 0.45, -0.5, 0.5) * (fN < -0.2 ? -1 : 1);

    // ---- Torso and head ----
    T.spineX = 0.2 + 0.16 * Math.max(0, fN) - 0.1 * Math.max(0, -fN) + 0.08 * (f.armed ? 1 : 0);
    T.spineZ = rN * 0.16;
    T.chestY = s * 0.16 * a;
    // Eyes on the ball.
    const bx = (f.ballX - f.x) * -f.side, by = (f.ballY - f.y) * -f.side;
    T.headY = THREE.MathUtils.clamp(-Math.atan2(bx, Math.max(2, by)), -0.7, 0.7) - T.yaw;
    T.headX = -T.spineX * 0.8 - THREE.MathUtils.clamp((f.ballZ - 6) * 0.03, -0.1, 0.35);

    // ---- Off arm: pumps with the stride, out for balance ----
    const hang = 1.2 - this.armRest; // rotate the rest pose down so the arms sit by the sides
    T.lArmZ = -hang + 0.15 * Math.abs(rN); T.lArmX = s * 0.7 * a - 0.2; T.lElbow = 0.7 + 0.5 * a;

    // ---- Paddle arm ----
    const hitting = f.hitTimer > 0;
    if (!hitting && !this.wasHit) {
      // Choose the stroke while the ball is on its way; hold it through the follow-through.
      this.swing = f.serving ? 'serve' : f.ballZ > 6.2 && f.kind === 'drive' ? 'overhead' : bx >= -0.4 ? 'forehand' : 'backhand';
    }
    this.wasHit = hitting;
    const k = hitting ? f.hitTimer / 0.25 : 0; // 1 at contact, 0 when the follow-through ends
    const soft = f.kind === 'soft' ? 0.55 : 1;
    T.rArmY = 0; T.rWrist = 0;
    if (hitting) {
      const e = 1 - k; // 0 at contact, 1 at the end
      if (this.swing === 'overhead') { T.rArmZ = hang - 2.3 + e * 1.2; T.rArmX = -0.5 - e * 1.5; T.rElbow = 0.25; T.chestY += 0.5; T.spineX += 0.3 * e; }
      else if (this.swing === 'serve') { T.rArmZ = hang - 0.1; T.rArmX = -0.6 - e * 1.3 * soft; T.rElbow = 0.35; T.chestY += 0.45; }
      else if (this.swing === 'forehand') { T.rArmZ = hang - 0.5 + e * 0.2; T.rArmX = -0.3 - e * 0.85 * soft; T.rArmY = 0.5 + e * 1.0; T.rElbow = 0.4 + e * 0.7; T.chestY += 0.35 + e * 0.5 * soft; T.rWrist = 0.3; }
      else { T.rArmZ = hang - 0.6 - e * 0.15; T.rArmX = -0.5 + e * 0.3; T.rArmY = -0.1 - e * 0.9 * soft; T.rElbow = 0.3; T.chestY += -0.3 - e * 0.5 * soft; }
    } else if (f.armed) {
      const ch = 0.6 + 0.4 * f.charge;
      if (this.swing === 'overhead') { T.rArmZ = hang - 2.4; T.rArmX = 0.5 * ch; T.rElbow = 1.3; T.chestY += -0.5 * ch; T.spineX -= 0.2; }
      else if (this.swing === 'serve') { T.rArmZ = hang - 0.15; T.rArmX = 0.95 * ch; T.rElbow = 0.25; T.chestY += -0.45 * ch; }
      else if (this.swing === 'forehand') { T.rArmZ = hang - 0.85; T.rArmX = 0.55 * ch * soft; T.rArmY = -0.7 * ch; T.rElbow = 0.75; T.chestY += -0.85 * ch * soft; }
      else { T.rArmZ = hang - 0.7; T.rArmX = -0.85; T.rArmY = 1.1 * ch; T.rElbow = 1.1; T.chestY += 0.85 * ch * soft; }
    } else if (this.mood > 0) {
      // Fist pump with the paddle.
      const pump = Math.sin(this.moodTimer * 16) * 0.25;
      T.rArmZ = hang - 2.2; T.rArmX = -0.5 + pump; T.rElbow = 1.3 + pump; T.lArmZ = -hang + 1.9; T.lElbow = 1.5; T.lArmX = -0.4 - pump;
      T.spineX -= 0.25; T.headX -= 0.25; T.hipY += Math.abs(Math.sin(this.moodTimer * 9)) * 0.08;
    } else if (this.mood < 0) {
      T.rArmZ = hang + 0.05; T.rArmX = 0.05; T.rElbow = 0.15; T.lElbow = 0.15; T.lArmX = 0.05;
      T.spineX += 0.22; T.headX += 0.55; T.headY = 0;
    } else {
      // Ready: paddle up in front of the body.
      T.rArmZ = hang - 0.25; T.rArmX = -0.55 - s * 0.25 * a; T.rElbow = 1.25 - 0.3 * a; T.rArmY = 0.25;
    }

    // ---- Ease every channel toward its target (stiffer during a swing) ----
    // Integrated in small steps so a slow frame can never blow the springs up.
    const steps = Math.max(1, Math.ceil(Math.min(dt, 0.25) / (1 / 240))), h = Math.min(dt, 0.25) / steps;
    for (const ch of CH) {
      const arm = (ch[0] === 'r' && ch[1] === 'A') || ch === 'rElbow' || ch === 'chestY';
      const stiff = hitting && arm ? 900 : arm ? 260 : ch === 'hipY' ? 420 : 200;
      const damp = 2 * Math.sqrt(stiff) * (hitting && arm ? 0.72 : 0.85);
      let x = this.pose[ch], v = this.vel[ch];
      for (let n = 0; n < steps; n++) { v += ((T[ch] - x) * stiff - v * damp) * h; x += v * h; }
      if (!Number.isFinite(x)) { x = T[ch]; v = 0; }
      this.pose[ch] = x; this.vel[ch] = v;
    }
    this.apply();
    this.group.rotation.y = this.pose.yaw;
    const sh = 1 + this.pose.hipY * 1.5;
    this.shadow.scale.setScalar(sh);
  }

  private set(name: string, x: number, y: number, z: number, order: THREE.EulerOrder = 'YZX'): void {
    this.bones[name]?.rotation.set(x, y, z, order);
  }

  private apply(): void {
    const p = this.pose, hips = this.bones.Hips;
    if (hips) { hips.position.copy(this.rest.Hips); hips.position.y += p.hipY; hips.rotation.set(0, 0, p.hipRoll); }
    this.set('Spine', p.spineX * 0.6, p.chestY * 0.4, p.spineZ);
    this.set('Chest', p.spineX * 0.4, p.chestY * 0.6, 0);
    this.set('Head', p.headX, p.headY, 0);
    this.set('LeftUpLeg', p.lThighX, 0, p.lThighZ);
    this.set('RightUpLeg', p.rThighX, 0, p.rThighZ);
    this.set('LeftLeg', p.lKnee, 0, 0);
    this.set('RightLeg', p.rKnee, 0, 0);
    // Keep the feet level with the ground.
    this.set('LeftFoot', -(p.lThighX + p.lKnee), 0, -p.lThighZ);
    this.set('RightFoot', -(p.rThighX + p.rKnee), 0, -p.rThighZ);
    // Arms: z drops the arm to the side, x swings it forward (negative) and back, y sweeps it across.
    this.set('LeftArm', p.lArmX, 0, p.lArmZ, 'XYZ');
    this.bones.LeftForeArm?.quaternion.setFromAxisAngle(this.elbowAxis.L, p.lElbow);
    this.set('RightArm', p.rArmX, p.rArmY, p.rArmZ, 'XYZ');
    this.bones.RightForeArm?.quaternion.setFromAxisAngle(this.elbowAxis.R, p.rElbow);
    this.set('RightHand', 0, p.rWrist, 0);
  }
}

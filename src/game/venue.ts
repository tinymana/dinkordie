// The stadium: sunset sky, court, net, sponsor boards, stands with a crowd,
// floodlights, palms and a city skyline. Everything is built in code.
// Engine (x, y, z-up) maps to Three (x, z, -y): the far side of the court is -z.
import * as THREE from 'three';
import { COURT_HALF_L, COURT_HALF_W, KITCHEN, NET_HALF_W, NET_H_CENTER, NET_H_POST } from '../engine/court';

export interface Venue { update(time: number, excited: boolean): void }

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, pixel = true): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
  return t;
}

// Small repeatable generator so the venue looks the same every time.
function rng(seed: number): () => number {
  let s = seed;
  return () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}

export function buildVenue(scene: THREE.Scene): Venue {
  const lambert = (color: number): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ color });
  const basic = (color: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const flat = (w: number, d: number, m: THREE.Material, x: number, z: number, y: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };

  // ---- Sky and light: late sunset, floodlights on ----
  scene.background = canvasTexture(4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1d0b4a'); g.addColorStop(0.35, '#5a1c8c'); g.addColorStop(0.6, '#c2318f'); g.addColorStop(0.8, '#ff7a4a'); g.addColorStop(1, '#ffc35a');
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  }, false);
  scene.fog = new THREE.Fog(0x8a2f86, 140, 420);
  scene.add(new THREE.HemisphereLight(0xffd9f2, 0x3a2a6a, 1.55));
  const sun = new THREE.DirectionalLight(0xffc08a, 1.5);
  sun.position.set(-40, 30, -50);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.9);
  fill.position.set(20, 50, 60);
  scene.add(fill);

  // ---- Ground, apron, court ----
  flat(700, 700, lambert(0x2a1846), 0, 0, -0.05);
  const APRON_W = 40, APRON_L = 76;
  flat(APRON_W, APRON_L, basic(0x1f8a52), 0, 0, 0); // green run-off
  flat(APRON_W - 1.2, APRON_L - 1.2, basic(0x27a05f), 0, 0, 0.005);
  flat(20, 44, basic(0x2463d1), 0, 0, 0.01); // court
  flat(20, COURT_HALF_L - KITCHEN, basic(0x2c72e6), 0, -(KITCHEN + (COURT_HALF_L - KITCHEN) / 2), 0.012);
  flat(20, COURT_HALF_L - KITCHEN, basic(0x2c72e6), 0, KITCHEN + (COURT_HALF_L - KITCHEN) / 2, 0.012);
  for (const s of [-1, 1]) flat(20, KITCHEN, basic(0x7a4be0), 0, s * KITCHEN / 2, 0.014); // kitchens
  const white = basic(0xffffff), LW = 0.19;
  for (const z of [-COURT_HALF_L, -KITCHEN, KITCHEN, COURT_HALF_L]) flat(20 + LW, LW, white, 0, z, 0.03);
  for (const x of [-COURT_HALF_W, COURT_HALF_W]) flat(LW, 44, white, x, 0, 0.03);
  for (const s of [-1, 1]) flat(LW, COURT_HALF_L - KITCHEN, white, 0, s * (KITCHEN + (COURT_HALF_L - KITCHEN) / 2), 0.03);
  // Court logo in the run-off behind each baseline.
  const logo = canvasTexture(512, 96, (c) => {
    c.font = 'bold 76px "Jersey 15", "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillText('DINK OR DIE', 256, 52);
  }, false);
  for (const s of [-1, 1]) {
    const m = flat(22, 4.1, new THREE.MeshBasicMaterial({ map: logo, transparent: true }), 0, s * 30.5, 0.02);
    void m;
  }

  // ---- Net ----
  const netTex = canvasTexture(256, 32, (c) => {
    c.clearRect(0, 0, 256, 32);
    c.fillStyle = 'rgba(8,6,20,0.45)'; c.fillRect(0, 0, 256, 32);
    c.strokeStyle = 'rgba(10,10,24,0.95)'; c.lineWidth = 1;
    for (let x = 0; x <= 256; x += 4) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, 32); c.stroke(); }
    for (let y = 0; y <= 32; y += 4) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(256, y + 0.5); c.stroke(); }
  });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(NET_HALF_W * 2, NET_H_CENTER), new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide }));
  net.position.set(0, NET_H_CENTER / 2, 0);
  scene.add(net);
  box(NET_HALF_W * 2, 0.2, 0.1, white, 0, NET_H_CENTER + 0.04, 0);
  box(0.16, NET_H_CENTER, 0.1, white, 0, NET_H_CENTER / 2, 0); // centre strap
  for (const s of [-1, 1]) { box(0.3, NET_H_POST + 0.1, 0.3, lambert(0x1b1030), s * NET_HALF_W, NET_H_POST / 2, 0); box(0.42, 0.18, 0.42, lambert(0xffd21e), s * NET_HALF_W, NET_H_POST + 0.1, 0); }

  // ---- Sponsor boards around the run-off (all fictional brands) ----
  const SPONSORS: [string, string, string][] = [
    ['DINK OR DIE', '#3a1466', '#ffd21e'], ['RULE THE KITCHEN', '#ffd21e', '#2a1a02'], ['TINY MANA', '#12061f', '#9be7ff'],
    ['KITCHEN KING', '#ff3d9a', '#ffffff'], ['SIDE-OUT SODA', '#1f8a52', '#ffffff'], ['THIRD SHOT TEA', '#2463d1', '#ffffff'],
  ];
  const boardTex = SPONSORS.map(([text, bg, fg]) => canvasTexture(256, 48, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 256, 48);
    c.fillStyle = fg; c.font = '34px "Jersey 15", "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 128, 26, 240);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 253, 45);
  }));
  const BOARD_W = 10, BOARD_H = 2.6;
  let bIdx = 0;
  const board = (x: number, z: number, rotY: number): void => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W - 0.15, BOARD_H), new THREE.MeshBasicMaterial({ map: boardTex[bIdx++ % boardTex.length] }));
    m.position.set(x, BOARD_H / 2, z); m.rotation.y = rotY;
    scene.add(m);
  };
  for (let i = 0; i < 4; i++) board(-15 + i * BOARD_W, -APRON_L / 2, 0); // far end
  for (let i = 0; i < 7; i++) { const z = -APRON_L / 2 + BOARD_W / 2 + i * BOARD_W; board(-APRON_W / 2, z, Math.PI / 2); board(APRON_W / 2, z, -Math.PI / 2); }
  const backing = lambert(0x1b1030);
  box(APRON_W + 0.6, BOARD_H + 0.3, 0.5, backing, 0, BOARD_H / 2, -APRON_L / 2 - 0.3);
  for (const s of [-1, 1]) box(0.5, BOARD_H + 0.3, APRON_L, backing, s * (APRON_W / 2 + 0.3), BOARD_H / 2, 0);

  // ---- Stands with a crowd, on the far end and both sides ----
  const stepMat = lambert(0x35205f), riserMat = lambert(0x24133f);
  const crowdColors = [0xff3d9a, 0xffd21e, 0x9be7ff, 0xffffff, 0xff8a1e, 0x8af28a, 0xc8a2ff, 0xf2f2f2].map((c) => new THREE.Color(c));
  const skin = [0xf1c9a5, 0xd99a5b, 0xa86a3d, 0x6b4226].map((c) => new THREE.Color(c));
  const seats: { p: THREE.Vector3; }[] = [];
  const rand = rng(77);
  const ROWS = 9, RISE = 2.1, RUN = 3;
  const tier = (cx: number, cz: number, len: number, rotY: number): void => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; scene.add(g);
    g.updateMatrixWorld(true);
    for (let r = 0; r < ROWS; r++) {
      box(len, RISE * (r + 1), RUN, r % 2 ? stepMat : riserMat, 0, RISE * (r + 1) / 2, -r * RUN - RUN / 2, g);
      for (let x = -len / 2 + 1; x < len / 2 - 0.5; x += 1.55) {
        if (rand() < 0.12) continue;
        seats.push({ p: g.localToWorld(new THREE.Vector3(x + (rand() - 0.5) * 0.3, RISE * (r + 1), -r * RUN - RUN / 2)) });
      }
    }
    box(len, 1.2, 0.4, lambert(0xffd21e), 0, RISE * ROWS + 0.6, -ROWS * RUN, g); // top rail
  };
  scene.updateMatrixWorld(true);
  tier(0, -APRON_L / 2 - 2, 78, 0);
  tier(-APRON_W / 2 - 2, -2, 72, Math.PI / 2);
  tier(APRON_W / 2 + 2, -2, 72, -Math.PI / 2);
  // Four interleaved groups so the crowd can bob out of step.
  const WAVES = 4;
  const bodyGeo = new THREE.BoxGeometry(1.05, 1.5, 0.9), headGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
  const waves: THREE.Group[] = [];
  const dummy = new THREE.Object3D();
  for (let w = 0; w < WAVES; w++) {
    const mine = seats.filter((_, i) => i % WAVES === w);
    const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshLambertMaterial(), mine.length);
    const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial(), mine.length);
    mine.forEach((s, i) => {
      dummy.position.copy(s.p).setY(s.p.y + 0.75); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      bodies.setColorAt(i, crowdColors[Math.floor(rand() * crowdColors.length)]);
      dummy.position.setY(s.p.y + 1.9); dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
      heads.setColorAt(i, skin[Math.floor(rand() * skin.length)]);
    });
    const g = new THREE.Group(); g.add(bodies, heads); scene.add(g); waves.push(g);
  }

  // ---- Scoreboard-style banner above the far stand ----
  const banner = canvasTexture(512, 128, (c) => {
    c.fillStyle = '#0d0618'; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#ffd21e'; c.lineWidth = 6; c.strokeRect(3, 3, 506, 122);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '70px "Jersey 15", "Arial Black", sans-serif'; c.fillStyle = '#ff8a1e'; c.fillText('RULE THE KITCHEN', 256, 50, 480);
    c.font = '34px "Jersey 15", "Arial Black", sans-serif'; c.fillStyle = '#9be7ff'; c.fillText('WORLD TOUR · CENTRE COURT', 256, 100, 480);
  });
  const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 11.5), new THREE.MeshBasicMaterial({ map: banner }));
  bannerMesh.position.set(0, RISE * ROWS + 10, -APRON_L / 2 - 2 - ROWS * RUN - 1);
  scene.add(bannerMesh);
  for (const s of [-1, 1]) box(1, RISE * ROWS + 16, 1, lambert(0x1b1030), s * 20, (RISE * ROWS + 16) / 2, bannerMesh.position.z - 0.6);

  // ---- Floodlights ----
  const glowTex = canvasTexture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.3, 'rgba(255,240,190,0.45)'); g.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  }, false);
  for (const [x, z] of [[-48, -66], [48, -66], [-52, 20], [52, 20]]) {
    box(1.2, 62, 1.2, lambert(0x4a4a66), x, 31, z);
    const head = box(11, 6, 1, lambert(0x2a2a3c), x, 64, z); head.lookAt(0, 0, 0);
    for (let i = 0; i < 8; i++) {
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), basic(0xfff8d8));
      lamp.position.set(-3.9 + (i % 4) * 2.6, i < 4 ? 1.4 : -1.4, 0.56); head.add(lamp);
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(46, 46, 1); glow.position.set(x, 64, z); scene.add(glow);
  }

  // ---- Palms ----
  const trunkMat = lambert(0x5b3a22), frondMat = new THREE.MeshLambertMaterial({ color: 0x1f6b3a, side: THREE.DoubleSide });
  const palm = (x: number, z: number, h: number, lean: number): void => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = lean; scene.add(g);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, h, 6), trunkMat); trunk.position.y = h / 2; g.add(trunk);
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(1.6, 15, 4), frondMat);
      const pivot = new THREE.Group(); pivot.position.y = h; pivot.rotation.y = (i / 9) * Math.PI * 2; pivot.rotation.z = 1.15 + (i % 3) * 0.18;
      f.position.y = 7.5; f.scale.z = 0.25; pivot.add(f); g.add(pivot);
    }
  };
  palm(-62, -82, 58, 0.06); palm(-72, -40, 50, -0.05); palm(64, -84, 62, -0.07); palm(74, -36, 48, 0.05); palm(-78, 14, 54, 0.04); palm(80, 18, 56, -0.04);

  // ---- City skyline on the horizon ----
  const sky = canvasTexture(512, 128, (c) => {
    const r = rng(5);
    c.clearRect(0, 0, 512, 128);
    for (let x = 0; x < 512;) {
      const w = 14 + Math.floor(r() * 26), h = 24 + Math.floor(r() * 96);
      c.fillStyle = r() < 0.5 ? '#2a1257' : '#34186a'; c.fillRect(x, 128 - h, w, h);
      for (let wy = 128 - h + 4; wy < 124; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        if (r() < 0.38) { c.fillStyle = r() < 0.7 ? '#ffd98a' : '#9be7ff'; c.fillRect(wx, wy, 2, 3); }
      }
      x += w + 1;
    }
  });
  const skyline = new THREE.Mesh(new THREE.PlaneGeometry(620, 110), new THREE.MeshBasicMaterial({ map: sky, transparent: true, fog: false }));
  skyline.position.set(0, 50, -230);
  scene.add(skyline);

  return {
    update(time, excited) {
      const amp = excited ? 0.55 : 0.07, speed = excited ? 15 : 2.5;
      waves.forEach((g, i) => { g.position.y = Math.max(0, Math.sin(time * speed + i * 1.7)) * amp; });
    },
  };
}

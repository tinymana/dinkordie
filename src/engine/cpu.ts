// CPU opponents. A CPU produces the same Input record a human does and only
// looks at what a human could see: positions and the ball in flight.
// It gets harder through reaction, anticipation and shot choice, never speed.
import { BallEvent, cloneBall, stepBall } from './ball';
import { DT, inCourt } from './court';
import { Attrs, Input, MatchState, ShotKind, TUNE, attrFactor, sideOf } from './match';
import { RngState, rngGauss, rngNext } from './rng';

export interface Brain {
  style: string;
  reaction: number; // seconds before it reads the opponent's shot
  predErr: number; // feet of error in judging where the ball goes
  wDrive: number; wSoft: number; wLob: number;
  netRush: number; // 0..1, how readily it comes to the kitchen line
  aggression: number; // 0..1, how readily it volleys and attacks high balls
}

export const STYLES: Record<string, { brain: Omit<Brain, 'reaction' | 'predErr'>; attrs: Attrs; blurb: string }> = {
  banger: {
    blurb: 'Hits everything hard. Struggles when you slow it down.',
    brain: { style: 'banger', wDrive: 0.8, wSoft: 0.12, wLob: 0.08, netRush: 0.4, aggression: 0.75 },
    attrs: { power: 8, speed: 5, accuracy: 5, control: 3, reflexes: 5, stamina: 5, defense: 4 },
  },
  dinker: {
    blurb: 'Lives at the kitchen line. Patient, precise, short on power.',
    brain: { style: 'dinker', wDrive: 0.2, wSoft: 0.7, wLob: 0.1, netRush: 0.95, aggression: 0.4 },
    attrs: { power: 3, speed: 5, accuracy: 7, control: 8, reflexes: 6, stamina: 5, defense: 5 },
  },
  wall: {
    blurb: 'Gets everything back. Rarely finishes the point.',
    brain: { style: 'wall', wDrive: 0.45, wSoft: 0.35, wLob: 0.2, netRush: 0.3, aggression: 0.2 },
    attrs: { power: 4, speed: 7, accuracy: 5, control: 5, reflexes: 6, stamina: 8, defense: 8 },
  },
};

export const SKILLS: Record<string, { reaction: number; predErr: number; label: string }> = {
  rookie: { reaction: 0.33, predErr: 2.0, label: 'Rookie' },
  club: { reaction: 0.26, predErr: 1.4, label: 'Club' },
  pro: { reaction: 0.17, predErr: 0.8, label: 'Pro' },
};

export function makeBrain(style: string, skill: string): Brain {
  return { ...STYLES[style].brain, ...SKILLS[skill] };
}

interface Plan { x: number; y: number; z: number; step: number; letGo: boolean; volley: boolean }
export type Controller = (s: MatchState, me: number) => Input;

export function makeCpu(brain: Brain, seed: number): Controller {
  const rng: RngState = { s: seed >>> 0 };
  let seenHits = -1, hitStep = 0, plan: Plan | null = null;
  let press: { kind: ShotKind; mod: boolean; mx: number; my: number; until: number } | null = null;
  let serveAt = 0, serveHeld = 0, rush = false;
  const ev: BallEvent[] = [];

  // Follow the ball's flight and pick a point this player can get to:
  // a comfortable ball after the bounce if possible, otherwise a volley,
  // otherwise whichever point it has the best chance of reaching.
  function makePlan(s: MatchState, me: number): Plan {
    const sg = sideOf(me), p = s.players[me];
    const b = cloneBall(s.ball);
    const speed = TUNE.moveSpeed * attrFactor(s.defs[me].attrs.speed) * 0.92;
    const canVolley = s.hits >= 3;
    const preferVolley = canVolley && (Math.abs(p.y) < 12 || rngNext(rng) < brain.aggression);
    const slack = (n: number): number => {
      const dx = b.x - p.x, dy = b.y - p.y;
      return speed * n * DT + 2.4 - Math.sqrt(dx * dx + dy * dy);
    };
    const here = (n: number, volley: boolean): Plan => ({ x: b.x, y: b.y, z: b.z, step: s.step + n, letGo: false, volley });
    let bounced = -1, volley: Plan | null = null, early: Plan | null = null;
    let best: Plan = { x: b.x, y: b.y, z: b.z, step: s.step, letGo: true, volley: false }, bestSlack = -1e9;
    const hitDelay = Math.round((0.28 + rngNext(rng) * 0.1) / DT);
    for (let n = 1; n <= 480; n++) {
      ev.length = 0;
      stepBall(b, DT, ev);
      for (const e of ev) {
        if (e.type === 'net') continue;
        if (bounced >= 0) return early ?? volley ?? best; // second bounce
        if ((e.y < 0 ? 0 : 1) !== me || !inCourt(e.x, e.y)) return { ...best, letGo: true };
        bounced = n;
      }
      if (b.z >= 7) continue;
      const sl = slack(n);
      if (bounced < 0) {
        if (!canVolley || b.y * sg <= 8.3 || b.z < 1.5) continue;
        if (sl > bestSlack) { bestSlack = sl; best = here(n, true); }
        if (!volley && sl >= 0) { volley = here(n, true); if (preferVolley) return volley; }
      } else if (n - bounced >= 6) {
        if (sl > bestSlack) { bestSlack = sl; best = here(n, false); }
        if (sl >= 0) {
          if (n - bounced >= hitDelay) return here(n, false);
          if (!early) early = here(n, false);
        }
      }
    }
    return early ?? volley ?? best;
  }

  function chooseShot(s: MatchState, me: number, z: number): { kind: ShotKind; mod: boolean; mx: number; my: number } {
    const p = s.players[me], o = s.players[1 - me];
    const iNear = Math.abs(p.y) < 10, oppNear = Math.abs(o.y) < 10;
    let wD = brain.wDrive, wS = brain.wSoft, wL = brain.wLob;
    if (z > TUNE.smashHeight) { wD = 1; wS = 0; wL = 0; }
    else if (iNear && oppNear) { if (z > 3.3) wD *= 2.5; else { wS *= 2; wD *= 0.5; } wL *= 0.6; }
    else if (oppNear) { wS *= 1.6; wL *= 1.8; }
    else { wD *= 1.4; wL *= 0.4; }
    const r = rngNext(rng) * (wD + wS + wL);
    const kind: ShotKind = r < wD ? 'drive' : r < wD + wS ? 'soft' : 'lob';
    const away = o.x > 0.5 ? -1 : o.x < -0.5 ? 1 : rngNext(rng) < 0.5 ? -1 : 1;
    const mx = rngNext(rng) < 0.55 ? away : rngNext(rng) < 0.6 ? 0 : -away;
    const my = rngNext(rng) < 0.3 ? -sideOf(me) : 0;
    return { kind, mod: rngNext(rng) < 0.35, mx, my };
  }

  const ctl: Controller & { dbg?: () => unknown } = (s, me) => {
    const inp: Input = { mx: 0, my: 0, drive: false, soft: false, lob: false, mod: false };
    const sg = sideOf(me), p = s.players[me];

    if (s.phase === 'serve') {
      plan = null; press = null; seenHits = 0;
      if (s.server === me) {
        if (serveAt === 0) serveAt = 0.9 + rngNext(rng) * 0.6;
        if (s.serveClock >= serveAt && serveHeld < 3) { inp.drive = true; serveHeld++; inp.mx = rngNext(rng) < 0.5 ? 1 : -1; }
      }
      return inp;
    }
    serveAt = 0; serveHeld = 0;
    if (s.phase !== 'live') return inp;

    if (s.hits !== seenHits) {
      seenHits = s.hits; hitStep = s.step; plan = null; press = null;
      if (s.lastHitter === me) rush = rngNext(rng) < brain.netRush;
    }
    const incoming = s.lastHitter !== me;
    if (incoming && !plan && (s.step - hitStep) * DT >= brain.reaction) {
      plan = makePlan(s, me);
      plan.x += rngGauss(rng) * brain.predErr;
      plan.y += rngGauss(rng) * brain.predErr * 0.5;
    }

    let tx: number, ty: number;
    if (incoming && plan && !plan.letGo) {
      tx = plan.x; ty = plan.y + sg * 0.8;
      if (plan.volley && ty * sg < 8.6) ty = sg * 8.6; // stay clear of the kitchen on a volley
      // A ball that will bounce in the kitchen: wait at the line until it lands.
      const dueIn = plan.step - s.step;
      if (!press && dueIn <= 14 && dueIn >= -30 && s.ball.y * sg > 0) {
        const wouldVolley = s.bounces === 0;
        if (!(wouldVolley && Math.abs(p.y) <= 7.2)) {
          const c = chooseShot(s, me, plan.z);
          press = { ...c, until: s.step + 45 };
        }
      }
    } else {
      // Recover: kitchen line if it likes the net (and the ball has bounced twice), else baseline.
      const canComeIn = s.hits >= 2 || s.server !== me;
      const homeY = rush && canComeIn ? 8.8 : 19.5;
      tx = Math.max(-5, Math.min(5, s.ball.x * 0.35));
      ty = sg * homeY;
    }

    const dx = tx - p.x, dy = ty - p.y;
    if (press && s.step <= press.until) {
      inp[press.kind] = true; inp.mod = press.mod;
      if (dx * dx + dy * dy > 9) { inp.mx = dx > 0.4 ? 1 : dx < -0.4 ? -1 : 0; inp.my = dy > 0.4 ? 1 : dy < -0.4 ? -1 : 0; }
      else { inp.mx = press.mx; inp.my = press.my; }
    } else {
      press = null;
      inp.mx = dx > 0.4 ? 1 : dx < -0.4 ? -1 : 0;
      inp.my = dy > 0.4 ? 1 : dy < -0.4 ? -1 : 0;
    }
    return inp;
  };
  ctl.dbg = () => ({ plan, press });
  return ctl;
}

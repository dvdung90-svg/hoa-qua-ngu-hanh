/* Lõi Auto Battle. Hàm thuần: cùng dữ liệu vào + cùng seed => cùng kết quả.
   Không đụng tới giao diện, nên chạy được cả trên server Node.js (GDD 13.5). */
(function (root) {
'use strict';
const D = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./data.js') : root.D;
const MAX_ACT = 150, TIME = 120;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const elMul = (a, b) => D.BEATS[a] === b ? 1.25 : D.BEATS[b] === a ? .9 : 1;
const damage = (atk, m, em, rnd, def) => atk * m * em * rnd / (1 + def / 1000);  // GDD 14.2

// h: {id,lv,star,evo,gear:{atk,def,spd,hp}} -> chỉ số cuối trước khi vào đội
function heroStats(h) {
  const b = D.HERO[h.id], g = h.gear || {}, up = Math.pow(1.15, h.evo) * Math.pow(1.12, h.star - D.RAR[b.rar].star), l = h.lv - 1;
  return { hp: Math.round(b.hp * (1 + .06 * l) * up * (1 + (g.hp || 0))), atk: Math.round(b.atk * (1 + .06 * l) * up * (1 + (g.atk || 0))),
    def: Math.round(b.def * (1 + .02 * l) * Math.sqrt(up) * (1 + (g.def || 0))), spd: Math.round((b.spd + h.evo * 4) * (1 + (g.spd || 0))) };
}
const power = s => Math.round(s.hp * .25 + s.atk * 1.8 + s.def * .8 + s.spd);

// Cộng hưởng + tương sinh theo vị trí. team: [{id,pos}]
function synergy(team) {
  const cnt = {}, links = [];
  team.forEach(t => { const e = D.HERO[t.id].el; cnt[e] = (cnt[e] || 0) + 1; });
  for (const a of team) for (const b of team) {
    const near = Math.abs(a.pos % 3 - b.pos % 3) + Math.abs((a.pos / 3 | 0) - (b.pos / 3 | 0)) === 1;
    if (near && D.FEEDS[D.HERO[a.id].el] === D.HERO[b.id].el) links.push({ from: a.pos, to: b.pos, el: D.HERO[b.id].el });
  }
  return { cnt, links, five: Object.keys(cnt).length === 5 };
}

function build(team) {
  const syn = synergy(team), auras = team.map(t => D.HERO[t.id].pas).filter(p => p.t === 'aura');
  return team.map((t, i) => {
    const b = D.HERO[t.id], s = heroStats(t), m = { hp: 1, atk: 1, def: 1, spd: 1 }, r = D.RESO[syn.cnt[b.el]];
    D.ROLE[b.role].main.forEach(k => m[k] += r);
    if (syn.five) { m.hp += .1; m.atk += .05; }
    auras.forEach(p => m[p.s] += p.v);
    const u = { uid: 'a' + i, side: 0, id: t.id, n: b.n, el: b.el, role: b.role, pos: t.pos, tac: t.tac || 'near', skill: b.skill, evo: t.evo, enMul: 1, healMul: 1, five: syn.cnt[b.el] >= 5 ? b.el : '' };
    if (syn.links.some(l => l.to === t.pos)) { const L = D.LINK[b.el]; if (L.k === 'en') u.enMul += L.v; else if (L.k === 'heal') u.healMul += L.v; else m[L.k] += L.v; }
    const boost = 1 + .15 * Math.max(0, t.star - 3);   // từ 4 sao, nội tại mạnh thêm 15% mỗi sao
    u.pas = { ...b.pas, v: b.pas.v * boost };
    for (const k in m) u[k] = Math.round(s[k] * m[k]);
    return u;
  });
}

function simulate({ team, stage, seed }) {
  const R = rng(seed), stg = D.stage(stage), ev = [], log = o => ev.push(o);
  const U = build(team).concat(stg.foes.map((f, i) => ({ ...f, uid: 'b' + i, side: 1, tac: f.role === 'Assassin' ? 'back' : f.role === 'Mage' ? 'rand' : 'near', enMul: 1, healMul: 1 })));
  let clock = 0, acts = 0, spawned = 0;
  const init = u => Object.assign(u, { max: u.hp, en: 0, sh: 0, bf: [], st: {}, immune: 0, grow: 0, phase: 1, dealt: 0, healed: 0, taken: 0, next: clock + 1000 / u.spd * (.9 + R() * .2) });
  U.forEach(init);
  const alive = s => U.filter(u => u.side === s && u.hp > 0);
  const stat = (u, k) => Math.max(1, u[k] * (1 + u.bf.reduce((a, b) => a + (b.s === k ? b.v : 0), 0) + (k === 'atk' ? u.grow : 0)) * (k === 'spd' && u.st.slow ? .7 : 1));
  const snap = u => ({ u: u.uid, hp: Math.max(0, Math.round(u.hp)), sh: Math.round(u.sh), en: Math.round(u.en) });
  const col = u => u.pos % 3, lane = u => u.pos / 3 | 0;
  const gainEn = (u, v) => { if (u.hp > 0) u.en = Math.min(100, u.en + v * u.enMul); };
  const giveSh = (t, v) => { t.sh = Math.min(t.max * .6, t.sh + v); };

  function pick(u) {
    const f = alive(1 - u.side); if (!f.length) return null;
    if (u.st.taunt && u.taunter && u.taunter.hp > 0) return u.taunter;
    const near = () => { const c = Math.min(...f.map(col)); return f.filter(x => col(x) === c).sort((a, b) => Math.abs(lane(a) - lane(u)) - Math.abs(lane(b) - lane(u)))[0]; };
    if (u.tac === 'low') return f.slice().sort((a, b) => a.hp - b.hp)[0];
    if (u.tac === 'dmg') return f.slice().sort((a, b) => stat(b, 'atk') - stat(a, 'atk'))[0];
    if (u.tac === 'back') return f.slice().sort((a, b) => col(b) - col(a) || a.hp - b.hp)[0];
    if (u.tac === 'rand') return f[R() * f.length | 0];
    return near();
  }
  function foes(u, tgt, one) {
    const f = alive(1 - u.side); if (!f.length) return [];
    if (tgt === 'all') return f;
    if (tgt === 'front') { const c = Math.min(...f.map(col)); return f.filter(x => col(x) === c); }
    if (tgt === 'back') { const c = Math.max(...f.map(col)); return f.filter(x => col(x) === c); }
    if (tgt === 'lane') return f.filter(x => lane(x) === lane(one));
    if (tgt === 'low') return [f.slice().sort((a, b) => a.hp - b.hp)[0]];
    return one && one.hp > 0 ? [one] : [pick(u)];
  }
  const mates = (u, tgt) => tgt === 'self' ? [u] : tgt === 'low' ? [alive(u.side).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]] : alive(u.side);

  function lose(t, d, src) {            // trừ khiên trước, máu sau
    const ab = Math.min(t.sh, d); t.sh -= ab; t.hp -= d - ab; t.taken += d;
    if (src) src.dealt += Math.min(d, d + Math.min(0, t.hp));
    if (t.hp <= 0) { t.hp = 0; t.sh = 0; t.st = {}; t.bf = []; log({ k: 'die', ...snap(t) }); return; }
    if (t.pas && t.pas.t === 'rage' && !t.raged && t.hp < t.max * t.pas.thr) { t.raged = 1; t.bf.push({ s: 'dmg', v: t.pas.v, n: 2 }); log({ k: 'pas', n: t.pas.n, ...snap(t) }); }
  }
  function addSt(u, t, s, n) {
    if (t.hp <= 0) return;
    const cc = s === 'freeze' || s === 'stun' || s === 'root';
    if (cc && (t.immune > 0 || t.st[s])) return;
    if (cc && t.boss && R() < .6) { s = 'slow'; n = 1; }
    if (s === 'taunt') { if (t.boss) return; t.taunter = u; }
    t.st[s] = Math.max(t.st[s] || 0, n);
    if (s === 'burn') t.burnV = Math.max(t.st.burn ? t.burnV || 0 : 0, stat(u, 'atk') * .25), t.burnBy = u;
    log({ k: 'st', s, ...snap(t) });
  }
  function hit(u, t, m, skill) {
    if (!t || t.hp <= 0 || u.hp <= 0) return;
    if (t.pas && t.pas.t === 'dodge' && R() < t.pas.v) { log({ k: 'miss', ...snap(t) }); return; }
    const p = u.pas || {}, em = elMul(u.el, t.el);
    let pierce = (p.t === 'pierce' ? p.v : 0) + (u.five === 'K' ? .15 : 0), crit = p.t === 'crit' && R() < p.v;
    let d = damage(stat(u, 'atk'), m, em, .95 + R() * .1, stat(t, 'def') * (1 - Math.min(.8, pierce)));
    d *= 1 + u.bf.reduce((a, b) => a + (b.s === 'dmg' ? b.v : 0), 0);
    if (crit) d *= 1.6;
    if (p.t === 'execute' && t.hp < t.max * .4) d *= 1 + p.v;
    d = Math.max(1, Math.round(d));
    gainEn(t, 5);
    const i = ev.length; log(null);
    lose(t, d, u);
    ev[i] = { k: 'hit', by: u.uid, d, em, crit, skill, el: u.el, ...snap(t) };
    if (p.t === 'leech') doHeal(u, u, d * p.v);
    const rf = (t.pas && t.pas.t === 'reflect' ? t.pas.v : 0) + (t.st.reflect ? .25 : 0);
    if (rf && u.hp > 0 && t.hp > 0) { const q = Math.max(1, Math.round(d * rf)), j = ev.length; log(null); lose(u, q, t); ev[j] = { k: 'hit', by: t.uid, d: q, em: 1, refl: 1, el: t.el, ...snap(u) }; }
    phase(t);
  }
  function doHeal(u, t, v) {
    if (t.hp <= 0) return;
    v = Math.min(t.max - t.hp, Math.round(v * u.healMul)); if (v < 1) return;
    t.hp += v; u.healed += v; log({ k: 'heal', d: Math.round(v), ...snap(t) });
  }
  function phase(b) {                   // Boss 3 giai đoạn: 70% và 30%
    if (!b.boss || b.hp <= 0) return;
    if (b.phase === 1 && b.hp < b.max * .7) {
      b.phase = 2; log({ k: 'phase', p: 2, n: b.p2.n, ...snap(b) }); effects(b, b.p2.e, null);
      if (b.p2.summon) {
        const free = [0, 6, 2, 8, 3, 5, 1, 7].find(p => !alive(b.side).some(x => x.pos === p));
        if (free !== undefined) { const el = b.el === 'X' ? 'D' : b.el, m = D.MOB[b.p2.summon], k = b.atk / 270;
          const n = init({ id: 'm_' + b.p2.summon + '_' + el, uid: 'c' + (spawned++), side: b.side, n: D.MOB_NAME[el][b.p2.summon], el, role: b.p2.summon, pos: free, tac: 'near', enMul: 1, healMul: 1, hp: Math.round(m.hp * k), atk: Math.round(m.atk * k * .8), def: m.def, spd: m.spd, skill: m.skill });
          U.push(n); log({ k: 'spawn', unit: { uid: n.uid, id: n.id, n: n.n, el: n.el, role: n.role, pos: n.pos, max: n.max, side: n.side }, ...snap(n) }); }
      }
    } else if (b.phase === 2 && b.hp < b.max * .3) {
      b.phase = 3; b.bf.push({ s: 'atk', v: .3, n: 99 }, { s: 'spd', v: .2, n: 99 }); log({ k: 'phase', p: 3, n: 'Cuồng Nộ', ...snap(b) });
    }
  }
  function effects(u, es, one) {
    for (const x of es) {
      if (u.hp <= 0) return;
      if (x.t === 'dmg') {
        if (x.tgt === 'rand') { for (let i = 0; i < x.n; i++) { const f = alive(1 - u.side); if (f.length) hit(u, f[R() * f.length | 0], x.m, 1); } }
        else for (const t of foes(u, x.tgt, one)) { hit(u, t, x.m, 1); if (x.st && R() < x.p) addSt(u, t, x.st, x.n); }
      } else if (x.t === 'st' && ['front', 'one', 'all'].includes(x.tgt)) foes(u, x.tgt, one).forEach(t => addSt(u, t, x.st, x.n));
      else for (const t of mates(u, x.tgt)) {
        if (!t) continue;
        if (x.t === 'heal') doHeal(u, t, stat(u, 'atk') * x.m);
        else if (x.t === 'shield') { giveSh(t, u.max * x.v); log({ k: 'sh', ...snap(t) }); }
        else if (x.t === 'buff') { t.bf = t.bf.filter(b => b.src !== u.uid + x.s); t.bf.push({ s: x.s, v: x.v, n: x.n + (t === u ? 1 : 0), src: u.uid + x.s }); log({ k: 'buff', s: x.s, ...snap(t) }); }
        else if (x.t === 'energy') { if (t !== u) gainEn(t, x.v); log({ k: 'en', ...snap(t) }); }
        else if (x.t === 'cleanse') { ['burn', 'freeze', 'stun', 'root', 'slow'].forEach(s => delete t.st[s]); log({ k: 'clean', ...snap(t) }); }
        else if (x.t === 'st') addSt(u, t, x.st, x.n);
      }
    }
  }

  U.forEach(u => {
    const p = u.pas; if (p && p.t === 'startEn') u.en = Math.min(100, p.v);
    if (p && p.t === 'startSh') u.sh += u.max * p.v;
    if (u.five === 'D') u.sh += u.max * .15;
  });
  const start = U.map(u => ({ uid: u.uid, id: u.id, n: u.n, el: u.el, role: u.role, pos: u.pos, side: u.side, max: u.max, boss: u.boss, elite: u.elite, evo: u.evo, ...snap(u) }));

  while (acts < MAX_ACT && alive(0).length && alive(1).length) {
    const u = U.filter(x => x.hp > 0).sort((a, b) => a.next - b.next)[0];
    clock = u.next; acts++;
    log({ k: 'turn', t: Math.max(0, Math.ceil(TIME * (1 - acts / MAX_ACT))), ...snap(u) });
    if (u.st.burn) { const d = Math.max(1, Math.round(u.burnV)), i = ev.length; log(null); lose(u, d, u.burnBy); ev[i] = { k: 'hit', by: '', dot: 1, d, em: 1, el: 'H', ...snap(u) }; phase(u); }
    if (u.hp > 0) {
      const rg = (u.pas && u.pas.t === 'regen' ? u.pas.v : 0) + (u.st.regen ? .05 : 0) + (u.five === 'M' ? .04 : 0);
      if (rg) doHeal(u, u, u.max * rg);
      const full = u.en >= 100, cc = u.st.freeze ? 'freeze' : u.st.stun ? 'stun' : u.st.root && !full ? 'root' : '';
      if (cc) { log({ k: 'cc', s: cc, ...snap(u) }); u.immune = 3; }
      else {
        const one = pick(u);
        if (full) {
          u.en = 0; log({ k: 'skill', n: u.skill.n, el: u.el, ...snap(u) }); effects(u, u.skill.e, one);
          if (u.pas && u.pas.t === 'shift' && u.hp > 0) { u.el = 'HTKMD'['HTKMD'.indexOf(u.el) + 1] || 'H'; log({ k: 'shift', el: u.el, ...snap(u) }); }
        } else {
          log({ k: 'atk', to: one.uid, el: u.el, ...snap(u) }); gainEn(u, 15); hit(u, one, 1);
          if (u.pas && u.pas.t === 'slowHit' && R() < u.pas.v || u.five === 'T' && R() < .2) addSt(u, one, 'slow', 2);
          if (u.five === 'H' && R() < .2) addSt(u, one, 'burn', 2);
          log({ k: 'en', ...snap(u) });
        }
        if (u.pas && u.pas.t === 'grow') u.grow = Math.min(u.pas.v * 8, u.grow + u.pas.v);
        if (u.boss && u.hp > 0 && u.en >= 80) log({ k: 'warn', n: u.skill.n, ...snap(u) });
      }
      u.immune = Math.max(0, u.immune - 1);
      for (const s in u.st) if (--u.st[s] <= 0) delete u.st[s];
      u.bf.forEach(b => b.n--); u.bf = u.bf.filter(b => b.n > 0);
      log({ k: 'done', stl: Object.keys(u.st), ...snap(u) });
    }
    u.next = clock + 1000 / stat(u, 'spd');
  }
  const win = !alive(1).length && alive(0).length > 0, dead = U.filter(u => !u.side && u.hp <= 0).length;
  return { win, timeout: !win && alive(0).length > 0, dead, stars: win ? (dead === 0 ? 3 : dead === 1 ? 2 : 1) : 0, acts, start, ev,
    stats: U.filter(u => !u.side).map(u => ({ id: u.id, dealt: Math.round(u.dealt), healed: Math.round(u.healed), taken: Math.round(u.taken), alive: u.hp > 0 })) };
}

const B = { simulate, heroStats, power, synergy, build, elMul, damage, rng };
if (typeof module !== 'undefined' && module.exports) module.exports = B; else root.B = B;
})(this);

/* Phát lại trận đấu từ danh sách sự kiện mà battle.js đã tính. */
(function (root) {
'use strict';
const D = root.D, A = root.A, Snd = root.Snd, F = {};
const $ = (s, r = document) => r.querySelector(s);
let run = 0, paused = false, spd = 1, skip = false, parts = [];
const STN = { burn: 'Cháy', freeze: 'Băng', stun: 'Choáng', root: 'Trói', slow: 'Chậm', regen: 'Hồi', reflect: 'Phản', taunt: 'Khiêu khích' };

function spot(u) {      // tuyến trước đứng gần giữa sân
  const c = u.pos % 3, l = u.pos / 3 | 0, W = root.UI.W, H = root.UI.H;
  let x = [.385, .245, .105][c] + (l - 1) * -.018, y = .52 + l * .165;
  if (u.boss) { x = .26; y = .80; }
  return { x: (u.side ? 1 - x : x) * W, y: y * H };
}
// ---- hạt hiệu ứng theo hệ (GDD 12.2) ----
function burst(x, y, el, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 4; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (el === 'H' ? 1.6 : 1), t: 1, el, r: 3 + Math.random() * 6, a }); } if (parts.length > 240) parts.splice(0, parts.length - 240); }
function draw(cv, id) {
  if (id !== run) return; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  if (!paused) parts = parts.filter(p => (p.t -= .028 * Math.max(1, spd * .7)) > 0);
  for (const p of parts) {
    if (!paused) { p.x += p.vx; p.y += p.vy; p.vy += p.el === 'H' ? -.05 : p.el === 'D' ? .28 : .08; p.a += .12; }
    g.globalAlpha = Math.min(1, p.t * 1.6); g.fillStyle = g.strokeStyle = D.EL[p.el].c; const r = p.r * (.4 + p.t * .6);
    g.beginPath();
    if (p.el === 'T') { g.lineWidth = 2; g.strokeStyle = '#e4f7ff'; g.arc(p.x, p.y, r, 0, 7); g.globalAlpha *= .8; g.fill(); g.stroke(); }
    else if (p.el === 'M') { g.ellipse(p.x, p.y, r * 1.3, r * .55, p.a, 0, 7); g.fill(); }
    else if (p.el === 'K') { g.lineWidth = 3; g.strokeStyle = p.r > 6 ? '#fff6c4' : '#ffc526'; g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); g.stroke(); }
    else if (p.el === 'H') { g.fillStyle = p.t > .6 ? '#ffe25a' : p.t > .35 ? '#ff9a2a' : '#e23b22'; g.arc(p.x, p.y, r, 0, 7); g.fill(); }
    else { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillRect(-r * .7, -r * .7, r * 1.4, r * 1.4); g.restore(); }
  }
  g.globalAlpha = 1; requestAnimationFrame(() => draw(cv, id));
}

F.stop = () => { run++; parts = []; paused = false; };
F.pause = v => { paused = v; };
F.speed = v => { spd = v; };
F.skip = () => { skip = true; paused = false; };
F.active = () => !!$('.arena');

F.play = async function (r, st, opt) {
  F.stop(); const id = run; spd = opt.spd; skip = false; const U = {}, W = root.UI.W, H = root.UI.H, uz = root.UI.big ? Math.min(1.5, H / 420) : Math.min(1.25, H / 400), nm = i => D.HERO[i].n;
  const wait = async ms => { let left = ms / spd; while (left > 0 && !skip && id === run) { const q = Math.min(40, left); await new Promise(f => setTimeout(f, q)); if (!paused) left -= q; } while (paused && id === run) await new Promise(f => setTimeout(f, 60)); };
  const boss = r.start.find(u => u.boss);
  $('#scr').innerHTML = `<div class="arena" style="--u:${uz.toFixed(3)}"><img class="bg" src="${A.scene(D.CH[st.c - 1].el)}" alt=""><div id="us"></div><canvas id="fx" width="${W}" height="${H}"></canvas></div>
  <div class="hud"><button class="btn sm" data-a="pause" aria-label="Tạm dừng">${A.ic.pause}</button><div class="clock" id="ck">2:00</div>
  ${boss ? `<div class="bossbar"><div class="row lite" style="gap:4px;font-weight:800"><span id="bel">${A.el(boss.el)}</span>${boss.n}</div><div class="bar"><i id="bhp" style="width:100%"></i><u style="left:70%"></u><u style="left:30%"></u></div><div class="bar e"><i id="ben" style="width:0"></i></div></div>` : `<div class="sp lite" style="text-align:center;font-size:17px;font-weight:800">Màn ${st.id}: ${st.kind}</div>`}
  <button class="btn sm" data-a="speed" id="sp">${spd}x</button>${opt.canSkip ? '<button class="btn sm" data-a="skip">Bỏ qua</button>' : ''}</div>
  <div class="squad">${r.start.filter(u => !u.side).map(u => `<div class="m" id="q${u.uid}"><img src="${A.svg(u.id, u.evo)}" alt=""><b>${nm(u.id)}</b><div class="bar"><i style="width:100%"></i></div><div class="bar"><i style="width:0"></i></div></div>`).join('')}</div>`;
  const field = $('#us'), cv = $('#fx'), ar = $('.arena');
  function add(u) {
    const p = spot(u), e = document.createElement('div'); e.className = 'u' + (u.side ? ' foe' : '') + (u.boss ? ' boss' : '') + (u.elite ? ' elite' : '');
    e.style.cssText = `left:${p.x}px;top:${p.y}px;z-index:${Math.round(p.y)}`;
    e.innerHTML = `<div class="sts"></div><div class="hp"><i></i><s></s></div><div class="en"><i></i></div><div class="f"><img class="b" style="animation-delay:-${(u.pos * .23).toFixed(2)}s" src="${A.svg(u.id, u.evo)}" alt=""></div>`;
    field.append(e); U[u.uid] = { ...u, e, p, card: $('#q' + u.uid), h: (u.boss ? 120 : 50) * uz }; upd(u);
  }
  function upd(s) {
    const u = U[s.u || s.uid]; if (!u) return; const w = s.hp / u.max * 100, e = u.e;
    $('.hp i', e).style.width = w + '%'; $('.hp s', e).style.width = Math.min(100, s.sh / u.max * 100) + '%'; $('.en i', e).style.width = s.en + '%';
    if (u.card) { const b = u.card.querySelectorAll('i'); b[0].style.width = w + '%'; b[1].style.width = s.en + '%'; u.card.classList.toggle('x', s.hp <= 0); }
    if (u.boss) { $('#bhp').style.width = w + '%'; $('#ben').style.width = s.en + '%'; }
  }
  const num = (u, t, c = '') => { if (skip) return; const n = document.createElement('div'); n.className = 'num ' + c; n.textContent = t; n.style.left = u.p.x + (Math.random() * 30 - 15) + 'px'; n.style.top = u.p.y - u.h - 30 + 'px'; ar.append(n); setTimeout(() => n.remove(), 850); };
  const call = (t, el) => { if (skip) return; ar.querySelectorAll('.call').forEach(x => x.remove()); const n = document.createElement('div'); n.className = 'call'; n.textContent = t; n.style.background = D.EL[el].d; ar.append(n); setTimeout(() => n.remove(), 1000); };
  const shake = () => { ar.classList.remove('shake'); void ar.offsetWidth; ar.classList.add('shake'); };
  const tags = (u, l) => { u.stl = l; $('.sts', u.e).innerHTML = l.slice(0, 2).map(s => `<span>${STN[s]}</span>`).join(''); u.e.classList.toggle('ice', l.includes('freeze')); };
  r.start.forEach(add); requestAnimationFrame(() => draw(cv, id));
  if (boss) { call(boss.n, boss.el); Snd.sfx('warn'); } await wait(900);

  for (let vi = 0; vi < r.ev.length; vi++) { const v = r.ev[vi];
    if (id !== run) return; const u = v.u && U[v.u]; if (skip) { if (v.k === 'spawn') add({ ...v.unit, uid: v.unit.uid, hp: v.hp, sh: v.sh, en: v.en }); else if (u) { upd(v); if (v.k === 'die') u.e.classList.add('dead'); } continue; }
    if (u) upd(v);
    switch (v.k) {
      case 'turn': $('#ck').textContent = (v.t / 60 | 0) + ':' + String(v.t % 60).padStart(2, '0'); break;
      case 'atk': { const t = U[v.to]; u.e.style.zIndex = 450; u.e.style.transform = `translate(${(t.p.x - u.p.x) * .55}px,${(t.p.y - u.p.y) * .55}px)`; u.away = 1; await wait(170); break; }
      case 'skill': u.e.classList.add('cast'); call(v.n, v.el); Snd.sfx(v.el); burst(u.p.x, u.p.y - u.h, v.el, 22); u.e.style.transform = `translate(${u.side ? -26 : 26}px,-14px) scale(1.12)`; u.away = 1; await wait(520); break;
      case 'hit': {
        burst(u.p.x, u.p.y - u.h, v.el, v.skill ? 16 : 7); u.e.classList.add('hurt'); setTimeout(() => u.e.classList.remove('hurt'), 110);
        num(u, (v.crit ? 'Chí mạng ' : '') + v.d, v.crit ? 'crit' : v.em > 1 ? 'adv' : ''); if (v.em > 1 && v.skill) num({ ...u, p: { x: u.p.x, y: u.p.y - 26 } }, 'Khắc hệ!', 'tx adv');
        Snd.sfx(v.crit ? 'crit' : 'hit'); if (v.crit || v.skill && u.boss) shake(); await wait(v.skill ? 110 : v.dot || v.refl ? 90 : 130); break; }
      case 'miss': num(u, 'Né!', 'tx'); await wait(110); break;
      case 'heal': num(u, '+' + v.d, 'up'); burst(u.p.x, u.p.y - u.h, 'M', 6); Snd.sfx('heal'); await wait(70); break;
      case 'sh': num(u, 'Khiên', 'tx'); Snd.sfx('shield'); await wait(60); break;
      case 'buff': num(u, { atk: 'ATK', def: 'DEF', spd: 'SPD' }[v.s] + ' tăng', 'tx up'); await wait(60); break;
      case 'clean': num(u, 'Giải trừ', 'tx up'); await wait(50); break;
      case 'st': tags(u, [...new Set([...(u.stl || []), v.s])]); num(u, STN[v.s], 'tx'); await wait(60); break;
      case 'cc': num(u, 'Mất lượt', 'tx'); await wait(260); break;
      case 'pas': call(v.n, u.el); await wait(420); break;
      case 'die': u.e.classList.add('dead'); tags(u, []); burst(u.p.x, u.p.y - u.h, u.el, 20); Snd.sfx('die'); await wait(220); break;
      case 'phase': call(`Giai đoạn ${v.p}: ${v.n}`, u.el); Snd.sfx('warn'); shake(); burst(u.p.x, u.p.y - u.h, u.el, 40); await wait(1000); break;
      case 'warn': num(u, 'Sắp tung ' + v.n + '!', 'adv'); Snd.sfx('warn'); await wait(420); break;
      case 'spawn': add({ ...v.unit, hp: v.hp, sh: v.sh, en: v.en }); burst(U[v.u].p.x, U[v.u].p.y - 50, v.unit.el, 18); await wait(300); break;
      case 'shift': u.el = v.el; if (u.boss) $('#bel').innerHTML = A.el(v.el); num(u, 'Đổi sang hệ ' + D.EL[v.el].n, 'tx'); burst(u.p.x, u.p.y - u.h, v.el, 24); await wait(400); break;
      case 'done': tags(u, v.stl); break;
    }
    const nx = r.ev[vi + 1];
    if (!nx || nx.k === 'turn') for (const k in U) if (U[k].away) { const q = U[k]; q.away = 0; q.e.style.transform = ''; q.e.style.zIndex = Math.round(q.p.y); q.e.classList.remove('cast'); await wait(190); }
  }
  if (id !== run) return; if (!skip) await wait(700); if (id === run) opt.end();
};
root.Fight = F;
})(this);

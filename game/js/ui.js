/* Các màn hình và điều khiển. */
(function (root) {
'use strict';
const D = root.D, B = root.B, L = root.L, A = root.A, Snd = root.Snd, Fight = root.Fight, ic = A.ic;
const $ = (s, r = document) => r.querySelector(s), UI = root.UI = { W: 800, H: 400, big: false };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + 'tr' : Math.round(n).toLocaleString('vi-VN');
const RES = { gold: 'Vàng', exp: 'EXP', gem: 'Ngọc', evo: 'Đá tiến hóa', eq: 'Đá trang bị', coin: 'Huy hiệu Boss', sta: 'Năng lượng' };
let S, cur = 'home', arg = null, hist = [], ch = 1, selStage = null, selHero = null, flt = { el: '', role: '', rar: '', sort: 'pow' }, misTab = 'day', shopTab = 'gold', last = null, cid = null;

// ---------- Khung hình: luôn ngang; điện thoại cầm dọc thì tự xoay ----------
// Hai cỡ thiết kế: gọn (điện thoại) và rộng (máy tính, máy tính bảng). Khung luôn lấp đầy cửa sổ.
function size() {
  let w = innerWidth, h = innerHeight; const rot = h > w && matchMedia('(pointer:coarse)').matches, st = $('#stage'), old = UI.W + 'x' + UI.H; if (rot) [w, h] = [h, w];
  if (cur !== 'battle') {      // đang đánh thì giữ nguyên sân, chỉ co giãn
    UI.big = w >= 900 && h >= 540; const [bw, bh] = UI.big ? [1120, 630] : [700, 400], k = Math.min(w / bw, h / bh);
    UI.W = Math.round(w / k); UI.H = Math.round(h / k); UI.W = Math.min(UI.W, Math.round(UI.H * 2.3)); UI.H = Math.min(UI.H, Math.round(UI.W * .85));
  }
  const k = Math.min(w / UI.W, h / UI.H), x = (w - UI.W * k) / 2, y = (h - UI.H * k) / 2;
  st.style.width = UI.W + 'px'; st.style.height = UI.H + 'px'; st.classList.toggle('big', UI.big);
  st.style.transform = rot ? `translate(${innerWidth - y}px,${x}px) rotate(90deg) scale(${k})` : `translate(${x}px,${y}px) scale(${k})`;
  return old !== UI.W + 'x' + UI.H;
}
const fit = () => { if (size() && S && cur !== 'battle') render(); };
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); };
const modal = h => { $('#modal').innerHTML = h ? `<div class="dim"><div class="panel box">${h}</div></div>` : ''; };
let sayQ = [], sayEnd = null;
const say = (l, end) => { sayQ = l.slice(); sayEnd = end; next(); };
const next = () => { const s = sayQ.shift(); if (!s) { $('#tip').innerHTML = ''; const f = sayEnd; sayEnd = null; if (f) f(); return; } $('#tip').innerHTML = `<button class="panel say" data-a="say"><img src="${A.svg(s[0])}" alt=""><b>${D.HERO[s[0]].n}</b><span>${s[1]}</span><small>Chạm để tiếp tục</small></button>`; };
const once = (k, l, end) => { if (S.seen[k]) return false; S.seen[k] = 1; L.save(); say(l, end); return true; };
const go = (s, a = null, back) => { if (!back && s !== cur) hist.push([cur, arg]); if (s === 'home') hist = []; cur = s; arg = a; modal(''); render(); };

// ---------- Mảnh giao diện ----------
const res = k => `<div class="res" title="${RES[k]}">${ic[k]}${fmt(S[k])}${k === 'sta' ? '/' + L.STA_MAX : ''}</div>`;
const top = (t, l) => `<div class="top"><button class="btn sm back" data-a="back" aria-label="Quay lại">${ic.back}</button><h2 class="lite">${t}</h2><div class="sp"></div>${l.map(res).join('')}</div>`;
const bg = k => `<img class="bg" src="${A.scene(k)}" alt="">`;
const stars = n => ic.star.repeat(n) + '';
const card = (id, o = {}) => { const h = D.HERO[id], me = S.heroes[id]; return `<button class="hc ${me ? '' : 'lock'} ${o.sel ? 'sel' : ''}" style="--c:${D.EL[h.el].c}" data-a="${o.a || 'hero'}:${id}"><img src="${A.svg(id, me ? me.evo : 0)}" alt="">${A.el(h.el)}<span class="rar" style="background:${D.RAR[h.rar].c}">${h.rar}</span>${o.in ? `<span class="in">${ic.team}</span>` : ''}${me && me.fav ? `<span class="hrt">${ic.heart}</span>` : ''}<span class="nm"><b>${me ? `Cấp ${me.lv} · ${me.star}★` : `${S.shards[id] || 0}/${L.UNLOCK} mảnh`}</b>${h.n}</span></button>`; };
const itemName = it => D.GEAR[it.slot].names[it.tier - 1] + (it.lv ? ' +' + it.lv : ''), gearPct = it => '+' + (L.gearVal(it) * 100).toFixed(0) + '% ' + { atk: 'ATK', def: 'DEF', spd: 'SPD', hp: 'HP' }[D.GEAR[it.slot].s];
const rwObj = o => `<div class="rw">${Object.keys(o).map(k => `<span>${ic[k]}${fmt(o[k])}</span>`).join('')}</div>`;
const rwList = l => `<div class="rw">${l.map(r => r.k === 'item' ? `<span>${ic[r.x.slot]}${itemName(r.x)}</span>` : r.k === 'shard' ? `<span><img src="${A.svg(r.x)}" alt="">${r.n} mảnh</span>` : `<span>${ic[r.k]}${fmt(r.n)}</span>`).join('')}</div>`;
const sorted = f => D.HEROES.filter(h => (!f.el || h.el === f.el) && (!f.role || h.role === f.role) && (!f.rar || h.rar === f.rar)).sort((a, b) => !!S.heroes[b.id] - !!S.heroes[a.id] || (S.heroes[a.id] ? (S.heroes[b.id].fav - S.heroes[a.id].fav) || (f.sort === 'rar' ? D.RAR[b.rar].i - D.RAR[a.rar].i : L.power(b.id) - L.power(a.id)) : D.RAR[a.rar].i - D.RAR[b.rar].i));

const V = {
  home() {
    const n = L.nextStage(), T = S.team.slice().sort((a, b) => L.power(b.id) - L.power(a.id)), X = UI.big ? [50, 37.5, 62.5, 28, 72] : [50, 33, 67, 18, 82], z = UI.big ? UI.H / 400 * .92 : Math.min(1.25, UI.H / 400), Z = [178, 136, 136, 108, 108].map(v => v * z);
    return bg('home') + `<div class="top"><button class="who" data-a="settings"><img src="${A.svg(T[0].id)}" alt=""><span><b>${esc(S.name)}</b><span style="font-size:12.5px;line-height:1.05;display:block">Cấp ${S.lv}</span><div class="bar"><i style="width:${S.xp / L.xpNeed(S.lv) * 100}%"></i></div></span></button><div class="sp"></div>${res('gold')}${res('gem')}${res('sta')}<button class="btn sm back" data-a="settings" aria-label="Cài đặt">${ic.cog}</button></div>
    <div class="logo">Hoa Quả Ngũ Hành</div>
    <button class="btn gift ${L.loginReady() ? 'dot' : ''}" data-a="login">${ic.gift}Quà ngày</button>${UI.big ? V.side(n) : ''}
    <div class="crew">${T.map((t, i) => `<button style="left:${X[i]}%;width:${Z[i]}px;z-index:${9 - i};bottom:${i ? 14 : 0}px" data-a="hero:${t.id}" aria-label="${D.HERO[t.id].n}"><img src="${A.svg(t.id, S.heroes[t.id].evo)}" alt="" style="animation-delay:-${i * .4}s"></button>`).join('')}</div>
    <div class="dock"><button class="btn" data-a="go:team">${ic.team}Đội hình</button><button class="btn ${Object.keys(S.heroes).some(canUp) ? 'dot' : ''}" data-a="go:cards">${ic.cards}Thẻ bài</button><button class="btn go" data-a="go:map">${ic.map}<span>Chiến dịch<small>Màn ${n}, ${D.CH[n[0] - 1].n}</small></span></button><button class="btn ${L.misReady() ? 'dot' : ''}" data-a="go:quest">${ic.quest}Nhiệm vụ</button><button class="btn" data-a="go:shop">${ic.shop}Cửa hàng</button></div>`;
  },
  // Hai bảng bên của trang chủ trên màn hình rộng
  side(n) {
    const st = D.stage(n), p = L.teamPower(), fp = L.foePower(st), done = S.clear['6-10'];
    return `<section class="panel aside l"><h2>${done ? 'Đã phá đảo!' : 'Trận kế tiếp'}</h2><div>Màn ${n}, ${st.kind.toLowerCase()} ở ${D.CH[st.c - 1].n}</div><div class="foes">${st.foes.map(f => `<div title="${f.n}"><img src="${A.svg(f.id)}" alt="${f.n}">${A.el(f.el)}</div>`).join('')}</div><div>Lực chiến đội <b style="color:${p >= fp ? '#23752b' : '#b81e3f'}">${fmt(p)}</b>, địch ${fmt(fp)}</div>${st.join && !L.S.clear[n] ? `<div class="rw"><span style="background:#ffd9ec"><img src="${A.svg(st.join)}" alt="">Nhận ${D.HERO[st.join].n}</span></div>` : ''}<button class="btn go" data-a="fight:${n}">Chiến đấu ${ic.sta}${st.cost}</button></section>
    <section class="panel aside r"><h2>Nhiệm vụ hôm nay</h2>${L.MIS.day.map(m => { const s = L.misState('day', m), v = Math.min(m.need, m.v()); return `<div class="mini"><div class="sp"><div class="row" style="gap:4px"><span class="sp">${m.n}</span><b>${v}/${m.need}</b></div><div class="bar"><i style="width:${v / m.need * 100}%"></i></div></div>${s === 1 ? `<button class="btn sm ok" data-a="claimd:${m.id}">Nhận</button>` : s === 2 ? '<span class="ok-t">Xong</span>' : ''}</div>`; }).join('')}</section>`;
  },
  map() {
    const c = D.CH[ch - 1], w = UI.W, xs = [.06, .15, .245, .33, .25, .15, .07, .17, .28, .47], ys = [.33, .27, .33, .47, .57, .53, .72, .83, .78, .70];
    const H = UI.H, X = i => selStage ? xs[i] * w * (UI.big ? 1.06 : 1) + (UI.big ? 12 : 0) : (.08 + i * .088 + (i === 9 ? .03 : 0)) * w, Y = i => selStage ? ys[i] * H + 8 : H * (.59 + Math.sin(i * 1.15) * .18);
    const pts = [...Array(10)].map((_, i) => [X(i), Y(i)]), line = 'M' + pts.map(p => p.map(Math.round).join(' ')).join('L');
    return bg(c.el) + top('', ['gold', 'sta']).replace('<h2 class="lite"></h2>', `<div class="tabs scroll">${D.CH.map((x, i) => `<button class="tab ${ch === i + 1 ? 'on' : ''} ${L.open(i + 1 + '-1') ? '' : 'no'}" data-a="ch:${i + 1}">${A.el(x.el)}${UI.W > 780 || ch === i + 1 ? x.n : ''}</button>`).join('')}</div>`) +
      `<svg class="path" viewBox="0 0 ${w} ${H}"><path d="${line}" fill="none" stroke="#3a1430" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/><path d="${line}" fill="none" stroke="#fff6df" stroke-width="7" stroke-dasharray="2 15" stroke-linecap="round"/></svg>` +
      pts.map((p, i) => { const id = ch + '-' + (i + 1), cl = S.clear[id], op = L.open(id); return `<button class="node ${i === 9 ? 'boss' : ''} ${op ? cl ? '' : 'now' : 'no'}" style="left:${p[0]}px;top:${p[1]}px;${selStage === id ? 'outline:4px solid #fff' : ''}" data-a="stage:${id}" aria-label="Màn ${id}">${i === 9 ? `<img src="${A.svg('b' + (ch - 1))}" alt="" style="transform:scaleX(-1)">` : op ? i + 1 : ic.lock}${cl ? `<span class="st">${[1, 2, 3].map(n => n <= cl ? ic.star : ic.star0).join('')}</span>` : ''}</button>`; }).join('') +
      (selStage ? V.stage(selStage) : `<h2 class="lite" style="position:absolute;left:18px;bottom:16px">${c.sub}</h2>`);
  },
  stage(id) {
    const st = D.stage(id), p = L.teamPower(), fp = L.foePower(st), first = !S.clear[id], r = [{ k: 'gold', n: st.gold }, { k: 'exp', n: st.exp }, { k: 'shard', n: st.boss ? 6 : 3, x: L.dropHero(st) }]; if (st.s === 8 || st.boss) r.push({ k: 'evo', n: st.boss ? 4 : 2 });
    return `<div class="panel card-m"><div class="row"><h2>Màn ${id}</h2><div class="sp"></div><button class="btn sm back" style="width:34px" data-a="stage:" aria-label="Đóng">×</button></div><div style="margin-top:-6px">${st.kind}</div>
    <div class="foes">${st.foes.map(f => `<div title="${f.n}"><img src="${A.svg(f.id)}" alt="${f.n}">${A.el(f.el)}</div>`).join('')}</div>
    <div class="scroll sp" style="display:flex;flex-direction:column;gap:6px">${st.boss ? `<div class="sk"><b>${D.BOSS[st.c - 1].skill.n}:</b> ${D.skillText(D.BOSS[st.c - 1].skill.e)} ${D.BOSS[st.c - 1].tip}</div>` : ''}
    <div style="font-size:13.5px">Lực chiến đội <b style="color:${p >= fp ? '#23752b' : '#b81e3f'}">${fmt(p)}</b>, địch ${fmt(fp)}</div>${rwList(r)}
    ${first && st.join ? `<div class="rw"><span style="background:#ffd9ec"><img src="${A.svg(st.join)}" alt="">Thắng lần đầu: ${D.HERO[st.join].n}</span></div>` : ''}</div>
    <div class="row"><button class="btn sm" data-a="go:team">Đội hình</button><button class="btn go sp" data-a="fight:${id}" ${L.open(id) ? '' : 'disabled'}>${L.open(id) ? `Chiến đấu ${ic.sta}${st.cost}` : 'Chưa mở'}</button></div></div>`;
  },
  team() {
    const T = S.team, syn = B.synergy(T), CX = p => (2 - p % 3) * 114, CY = p => (p / 3 | 0) * 89, sel = selHero && T.find(t => t.id === selHero), fz = Math.min(UI.W * .42 / 330, (UI.H - (UI.big ? 104 : 76)) / 290, 1.75);
    const reso = Object.keys(syn.cnt).filter(e => syn.cnt[e] > 1).map(e => `${A.el(e)} ${syn.cnt[e]} người: +${D.RESO[syn.cnt[e]] * 100}% chỉ số chính${syn.cnt[e] === 5 ? '. ' + D.RESO5[e] : ''}`);
    if (syn.five) reso.unshift('<b>Ngũ Hành Hợp Nhất:</b> +10% HP, +5% ATK'); [...new Set(syn.links.map(l => l.el))].forEach(e => { const f = Object.keys(D.FEEDS).find(k => D.FEEDS[k] === e); reso.push(`${D.EL[f].n} sinh ${D.EL[e].n}: ${D.LINK[e].d}`); });
    return bg('M') + top('Đội hình', []).replace('</div></div>', `</div><div class="res">Lực chiến ${fmt(L.teamPower())}</div><button class="btn sm ok" data-a="auto">Xếp tự động</button></div>`) +
    `<div class="fw" style="transform:scale(${fz})"><div class="field">${[...Array(9)].map((_, p) => { const t = T.find(x => x.pos === p); return `<button class="cell ${t ? 'has' : ''} ${selHero && !(t && t.id === selHero) ? 'can' : ''} ${t && t.id === selHero ? 'on' : ''}" style="left:${CX(p)}px;top:${CY(p)}px" data-a="cell:${p}" aria-label="Ô ${p + 1}">${t ? `<img src="${A.svg(t.id, S.heroes[t.id].evo)}" alt="${D.HERO[t.id].n}">${A.el(D.HERO[t.id].el)}<small>${S.heroes[t.id].lv}</small>` : ''}</button>`; }).join('')}
    <svg class="lk" viewBox="0 0 330 262">${syn.links.map(l => { const x1 = CX(l.from) + 51, y1 = CY(l.from) + 40, x2 = CX(l.to) + 51, y2 = CY(l.to) + 40, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, a = Math.atan2(y2 - y1, x2 - x1) * 57.3; return `<g transform="translate(${mx} ${my}) rotate(${a})"><path d="M-13 -6H2V-13L15 0L2 13V6H-13Z" fill="${D.EL[l.el].c}" stroke="#3a1430" stroke-width="3" stroke-linejoin="round"/></g>`; }).join('')}</svg></div>
    <div class="cols lite"><span>Tuyến sau</span><span>Tuyến giữa</span><span>Tuyến trước</span></div></div>
    <div class="panel pick" style="left:${Math.round((UI.big ? 44 : 28) + 330 * fz)}px">${selHero ? `<div class="row"><h3>${D.HERO[selHero].n}</h3><div class="sp"></div><button class="btn sm" data-a="hero:${selHero}">Chi tiết</button>${sel ? `<button class="btn sm" data-a="off:${selHero}">Bỏ ra</button>` : ''}</div>${sel ? `<div style="font-size:13px">Chọn mục tiêu:</div><div class="chips wrap">${Object.keys(D.TACTIC).map(k => `<button class="chip ${(S.tac[selHero] || L.defTac(selHero)) === k ? 'on' : ''}" data-a="tac:${k}">${D.TACTIC[k][0]}</button>`).join('')}</div>` : '<div style="font-size:13.5px">Chạm vào một ô bên trái để đặt vào đội.</div>'}` : `<div style="font-size:13.5px">${reso.length ? reso.join('<br>') : 'Chạm một nhân vật, rồi chạm ô muốn đặt. Đứng cạnh nhau theo vòng tương sinh sẽ được cộng chỉ số.'}</div>`}
    <div class="grid scroll sp" style="grid-template-columns:repeat(auto-fill,minmax(${UI.big ? 104 : 78}px,1fr))">${sorted({ sort: 'pow' }).filter(h => S.heroes[h.id]).map(h => card(h.id, { a: 'pick', in: T.some(t => t.id === h.id), sel: selHero === h.id })).join('')}</div></div>`;
  },
  cards() {
    const l = sorted(flt), chip = (k, v, t) => `<button class="chip ${flt[k] === v ? 'on' : ''}" data-a="flt:${k}:${v}">${t}</button>`;
    return bg('home') + top('Thẻ bài', ['gold', 'exp', 'evo']) + `<div class="panel full"><div class="chips scroll">${Object.keys(D.EL).filter(e => e !== 'X').map(e => chip('el', e, A.el(e) + D.EL[e].n)).join('')}<span style="width:5px;flex:none"></span>${Object.keys(D.ROLE).map(r => chip('role', r, r)).join('')}<span style="width:5px;flex:none"></span>${Object.keys(D.RAR).map(r => chip('rar', r, r)).join('')}<span style="width:5px;flex:none"></span>${chip('sort', 'pow', 'Theo sức mạnh')}${chip('sort', 'rar', 'Theo độ hiếm')}</div>
    <div class="grid scroll sp">${l.map(h => card(h.id, { in: S.team.some(t => t.id === h.id) })).join('') || '<p>Không có nhân vật nào khớp bộ lọc.</p>'}</div></div>`;
  },
  hero(id) {
    const h = D.HERO[id], me = S.heroes[id], s = me ? L.stats(id) : B.heroStats({ id, lv: 1, star: D.RAR[h.rar].star, evo: 0 }), capd = me && me.lv >= L.CAP[me.evo], nx = me && !capd ? L.stats(id, { lv: me.lv + 1 }) : null, c = me && L.lvCost(me.lv), sc = me && L.starCost(id), ev = me && L.EVO[me.evo], sh = S.shards[id] || 0;
    const st = (k, n) => `<div>${n}<b>${fmt(s[k])}${nx && nx[k] > s[k] ? ` <em>+${fmt(nx[k] - s[k])}</em>` : ''}</b></div>`;
    return bg(h.el) + top('', ['gold', 'exp', 'evo']) + `<div class="hero-l"><img src="${A.svg(id, me ? me.evo : 0)}" alt="" ${me ? '' : 'style="filter:brightness(.15)"'}><div style="position:absolute;left:14px;top:2px;right:0"><h2 class="lite">${h.n}</h2><div class="lite" style="font-size:14px">${A.el(h.el)} ${D.EL[h.el].n} · ${h.role} · <span style="background:${D.RAR[h.rar].c};border-radius:6px;padding:0 6px">${h.rar} ${D.RAR[h.rar].n}</span></div></div>
      <p class="lite" style="position:absolute;left:14px;right:8px;bottom:10px;font-size:13.5px;text-align:center">${h.lore}</p>${me ? `<button class="btn sm" style="position:absolute;right:6px;top:62px;padding:0 8px" data-a="fav:${id}" aria-label="Yêu thích">${me.fav ? ic.heart : ic.heart0}</button>` : ''}</div>
    <div class="panel hero-r scroll"><div class="row"><h3>${me ? `Cấp ${me.lv}/${L.CAP[me.evo]}` : 'Chưa sở hữu'}</h3><span>${me ? stars(me.star) : ''}</span><div class="sp"></div>${me ? `<b>Lực chiến ${fmt(L.power(id))}</b>` : ''}</div>
      <div class="stat">${st('hp', 'HP')}${st('atk', h.role === 'Mage' ? 'MATK' : 'ATK')}${st('def', 'DEF')}${st('spd', 'SPD')}</div>
      ${me ? `<div class="row"><button class="btn sm ok sp" data-a="lv:1" ${L.canLv(id) ? '' : 'disabled'}>${capd ? 'Đã tới giới hạn cấp' : `Nâng cấp ${ic.exp}${fmt(c.exp)} ${ic.gold}${fmt(c.gold)}`}</button><button class="btn sm" data-a="lv:10" ${L.canLv(id) ? '' : 'disabled'}>+10 cấp</button></div>
      <div class="row"><button class="btn sm sp" data-a="star" ${sc && sh >= sc ? '' : 'disabled'}>${sc ? `Tăng sao ${ic.shard}${sh}/${sc}` : 'Sao tối đa'}</button><button class="btn sm sp" data-a="evo" ${L.canEvo(id) ? '' : 'disabled'}>${ev ? `Tiến hóa: cấp ${ev.lv} ${ic.evo}${ev.st} ${ic.gold}${fmt(ev.g)}` : 'Tiến hóa tối đa'}</button></div>` :
      `<div class="sk"><b>Cách nhận:</b> ${L.source(id)}</div><button class="btn ok" data-a="recruit" ${sh >= L.UNLOCK ? '' : 'disabled'}>Chiêu mộ ${ic.shard}${sh}/${L.UNLOCK}</button>`}
      <div class="sk"><b>${h.skill.n}.</b> ${D.skillText(h.skill.e)}</div><div class="sk"><b>Nội tại ${h.pas.n}.</b> ${D.pasText(me ? { ...h.pas, v: h.pas.v * (1 + .15 * Math.max(0, me.star - 3)) } : h.pas)}</div>
      ${me ? `<div class="row" style="gap:6px">${Object.keys(D.GEAR).map(k => { const it = S.items.find(i => i.id === me.gear[k]); return `<button class="slot" data-a="gear:${k}">${ic[k]}<br>${it ? itemName(it) + '<br>' + gearPct(it) : D.GEAR[k].n}</button>`; }).join('')}</div><button class="btn sm" style="flex:none" data-a="autoeq">Mặc trang bị tốt nhất</button>` : ''}</div>`;
  },
  quest() {
    const T = { main: 'Chính', day: 'Ngày', week: 'Tuần', ach: 'Thành tựu' };
    return bg('home') + top('Nhiệm vụ', ['gold', 'gem']) + `<div class="panel full"><div class="tabs">${Object.keys(T).map(t => `<button class="tab ${misTab === t ? 'on' : ''}" data-a="mt:${t}">${T[t]}${L.MIS[t].some(m => L.misState(t, m) === 1) ? ' <span style="color:#e5316f">●</span>' : ''}</button>`).join('')}</div><div class="scroll sp">${L.MIS[misTab].map(m => { const s = L.misState(misTab, m), v = Math.min(m.need, m.v()); return `<div class="line"><div style="flex:1.3"><h3>${m.n}</h3><div class="row"><div class="bar sp"><i style="width:${v / m.need * 100}%"></i></div>${v}/${m.need}</div></div><div class="sp">${rwObj(m.rw)}</div><button class="btn sm ${s === 1 ? 'ok' : ''}" data-a="claim:${m.id}" ${s === 1 ? '' : 'disabled'}>${s === 2 ? 'Đã nhận' : 'Nhận'}</button></div>`; }).join('')}</div></div>`;
  },
  shop() {
    const T = { gold: 'Vật phẩm', shard: 'Mảnh nhân vật', boss: 'Boss', gear: 'Trang bị' };
    return bg('home') + top('Cửa hàng', ['gold', 'gem', 'coin']) + `<div class="panel full"><div class="row"><div class="tabs">${Object.keys(T).map(t => `<button class="tab ${shopTab === t ? 'on' : ''}" data-a="st:${t}">${T[t]}</button>`).join('')}</div><div class="sp" style="text-align:right;font-size:13px">Giá cố định, làm mới mỗi ngày</div></div><div class="shop scroll sp">${L.shopList(shopTab).map(o => { const k = Object.keys(o.cost)[0], left = o.max - L.bought(o.id); return `<div class="good">${o.shard ? `<img src="${A.svg(o.shard)}" alt="">` : ic[o.item || Object.keys(o.give)[0]]}<b>${o.n}${o.give ? ' ×' + fmt(Object.values(o.give)[0]) : o.num ? ' ×' + o.num : ''}</b><span>${o.shard ? `Có ${S.shards[o.shard] || 0} mảnh, còn` : 'Còn'} ${left} lượt</span><button class="btn sm ok" data-a="buy:${o.id}" ${L.canBuy(o) ? '' : 'disabled'}>${ic[k]}${fmt(o.cost[k])}</button></div>`; }).join('')}</div></div>`;
  },
};
const canUp = id => L.canEvo(id) || (L.starCost(id) && (S.shards[id] || 0) >= L.starCost(id));
function render() {
  L.roll(); size(); const o = $('#scr .scroll.sp') || $('.hero-r'), y = o ? o.scrollTop : 0, key = cur + (arg || ''); $('#scr').innerHTML = V[cur](arg);
  if (render.k === key) { const n = $('#scr .scroll.sp') || $('.hero-r'); if (n) n.scrollTop = y; } render.k = key; Snd.music('home');
  const on = $('.top .tab.on'); if (on) { const p = on.parentNode; p.scrollLeft = on.offsetLeft - p.offsetLeft - 60; }
}

function gearBox(slot) {
  const me = S.heroes[arg], l = S.items.filter(i => i.slot === slot).sort((a, b) => L.gearVal(b) - L.gearVal(a)); cid = slot;
  modal(`<div class="row" style="width:460px"><h2>${D.GEAR[slot].n}</h2><div class="sp"></div>${res('eq')}${res('gold')}<button class="btn sm" data-a="close">Đóng</button></div><div class="scroll" style="max-height:270px">${l.map(it => { const w = L.wearer(it.id), c = L.eqCost(it), on = me.gear[slot] === it.id; return `<div class="line">${ic[slot]}<div class="sp"><h3>${itemName(it)}</h3><span style="font-size:13px">${gearPct(it)}${w ? ', ' + (on ? 'đang mặc' : D.HERO[w].n + ' đang mặc') : ''}</span></div><button class="btn sm" data-a="upi:${it.id}" ${it.lv < 10 && S.eq >= c.eq && S.gold >= c.gold ? '' : 'disabled'}>${it.lv < 10 ? `Nâng ${ic.eq}${c.eq} ${ic.gold}${fmt(c.gold)}` : 'Tối đa'}</button>${w ? '' : `<button class="btn sm" data-a="sell:${it.id}">Tách</button>`}<button class="btn sm ok" data-a="${on ? 'uneq' : 'eq'}:${it.id}">${on ? 'Tháo' : 'Mặc'}</button></div>`; }).join('') || '<p>Chưa có món nào. Trang bị rơi ở màn 4, màn 8 và Boss, hoặc mua ở Cửa hàng.</p>'}</div>`);
}
const settings = () => modal(`<div class="row"><h2>Cài đặt</h2><div class="sp"></div>${document.fullscreenEnabled ? `<button class="btn sm" data-a="full">Toàn màn hình</button>` : ''}${UI.install ? '<button class="btn sm ok" data-a="install">Cài lên máy</button>' : ''}</div><div class="row"><label for="nm">Tên</label><input id="nm" maxlength="16" value="${esc(S.name)}"><button class="btn sm ok" data-a="name">Lưu</button></div><div class="row"><button class="btn sm sp" data-a="opt:mus">Nhạc: ${S.opt.mus ? 'bật' : 'tắt'}</button><button class="btn sm sp" data-a="opt:sfx">Âm thanh: ${S.opt.sfx ? 'bật' : 'tắt'}</button></div><p style="font-size:13.5px;max-width:430px">Tiến trình lưu trong trình duyệt này. Muốn chơi tiếp ở máy khác, hãy dùng mã tiến trình.${UI.big ? '<br>Phím tắt: Enter chọn nút hồng, Esc quay lại, Space tạm dừng, 1 2 3 đổi tốc độ.' : ''}</p><div class="row"><button class="btn sm ok" data-a="code">Mã tiến trình</button><button class="btn sm" data-a="wipe">Chơi lại từ đầu</button><div class="sp"></div><button class="btn sm go" data-a="close">Đóng</button></div>`);

// ---------- Trận đấu ----------
function fight(id) {
  const st = D.stage(id); L.roll();
  if (S.sta < st.cost) { const s = L.staNext(); return toast(`Thiếu năng lượng. Hồi 1 điểm sau ${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); }
  const done = !!S.clear[id], r = L.fight(id); if (!r) return; last = { r, st }; cur = 'battle'; modal(''); render.k = ''; Snd.music(st.boss ? 'boss' : 'battle');
  Fight.play(r, st, { spd: S.opt.spd, canSkip: done, end: () => result(r, st) });
}
function advice(r, st) {
  const o = [], els = st.foes.map(f => f.el), good = Object.keys(D.BEATS).filter(k => els.includes(D.BEATS[k])).sort((a, b) => els.filter(e => e === D.BEATS[b]).length - els.filter(e => e === D.BEATS[a]).length)[0];
  if (st.boss) o.push(D.BOSS[st.c - 1].tip); else if (good) o.push(`Thêm nhân vật hệ ${D.EL[good].n} để khắc địch.`);
  if (r.timeout) o.push('Hết giờ: đội cần thêm sát thương, bớt một Tank hoặc Support.'); if (S.team.length < 5) o.push(`Đội mới có ${S.team.length} người, tối đa là 5.`);
  if (S.team.some(t => L.canLv(t.id))) o.push('Đang có đủ EXP và vàng để nâng cấp nhân vật.'); else o.push('Đánh lại màn trước để lấy thêm EXP và mảnh.');
  if (!S.team.some(t => D.HERO[t.id].role === 'Support')) o.push('Đội chưa có Support để hồi máu.'); return o.slice(0, 3);
}
function result(r, st) {
  Snd.music(null); Snd.sfx(r.win ? 'win' : 'lose'); const mx = Math.max(1, ...r.stats.map(s => s.dealt)), nx = L.ids[st.i + 1];
  const tb = `<div class="dmgs">${r.stats.map(s => `<img src="${A.svg(s.id)}" alt="${D.HERO[s.id].n}" ${s.alive ? '' : 'style="filter:grayscale(1);opacity:.6"'}><div class="bar"><i style="width:${s.dealt / mx * 100}%"></i></div><span>${fmt(s.dealt)}${s.healed ? `, hồi ${fmt(s.healed)}` : ''}</span>`).join('')}</div>`;
  modal(`<div style="width:560px;display:grid;grid-template-columns:1fr 1fr;gap:16px"><div style="display:flex;flex-direction:column;gap:8px"><h2 style="font-size:32px;color:${r.win ? '#c21d58' : '#5a3650'}">${r.win ? 'Chiến thắng!' : r.timeout ? 'Hết giờ' : 'Thất bại'}</h2>${r.win ? `<div style="font-size:27px">${[1, 2, 3].map(n => n <= r.stars ? ic.star : ic.star0).join('')}</div>${rwList(r.reward)}<div style="font-size:13.5px">+${r.xp} kinh nghiệm tài khoản${r.lvup ? `. Lên cấp ${r.lvup}, hồi đầy năng lượng!` : ''}</div>` : `<div class="sk">${advice(r, st).map(x => '• ' + x).join('<br>')}</div><div style="font-size:13.5px">Thua chỉ tốn 1 năng lượng.</div>`}</div><div><h3 style="margin-bottom:5px">Sát thương gây ra</h3>${tb}</div></div>
  <div class="row" style="justify-content:flex-end"><button class="btn" data-a="tomap">Bản đồ</button>${r.win ? '' : `<button class="btn" data-a="go:team">Sửa đội hình</button>`}<button class="btn ${r.win ? '' : 'go'}" data-a="fight:${st.id}">Đánh lại</button>${r.win && nx ? `<button class="btn go" data-a="nextst:${nx}">Màn tiếp</button>` : ''}</div>`);
  const flow = () => { if (r.join) joinBox(r.join); };
  if (r.win && r.first && st.boss) say([['dau', D.CH[st.c - 1].out]], flow); else if (r.win && st.id === '1-1' && r.first) once('t3', [['dau', 'Thắng rồi! Dùng EXP và vàng trong Thẻ bài để nâng cấp cả đội nhé.']], flow); else flow();
}
const joinBox = id => { const old = $('#modal').innerHTML, h = D.HERO[id]; Snd.sfx('evo'); modal(`<div style="text-align:center"><h2>${h.n} gia nhập!</h2><img src="${A.svg(id)}" alt="" style="width:170px"><div>${A.el(h.el)} ${D.EL[h.el].n} · ${h.role} · ${h.rar}</div><p style="max-width:320px;margin:2px auto 0">${h.lore}</p></div><button class="btn go" data-a="joined">Chào mừng!</button>`); joinBox.old = old; };
function tomap(id) { ch = +id[0]; selStage = id; cur = 'map'; hist = [['home', null]]; modal(''); render(); chapterIntro(); }
const chapterIntro = () => { if (L.open(ch + '-1')) once('c' + ch, D.CH[ch - 1].intro); };

// ---------- Lệnh ----------
const X = {
  say: next, close: () => modal(''), back: () => UI.back(), settings,
  go: s => { if (s === 'map') { const n = L.nextStage(); ch = +n[0]; selStage = n; } if (s === 'team') selHero = null; const fromBattle = cur === 'battle'; if (fromBattle) { Fight.stop(); cur = 'map'; ch = last.st.c; selStage = last.st.id; } go(s); if (s === 'map') chapterIntro(); if (s === 'team') once('t2', [['duahau', 'Tank đứng tuyến trước, Mage đứng tuyến sau. Mũi tên giữa hai ô là liên kết tương sinh, càng nhiều càng mạnh.']]); },
  ch: n => { if (!L.open(n + '-1')) return toast(`Đánh bại ${D.BOSS[n - 2].n} để mở vùng này`); ch = +n; selStage = null; render(); chapterIntro(); },
  stage: id => { selStage = id || null; render(); }, fight, nextst: id => { Fight.stop(); tomap(id); }, tomap: () => { Fight.stop(); tomap(last.st.id); }, joined: () => { $('#modal').innerHTML = joinBox.old; },
  hero: id => go('hero', id), pick: id => { selHero = selHero === id ? null : id; render(); },
  cell: p => { p = +p; const t = S.team.find(x => x.pos === p); if (selHero) { if (t && t.id === selHero) selHero = null; else if (L.place(selHero, p)) { L.save(); selHero = null; } else toast('Đội đã đủ 5 người. Chạm vào ô có người để thay.'); } else if (t) selHero = t.id; render(); },
  off: id => { if (!L.remove(id)) toast('Đội cần ít nhất 1 người'); selHero = null; L.save(); render(); }, tac: k => { S.tac[selHero] = k; L.save(); toast(D.TACTIC[k][1]); render(); },
  auto: () => { const st = D.stage(selStage || L.nextStage()); L.autoTeam(st.foes.map(f => f.el).filter(e => e !== 'X')); selHero = null; L.save(); toast(`Đã xếp đội cho màn ${st.id}`); render(); },
  flt: (k, v) => { flt[k] = k !== 'sort' && flt[k] === v ? '' : v; render(); }, fav: id => { S.heroes[id].fav = !S.heroes[id].fav; L.save(); render(); },
  lv: n => { const k = L.levelUp(arg, +n); if (k) { Snd.sfx('up'); toast(`Lên ${k} cấp`); } L.save(); render(); }, star: () => { if (L.starUp(arg)) { Snd.sfx('up'); toast('Tăng sao thành công'); } L.save(); render(); },
  evo: () => { if (L.evolve(arg)) { Snd.sfx('evo'); L.save(); render(); modal(`<div style="text-align:center"><h2>Tiến hóa thành công!</h2><img src="${A.svg(arg, S.heroes[arg].evo)}" alt="" style="width:200px"><div>Giới hạn cấp mới: ${L.CAP[S.heroes[arg].evo]}</div></div><button class="btn go" data-a="close">Tuyệt vời</button>`); } },
  recruit: () => { if (L.recruit(arg)) { L.save(); render(); joinBox(arg); joinBox.old = ''; } },
  gear: gearBox, eq: i => { L.equip(arg, +i); L.save(); render(); gearBox(cid); }, uneq: () => { L.unequip(arg, cid); L.save(); render(); gearBox(cid); }, upi: i => { if (L.upItem(+i)) Snd.sfx('up'); L.save(); render(); gearBox(cid); }, sell: i => { const v = L.sellItem(+i); if (v) toast(`Nhận ${v} đá trang bị`); L.save(); render(); gearBox(cid); }, autoeq: () => { toast(L.autoEquip(arg) ? 'Đã mặc trang bị tốt nhất' : 'Không có món nào tốt hơn'); L.save(); render(); },
  mt: t => { misTab = t; render(); }, claim: id => { if (L.claim(misTab, id)) { Snd.sfx('coin'); toast('Đã nhận thưởng'); } render(); }, st: t => { shopTab = t; render(); }, buy: id => { if (L.buy(shopTab, id)) { Snd.sfx('coin'); toast('Đã đổi thành công'); } render(); },
  claimd: id => { if (L.claim('day', id)) { Snd.sfx('coin'); toast('Đã nhận thưởng'); } render(); },
  full: () => { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => toast('Trình duyệt không cho mở toàn màn hình')); modal(''); },
  install: () => { const p = UI.install; UI.install = null; modal(''); if (p) p.prompt(); },
  code: () => modal(`<div class="row" style="width:480px"><h2>Mã tiến trình</h2><div class="sp"></div><button class="btn sm" data-a="settings">Quay lại</button></div><label for="mycode">Mã của máy này</label><div class="row"><input id="mycode" class="sp" readonly value="${L.exportCode()}"><button class="btn sm ok" data-a="copy">Sao chép</button></div><label for="incode">Dán mã từ máy khác</label><div class="row"><input id="incode" class="sp" autocomplete="off" placeholder="HQNH1..."><button class="btn sm go" data-a="load">Nạp mã</button></div><p style="font-size:13.5px;max-width:480px">Nạp mã sẽ thay toàn bộ tiến trình đang có trên máy này.</p>`),
  copy: () => { const i = $('#mycode'), ok = () => toast('Đã sao chép mã'); i.select(); const old = () => document.execCommand('copy') ? ok() : toast('Hãy bấm Ctrl+C để sao chép'); navigator.clipboard ? navigator.clipboard.writeText(i.value).then(ok, old) : old(); },
  load: () => { const s = L.readCode($('#incode').value); if (!s) return toast('Mã không đúng hoặc bị thiếu ký tự'); UI.inc = s; modal(`<h2>Thay tiến trình hiện tại?</h2><p>Mã này: cấp ${s.lv}, ${Object.keys(s.heroes).length} nhân vật, qua ${Object.keys(s.clear).length} màn.<br>Máy này: cấp ${S.lv}, ${Object.keys(S.heroes).length} nhân vật, qua ${Object.keys(S.clear).length} màn.</p><div class="row"><button class="btn sp" data-a="code">Giữ máy này</button><button class="btn go" data-a="load2">Dùng mã</button></div>`); },
  load2: () => { L.S = UI.inc; L.save(); boot(); },
  login: () => { const n = S.login.n % 7, ok = L.loginReady(); modal(`<h2>Quà đăng nhập 7 ngày</h2><div class="row" style="align-items:stretch">${L.LOGIN.map((g, i) => `<div class="good" style="width:78px;${i === n && ok ? 'background:#ffe08a;border-color:#3a1430' : i < n ? 'opacity:.45' : ''}"><b>Ngày ${i + 1}</b>${Object.keys(g).map(k => `<span>${ic[k]}<br>${g[k]}</span>`).join('')}</div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-a="close">Đóng</button><button class="btn go" data-a="take" ${ok ? '' : 'disabled'}>${ok ? 'Nhận quà' : 'Mai quay lại nhé'}</button></div>`); },
  take: () => { if (L.takeLogin()) { Snd.sfx('coin'); toast('Đã nhận quà đăng nhập'); } modal(''); render(); },
  opt: k => { S.opt[k] = !S.opt[k]; Snd[k + 'On'] = S.opt[k]; L.save(); settings(); }, name: () => { S.name = $('#nm').value.trim() || 'Thủ Lĩnh'; L.save(); modal(''); render(); },
  wipe: () => modal(`<h2>Xóa toàn bộ tiến trình?</h2><p>Nhân vật, vật phẩm và màn đã qua sẽ mất hẳn.</p><div class="row"><button class="btn sp" data-a="settings">Giữ lại</button><button class="btn go" data-a="wipe2">Xóa và chơi lại</button></div>`), wipe2: () => { L.S = L.fresh(); L.save(); boot(); },
  pause: () => { Fight.pause(true); modal(`<h2>Tạm dừng</h2><button class="btn go" data-a="resume">Tiếp tục</button><button class="btn" data-a="skipall">Xem kết quả</button>`); }, resume: () => { modal(''); Fight.pause(false); }, skipall: () => { modal(''); Fight.skip(); }, skip: () => Fight.skip(),
  speed: () => { const m = S.clear['1-10'] ? 3 : 2; S.opt.spd = S.opt.spd % m + 1; if (S.opt.spd === 1 && m === 2) toast('Tốc độ 3x mở sau khi qua Boss chương 1'); Fight.speed(S.opt.spd); $('#sp').textContent = S.opt.spd + 'x'; L.save(); },
  start: () => { modal(''); if (!once('t1', [['dau', 'Chào Thủ Lĩnh! Hỗn Độn đã làm tắt năm viên Thần Thạch của thế giới Hoa Quả.'], ['duahau', 'Bọn mình tự đánh được. Bạn lo xếp đội, chọn hệ khắc địch và nâng cấp nhé.'], ['dau', 'Chạm Chiến dịch để bắt đầu trận đầu tiên!']]) && L.loginReady()) X.login(); },
};
// Nút Back của Android. Trả về false khi đang ở màn hình chính.
UI.back = () => {
  if ($('#tip').innerHTML) { next(); return true; }
  if (cur === 'battle') { if ($('[data-a=joined]')) X.joined(); else if ($('[data-a=resume]')) X.resume(); else if ($('#modal').innerHTML) X.tomap(); else X.pause(); return true; }
  if ($('#modal').innerHTML && cur !== 'title') { modal(''); return true; }
  if (cur === 'map' && selStage && UI.W < 0) { selStage = null; render(); return true; }
  if (cur === 'home') return false; const p = hist.pop() || ['home', null]; go(p[0], p[1], true); return true;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; Snd.unlock(); Snd.sfx('tap'); const [a, ...r] = b.dataset.a.split(':'); X[a](...r); });
document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, inp = e.target.tagName === 'INPUT';
  if (k === 'Escape') return UI.back(); if (inp) return;
  const talk = $('#tip').innerHTML, mod = $('#modal').innerHTML;
  if (k === 'Enter' || k === ' ' && (talk || mod)) {
    if (e.target.dataset && e.target.dataset.a && !talk) return;      // nút đang được chọn tự xử lý
    const b = talk ? $('#tip button') : mod ? $('#modal .btn.go')?.closest('[data-a]') || $('#modal .btn.ok') : [...document.querySelectorAll('#scr .btn.go:not([disabled])')][0];
    if (b) { e.preventDefault(); b.click(); }
  } else if (cur === 'battle' && !mod) {
    if (k === ' ') { e.preventDefault(); X.pause(); } else if ('123'.includes(k)) { const n = +k; if (n > (S.clear['1-10'] ? 3 : 2)) return toast('Tốc độ 3x mở sau khi qua Boss chương 1'); S.opt.spd = n; Fight.speed(n); $('#sp').textContent = n + 'x'; L.save(); }
  }
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); UI.install = e; });
if (location.protocol === 'https:' && 'serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => { /* nơi không cho phép thì bỏ qua */ });
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && cur === 'battle' && !$('#modal').innerHTML) X.pause(); });
addEventListener('resize', fit);
function boot() {
  S = L.load(); Snd.sfxOn = S.opt.sfx; Snd.musOn = S.opt.mus; cur = 'home'; hist = []; fit(); render();
  $('#modal').innerHTML = `<button class="dim" data-a="start" style="width:100%;background:linear-gradient(#2a0e2300 55%,#2a0e23f2 82%);align-content:end;padding-bottom:26px"><span class="btn go" style="font-size:22px;padding:8px 40px">Chạm để chơi</span></button>`;
}
boot();
})(this);

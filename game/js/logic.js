/* Luật tiến trình: tài nguyên, nâng cấp, nhiệm vụ, cửa hàng, lưu game. Không đụng giao diện. */
(function (root) {
'use strict';
const node = typeof require !== 'undefined' && typeof module !== 'undefined';
const D = node ? require('./data.js') : root.D, B = node ? require('./battle.js') : root.B;
const KEY = 'hqnh_save_v1', STA_MAX = 60, STA_MS = 180000, EVO = [{ lv: 20, st: 10, g: 4000 }, { lv: 40, st: 25, g: 20000 }], CAP = [20, 40, 60], UNLOCK = 30;
const STARCOST = { 1: 10, 2: 20, 3: 40, 4: 70, 5: 110 };
const pad = n => String(n).padStart(2, '0'), dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const L = { S: null, now: () => Date.now(), STA_MAX, EVO, CAP, UNLOCK };
const today = () => dk(new Date(L.now()));
const week = () => { const d = new Date(L.now()); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dk(d); };

// Nhân vật mới vào đội ở khoảng 80% cấp cao nhất đang có (tối đa cấp 20) để dùng được ngay
const joinLv = () => Math.min(20, Math.max(1, Math.floor(.8 * Math.max(1, ...Object.values((L.S || {}).heroes || {}).map(h => h.lv)))));
const hero = (id, lv = 1) => ({ lv, star: D.RAR[D.HERO[id].rar].star, evo: 0, gear: {}, fav: false });
L.fresh = () => ({
  v: 1, name: 'Thủ Lĩnh', lv: 1, xp: 0, gold: 800, exp: 300, gem: 50, evo: 0, eq: 5, coin: 0, sta: STA_MAX, staT: L.now(),
  heroes: Object.fromEntries(D.START.map(i => [i, hero(i)])), shards: {}, items: [], nid: 1,
  team: [{ id: 'saurieng', pos: 3 }, { id: 'duahau', pos: 4 }, { id: 'dau', pos: 5 }], tac: {},
  clear: {}, claimed: {}, day: { k: today(), c: {}, claimed: {}, buy: {} }, wk: { k: week(), c: {}, claimed: {} }, tot: {},
  login: { n: 0, last: '' }, seen: {}, opt: { sfx: true, mus: true, spd: 1 },
});
L.load = () => {
  let s = null; try { s = JSON.parse(root.localStorage.getItem(KEY)); } catch (e) { /* bản lưu hỏng hoặc không có */ }
  const f = L.fresh(); L.S = s && s.v === 1 ? { ...f, ...s, opt: { ...f.opt, ...s.opt } } : f; L.roll(); return L.S;
};
L.save = () => { try { root.localStorage.setItem(KEY, JSON.stringify(L.S)); } catch (e) { /* trình duyệt chặn lưu */ } };
// ----- Mã tiến trình: mang bản lưu sang máy khác -----
L.exportCode = () => { const b = new TextEncoder().encode(JSON.stringify(L.S)); let s = ''; b.forEach(c => { s += String.fromCharCode(c); }); return 'HQNH1.' + btoa(s); };
L.readCode = code => {     // chỉ nhận dữ liệu hợp lệ, dựng lại từng trường; sai thì trả null
  try {
    code = String(code).replace(/\s+/g, ''); if (!code.startsWith('HQNH1.')) return null;
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.slice(6)), c => c.charCodeAt(0)))); if (o.v !== 1) return null;
    const f = L.fresh(), int = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d, s = { ...f, name: String(o.name || f.name).slice(0, 16) };
    const nums = (x, ok = k => /^[\w-]{1,20}$/.test(k)) => Object.fromEntries(Object.entries(x || {}).filter(([k, v]) => ok(k) && Number.isFinite(v)).map(([k, v]) => [k, int(v, 0, 1e9)]));
    for (const k of ['xp', 'gold', 'exp', 'gem', 'evo', 'eq', 'coin', 'sta']) s[k] = int(o[k], 0, 1e9); s.lv = int(o.lv, 1, 999); s.nid = int(o.nid, 1, 1e9); s.staT = Math.min(L.now(), int(o.staT, 0, 1e15));
    s.items = (o.items || []).filter(i => D.GEAR[i.slot] && Number.isInteger(i.id)).map(i => ({ id: i.id, slot: i.slot, tier: int(i.tier, 1, 5), lv: int(i.lv, 0, 10) })); s.items.forEach(i => { s.nid = Math.max(s.nid, i.id + 1); });
    s.heroes = {}; for (const id in o.heroes) { if (!D.HERO[id]) continue; const h = o.heroes[id], evo = int(h.evo, 0, 2), gear = {}; for (const g in D.GEAR) if (s.items.some(i => i.slot === g && i.id === (h.gear || {})[g])) gear[g] = h.gear[g]; s.heroes[id] = { lv: int(h.lv, 1, CAP[evo]), star: int(h.star, 1, 6), evo, gear, fav: !!h.fav }; }
    s.team = (o.team || []).filter((t, i, a) => s.heroes[t.id] && Number.isInteger(t.pos) && t.pos >= 0 && t.pos < 9 && a.findIndex(x => x.id === t.id || x.pos === t.pos) === i).slice(0, 5).map(t => ({ id: t.id, pos: t.pos })); if (!s.team.length) return null;
    s.tac = Object.fromEntries(Object.entries(o.tac || {}).filter(([k, v]) => D.HERO[k] && D.TACTIC[v])); s.shards = nums(o.shards, k => !!D.HERO[k]); s.clear = Object.fromEntries(Object.entries(nums(o.clear, k => /^[1-6]-(10|[1-9])$/.test(k))).map(([k, v]) => [k, Math.min(3, v)]));
    s.claimed = nums(o.claimed); s.tot = nums(o.tot); s.seen = nums(o.seen); const per = (x, d) => x && /^\d{4}-\d\d-\d\d$/.test(x.k) ? { k: x.k, c: nums(x.c), claimed: nums(x.claimed), buy: nums(x.buy) } : d; s.day = per(o.day, f.day); s.wk = per(o.wk, f.wk);
    s.login = { n: int((o.login || {}).n, 0, 1e6), last: /^\d{4}-\d\d-\d\d$/.test((o.login || {}).last) ? o.login.last : '' }; const p = o.opt || {}; s.opt = { sfx: p.sfx !== false, mus: p.mus !== false, spd: int(p.spd, 1, 3) }; return s;
  } catch (e) { return null; }
};
L.roll = () => {
  const S = L.S; if (S.day.k !== today()) S.day = { k: today(), c: {}, claimed: {}, buy: {} }; if (S.wk.k !== week()) S.wk = { k: week(), c: {}, claimed: {} };
  if (S.sta < STA_MAX) { const n = Math.floor((L.now() - S.staT) / STA_MS); if (n > 0) { S.sta = Math.min(STA_MAX, S.sta + n); S.staT += n * STA_MS; } } else S.staT = L.now();
  if (S.staT > L.now()) S.staT = L.now();
};
L.staNext = () => Math.max(0, Math.ceil((STA_MS - (L.now() - L.S.staT)) / 1000));
const count = (k, n = 1) => { const S = L.S; for (const o of [S.day.c, S.wk.c, S.tot]) o[k] = (o[k] || 0) + n; };

// ----- Nhân vật -----
L.gearSum = h => { const o = {}; for (const s in h.gear) { const it = L.S.items.find(i => i.id === h.gear[s]); if (it) o[D.GEAR[s].s] = L.gearVal(it); } return o; };
L.gearVal = it => D.GEAR[it.slot].v * it.tier + D.GEAR[it.slot].v * .2 * it.lv;
L.full = (id, over) => { const h = L.S.heroes[id]; return { id, lv: h.lv, star: h.star, evo: h.evo, gear: L.gearSum(h), ...over }; };
L.stats = (id, over) => B.heroStats(L.full(id, over));
L.power = id => B.power(L.stats(id));
L.teamFull = () => L.S.team.map(t => ({ ...L.full(t.id), pos: t.pos, tac: L.S.tac[t.id] || L.defTac(t.id) }));
L.defTac = id => D.HERO[id].role === 'Assassin' ? 'back' : 'near';
L.teamPower = () => L.S.team.reduce((a, t) => a + L.power(t.id), 0);
L.foePower = st => Math.round(st.foes.reduce((a, f) => a + B.power(f) * (f.boss ? .8 : 1), 0) * .9);
L.lvCost = l => ({ exp: Math.round(30 + 14 * l + .9 * l * l), gold: Math.round(40 + 16 * l + 1.0 * l * l) });
L.canLv = id => { const h = L.S.heroes[id], c = L.lvCost(h.lv); return h.lv < CAP[h.evo] && L.S.exp >= c.exp && L.S.gold >= c.gold; };
L.levelUp = (id, n = 1) => { let k = 0; while (k < n && L.canLv(id)) { const h = L.S.heroes[id], c = L.lvCost(h.lv); L.S.exp -= c.exp; L.S.gold -= c.gold; h.lv++; k++; } if (k) count('up', k); return k; };
L.starCost = id => STARCOST[L.S.heroes[id].star];
L.starUp = id => { const h = L.S.heroes[id], c = STARCOST[h.star]; if (!c || (L.S.shards[id] || 0) < c) return false; L.S.shards[id] -= c; h.star++; return true; };
L.canEvo = id => { const h = L.S.heroes[id], e = EVO[h.evo]; return !!e && h.lv >= e.lv && L.S.evo >= e.st && L.S.gold >= e.g; };
L.evolve = id => { if (!L.canEvo(id)) return false; const h = L.S.heroes[id], e = EVO[h.evo]; L.S.evo -= e.st; L.S.gold -= e.g; h.evo++; return true; };
L.recruit = id => { if (L.S.heroes[id] || (L.S.shards[id] || 0) < UNLOCK) return false; L.S.shards[id] -= UNLOCK; L.S.heroes[id] = hero(id, joinLv()); return true; };
L.source = id => { if (D.START.includes(id)) return 'Nhân vật khởi đầu'; const s = Object.keys(D.JOIN).find(k => D.JOIN[k] === id); return (s ? `Thắng lần đầu màn ${s}, hoặc đủ` : 'Đủ') + ` ${UNLOCK} mảnh (Cửa hàng)`; };

// ----- Trang bị -----
L.giveItem = (slot, tier) => { const it = { id: L.S.nid++, slot, tier, lv: 0 }; L.S.items.push(it); return it; };
L.wearer = iid => Object.keys(L.S.heroes).find(h => Object.values(L.S.heroes[h].gear).includes(iid));
L.equip = (hid, iid) => { const it = L.S.items.find(i => i.id === iid), w = L.wearer(iid), h = L.S.heroes[hid]; if (w) delete L.S.heroes[w].gear[it.slot]; h.gear[it.slot] = iid; };
L.unequip = (hid, slot) => { delete L.S.heroes[hid].gear[slot]; };
L.autoEquip = hid => { let n = 0; for (const s in D.GEAR) { const cur = L.S.items.find(i => i.id === L.S.heroes[hid].gear[s]); const best = L.S.items.filter(i => i.slot === s && (!L.wearer(i.id) || L.wearer(i.id) === hid)).sort((a, b) => L.gearVal(b) - L.gearVal(a))[0]; if (best && best !== cur) { L.equip(hid, best.id); n++; } } return n; };
L.eqCost = it => ({ eq: 2 + it.lv * it.tier, gold: 100 * it.tier * (it.lv + 1) });
L.upItem = iid => { const it = L.S.items.find(i => i.id === iid), c = L.eqCost(it); if (it.lv >= 10 || L.S.eq < c.eq || L.S.gold < c.gold) return false; L.S.eq -= c.eq; L.S.gold -= c.gold; it.lv++; count('equp'); return true; };
L.sellItem = iid => { const it = L.S.items.find(i => i.id === iid); if (!it || L.wearer(iid)) return 0; L.S.items = L.S.items.filter(i => i !== it); const v = 2 + it.tier * 2 + it.lv * 2; L.S.eq += v; return v; };

// ----- Đội hình -----
L.place = (id, pos) => {
  const T = L.S.team, me = T.find(t => t.id === id), at = T.find(t => t.pos === pos);
  if (me && at && me !== at) { at.pos = me.pos; me.pos = pos; } else if (me) me.pos = pos;
  else if (at) at.id = id; else if (T.length < 5) T.push({ id, pos }); else return false; return true;
};
L.remove = id => { if (L.S.team.length < 2) return false; L.S.team = L.S.team.filter(t => t.id !== id); return true; };
L.autoTeam = foeEl => {
  const sc = id => { const h = D.HERO[id], p = L.power(id); let m = 1; for (const e of foeEl || []) m += (B.elMul(h.el, e) - B.elMul(e, h.el)) * .5 / foeEl.length; return p * m; };
  const ids = Object.keys(L.S.heroes).sort((a, b) => sc(b) - sc(a)), T = [], by = r => ids.find(i => D.HERO[i].role === r && !T.includes(i));
  for (const r of ['Tank', 'Support']) { const x = by(r); if (x) T.push(x); }
  for (const i of ids) if (T.length < 5 && !T.includes(i) && D.HERO[i].role !== 'Tank' && D.HERO[i].role !== 'Support') T.push(i);
  for (const i of ids) if (T.length < 5 && !T.includes(i)) T.push(i);
  const pref = { Tank: [3, 0, 6], Warrior: [0, 6, 3, 1, 7, 4], Support: [4, 1, 7, 5], Mage: [5, 2, 8, 4], Assassin: [2, 8, 5, 1] }, used = {};
  L.S.team = T.map(id => { const pos = pref[D.HERO[id].role].concat([0, 1, 2, 3, 4, 5, 6, 7, 8]).find(p => !used[p]); used[pos] = 1; return { id, pos }; });
};

// ----- Chiến dịch -----
const ids = []; for (let c = 1; c <= 6; c++) for (let s = 1; s <= 10; s++) ids.push(c + '-' + s);
L.ids = ids;
L.open = id => { const i = ids.indexOf(id); return i === 0 || !!L.S.clear[ids[i - 1]]; };
L.nextStage = () => ids.find(i => !L.S.clear[i]) || '6-10';
L.dropHero = st => { const el = D.CH[st.c - 1].el, p = D.HEROES.filter(h => el === 'X' ? D.RAR[h.rar].i > 2 : h.el === el); return p[(st.s - 1) % p.length].id; };
L.xpNeed = l => 40 + l * 22;
L.fight = id => {        // trả về kết quả trận kèm phần thưởng đã cộng
  L.roll(); const S = L.S, st = D.stage(id); if (!L.open(id) || S.sta < st.cost || !S.team.length) return null;
  const seed = Math.floor(Math.random() * 2 ** 31), r = B.simulate({ team: L.teamFull(), stage: id, seed });
  if (S.sta >= STA_MAX) S.staT = L.now();
  S.sta -= r.win ? st.cost : 1; count('fight');
  r.reward = []; const give = (k, n, x) => { if (!n) return; const same = r.reward.find(q => q.k === k && q.x === x); if (same) same.n += n; else r.reward.push({ k, n, x }); if (k === 'shard') S.shards[x] = (S.shards[x] || 0) + n; else S[k] += n; };
  if (r.win) {
    const first = !S.clear[id]; r.first = first;
    count('win'); if (st.boss) { count('boss'); if (!r.dead) count('flawless'); }
    S.clear[id] = Math.max(S.clear[id] || 0, r.stars);
    give('gold', st.gold); give('exp', st.exp); give('shard', st.boss ? 6 : 3, L.dropHero(st)); give('eq', 1 + (st.i / 15 | 0));
    if (st.s === 8 || st.boss) give('evo', st.boss ? 4 : 2);
    if (st.boss) give('coin', 10);
    if (first) give('gem', st.boss ? 50 : 10);
    if (first && st.boss) give('evo', 6);
    if (st.s === 4 || st.s === 8 || st.boss || Math.random() < .12) { const tier = Math.min(5, 1 + (st.i / 13 | 0) + (st.boss ? 1 : 0)), sl = Object.keys(D.GEAR)[Math.random() * 4 | 0]; r.reward.push({ k: 'item', n: 1, x: L.giveItem(sl, tier) }); }
    if (first && st.join) { if (S.heroes[st.join]) give('shard', UNLOCK, st.join); else { S.heroes[st.join] = hero(st.join, joinLv()); r.join = st.join; if (S.team.length < 5) { const f = [0, 6, 1, 7, 2, 8, 3, 4, 5], bk = [2, 8, 5, 1, 7, 4, 0, 6, 3]; S.team.push({ id: st.join, pos: (['Mage', 'Assassin'].includes(D.HERO[st.join].role) ? bk : f).find(p => !S.team.some(t => t.pos === p)) }); } } }
    r.xp = 12 + st.i; S.xp += r.xp; while (S.xp >= L.xpNeed(S.lv)) { S.xp -= L.xpNeed(S.lv); S.lv++; S.gem += 20; S.sta = Math.max(S.sta, STA_MAX); r.lvup = S.lv; }
  }
  L.save(); return r;
};

// ----- Nhiệm vụ (GDD 8.2) -----
const own = () => Object.keys(L.S.heroes).length;
L.MIS = {
  main: D.CH.map((c, i) => ({ id: 'm' + i, n: i < 5 ? `Khôi phục Thần Thạch ${D.EL[c.el].n}: đánh bại ${D.BOSS[i].n}` : `Đánh bại ${D.BOSS[i].n}`, need: 1, v: () => L.S.clear[i + 1 + '-10'] ? 1 : 0, rw: { gem: 60, evo: 4 + i * 2, gold: 1500 * (i + 1) } })),
  day: [['d1', 'Chiến đấu 5 trận', 5, 'fight', { gold: 600, exp: 400 }], ['d2', 'Nâng cấp nhân vật 1 lần', 1, 'up', { gold: 400, eq: 3 }], ['d3', 'Đánh bại Boss 1 lần', 1, 'boss', { evo: 2, coin: 5 }]].map(a => ({ id: a[0], n: a[1], need: a[2], v: () => L.S.day.c[a[3]] || 0, rw: a[4] })).concat({ id: 'd4', n: 'Nhận thưởng 3 nhiệm vụ ngày', need: 3, v: () => ['d1', 'd2', 'd3'].filter(i => L.S.day.claimed[i]).length, rw: { gem: 30, sta: 20 } }),
  week: [['w1', 'Thắng 30 màn', 30, 'win', { gem: 60, exp: 3000 }], ['w2', 'Đánh bại 5 Boss', 5, 'boss', { evo: 6, coin: 20 }], ['w3', 'Nâng cấp trang bị 5 lần', 5, 'equp', { eq: 25, gold: 3000 }]].map(a => ({ id: a[0], n: a[1], need: a[2], v: () => L.S.wk.c[a[3]] || 0, rw: a[4] })),
  ach: [
    { id: 'a1', n: 'Sở hữu 10 nhân vật', need: 10, v: own, rw: { gem: 80 } }, { id: 'a2', n: 'Có nhân vật đủ 5 hệ', need: 5, v: () => new Set(Object.keys(L.S.heroes).map(i => D.HERO[i].el)).size, rw: { gem: 50 } },
    { id: 'a3', n: 'Đạt cấp tài khoản 10', need: 10, v: () => L.S.lv, rw: { gem: 80, evo: 6 } }, { id: 'a4', n: 'Thắng Boss không mất nhân vật nào', need: 1, v: () => L.S.tot.flawless || 0, rw: { gem: 50, coin: 15 } },
    { id: 'a5', n: 'Sở hữu cả 25 nhân vật', need: 25, v: own, rw: { gem: 300, evo: 20 } }, { id: 'a6', n: 'Đạt 3 sao ở 30 màn', need: 30, v: () => Object.values(L.S.clear).filter(x => x === 3).length, rw: { gem: 150, eq: 40 } },
  ],
};
const box = t => t === 'day' ? L.S.day.claimed : t === 'week' ? L.S.wk.claimed : L.S.claimed;
L.misState = (t, m) => box(t)[m.id] ? 2 : m.v() >= m.need ? 1 : 0;
L.claim = (t, id) => { L.roll(); const m = L.MIS[t].find(x => x.id === id); if (!m || L.misState(t, m) !== 1) return null; box(t)[id] = 1; L.grant(m.rw); L.save(); return m.rw; };
L.grant = rw => { for (const k in rw) L.S[k] += rw[k]; };
L.misReady = () => Object.keys(L.MIS).some(t => L.MIS[t].some(m => L.misState(t, m) === 1));
L.LOGIN = [{ gold: 500 }, { exp: 600 }, { gem: 50 }, { evo: 4 }, { eq: 15 }, { coin: 15 }, { gem: 120, evo: 6 }];
L.loginReady = () => L.S.login.last !== today();
L.takeLogin = () => { if (!L.loginReady()) return null; const g = L.LOGIN[L.S.login.n % 7]; L.S.login = { n: L.S.login.n + 1, last: today() }; L.grant(g); L.save(); return g; };

// ----- Cửa hàng đổi vật phẩm (GDD 9.3), giá cố định, không quay thưởng -----
const SHC = { N: 60, R: 90, SR: 130, SSR: 190, UR: 260 };   // giá 5 mảnh, bằng vàng x10
L.SHOP = {
  gold: [{ id: 'g1', n: 'Bình EXP nhỏ', give: { exp: 500 }, cost: { gold: 500 }, max: 5 }, { id: 'g2', n: 'Bình EXP lớn', give: { exp: 3000 }, cost: { gold: 2600 }, max: 3 }, { id: 'g3', n: 'Túi đá trang bị', give: { eq: 10 }, cost: { gold: 900 }, max: 3 }, { id: 'g4', n: 'Đá tiến hóa', give: { evo: 2 }, cost: { gold: 2500 }, max: 2 }, { id: 'g5', n: 'Trà hồi năng lượng', give: { sta: 30 }, cost: { gem: 30 }, max: 3 }, { id: 'g6', n: 'Rương vàng', give: { gold: 3000 }, cost: { gem: 40 }, max: 5 }],
  boss: [{ id: 'b1', n: 'Đá tiến hóa', give: { evo: 5 }, cost: { coin: 15 }, max: 3 }, { id: 'b2', n: 'Bao đá trang bị', give: { eq: 30 }, cost: { coin: 15 }, max: 2 }, { id: 'b3', n: 'Mảnh Táo Vàng', shard: 'taovang', num: 10, cost: { coin: 20 }, max: 2 }, { id: 'b4', n: 'Mảnh Cam Hỏa Long', shard: 'camhoa', num: 10, cost: { coin: 20 }, max: 2 }, { id: 'b5', n: 'Mảnh Mít Bách Chiến', shard: 'mit', num: 10, cost: { coin: 12 }, max: 2 }],
};
L.shopList = t => t === 'shard' ? D.HEROES.map(h => ({ id: 's' + h.id, n: 'Mảnh ' + h.n, shard: h.id, num: 5, cost: { gold: SHC[h.rar] * 10 }, max: 2 }))
  : t === 'gear' ? Object.keys(D.GEAR).map(s => { const tier = Math.min(4, 1 + (Object.keys(L.S.clear).length / 14 | 0)); return { id: 'e' + s, n: D.GEAR[s].names[tier - 1], item: s, tier, cost: { gold: 900 * tier * tier }, max: 2 }; }) : L.SHOP[t];
L.bought = id => L.S.day.buy[id] || 0;
L.canBuy = o => L.bought(o.id) < o.max && Object.keys(o.cost).every(k => L.S[k] >= o.cost[k]);
L.buy = (t, id) => { L.roll(); const o = L.shopList(t).find(x => x.id === id); if (!o || !L.canBuy(o)) return null; for (const k in o.cost) L.S[k] -= o.cost[k]; L.S.day.buy[id] = L.bought(id) + 1; if (o.give) L.grant(o.give); if (o.shard) L.S.shards[o.shard] = (L.S.shards[o.shard] || 0) + o.num; if (o.item) L.giveItem(o.item, o.tier); L.save(); return o; };

if (node) module.exports = L; else root.L = L;
})(this);

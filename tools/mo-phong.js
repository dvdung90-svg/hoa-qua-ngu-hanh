// Chơi tự động cả chiến dịch bằng đúng luật của game để kiểm tra cân bằng.
// Chạy: node tools/mo-phong.js [số lần]
const L = require('../game/js/logic.js'), D = require('../game/js/data.js'), B = require('../game/js/battle.js');
const N = +process.argv[2] || 10, rows = {}; let stuck = 0, totalF = [], used = {};
function grow() {
  const S = L.S, ids = S.team.map(t => t.id);
  for (const id of ids) { L.autoEquip(id); while (L.starUp(id)); while (L.evolve(id)); }
  for (;;) { const id = ids.slice().sort((a, b) => S.heroes[a].lv - S.heroes[b].lv).find(L.canLv); if (!id) break; L.levelUp(id); if (L.canEvo(id)) L.evolve(id); }
  for (const id of ids) for (const g of Object.values(S.heroes[id].gear)) if (S.gold > 3000) L.upItem(g);
  for (const t in L.MIS) L.MIS[t].forEach(m => L.claim(t, m.id));
}
for (let n = 0; n < N; n++) {
  L.S = L.fresh(); let fights = 0;
  for (const id of L.ids) {
    const st = D.stage(id); let tries = 0, r;
    do {
      L.S.sta = 60; L.autoTeam(st.foes.map(f => f.el).filter(e => e !== 'X')); grow();
      r = L.fight(id); fights++; tries++;
      const o = rows[id] = rows[id] || { t: 0, w: 0, a: 0, star: 0, lv: 0, p: 0, fp: L.foePower(st) };
      o.t++; o.a += r.acts;
      if (r.win) { o.w++; o.star += r.stars; o.lv += L.S.team.reduce((a, t) => a + L.S.heroes[t.id].lv, 0) / L.S.team.length; o.p += L.teamPower(); L.S.team.forEach(t => used[t.id] = (used[t.id] || 0) + 1); }
      else { const i = L.ids.indexOf(id), f = L.ids[Math.max(0, i - 1 - (tries % 3))]; for (let q = 0; q < 2 && i; q++) { L.S.sta = 60; L.fight(f); fights++; } }
    } while (!r.win && tries < 40);
    if (!r.win) { stuck++; console.log('KẸT ở', id); break; }
  }
  totalF.push(fights);
}
console.log('màn   thử/thắng  hành động  sao  cấp  lực đội/địch');
for (const id in rows) { const o = rows[id]; console.log(id.padEnd(5), (o.t / o.w).toFixed(2).padStart(6), (o.a / o.t).toFixed(0).padStart(9), (o.star / o.w).toFixed(1).padStart(8), (o.lv / o.w).toFixed(0).padStart(5), String(Math.round(o.p / o.w)).padStart(8), '/', o.fp); }
console.log('Số trận để phá đảo:', totalF.join(' '), '| kẹt:', stuck);
console.log(Object.entries(used).sort((a, b) => b[1] - a[1]).map(x => x.join(':')).join(' '));

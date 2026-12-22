/* Dữ liệu game: nhân vật, quái, Boss, màn chơi. Sửa số ở đây để cân bằng game. */
(function (root) {
'use strict';

// ---------- Ngũ Hành (GDD mục 5) ----------
const EL = {
  K: { n: 'Kim',  c: '#f2b705', d: '#8a5a00', l: '#fff0b3' },
  M: { n: 'Mộc',  c: '#4caf3d', d: '#1d5c22', l: '#d5f2c0' },
  T: { n: 'Thủy', c: '#2e9be6', d: '#0f4a80', l: '#cdeaff' },
  H: { n: 'Hỏa',  c: '#f0532d', d: '#8c1f10', l: '#ffd9c4' },
  D: { n: 'Thổ',  c: '#b9803f', d: '#5f3b16', l: '#f1ddbd' },
  X: { n: 'Hỗn Độn', c: '#8b4bd6', d: '#3a1670', l: '#e5d3ff' },
};
const BEATS = { K: 'M', M: 'D', D: 'T', T: 'H', H: 'K' };           // tương khắc
const FEEDS = { M: 'H', H: 'D', D: 'K', K: 'T', T: 'M' };           // tương sinh
const LINK = {                                                       // hệ được sinh nhận gì khi đứng cạnh
  H: { k: 'atk', v: .10, d: '+10% ATK' },
  D: { k: 'def', v: .15, d: '+15% DEF' },
  K: { k: 'def', v: .15, d: '+15% DEF' },
  T: { k: 'en', v: .25, d: '+25% năng lượng nhận' },
  M: { k: 'heal', v: .20, d: '+20% hồi phục' },
};
const RESO = [0, 0, .05, .10, .15, .20];
const RESO5 = {
  K: 'Đòn đánh xuyên thêm 15% DEF', M: 'Hồi 4% HP mỗi lượt', T: 'Đòn thường có 20% làm chậm',
  H: 'Đòn thường có 20% gây thiêu đốt', D: 'Vào trận có lá chắn bằng 15% HP',
};
const ROLE = {
  Tank: { n: 'Tank', main: ['hp', 'def'] }, Warrior: { n: 'Warrior', main: ['atk', 'hp'] },
  Assassin: { n: 'Assassin', main: ['atk', 'spd'] }, Mage: { n: 'Mage', main: ['atk', 'spd'] },
  Support: { n: 'Support', main: ['hp', 'spd'] },
};
const RAR = {
  N: { n: 'Thường', c: '#8b9590', star: 1, i: 0 }, R: { n: 'Hiếm', c: '#2f86c9', star: 2, i: 1 },
  SR: { n: 'Siêu hiếm', c: '#8c45c9', star: 2, i: 2 }, SSR: { n: 'Huyền thoại', c: '#e58a00', star: 3, i: 3 },
  UR: { n: 'Thần thoại', c: '#e0265c', star: 3, i: 4 },
};
const TACTIC = {
  near: ['Gần nhất', 'Đánh mục tiêu gần nhất'], low: ['Máu thấp', 'Ưu tiên mục tiêu yếu máu nhất'],
  dmg: ['Nguy hiểm', 'Ưu tiên kẻ có ATK cao nhất'], back: ['Hàng sau', 'Nhắm tuyến sau trước'],
  rand: ['Ngẫu nhiên', 'Chọn mục tiêu bất kỳ'],
};

// ---------- 25 nhân vật (GDD mục 3.3, 4.2, 14.1) ----------
// Hiệu ứng: dmg/heal/shield/buff/st. tgt địch: one front back lane all rand; đồng đội: self low team
const dmg = (tgt, m, st, n, p) => ({ t: 'dmg', tgt, m, st, n, p });
const heal = (tgt, m) => ({ t: 'heal', tgt, m });
const shield = (tgt, v) => ({ t: 'shield', tgt, v });
const buff = (tgt, s, v, n) => ({ t: 'buff', tgt, s, v, n });
const st = (tgt, s, n, p) => ({ t: 'st', tgt, st: s, n, p });

const HEROES = [
  // Kim
  ['saurieng', 'Sầu Riêng Kim Giáp', 'K', 'Tank', 'SR', 2000, 180, 350, 80, 'Gai Vàng Hộ Thể', [shield('team', .12), st('self', 'reflect', 3)], { t: 'reflect', v: .15, n: 'Vỏ Gai' }, 'Ngoại hình gai góc nhưng tốt bụng nhất đội.'],
  ['chuoikiem', 'Chuối Thiết Kiếm', 'K', 'Warrior', 'N', 1450, 250, 190, 102, 'Nhất Kiếm Bóc Vỏ', [dmg('one', 2.6)], { t: 'pierce', v: .2, n: 'Kiếm Sắc' }, 'Luyện kiếm từ lúc còn xanh.'],
  ['mit', 'Mít Bách Chiến', 'K', 'Warrior', 'R', 1700, 245, 230, 92, 'Bách Múi Liên Hoàn', [dmg('rand', 1.0, null, 4)], { t: 'grow', v: .04, n: 'Càng Đánh Càng Hăng' }, 'Trăm trận chưa từng bỏ chạy.'],
  ['lengan', 'Lê Ngân Thuẫn', 'K', 'Support', 'R', 1550, 165, 240, 98, 'Ngân Quang Thuẫn', [shield('team', .13), buff('team', 'def', .2, 2)], { t: 'aura', s: 'def', v: .08, n: 'Hào Quang Bạc' }, 'Chiếc khiên bạc soi được cả lòng người.'],
  ['taovang', 'Táo Vàng', 'K', 'Assassin', 'SSR', 1150, 325, 130, 132, 'Kim Quang Trảm', [dmg('back', 1.9), buff('self', 'spd', .25, 2)], { t: 'crit', v: .3, n: 'Điểm Yếu Lộ Diện' }, 'Ánh vàng lóe lên, trận đấu đã xong.'],
  // Mộc
  ['duahau', 'Dưa Hấu Sinh Mệnh', 'M', 'Support', 'SR', 1500, 160, 180, 100, 'Dòng Nước Mát Lành', [heal('team', 1.7)], { t: 'regen', v: .03, n: 'Mầm Sống' }, 'Luôn hỏi cả đội đã uống nước chưa.'],
  ['taoluc', 'Táo Lục Bảo', 'M', 'Warrior', 'N', 1500, 235, 200, 100, 'Lục Bảo Quyền', [dmg('one', 2.3), heal('self', 1.2)], { t: 'leech', v: .15, n: 'Hút Nhựa' }, 'Chua một chút, khỏe thì nhiều.'],
  ['lethanh', 'Lê Thanh Diệp', 'M', 'Mage', 'R', 1080, 285, 125, 115, 'Bão Lá Xanh', [dmg('all', 1.05, 'root', 1, .3)], { t: 'startEn', v: 30, n: 'Hít Thở Sâu' }, 'Gọi gió bằng một chiếc lá.'],
  ['xoai', 'Xoài Thần Mộc', 'M', 'Assassin', 'UR', 1250, 365, 145, 134, 'Thần Mộc Xuyên Tâm', [dmg('low', 3.2), heal('team', .5)], { t: 'execute', v: .4, n: 'Mùa Thu Hoạch' }, 'Người canh giữ cây xoài nghìn năm.'],
  ['kiwi', 'Kiwi Trường Sinh', 'M', 'Support', 'SSR', 1550, 180, 190, 108, 'Trường Sinh Chú', [heal('team', 1.4), st('team', 'regen', 2)], { t: 'aura', s: 'hp', v: .08, n: 'Tuổi Thọ Dài Lâu' }, 'Không ai biết Kiwi bao nhiêu tuổi.'],
  // Thủy
  ['vietquat', 'Việt Quất Băng Pháp', 'T', 'Mage', 'SR', 1000, 300, 120, 120, 'Bão Tuyết Tinh Nghịch', [dmg('front', 1.5, 'freeze', 1, .55)], { t: 'slowHit', v: .25, n: 'Hơi Lạnh' }, 'Thông minh, hay bày trò, chuyên đóng băng.'],
  ['nho', 'Nho Thủy Ảnh', 'T', 'Assassin', 'R', 1050, 290, 120, 130, 'Phân Thân Chùm Nho', [dmg('rand', .95, null, 4)], { t: 'dodge', v: .18, n: 'Bóng Nước' }, 'Một quả, hai quả... rốt cuộc có mấy quả?'],
  ['dua', 'Dừa Đại Dương', 'T', 'Tank', 'SR', 2250, 180, 340, 78, 'Sóng Thần Vỏ Cứng', [shield('self', .25), dmg('front', 1.1, 'slow', 2, 1)], { t: 'startSh', v: .15, n: 'Vỏ Dừa' }, 'Trôi qua ba đại dương vẫn chưa nứt vỏ.'],
  ['man', 'Mận Băng Sương', 'T', 'Mage', 'N', 1020, 265, 118, 114, 'Sương Giá', [dmg('all', .95, 'slow', 2, .5)], { t: 'slowHit', v: .2, n: 'Phấn Sương' }, 'Lớp phấn trắng kia là sương thật đấy.'],
  ['camthuy', 'Cam Thủy Linh', 'T', 'Support', 'SR', 1400, 185, 170, 112, 'Suối Vitamin', [heal('team', 1.15), { t: 'energy', tgt: 'team', v: 20 }], { t: 'startEn', v: 35, n: 'Tràn Năng Lượng' }, 'Tinh linh nước trong múi cam.'],
  // Hỏa
  ['dau', 'Dâu Tây Hỏa Vương', 'H', 'Mage', 'SSR', 1200, 350, 100, 120, 'Hỏa Long Kích', [dmg('front', 2.2, 'burn', 2, 1)], { t: 'rage', v: .2, thr: .4, n: 'Ngọn Lửa Bất Diệt' }, 'Đội trưởng nhiệt huyết, luôn xông lên đầu tiên.'],
  ['ot', 'Ớt Đỏ Cuồng Nộ', 'H', 'Warrior', 'N', 1350, 270, 160, 108, 'Cay Xé Lưỡi', [dmg('one', 2.2, 'burn', 2, 1)], { t: 'rage', v: .3, thr: .5, n: 'Nóng Tính' }, 'Đừng gọi là quả nhỏ.'],
  ['thanhlong', 'Thanh Long Hỏa Diệm', 'H', 'Assassin', 'SR', 1120, 315, 125, 128, 'Long Trảo', [dmg('back', 1.7, 'burn', 2, .7)], { t: 'crit', v: .22, n: 'Mắt Rồng' }, 'Vảy rồng thật, lửa rồng cũng thật.'],
  ['daonhat', 'Đào Nhật Viêm', 'H', 'Support', 'R', 1380, 190, 165, 110, 'Mặt Trời Nhỏ', [buff('team', 'atk', .22, 2), heal('team', .7)], { t: 'aura', s: 'atk', v: .06, n: 'Nắng Ấm' }, 'Ở đâu có Đào, ở đó hết lạnh.'],
  ['camhoa', 'Cam Hỏa Long', 'H', 'Warrior', 'SSR', 1550, 315, 185, 110, 'Cam Long Phún Hỏa', [dmg('lane', 2.4, 'burn', 2, 1)], { t: 'leech', v: .15, n: 'Huyết Cam' }, 'Cam ruột đỏ mang dòng máu rồng.'],
  // Thổ
  ['bingo', 'Bí Ngô Đại Địa', 'D', 'Tank', 'SR', 2500, 180, 400, 70, 'Thành Lũy Bí Ngô', [shield('team', .1), shield('self', .15), st('front', 'taunt', 2, 1)], { t: 'regen', v: .02, n: 'Rễ Sâu' }, 'Đứng đâu, nơi đó thành bức tường.'],
  ['khoai', 'Khoai Lang Thạch Giáp', 'D', 'Tank', 'N', 2200, 170, 350, 76, 'Thạch Giáp', [shield('self', .3), buff('self', 'def', .3, 3), st('front', 'taunt', 2, 1)], { t: 'startSh', v: .12, n: 'Lớp Đất Dày' }, 'Hiền lành, bền bỉ, no lâu.'],
  ['daokim', 'Đào Kim Sơn', 'D', 'Warrior', 'SR', 1750, 275, 235, 96, 'Kim Sơn Giáng', [dmg('one', 2.4, 'stun', 1, .6)], { t: 'pierce', v: .25, n: 'Phá Núi' }, 'Hạt đào cứng hơn cả đá núi.'],
  ['chuoida', 'Chuối Thạch Quyền', 'D', 'Warrior', 'R', 1700, 250, 225, 94, 'Địa Chấn Quyền', [dmg('front', 1.6, 'stun', 1, .3)], { t: 'grow', v: .04, n: 'Khởi Động' }, 'Hai nắm đấm đá, một trái tim mềm.'],
  ['mangcut', 'Măng Cụt Hộ Vệ', 'D', 'Support', 'SSR', 1700, 180, 250, 100, 'Vương Miện Hộ Mệnh', [shield('team', .16), { t: 'cleanse', tgt: 'team' }, heal('low', 1.5)], { t: 'aura', s: 'def', v: .1, n: 'Nữ Hoàng Trái Cây' }, 'Vỏ dày để che chở phần ngọt bên trong.'],
].map(a => ({ id: a[0], n: a[1], el: a[2], role: a[3], rar: a[4], hp: a[5], atk: a[6], def: a[7], spd: a[8], skill: { n: a[9], e: a[10] }, pas: a[11], lore: a[12] }));
const HERO = Object.fromEntries(HEROES.map(h => [h.id, h]));

// ---------- Quái ----------
const MOB_NAME = {
  K: { Tank: 'Giáp Rỉ', Warrior: 'Kiếm Cùn', Assassin: 'Phi Đao', Mage: 'Linh Đồng', Support: 'Chuông Vỡ' },
  M: { Tank: 'Gốc Mục', Warrior: 'Dây Gai', Assassin: 'Ong Độc', Mage: 'Nấm Mê', Support: 'Lá Úa' },
  T: { Tank: 'Rùa Băng', Warrior: 'Cua Kẹp', Assassin: 'Cá Nhọn', Mage: 'Sứa Lạnh', Support: 'Bọt Sương' },
  H: { Tank: 'Than Lì', Warrior: 'Quỷ Lửa', Assassin: 'Tàn Bay', Mage: 'Đèn Ma', Support: 'Khói Đen' },
  D: { Tank: 'Tảng Lăn', Warrior: 'Đấm Đá', Assassin: 'Bọ Cát', Mage: 'Tượng Đất', Support: 'Sỏi Con' },
};
const MOB = {
  Tank: { hp: 1700, atk: 150, def: 260, spd: 74, skill: { n: 'Gồng Mình', e: [shield('self', .2)] } },
  Warrior: { hp: 1250, atk: 205, def: 160, spd: 92, skill: { n: 'Cú Đập Mạnh', e: [dmg('one', 1.9)] } },
  Assassin: { hp: 850, atk: 235, def: 95, spd: 118, skill: { n: 'Lao Vút', e: [dmg('back', 1.3)] } },
  Mage: { hp: 820, atk: 220, def: 90, spd: 104, skill: { n: 'Luồng Hỗn Độn', e: [dmg('all', .75)] } },
  Support: { hp: 1050, atk: 140, def: 130, spd: 96, skill: { n: 'Thì Thầm Bóng Tối', e: [heal('team', 1.1)] } },
};

// ---------- Boss (GDD mục 7.2, 7.3) ----------
const BOSS = [
  { id: 'b0', n: 'Thiết Giáp Ma Vương', el: 'K', hp: 7600, atk: 230, def: 420, spd: 86, pas: { t: 'reflect', v: .12, n: 'Giáp Phản Chấn' },
    skill: { n: 'Thiết Chùy Giáng', e: [dmg('front', 1.7), st('self', 'reflect', 2)] },
    p2: { n: 'Khóa Giáp', e: [shield('self', .12)] }, tip: 'Hỏa khắc Kim: đưa Dâu Tây hoặc Ớt vào đội.' },
  { id: 'b1', n: 'Cổ Thụ Hắc Ám', el: 'M', hp: 8600, atk: 225, def: 260, spd: 84, pas: { t: 'regen', v: .012, n: 'Nhựa Đen' },
    skill: { n: 'Rễ Trói', e: [dmg('all', 1.0, 'root', 1, .5)] },
    p2: { n: 'Nảy Mầm', e: [heal('self', 4)], summon: 'Support' }, tip: 'Kim khắc Mộc. Cần sát thương dồn để thắng tốc độ hồi máu.' },
  { id: 'b2', n: 'Hải Long Băng Vực', el: 'T', hp: 8200, atk: 255, def: 240, spd: 100, pas: { t: 'slowHit', v: .4, n: 'Hơi Thở Băng' },
    skill: { n: 'Băng Vực', e: [dmg('front', 1.5, 'freeze', 1, .6)] },
    p2: { n: 'Triều Dâng', e: [dmg('all', .8, 'slow', 2, 1)] }, tip: 'Thổ khắc Thủy. Hồi máu và giải trạng thái rất đáng giá.' },
  { id: 'b3', n: 'Hỏa Diệm Ma Thần', el: 'H', hp: 8000, atk: 268, def: 230, spd: 96, pas: { t: 'crit', v: .15, n: 'Lửa Bùng' },
    skill: { n: 'Biển Lửa', e: [dmg('all', 1.35, 'burn', 2, 1)] },
    p2: { n: 'Triệu Hồi Dung Nham', e: [dmg('back', 1.1, 'burn', 2, 1)], summon: 'Mage' }, tip: 'Thủy khắc Hỏa. Tránh dựa hoàn toàn vào hệ Kim.' },
  { id: 'b4', n: 'Sơn Thần Cự Thạch', el: 'D', hp: 8800, atk: 245, def: 330, spd: 74, pas: { t: 'startSh', v: .08, n: 'Vỏ Đá' },
    skill: { n: 'Lở Núi', e: [dmg('front', 1.9, 'stun', 1, .4)] },
    p2: { n: 'Tái Tạo Vỏ Đá', e: [shield('self', .16)] }, tip: 'Mộc khắc Thổ. Boss nhiều máu, hãy canh thời gian.' },
  { id: 'b5', n: 'Hỗn Độn Chi Vương', el: 'X', hp: 8300, atk: 246, def: 260, spd: 100, pas: { t: 'shift', n: 'Vạn Tướng' },
    skill: { n: 'Ngũ Hành Đảo Lộn', e: [dmg('all', 1.3, 'burn', 2, .5)] },
    p2: { n: 'Xé Rách Không Gian', e: [dmg('back', 1.2, 'stun', 1, .4), shield('self', .08)], summon: 'Assassin' }, tip: 'Boss đổi hệ sau mỗi lần tung chiêu. Đội đủ 5 hệ là an toàn nhất.' },
];

// ---------- Chương (GDD mục 2.3, 8.1) ----------
const CH = [
  { n: 'Kim Linh', sub: 'Giải cứu Kim Linh', el: 'K', mix: ['K', 'K', 'K', 'M'], intro: [['dau', 'Thần Thạch Kim đã tắt sáng. Cả thành phố vàng chìm trong bóng tối!'], ['saurieng', 'Kim Linh là quê tôi. Để tôi đi trước, gai của tôi còn cứng lắm.'], ['dau', 'Lửa làm mềm sắt thép. Cả đội, theo tôi!']], out: 'Thần Thạch Kim sáng trở lại. Những mái nhà vàng của Kim Linh lại lấp lánh.' },
  { n: 'Thanh Mộc', sub: 'Khôi phục Thanh Mộc', el: 'M', mix: ['M', 'M', 'M', 'D'], intro: [['duahau', 'Khu rừng đang héo. Mọi người nhớ uống nước nhé, đường còn dài.'], ['chuoikiem', 'Gỗ mục thì cần kiếm sắc. Phần này để tôi.']], out: 'Thần Thạch Mộc nảy mầm. Cả thảo nguyên xanh lại chỉ sau một đêm.' },
  { n: 'Thủy Nguyệt', sub: 'Khám phá Thủy Nguyệt', el: 'T', mix: ['T', 'T', 'T', 'H'], intro: [['vietquat', 'Băng đảo! Ai trượt ngã trước sẽ phải nấu cơm tối nhé.'], ['bingo', 'Đất chặn được nước. Mọi người đứng sau tôi.']], out: 'Thần Thạch Thủy tan băng. Trăng lại soi bóng trên mặt biển Thủy Nguyệt.' },
  { n: 'Hỏa Diệm', sub: 'Giải phóng Hỏa Diệm', el: 'H', mix: ['H', 'H', 'H', 'K'], intro: [['dau', 'Nóng thật, nhưng đây mới là sân nhà của tôi.'], ['vietquat', 'Sân nhà của cậu, nhưng nước mới là thứ dập được lửa đấy.']], out: 'Thần Thạch Hỏa cháy ấm áp. Núi lửa Hỏa Diệm thôi gầm và ngủ yên.' },
  { n: 'Thạch Sơn', sub: 'Khôi phục Thạch Sơn', el: 'D', mix: ['D', 'D', 'D', 'T'], intro: [['bingo', 'Tôi nghe thấy núi đang rên. Có thứ gì đó thức dậy rồi.'], ['duahau', 'Rễ cây nào cũng xuyên được qua đá, chỉ cần đủ kiên nhẫn.']], out: 'Thần Thạch Thổ vững lại. Sa mạc Thạch Sơn ngừng nuốt những ngôi làng.' },
  { n: 'Hỗn Độn', sub: 'Tiến vào vùng đất Hỗn Độn', el: 'X', mix: ['K', 'M', 'T', 'H', 'D'], intro: [['dau', 'Năm viên Thần Thạch đã ở bên ta. Chỉ còn một cánh cửa cuối cùng.'], ['saurieng', 'Đi cùng nhau từ đầu, thì về cũng phải cùng nhau.']], out: 'Hỗn Độn tan biến. Năm vương quốc Hoa Quả lại cùng chung một mùa hè.' },
];
const KIND = { 1: 'Quái thường', 2: 'Quái thường', 3: 'Quái thường', 4: 'Quái tinh anh', 5: 'Quái nâng cấp', 6: 'Quái nâng cấp', 7: 'Quái nâng cấp', 8: 'Thử thách', 9: 'Tiền Boss', 10: 'Boss khu vực' };
// Nhân vật nhận khi thắng lần đầu
const JOIN = {
  '1-2': 'vietquat', '1-4': 'bingo', '1-7': 'chuoikiem', '1-10': 'lengan', '2-3': 'taoluc', '2-6': 'lethanh', '2-10': 'kiwi',
  '3-3': 'man', '3-6': 'nho', '3-10': 'dua', '4-3': 'ot', '4-6': 'daonhat', '4-10': 'thanhlong',
  '5-3': 'khoai', '5-6': 'chuoida', '5-10': 'mangcut', '6-3': 'daokim', '6-6': 'camthuy', '6-10': 'xoai',
};
const START = ['dau', 'saurieng', 'duahau'];

// Sinh màn chơi cố định (cùng mã màn luôn ra cùng đội quái)
function stage(id) {
  const [c, s] = id.split('-').map(Number), ch = CH[c - 1], i = (c - 1) * 10 + s - 1;
  let r = (i * 7919 + 13) >>> 0;
  const rnd = n => (r = (r * 1103515245 + 12345) >>> 0, (r >>> 8) % n);
  const lv = 1 + i * .9;
  const early = Math.min(1, .5 + i * .06);
  const k = (1 + .06 * (lv - 1)) * (1 + .009 * i) * early;
  const E = (role, pos, up = 1, tag) => {
    const el = ch.mix[rnd(ch.mix.length)], b = MOB[role];
    return { id: 'm_' + role + '_' + el, n: (tag ? tag + ' ' : '') + MOB_NAME[el][role], el, role, pos, elite: !!tag,
      hp: Math.round(b.hp * k * up), atk: Math.round(b.atk * k * (1 + (up - 1) * .35)), def: Math.round(b.def * (1 + .02 * lv)), spd: b.spd + (tag ? 6 : 0), skill: b.skill, pas: null };
  };
  let foes;
  const mid = ['Warrior', 'Mage', 'Support'][rnd(3)], bk = ['Assassin', 'Mage'][rnd(2)];
  if (s === 10) {
    const b = BOSS[c - 1], bk2 = k * (c === 1 ? .8 : 1);
    foes = [{ ...b, role: 'Boss', boss: 1, pos: 4, hp: Math.round(b.hp * bk2), atk: Math.round(b.atk * bk2), def: Math.round(b.def * (1 + .02 * lv)) }, E('Warrior', 0, .8), E('Mage', 8, .8)];
  } else if (s === 1) foes = [E('Warrior', 3), E(bk, 5)].concat(i ? [E('Tank', 0), E('Warrior', 6)] : []);
  else if (s === 2) foes = [E('Tank', 3), E('Warrior', 0), E('Mage', 5)].concat(i > 5 ? [E('Assassin', 8)] : []);
  else if (s === 3) foes = [E('Warrior', 0), E('Warrior', 6), E(mid, 4), E(bk, 5)];
  else if (s === 4) foes = [E('Tank', 3, 1.7, 'Đầu Lĩnh'), E('Warrior', 0), E('Support', 5)];
  else if (s === 8) foes = [E('Assassin', 0, 1.1, 'Tinh Nhuệ'), E('Assassin', 6, 1.1, 'Tinh Nhuệ'), E('Mage', 5, 1.1, 'Tinh Nhuệ'), E('Tank', 3)];
  else if (s === 9) foes = [E('Tank', 3, 1.4, 'Hộ Vệ'), E('Warrior', 0), E('Warrior', 6), E('Mage', 5), E('Support', 8)];
  else foes = [E('Tank', 3, .8), E('Warrior', s % 2 ? 0 : 6, .85), E(mid, 4, .85), E(bk, 5, .85), ...(i > 8 ? [E('Assassin', s % 2 ? 8 : 2, .85)] : [])];
  return { id, c, s, i, kind: KIND[s], boss: s === 10, foes, cost: s === 10 ? 8 : 5, join: JOIN[id],
    gold: Math.round((150 + 34 * i) * (s === 10 ? 2 : s === 4 || s === 8 ? 1.4 : 1)), exp: Math.round((130 + 34 * i) * (s === 10 ? 2 : 1)) };
}

const GEAR = {
  weapon: { n: 'Vũ khí', s: 'atk', v: .05, names: ['Que Gỗ', 'Dao Tỉa', 'Kiếm Thép', 'Thương Bạc', 'Thần Binh Ngũ Sắc'] },
  armor: { n: 'Áo giáp', s: 'def', v: .07, names: ['Áo Lá', 'Giáp Vỏ Tre', 'Giáp Đồng', 'Giáp Bạc', 'Thần Giáp Ngũ Sắc'] },
  ring: { n: 'Nhẫn', s: 'spd', v: .02, names: ['Nhẫn Cỏ', 'Nhẫn Hạt', 'Nhẫn Đồng', 'Nhẫn Bạc', 'Nhẫn Ngũ Sắc'] },
  charm: { n: 'Bảo vật', s: 'hp', v: .05, names: ['Hạt Giống', 'Bùa Lá', 'Chuông Nhỏ', 'Ngọc Trăng', 'Mảnh Thần Thạch'] },
};

// ---------- Mô tả tự sinh từ dữ liệu, nên luôn khớp với trận đấu ----------
const TG = { one: 'mục tiêu', front: 'cả hàng trước', back: 'cả hàng sau', lane: 'mọi địch cùng làn', all: 'toàn bộ địch', low: 'địch yếu máu nhất', self: 'bản thân', team: 'cả đội' };
const ST = { burn: 'thiêu đốt', freeze: 'đóng băng', stun: 'choáng', root: 'trói chân', slow: 'làm chậm', regen: 'hồi phục 5% HP mỗi lượt', reflect: 'phản đòn 25%', taunt: 'khiêu khích' };
const SN = { atk: 'ATK', def: 'DEF', spd: 'SPD', hp: 'HP' }, pc = v => Math.round(v * 100) + '%';
function skillText(e) {
  return e.map(x => {
    const al = x.tgt === 'low' ? 'đồng đội yếu máu nhất' : TG[x.tgt];
    if (x.t === 'dmg') return (x.tgt === 'rand' ? `đánh ${x.n} lần ngẫu nhiên, mỗi lần ${pc(x.m)} ATK` : `gây ${pc(x.m)} ATK lên ${TG[x.tgt]}`) + (x.st ? `, ${x.p < 1 ? pc(x.p) + ' ' : ''}${ST[x.st]} ${x.n} lượt` : '');
    if (x.t === 'heal') return `hồi ${pc(x.m)} ATK thành HP cho ${al}`;
    if (x.t === 'shield') return `tạo khiên bằng ${pc(x.v)} HP của mình cho ${al}`;
    if (x.t === 'buff') return `tăng ${pc(x.v)} ${SN[x.s]} cho ${al} trong ${x.n} lượt`;
    if (x.t === 'energy') return `thêm ${x.v} năng lượng cho ${al}`;
    if (x.t === 'cleanse') return `giải hiệu ứng xấu cho ${al}`;
    return `${ST[x.st]} ${al} trong ${x.n} lượt`;
  }).join('; ').replace(/^./, c => c.toUpperCase()) + '.';
}
function pasText(p) {
  const v = p.v;
  return ({
    reflect: `Phản lại ${pc(v)} sát thương nhận vào.`, pierce: `Bỏ qua ${pc(v)} DEF của địch.`, grow: `Mỗi lần hành động tăng ${pc(v)} ATK, tối đa 8 lần.`,
    aura: `Cả đội tăng ${pc(v)} ${SN[p.s]}.`, crit: `${pc(v)} cơ hội gây 160% sát thương.`, regen: `Hồi ${v < .02 ? (v * 100).toFixed(1) + '%' : pc(v)} HP mỗi lượt.`,
    leech: `Hồi HP bằng ${pc(v)} sát thương gây ra.`, startEn: `Vào trận với ${Math.round(v)} năng lượng.`, execute: `Tăng ${pc(v)} sát thương lên địch dưới 40% HP.`,
    slowHit: `Đòn thường có ${pc(v)} làm chậm 2 lượt.`, dodge: `${pc(v)} né đòn.`, startSh: `Vào trận với khiên bằng ${pc(v)} HP.`,
    rage: `Khi HP dưới ${pc(p.thr || 0)}, tăng ${pc(v)} sát thương trong 2 lượt. Một lần mỗi trận.`, shift: 'Đổi hệ sau mỗi lần tung chiêu.',
  })[p.t];
}

const D = { EL, BEATS, FEEDS, LINK, RESO, RESO5, ROLE, RAR, TACTIC, HEROES, HERO, MOB, MOB_NAME, BOSS, CH, JOIN, START, GEAR, ST, stage, skillText, pasText };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.D = D;
})(this);

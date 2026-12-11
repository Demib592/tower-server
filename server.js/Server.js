const http = require('http');
const PORT = process.env.PORT || 10000;
let chats = [];
let poll = null;
let rooms = {};
let leaderboard = [];let codes = {};
let announcement = null;

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.end();
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    try {
      const url = req.url;
      if (url === '/chat' && req.method === 'GET') return res.end(JSON.stringify(chats.slice(-50)));
      if (url === '/chat' && req.method === 'POST') {
        const m = JSON.parse(body || '{}');
        if (m.text) chats.push({ name: m.name || 'Игрок', text: m.text, isAdmin: !!m.isAdmin, time: Date.now() });
        chats = chats.slice(-50);
        return res.end(JSON.stringify({ ok: true }));
      }
      if (url === '/poll' && req.method === 'GET') return res.end(JSON.stringify(poll));
      if (url === '/poll' && req.method === 'POST') {
        const p = JSON.parse(body || '{}');
        if (p.action === 'create') poll = { q: p.q, o1: p.o1, o2: p.o2, v1: 0, v2: 0, voted: [] };
        if (p.action === 'close') poll = null;
        if (p.action === 'vote' && poll) {
          if (!poll.voted.includes(p.name)) {
            if (p.n === 1) poll.v1++; else poll.v2++;
            poll.voted.push(p.name);
          }
        }
        return res.end(JSON.stringify({ ok: true }));
      }
      // ===== КОМНАТЫ 2 ИГРОКА =====
      if (url === '/room/create' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        const code = Math.random().toString(36).substring(2, 6).toUpperCase();
        rooms[code] = { code, host: d.name, players: [d.name], difficulty: 'normal', map: 'map1', started: false, towers: [], coins: {}, skipVotes: [], wave: 1, log: [] };
        rooms[code].coins[d.name] = 500;
        return res.end(JSON.stringify({ code }));
      }
      if (url === '/room/join' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        let r = rooms[d.code];
        if (!r) return res.end(JSON.stringify({ error: 'Нет такой комнаты!' }));
        if (r.players.length >= 2) return res.end(JSON.stringify({ error: 'Комната полная!' }));
        if (!r.players.includes(d.name)) { r.players.push(d.name); r.coins[d.name] = 500; }
        return res.end(JSON.stringify({ ok: true, room: r }));
      }
      if (url.startsWith('/room/') && req.method === 'GET') {
        let code = url.split('/')[2];
        return res.end(JSON.stringify(rooms[code] || null));
      }
      if (url === '/room/update' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        let r = rooms[d.code]; if (!r) return res.end(JSON.stringify({ error: 'no room' }));
        if (d.difficulty) r.difficulty = d.difficulty;
        if (d.map) r.map = d.map;
        if (d.started) r.started = true;
        if (d.tower) {
          // лимит 15 башен на игрока
          let mine = r.towers.filter(t => t.owner === d.name).length;
          if (mine < 15) { r.towers.push(d.tower); r.coins[d.name] -= d.tower.cost || 0; }
        }
        if (d.addCoins) { r.players.forEach(p => r.coins[p] = (r.coins[p] || 0) + d.addCoins); }
        if (d.skipVote) { if (!r.skipVotes.includes(d.name)) r.skipVotes.push(d.name); }
        if (d.resetSkip) r.skipVotes = [];
        if (d.wave) r.wave = d.wave;
        return res.end(JSON.stringify({ ok: true, room: r }));
      }
      // ===== ТОП 10 ПО ДЕНЬГАМ =====
      if (url === '/top' && req.method === 'GET') {
        let sorted = [...leaderboard].sort((a, b) => b.money - a.money).slice(0, 10);
        return res.end(JSON.stringify(sorted));
      }
      if (url === '/top' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        let ex = leaderboard.find(x => x.name === d.name);
        if (ex) ex.money = Math.max(ex.money, d.money);
        else leaderboard.push({ name: d.name, money: d.money });
        return res.end(JSON.stringify({ ok: true }));
      }
      if (url === '/code/create' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        codes[d.code] = { reward: d.reward, amount: d.amount, tower: d.tower, chests: d.chests, expires: d.expires ? Date.now() + d.expires * 60000 : null, maxUses: d.maxUses || 0, uses: 0, usedBy: [] };
        return res.end(JSON.stringify({ ok: true }));
      }
      if (url === '/code/redeem' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        let c = codes[d.code];
        if (!c) return res.end(JSON.stringify({ error: 'Нет такого кода!' }));
        if (c.expires && Date.now() > c.expires) return res.end(JSON.stringify({ error: 'Код истёк!' }));
        if (c.maxUses && c.uses >= c.maxUses) return res.end(JSON.stringify({ error: 'Код закончился!' }));
        if (c.usedBy.includes(d.name)) return res.end(JSON.stringify({ error: 'Ты уже использовал!' }));
        c.uses++; c.usedBy.push(d.name);
        return res.end(JSON.stringify({ ok: true, reward: c.reward, amount: c.amount, tower: c.tower, chests: c.chests }));
      }
      if (url === '/announce' && req.method === 'GET') return res.end(JSON.stringify(announcement));
      if (url === '/announce' && req.method === 'POST') {
        const d = JSON.parse(body || '{}');
        announcement = { text: d.text, time: Date.now() };
        return res.end(JSON.stringify({ ok: true }));
                                                                }      res.end(JSON.stringify({ status: 'Tower Server ON' }));
    } catch (e) { res.end(JSON.stringify({ error: 'err' })); }
  });
});
server.listen(PORT, () => console.log('Server ON ' + PORT));

const http = require('http');
const PORT = process.env.PORT || 10000;

let chats = [];
let poll = null;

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

      if (url === '/chat' && req.method === 'GET') {
        return res.end(JSON.stringify(chats.slice(-50)));
      }
      if (url === '/chat' && req.method === 'POST') {
        const m = JSON.parse(body || '{}');
        if (m.text) chats.push({ name: m.name || 'Игрок', text: m.text, isAdmin: !!m.isAdmin, time: Date.now() });
        chats = chats.slice(-50);
        return res.end(JSON.stringify({ ok: true }));
      }
      if (url === '/poll' && req.method === 'GET') {
        return res.end(JSON.stringify(poll));
      }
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
      res.end(JSON.stringify({ status: 'Tower Server ON' }));
    } catch (e) { res.end(JSON.stringify({ error: 'err' })); }
  });
});
server.listen(PORT, () => console.log('Server ON ' + PORT));

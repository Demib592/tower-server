const http = require('http');
const port = process.env.PORT || 10000;
http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'text/plain'});
  res.end('Tower Server is ON!');
}).listen(port, () => { console.log('Server on ' + port); });

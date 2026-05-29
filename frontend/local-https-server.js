const httpProxy = require('http-proxy');
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('./key.pem', 'utf8'),
  cert: fs.readFileSync('./cert.pem', 'utf8')
};

// Create the proxy server listening on port 4000
const server = https.createServer(options, (req, res) => {
  if (req.url.startsWith('/socket.io')) {
    proxy.web(req, res, { target: 'http://localhost:3001' });
  } else {
    proxy.web(req, res, { target: 'http://localhost:3000' });
  }
});

const proxy = httpProxy.createProxyServer({
  ws: true
});

proxy.on('error', (err, req, res) => {
  console.error('Proxy error:', err);
  if (res && res.writeHead) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Proxy Error');
  }
});

// Handle WebSocket upgrades
server.on('upgrade', (req, socket, head) => {
  if (req.url.startsWith('/socket.io')) {
    proxy.ws(req, socket, head, { target: 'http://localhost:3001' });
  } else {
    proxy.ws(req, socket, head, { target: 'http://localhost:3000' });
  }
});

server.listen(4000, () => {
  console.log('Secure HTTPS Proxy listening on https://0.0.0.0:4000');
  console.log('Open https://192.168.9.101:4000 on your phone!');
});

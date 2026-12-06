// Tiny local server for the video studio: serves studio.html and saves recorded clips.
const http = require('http');
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const OUT = path.join(DIR, 'out');
fs.mkdirSync(OUT, { recursive: true });

http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (req.method === 'POST' && u.pathname === '/save') {
        const name = path.basename(u.searchParams.get('name') || 'clip.bin').replace(/[^\w.-]/g, '');
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
            fs.writeFileSync(path.join(OUT, name), Buffer.concat(chunks));
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ saved: name, bytes: Buffer.concat(chunks).length }));
        });
        return;
    }
    const file = u.pathname === '/' ? 'studio.html' : path.basename(u.pathname);
    const full = u.pathname.startsWith('/out/') ? path.join(OUT, file) : path.join(DIR, file);
    if (!fs.existsSync(full)) { res.writeHead(404); return res.end('no'); }
    res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : file.endsWith('.mp4') ? 'video/mp4' : file.endsWith('.webp') ? 'image/webp' : 'text/javascript', 'cache-control': 'no-store' });
    fs.createReadStream(full).pipe(res);
}).listen(5310, () => console.log('studio on 5310'));

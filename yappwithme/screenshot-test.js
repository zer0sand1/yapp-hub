const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const distPath = path.resolve(__dirname, 'dist');
const server = http.createServer((req, res) => {
  const filePath = path.join(distPath, req.url === '/' ? 'index.html' : req.url);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    const contentType = ext === '.js' ? 'application/javascript' : ext === '.css' ? 'text/css' : 'text/html';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

async function takeScreenshots() {
  server.listen(8888, async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

    await page.goto('http://localhost:8888/');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: '.screen-shot/00-landing-new.png' });

    await browser.close();
    server.close();
    console.log('Screenshots taken');
  });
}

takeScreenshots();

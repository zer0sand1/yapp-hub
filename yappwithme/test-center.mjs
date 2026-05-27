import { chromium } from 'playwright-core';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(1000);
  
  await page.click('button:has-text("Pass & Play")');
  await page.waitForTimeout(800);
  await page.screenshot({ path: '.screen-shot/fix-name-entry.png' });
  
  await page.click('text=Back');
  await page.waitForTimeout(500);
  await page.click('button:has-text("Play Remotely")');
  await page.waitForTimeout(800);
  await page.screenshot({ path: '.screen-shot/fix-lobby.png' });
  
  await browser.close();
})();

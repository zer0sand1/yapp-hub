import { chromium } from 'playwright-core';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
      console.log(`[CONSOLE ERROR] ${msg.text()}`);
    }
  });
  page.on('pageerror', err => {
    errors.push(err.message);
    console.log(`[PAGE ERROR] ${err.message}`);
  });
  
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: '.screen-shot/00-landing.png' });
  console.log('Landing screenshot taken');
  
  // Click Pass & Play
  await page.click('button:has-text("Pass & Play")');
  await page.waitForTimeout(800);
  await page.screenshot({ path: '.screen-shot/01-name-entry.png' });
  console.log('Name entry screenshot taken');
  
  // Add Alice
  await page.fill('input[type="text"]', 'Alice');
  await page.click('button:has-text("Add")');
  await page.waitForTimeout(300);
  
  // Add Bob  
  await page.fill('input[type="text"]', 'Bob');
  await page.click('button:has-text("Add")');
  await page.waitForTimeout(300);
  
  const text = await page.evaluate(() => document.body.innerText);
  console.log('Players added. Page text:', text);
  
  // Click Begin
  await page.click('button:has-text("Begin")');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '.screen-shot/02-question.png' });
  console.log('Question screenshot taken');
  
  const qText = await page.evaluate(() => document.body.innerText);
  if (qText.includes('Something went wrong')) {
    console.log('ERROR on question screen');
    console.log('Errors:', errors);
  } else {
    console.log('Question screen OK. Text:', qText.slice(0, 200));
  }
  
  await browser.close();
})();

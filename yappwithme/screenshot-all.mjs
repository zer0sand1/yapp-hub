import { chromium } from 'playwright-core';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));

  // Helper to take screenshot with error check
  async function screenshot(name) {
    const text = await page.evaluate(() => document.body.innerText);
    if (text.includes('Something went wrong')) {
      console.log(`ERROR on ${name}`);
      console.log('Errors:', errors);
      errors.length = 0;
    }
    await page.screenshot({ path: `.screen-shot/${name}` });
    console.log(`Screenshot: ${name}`);
  }

  // ============================================
  // PASS & PLAY FLOW
  // ============================================
  console.log('\n=== PASS & PLAY FLOW ===');
  
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(1500);
  await screenshot('pp-01-landing.png');
  
  await page.click('button:has-text("Pass & Play")');
  await page.waitForTimeout(800);
  await screenshot('pp-02-name-entry.png');
  
  await page.fill('input[type="text"]', 'Alice');
  await page.click('button:has-text("Add")');
  await page.waitForTimeout(300);
  await page.fill('input[type="text"]', 'Bob');
  await page.click('button:has-text("Add")');
  await page.waitForTimeout(300);
  await screenshot('pp-03-names-added.png');
  
  await page.click('button:has-text("Begin")');
  await page.waitForTimeout(1500);
  await screenshot('pp-04-question-dawn.png');
  
  // Answer 2 questions to trigger tier progression
  await page.click('button:has-text("Answer Given")');
  await page.waitForTimeout(1200);
  await screenshot('pp-05-handoff-1.png');
  
  await page.click('body');
  await page.waitForTimeout(1200);
  await screenshot('pp-06-question-dawn-2.png');
  
  await page.click('button:has-text("Answer Given")');
  await page.waitForTimeout(1200);
  await screenshot('pp-07-handoff-2.png');
  
  await page.click('body');
  await page.waitForTimeout(1200);
  await screenshot('pp-08-question-dawn-3.png');
  
  await page.click('button:has-text("Answer Given")');
  await page.waitForTimeout(1200);
  // Now Alice has 2 answers in tier 1, Bob has 1 - threshold is 2 per player
  // Actually we need Bob to also have 2. Let me continue...
  await page.click('body');
  await page.waitForTimeout(1200);
  await screenshot('pp-09-question-dawn-4.png');
  
  await page.click('button:has-text("Answer Given")');
  await page.waitForTimeout(1200);
  // Now Bob also has 2. Tier prompt should show.
  await screenshot('pp-10-tier-prompt.png');
  
  await page.click('button:has-text("Go Deeper")');
  await page.waitForTimeout(1500);
  await screenshot('pp-11-question-twilight.png');
  
  // Click End to see summary
  await page.click('button:has-text("End")');
  await page.waitForTimeout(500);
  await screenshot('pp-12-confirm-modal.png');
  
  await page.click('button:has-text("End Session")');
  await page.waitForTimeout(1000);
  await screenshot('pp-13-summary.png');
  
  // ============================================
  // PLAY REMOTELY FLOW
  // ============================================
  console.log('\n=== PLAY REMOTELY FLOW ===');
  
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(1000);
  
  await page.click('button:has-text("Play Remotely")');
  await page.waitForTimeout(800);
  await screenshot('remote-01-lobby-choice.png');
  
  await page.click('button:has-text("Create Room")');
  await page.waitForTimeout(500);
  await screenshot('remote-02-create-room.png');
  
  await page.fill('input[type="text"]', 'Host');
  await page.click('button:has-text("Create Room")');
  await page.waitForTimeout(1500);
  await screenshot('remote-03-room-created.png');
  
  // Go back and test Join Room
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(1000);
  await page.click('button:has-text("Play Remotely")');
  await page.waitForTimeout(500);
  await page.click('button:has-text("Join Room")');
  await page.waitForTimeout(500);
  await screenshot('remote-04-join-room.png');
  
  await browser.close();
  console.log('\nAll screenshots taken in .screen-shot/');
})();

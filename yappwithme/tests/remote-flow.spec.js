import { test } from '@playwright/test';

const SCREENSHOT_DIR = '.screen-shot';
const BASE_URL = 'http://localhost:5199';

test.describe('Play Remotely screenshots', () => {
  test('capture all screens', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const host = await context.newPage();
    host.setDefaultTimeout(15000);

    // 1. Landing screen
    await host.goto(BASE_URL);
    await host.waitForSelector('text=yappwithme');
    await host.waitForTimeout(500);
    await host.screenshot({ path: `${SCREENSHOT_DIR}/01-landing.png`, fullPage: true });

    // 2. Play Remotely → lobby buttons
    await host.click('text=Play Remotely');
    await host.waitForSelector('text=Create Room', { timeout: 15000 });
    await host.screenshot({ path: `${SCREENSHOT_DIR}/02-lobby-buttons.png`, fullPage: true });

    // 3. Create Room → name input
    await host.click('text=Create Room');
    await host.waitForSelector('text=Your Name');
    await host.screenshot({ path: `${SCREENSHOT_DIR}/03-create-room-name.png`, fullPage: true });

    // 4. Enter host name and create
    await host.fill('input[placeholder="Enter your name"]', 'Alice');
    await host.click('button:has-text("Create Room")');
    await host.waitForSelector('text=Your Room', { timeout: 15000 });
    await host.waitForSelector('text=Alice');
    await host.screenshot({ path: `${SCREENSHOT_DIR}/04-host-room.png`, fullPage: true });

    // Get room code from the code box value
    const roomCode = await host.evaluate(() => {
      const spans = document.querySelectorAll('span');
      for (const span of spans) {
        if (span.textContent.trim().length === 6 &&
            /^[A-Z0-9]+$/.test(span.textContent.trim())) {
          return span.textContent.trim();
        }
      }
      return '';
    });
    console.log(`Room code: ${roomCode}`);

    // 5. Joiner in ISOLATED context
    const joinerContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const joiner = await joinerContext.newPage();
    joiner.setDefaultTimeout(15000);

    await joiner.goto(`${BASE_URL}/?join=${roomCode}&host=Alice`, { waitUntil: 'networkidle' });
    await joiner.waitForTimeout(3000);

    // Debug screenshot
    await joiner.screenshot({ path: `${SCREENSHOT_DIR}/05-debug-joiner-state.png`, fullPage: true });

    // Wait for invite message — try multiple possible selectors
    const inviteSelector = 'text=has invited you to join';
    try {
      await joiner.waitForSelector(inviteSelector, { timeout: 15000 });
    } catch {
      console.log('Join form not found. Getting page URL and text...');
      const url = joiner.url();
      const pageText = await joiner.locator('body').textContent();
      console.log(`URL: ${url}`);
      console.log(`Page text (first 600 chars): ${pageText.substring(0, 600)}`);
      throw new Error('Could not find invite message on joiner page');
    }
    await joiner.screenshot({ path: `${SCREENSHOT_DIR}/05-invite-join.png`, fullPage: true });

    // 6. Enter name and join
    await joiner.fill('input[placeholder="Enter your name"]', 'Bob');
    await joiner.click('button:has-text("Join Game")');
    await joiner.waitForSelector('text=Waiting for host', { timeout: 15000 });
    await joiner.waitForSelector('text=Bob');
    await joiner.screenshot({ path: `${SCREENSHOT_DIR}/06-joined-room.png`, fullPage: true });

    // 7. Host sees both players
    await host.waitForSelector('text=Bob');
    await host.screenshot({ path: `${SCREENSHOT_DIR}/07-host-two-players.png`, fullPage: true });

    // 8. Start game — debug state first
    await host.waitForTimeout(1000);
    await host.screenshot({ path: `${SCREENSHOT_DIR}/08-before-start.png`, fullPage: true });
    const hostText = await host.locator('body').textContent();
    console.log(`Host page before start (first 300): ${hostText.substring(0, 300)}`);
    // Click Start Game
    const startBtn = host.locator('button:has-text("Start Game")');
    console.log(`Start button disabled: ${await startBtn.isDisabled()}`);
    await startBtn.click();
    await host.waitForSelector('text=Pick a number', { timeout: 15000 });
    await host.screenshot({ path: `${SCREENSHOT_DIR}/08-number-picker-host.png`, fullPage: true });

    // 9. Joiner sees number picker
    await joiner.waitForSelector('text=Pick a number', { timeout: 15000 });
    await joiner.screenshot({ path: `${SCREENSHOT_DIR}/09-number-picker-joiner.png`, fullPage: true });

    await joinerContext.close();
    await context.close();
  });
});

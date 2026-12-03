// PROTOTYPE (throwaway): shots of variant D.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const out = process.argv[2];
  await p.goto('http://localhost:5199/?v=d'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/agents-d-list-chat.jpg`, type: 'jpeg', quality: 88 });
  await p.getByText('Одно письмо с напоминанием').first().click();
  await p.getByRole('button', { name: /Merge #/ }).first().click();
  await p.locator('.pm-confirm').scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/agents-d-merge-confirm.jpg`, type: 'jpeg', quality: 88 });
  await p.goto('http://localhost:5199/?v=d&theme=dark'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/agents-d-list-chat-dark.jpg`, type: 'jpeg', quality: 88 });
  await b.close();
})();

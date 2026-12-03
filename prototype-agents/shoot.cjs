// PROTOTYPE (throwaway): screenshots of the three variants.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const out = process.argv[2];
  for (const v of ['a', 'b', 'c']) {
    await p.goto(`http://localhost:5199/?v=${v}`); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/agents-${v}-open-thread.jpg`, type: 'jpeg', quality: 88 });
    const btn = p.getByRole('button', { name: /Merge #/ }).first();
    await btn.click(); await p.locator('.pm-confirm').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
    await p.screenshot({ path: `${out}/agents-${v}-merge-confirm.jpg`, type: 'jpeg', quality: 88 });
  }
  await b.close();
})();

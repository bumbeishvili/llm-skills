// Waits, up to ten minutes, until the window shows the admin signed in. Reads nothing else.
//   NODE_PATH="$(npm root -g)" node signed-in.cjs <case study>/wordpress/site.json
const { chromium } = require('playwright');
const { load } = require('./settings.cjs');

const settings = load(process.argv[2]);
const adminPath = new URL(settings.admin).pathname;
(async () => {
	const browser = await chromium.connectOverCDP(`http://localhost:${settings.port}`);
	const started = Date.now();
	for (;;) {
		for (const page of browser.contexts().flatMap((context) => context.pages())) {
			const signedIn = await page.evaluate((admin) => Boolean(document.querySelector('#wpadminbar')) && location.pathname.startsWith(admin), adminPath).catch(() => false);
			if (signedIn) { console.log('signed in'); await browser.close(); return; }
		}
		if (Date.now() - started > 600000) throw new Error('not signed in after ten minutes');
		await new Promise((resolve) => setTimeout(resolve, 2000));
	}
})().catch((error) => { console.error(error.message); process.exit(1); });

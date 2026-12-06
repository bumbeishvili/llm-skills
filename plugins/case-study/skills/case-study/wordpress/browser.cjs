// Opens a visible Chrome window at the site's admin, on a profile kept for that site, with a debugging port the
// other scripts connect to. The user signs in there; the scripts never see the password.
//   NODE_PATH="$(npm root -g)" node browser.cjs <case study>/wordpress/site.json      (leave it running)
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const { load } = require('./settings.cjs');

const settings = load(process.argv[2]);
// The profile holds a live session, so it lives outside every project, one per site.
const profile = path.join(os.homedir(), '.cache', 'case-study-wordpress', new URL(settings.admin).hostname);
(async () => {
	const options = { headless: false, viewport: null, args: [`--remote-debugging-port=${settings.port}`] };
	let context;
	try { context = await chromium.launchPersistentContext(profile, { ...options, channel: 'chrome' }); }
	catch { context = await chromium.launchPersistentContext(profile, options); }
	const page = context.pages()[0] ?? (await context.newPage());
	await page.goto(settings.admin, { waitUntil: 'domcontentloaded' });
	console.log(`browser up on port ${settings.port}, profile ${profile}`);
	context.on('close', () => { console.log('browser closed'); process.exit(0); });
	await new Promise(() => {});
})().catch((error) => { console.error('FATAL', error.message); process.exit(2); });

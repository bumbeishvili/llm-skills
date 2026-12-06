// Copies an existing case study as a new draft with the site's "Duplicate This" action (the Duplicate Post
// plugin), and records the draft's id in the case study's site.json. Refuses when site.json already names a draft.
//   NODE_PATH="$(npm root -g)" node duplicate.cjs <case study>/wordpress/site.json <id of the case study to copy>
const { load, save, openTab } = require('./settings.cjs');

const settings = load(process.argv[2]);
const source = process.argv[3];
if (settings.draft) throw new Error(`${settings.file} already names draft ${settings.draft}; edit that one`);
if (!/^\d+$/.test(source ?? '')) throw new Error('give the id of the case study to copy');

(async () => {
	const { browser, page } = await openTab(settings);
	const list = `${settings.admin}edit.php?post_type=${settings.postType}&post_status=draft&orderby=date&order=desc`;
	await page.goto(list, { waitUntil: 'domcontentloaded' });
	const before = await page.evaluate(() => [...document.querySelectorAll('#the-list tr')].map((row) => row.id));
	await page.goto(`${settings.admin}edit.php?post_type=${settings.postType}`, { waitUntil: 'domcontentloaded' });
	const row = page.locator(`#post-${source}`);
	await row.hover();
	await Promise.all([page.waitForLoadState('domcontentloaded'), row.locator('.row-actions a', { hasText: /^Duplicate/ }).first().click()]);
	await page.goto(list, { waitUntil: 'domcontentloaded' });
	const added = await page.evaluate((known) => [...document.querySelectorAll('#the-list tr')].filter((row) => !known.includes(row.id)).map((row) => ({ id: row.id.replace('post-', ''), title: row.querySelector('.row-title')?.textContent.trim() })), before);
	if (added.length !== 1) throw new Error(`expected one new draft, found ${JSON.stringify(added)}`);
	save(settings, { draft: Number(added[0].id), copiedFrom: Number(source) });
	console.log(`draft ${added[0].id} ("${added[0].title}") written to ${settings.file}`);
	await page.close();
	await browser.close();
})().catch((error) => { console.error('STOPPED:', error.message); process.exit(1); });

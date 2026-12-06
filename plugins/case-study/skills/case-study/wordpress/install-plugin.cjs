// Installs and activates the infogr8 Image Video plugin from its zip, through Plugins > Add New > Upload Plugin.
// Stops before uploading when the plugin is already installed, unless --replace is given and the zip holds a newer
// version: then WordPress's own "Replace current with uploaded" updates it in place.
//   NODE_PATH="$(npm root -g)" node install-plugin.cjs <case study>/wordpress/site.json <infogr8-image-video.zip> [--replace]
// Make the zip from plugin/: cd plugin && zip -X -r <out>/infogr8-image-video.zip infogr8-image-video -x '*.DS_Store'
const fs = require('fs');
const { execFileSync } = require('child_process');
const { load, openTab } = require('./settings.cjs');

const PLUGIN = 'infogr8-image-video/infogr8-image-video.php';
const settings = load(process.argv[2]);
const zip = process.argv[3];
const replace = process.argv.includes('--replace');
if (!zip || !fs.existsSync(zip)) throw new Error(`no plugin zip at ${zip}`);

/** "1.10.0" is newer than "1.9.2". */
const newer = (a, b) => {
	const [x, y] = [a, b].map((version) => version.split('.').map(Number));
	const differs = x.findIndex((part, index) => part !== (y[index] ?? 0));
	return differs !== -1 && x[differs] > (y[differs] ?? 0);
};
const zipVersion = execFileSync('unzip', ['-p', zip, PLUGIN], { encoding: 'utf8' }).match(/^\s*\*\s*Version:\s*([\d.]+)/m)?.[1];
if (!zipVersion) throw new Error(`no Version line in ${PLUGIN} inside ${zip}`);

/** The plugin's row on the Plugins screen: whether it is there, whether it is active, and its version. */
const pluginState = async (page) => {
	await page.goto(`${settings.admin}plugins.php`, { waitUntil: 'domcontentloaded' });
	return page.evaluate((plugin) => {
		const row = document.querySelector(`#the-list tr[data-plugin="${plugin}"]`);
		return {
			installed: Boolean(row),
			active: Boolean(row?.classList.contains('active')),
			version: row?.querySelector('.plugin-version-author-uri')?.textContent.match(/Version ([\d.]+)/)?.[1] ?? null
		};
	}, PLUGIN);
};

/** The text of WordPress's report on the upload. */
const report = (page) => page.evaluate(() => document.querySelector('.wrap')?.innerText.replace(/\s+/g, ' ').trim() ?? '');

(async () => {
	const { browser, page } = await openTab(settings);
	const before = await pluginState(page);
	if (before.installed && !replace) throw new Error(`${PLUGIN} ${before.version} is already installed${before.active ? ' and active' : ''}; nothing uploaded (--replace updates it)`);
	if (before.installed && !newer(zipVersion, before.version)) throw new Error(`the zip holds ${zipVersion}, not newer than the installed ${before.version}; nothing uploaded`);
	console.log(before.installed ? `replacing ${before.version} with ${zipVersion}` : `installing ${zipVersion}`);

	await page.goto(`${settings.admin}plugin-install.php?tab=upload`, { waitUntil: 'domcontentloaded' });
	await page.setInputFiles('#pluginzip', zip);
	await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 120000 }), page.click('#install-plugin-submit')]);

	if (before.installed) {
		const offer = await report(page);
		if (!/already installed/i.test(offer)) throw new Error(`WordPress did not offer to replace the plugin: ${offer.slice(0, 300)}`);
		const overwrite = page.locator('a.update-from-upload-overwrite');
		if ((await overwrite.count()) !== 1) throw new Error('no single "Replace current with uploaded" button');
		await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 120000 }), overwrite.click()]);
		const done = await report(page);
		console.log('replace:', done.slice(0, 300));
		if (!/updated successfully/i.test(done)) throw new Error('WordPress did not report the plugin as updated');
	} else {
		const done = await report(page);
		console.log('install:', done.slice(0, 300));
		if (!/Plugin installed successfully/i.test(done)) throw new Error('WordPress did not report the plugin as installed; not activating');
		const activate = page.locator('.wrap a[href*="action=activate"]');
		if ((await activate.count()) !== 1) throw new Error('no single "Activate Plugin" link on the install report');
		await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }), activate.click()]);
	}

	const after = await pluginState(page);
	console.log(`${PLUGIN}: installed ${after.installed}, active ${after.active}, version ${after.version}`);
	await page.close();
	await browser.close();
	if (!after.active || after.version !== zipVersion) process.exit(1);
})().catch((error) => { console.error('STOPPED:', error.message); process.exit(1); });

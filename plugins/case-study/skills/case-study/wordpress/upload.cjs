// Uploads a folder of files through the Media Library's own uploader. Every file's name has to start with the case
// study's media prefix, and none may already be in the library: either rule stops the run before anything is
// uploaded. Writes <folder>/uploaded.json with each file's attachment id and address.
//   NODE_PATH="$(npm root -g)" node upload.cjs <case study>/wordpress/site.json <folder>
const fs = require('fs');
const path = require('path');
const { load, openTab } = require('./settings.cjs');

const settings = load(process.argv[2]);
const dir = process.argv[3];
const files = fs.readdirSync(dir).filter((name) => /\.(jpe?g|png|webp|gif|mp4)$/i.test(name)).sort().map((name) => path.join(dir, name));
const foreign = files.filter((file) => !path.basename(file).startsWith(settings.mediaPrefix));
if (!files.length) throw new Error(`no files to upload in ${dir}`);
if (foreign.length) throw new Error(`these do not start with "${settings.mediaPrefix}": ${foreign.map((file) => path.basename(file)).join(', ')}`);

(async () => {
	const { browser, page } = await openTab(settings);
	for (const file of files) {
		const title = path.basename(file).replace(/\.[^.]+$/, '');
		await page.goto(`${settings.admin}upload.php?mode=list&s=${encodeURIComponent(title)}`, { waitUntil: 'domcontentloaded' });
		const titles = await page.evaluate(() => [...document.querySelectorAll('#the-list tr:not(.no-items) .title strong a')].map((link) => link.textContent.trim()));
		if (titles.includes(title)) throw new Error(`"${title}" is already in the library; nothing uploaded`);
	}
	await page.goto(`${settings.admin}media-new.php`, { waitUntil: 'domcontentloaded' });
	const input = page.locator('#plupload-upload-ui input[type=file]');
	await input.waitFor({ state: 'attached', timeout: 20000 });
	await input.setInputFiles(files);
	await page.waitForFunction((count) => {
		const items = [...document.querySelectorAll('#media-items .media-item')];
		return items.length >= count && items.every((item) => item.querySelector('a.edit-attachment, .error-div, .error'));
	}, files.length, { timeout: 300000 });
	const items = await page.evaluate(() => [...document.querySelectorAll('#media-items .media-item')].map((item) => ({
		file: item.querySelector('.filename .title, .filename')?.textContent.trim().split(/\s+/)[0],
		id: item.querySelector('a.edit-attachment')?.href.match(/post=(\d+)/)?.[1] ?? null,
		url: item.querySelector('input.urlfield, button.copy-attachment-url')?.getAttribute('data-clipboard-text') ?? item.querySelector('input.urlfield')?.value ?? null,
		error: item.querySelector('.error-div, .error')?.textContent.trim() ?? null
	})));
	const out = path.join(dir, 'uploaded.json');
	const earlier = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : [];
	fs.writeFileSync(out, `${JSON.stringify([...earlier, ...items], null, 1)}\n`);
	items.map((item) => console.log(`${item.id ?? 'FAILED'}  ${item.file}${item.url ? `  ${item.url}` : ''}${item.error ? `  ${item.error}` : ''}`));
	await page.close();
	await browser.close();
	if (items.some((item) => item.error)) process.exit(1);
})().catch((error) => { console.error('STOPPED:', error.message); process.exit(1); });

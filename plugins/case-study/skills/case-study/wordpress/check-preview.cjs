// Opens the draft's preview in the signed-in window at a desktop and a phone width. Lists every section's text,
// pictures and links; names any words left from the case study the draft was copied from; checks each animated
// picture is served as its original file and moves; saves window and full-page pictures. Read-only.
//   NODE_PATH="$(npm root -g)" node check-preview.cjs <case study>/wordpress/site.json <out folder> ["leftover|words|regex"]
const fs = require('fs');
const path = require('path');
const { load, openTab } = require('./settings.cjs');

const settings = load(process.argv[2]);
const out = process.argv[3];
const leftovers = process.argv[4] ? new RegExp(process.argv[4], 'i') : null;
fs.mkdirSync(out, { recursive: true });
(async () => {
	const { browser, page } = await openTab(settings);
	const site = new URL(settings.admin).origin;
	for (const [name, width] of [['desktop', 1440], ['phone', 390]]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto(`${site}/?post_type=${settings.postType}&p=${settings.draft}&preview=true`, { waitUntil: 'networkidle', timeout: 60000 });
		const height = await page.evaluate(() => document.documentElement.scrollHeight);
		for (let top = 0; top < height; top += 600) { await page.evaluate((y) => window.scrollTo(0, y), top); await page.waitForTimeout(150); }
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.waitForTimeout(800);
		const found = await page.evaluate((source) => {
			const words = (text) => text.replace(/\s+/g, ' ').trim();
			const main = document.querySelector('main');
			// Only the case study's own sections: the theme's links to the previous and next case study are left out.
			const article = main.querySelector('article') ?? main;
			const text = words([...article.querySelectorAll('section')].map((section) => section.innerText).join(' '));
			return {
				leftovers: source ? text.match(new RegExp('.{0,40}(' + source + ').{0,40}', 'gi')) ?? [] : [],
				overflowPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
				sections: [...article.querySelectorAll('section')].filter((section) => !section.parentElement.closest('section')).map((section) => ({
					text: words(section.innerText).slice(0, 140),
					images: [...section.querySelectorAll('img')].map((img) => `${img.currentSrc.split('/').pop()}${img.getAttribute('srcset') ? ' (srcset)' : ''} ${img.naturalWidth ? '' : 'NOT LOADED '}${Math.round(img.getBoundingClientRect().width)}x${Math.round(img.getBoundingClientRect().height)}`),
					links: [...section.querySelectorAll('a[href]')].map((a) => `${words(a.textContent)} -> ${a.href}`)
				}))
			};
		}, leftovers?.source ?? null);
		console.log(`\n=== ${name} ${width}px | sideways overflow ${found.overflowPx}px | leftover words: ${found.leftovers.length ? found.leftovers.join(' || ') : 'none'}`);
		found.sections.map((section, index) => console.log(`${String(index + 1).padStart(2)} ${section.text}${section.images.length ? `\n     img: ${section.images.join(', ')}` : ''}${section.links.length ? `\n     links: ${section.links.join(' ; ')}` : ''}`));
		// Each animated picture: does it move?
		const animated = page.locator('main img[src*="-animated."]');
		for (let index = 0; index < (await animated.count()); index++) {
			const image = animated.nth(index);
			await image.scrollIntoViewIfNeeded();
			await page.waitForTimeout(1200);
			const first = await image.screenshot();
			await page.waitForTimeout(2500);
			const moved = !first.equals(await image.screenshot());
			console.log(`   animated ${(await image.getAttribute('src')).split('/').pop()}: ${moved ? 'moves' : 'DOES NOT MOVE'}`);
		}
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.waitForTimeout(500);
		await page.screenshot({ path: path.join(out, `${name}-window.png`) });
		await page.screenshot({ path: path.join(out, `${name}-full.png`), fullPage: true });
	}
	await page.close();
	await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });

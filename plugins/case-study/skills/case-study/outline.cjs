// Reads the case study page the client likes, as a brief for the new one: the kind of page it is, then each
// section in order with its headings, how much text it holds, its media and its background.
//   NODE_PATH="$(npm root -g)" node outline.cjs <page address> [<picture.png>]
// With a second argument it also saves a full-page picture, taken after scrolling through the page so lazy
// images are in. Only the site's own host is loaded, which keeps the visit out of its analytics.
const { chromium } = require('playwright');

const [address, picture] = process.argv.slice(2);
if (!address) throw new Error('usage: node outline.cjs <page address> [<picture.png>]');

// Runs in the page: one entry per section of the page's main part.
function sections() {
	const words = (text) => text.replace(/\s+/g, ' ').trim();
	const main = document.querySelector('main article') ?? document.querySelector('main') ?? document.body;
	const blocks = [...main.querySelectorAll('section')].filter((section) => !section.parentElement.closest('section'));
	return blocks.map((section) => {
		const text = [...section.querySelectorAll('p, li, blockquote, figcaption')].map((item) => words(item.textContent)).filter(Boolean);
		const background = getComputedStyle(section).backgroundColor;
		return {
			classes: section.className.trim(),
			height: Math.round(section.getBoundingClientRect().height),
			background: background === 'rgba(0, 0, 0, 0)' ? null : background,
			headings: [...section.querySelectorAll('h1, h2, h3, h4')].map((heading) => `${heading.localName}: ${words(heading.textContent)}`),
			words: text.join(' ').split(' ').filter(Boolean).length,
			firstText: (text[0] ?? '').slice(0, 160),
			media: [...section.querySelectorAll('img, video, iframe, canvas')].map((item) => `${item.localName} ${item.naturalWidth || item.videoWidth || item.width || '?'}x${item.naturalHeight || item.videoHeight || item.height || '?'}`),
			links: [...section.querySelectorAll('a.btn, button')].map((item) => words(item.textContent)).filter(Boolean)
		};
	});
}

(async () => {
	const browser = await chromium.launch();
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const host = new URL(address).hostname;
	await context.route((url) => url.hostname !== host, (route) => route.abort());
	const page = await context.newPage();
	await page.goto(address, { waitUntil: 'networkidle', timeout: 60000 });
	const height = await page.evaluate(() => document.documentElement.scrollHeight);
	for (let top = 0; top < height; top += 600) {
		await page.evaluate((y) => window.scrollTo(0, y), top);
		await page.waitForTimeout(120);
	}
	await page.evaluate(() => window.scrollTo(0, 0));

	const kind = await page.evaluate(() => ({
		body: document.body.className,
		generator: [...document.querySelectorAll('meta[name="generator"]')].map((meta) => meta.content),
		videos: document.querySelectorAll('video').length
	}));
	console.log(`page: ${address}\nbody class: ${kind.body}\ngenerator: ${kind.generator.join(', ') || '(none named)'}\nvideos on the page: ${kind.videos}, height ${height}px\n`);
	const found = await page.evaluate(sections);
	found.map((section, index) =>
		console.log(
			[
				`${String(index + 1).padStart(2, '0')}  <section class="${section.classes}"> ${section.height}px${section.background ? `, background ${section.background}` : ''}`,
				...section.headings.map((heading) => `      ${heading}`),
				section.words ? `      ${section.words} words: "${section.firstText}${section.firstText.length === 160 ? '…' : ''}"` : null,
				section.media.length ? `      media: ${section.media.join(', ')}` : null,
				section.links.length ? `      buttons: ${section.links.join(' | ')}` : null
			]
				.filter(Boolean)
				.join('\n')
		)
	);
	if (picture) {
		await page.waitForTimeout(600);
		await page.screenshot({ path: picture, fullPage: true });
		console.log(`\npicture: ${picture}`);
	}
	await browser.close();
})().catch((error) => {
	console.error(error);
	process.exit(1);
});

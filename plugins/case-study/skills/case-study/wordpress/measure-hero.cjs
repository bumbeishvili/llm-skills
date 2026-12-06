// Read-only: the draft preview's hero box, and the label and title boxes inside it, at the screen sizes given.
// One JSON line per size, for hero-fit.cjs.
//   NODE_PATH="$(npm root -g)" node measure-hero.cjs <site.json> <preview address> '[[390,844],[1440,900],…]' > hero-geometry.jsonl
const { load, openTab } = require('./settings.cjs');

const settings = load(process.argv[2]);
const [preview, sizesJson] = process.argv.slice(3);
const SIZES = JSON.parse(sizesJson);
(async () => {
	const { browser, page } = await openTab(settings);
	for (const [width, height] of SIZES) {
		await page.setViewportSize({ width, height });
		await page.goto(preview, { waitUntil: 'load', timeout: 90000 });
		await page.waitForTimeout(800);
		const boxes = await page.evaluate(() => {
			const hero = document.querySelector('section.hero-cs');
			const h = hero.getBoundingClientRect();
			const within = (b) => [b.left - h.left, b.top - h.top, b.right - h.left, b.bottom - h.top].map(Math.round);
			// The text's own lines, not its block, which runs the width of the column.
			const textBox = (element) => {
				const range = document.createRange();
				range.selectNodeContents(element);
				return range.getBoundingClientRect();
			};
			return { hero: [Math.round(h.width), Math.round(h.height)], label: within(textBox(hero.querySelector('.fs-24'))), title: within(textBox(hero.querySelector('h1'))) };
		});
		console.log(JSON.stringify({ width, ...boxes }));
	}
	await page.close();
	await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });

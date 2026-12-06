// Places the hero's laptop and phone, then checks the placement against every measured screen size: the hero's
// video covers the hero (object-fit: cover, centred), so each size shows a different part of it. For each size it
// reports how much of each device is visible and whether either one runs under the label or the title.
//   NODE_PATH="$(npm root -g)" node hero-fit.cjs <hero page.html> <hero-geometry.jsonl> '{"phone":{"left":594,"top":56,"width":116},"laptop":{"left":732,"top":36,"width":466}}'
// The hero page draws the art in a .art box holding .device.phone and .device.laptop (page-kit.cjs); its size is read
// from the page. [screens]: "narrow" checks only screens under 768 px, "wide" only the rest (a hero with one video
// for each, see the plugin's "On narrow screens" field); by default every screen.
const fs = require('fs');
const { chromium } = require('playwright');
const [file, geometryFile, placementJson, screens = 'all'] = process.argv.slice(2);
const NARROW_BELOW = 768;
// Room kept between a device and the text, in screen pixels.
const MARGIN = 10;
// Room kept above the devices, in screen pixels: less looks cramped under the site's header ("not enough margin at
// the top", on a 1507 px wide window where the art's top is cropped).
const TOP_ROOM = 40;
const placement = JSON.parse(placementJson);
// Landscape phones: the title fills the hero, so no placement clears it.
const sizes = fs.readFileSync(geometryFile, 'utf8').trim().split('\n').map(JSON.parse)
	.filter((size) => size.hero[0] / size.hero[1] < 3)
	.filter((size) => screens === 'all' || (screens === 'narrow') === size.width < NARROW_BELOW);

const css = Object.entries(placement).map(([device, { left, top, width }]) => `.art .${device} { left: ${left}px; top: ${top}px; bottom: auto; width: ${width}px; }`).join('\n');

(async () => {
	const browser = await chromium.launch();
	const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
	await page.goto(`file://${file}`, { waitUntil: 'load' });
	await page.addStyleTag({ content: css });
	await page.waitForTimeout(300);
	const ART = await page.evaluate(() => { const box = document.querySelector('.art').getBoundingClientRect(); return { width: box.width, height: box.height }; });
	const devices = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.art .device')].map((el) => {
		const b = el.getBoundingClientRect();
		return [el.classList.contains('phone') ? 'phone' : 'laptop', [b.left, b.top, b.right, b.bottom]];
	})));
	await browser.close();
	console.log(`in the art (${ART.width} x ${ART.height}):`, Object.entries(devices).map(([name, [l, t, r, b]]) => `${name} x ${Math.round(l)}-${Math.round(r)} y ${Math.round(t)}-${Math.round(b)}`).join(' | '));

	const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
	const grow = ([l, t, r, b], by) => [l - by, t - by, r + by, b + by];
	let worst = [];
	for (const size of sizes) {
		const [w, h] = size.hero;
		const scale = Math.max(w / ART.width, h / ART.height);
		const dx = (w - ART.width * scale) / 2;
		const dy = (h - ART.height * scale) / 2;
		const line = Object.entries(devices).map(([name, [l, t, r, b]]) => {
			const onScreen = [l * scale + dx, t * scale + dy, r * scale + dx, b * scale + dy];
			const visible = overlap(onScreen, [0, 0, w, h]) / overlap(onScreen, onScreen);
			const underText = overlap(onScreen, grow(size.label, MARGIN)) + overlap(onScreen, grow(size.title, MARGIN));
			const topRoom = Math.round(onScreen[1]);
			const problems = [underText > 0 && `UNDER THE TEXT (${Math.round(underText)} px²)`, topRoom < TOP_ROOM && `only ${topRoom} px from the top`].filter(Boolean);
			if (problems.length) worst.push(`${size.width}: ${name} ${problems.join(', ')}`);
			return `${name} ${Math.round(visible * 100)}% seen, ${Math.round((onScreen[3] - onScreen[1]))} px tall${problems.length ? ' ' + problems.join(', ') : ''}`;
		});
		console.log(`${String(size.width).padStart(4)} (${w}x${h}): ${line.join(' | ')}`);
	}
	console.log(worst.length ? `PROBLEMS:\n  ${worst.join('\n  ')}` : 'clear at every size');
})().catch((error) => { console.error(error); process.exit(1); });

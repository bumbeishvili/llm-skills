// Checks a case study preview the way its reader will meet it, at a desktop and a phone width: fonts in, no
// sideways scroll, every part risen into view, every recording loaded and playing where it is on screen, and
// every recording the right size for where it is shown. Saves a full-page picture and a picture of the first
// window for each width.
//   NODE_PATH="$(npm root -g)" node check.cjs <preview/index.html> <folder for the pictures>
// Exits 1 when something is wrong, with the list.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [file, outDir] = process.argv.slice(2);
if (!file || !outDir) throw new Error('usage: node check.cjs <preview/index.html> <folder for the pictures>');

// `density` is the pixel density of a good screen of that kind: a recording has to fill its place on it.
const WIDTHS = { desktop: { width: 1440, height: 900, density: 2 }, phone: { width: 390, height: 844, density: 3 } };
// A recording is soft when it has under 85% of the pixels its place shows, and heavier than it needs to be
// when it has over 160%.
const TOO_FEW = 0.85;
const TOO_MANY = 1.6;
// A browser drops a video's first request when it starts reading the file in ranges: that is not a failure.
const EXPECTED = /net::ERR_ABORTED/;

// Runs in the page once it has been scrolled through.
const state = () => ({
	overflowPx: document.documentElement.scrollWidth - window.innerWidth,
	fonts: [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
	notRisen: [...document.querySelectorAll('[data-reveal]')].filter((part) => !part.classList.contains('is-in')).length,
	recordings: [...document.querySelectorAll('video[data-loop]')].map((video) => ({
		name: video.currentSrc.split('/').pop(),
		loaded: video.readyState >= 2,
		pixels: video.videoWidth,
		shownCss: video.getBoundingClientRect().width
	})),
	gaps: [...document.querySelectorAll('.cs-gap')].map((gap) => gap.textContent.trim())
});

(async () => {
	fs.mkdirSync(outDir, { recursive: true });
	const browser = await chromium.launch();
	const wrong = [];
	// For each recording: its own width, and the widest it is shown across the screens, in device pixels.
	const sizes = new Map();
	for (const [name, { density, ...viewport }] of Object.entries(WIDTHS)) {
		const page = await browser.newPage({ viewport });
		const failures = [];
		page.on('pageerror', (error) => failures.push(`script error: ${error.message}`));
		page.on('requestfailed', (request) => {
			const reason = request.failure()?.errorText ?? '';
			if (!EXPECTED.test(reason)) failures.push(`not loaded: ${request.url().split('/').slice(-2).join('/')} (${reason})`);
		});
		await page.goto(`file://${path.resolve(file)}`, { waitUntil: 'load' });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(1200);
		await page.screenshot({ path: path.join(outDir, `${name}-first-window.png`) });
		const playingAtTop = await page.evaluate(() => [...document.querySelectorAll('video[data-loop]')].filter((video) => !video.paused).length);

		// Scroll through once, slowly enough for each part to rise and each recording to load.
		const height = await page.evaluate(() => document.documentElement.scrollHeight);
		for (let top = 0; top < height; top += 450) {
			await page.evaluate((y) => window.scrollTo(0, y), top);
			await page.waitForTimeout(250);
		}
		await page.waitForTimeout(800);
		const seen = await page.evaluate(state);
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.waitForTimeout(400);
		await page.screenshot({ path: path.join(outDir, `${name}-full-page.png`), fullPage: true });

		const notLoaded = seen.recordings.filter((recording) => !recording.loaded).map((recording) => recording.name);
		seen.recordings.map((recording) =>
			sizes.set(recording.name, { pixels: recording.pixels, shown: Math.max(sizes.get(recording.name)?.shown ?? 0, Math.round(recording.shownCss * density)) })
		);
		const found = [
			seen.overflowPx > 0 && `the page scrolls sideways by ${seen.overflowPx}px`,
			seen.fonts.length === 0 && 'no web font loaded',
			seen.notRisen > 0 && `${seen.notRisen} part(s) never rose into view`,
			notLoaded.length > 0 && `recordings not loaded: ${notLoaded.join(', ')}`,
			playingAtTop === 0 && seen.recordings.length > 0 && 'no recording plays in the first window',
			...[...new Set(failures)]
		].filter(Boolean);
		console.log(`${name} ${viewport.width}px: ${height}px tall, fonts ${seen.fonts.join(', ') || 'none'}, ${seen.recordings.length} recordings (${playingAtTop} playing in the first window), ${seen.gaps.length} gap(s) left`);
		found.map((line) => console.log(`   WRONG: ${line}`));
		if (name === 'desktop') seen.gaps.map((gap) => console.log(`   gap: ${gap}`));
		wrong.push(...found);
		await page.close();
	}
	await browser.close();
	const media = path.join(path.dirname(path.resolve(file)), 'media');
	const megabytes = (item) => fs.statSync(path.join(media, item)).size / 1e6;
	console.log('recordings (its width, the widest its place shows on a high-density screen, its weight):');
	[...sizes].map(([item, { pixels, shown }]) => {
		const share = pixels / shown;
		const verdict = share < TOO_FEW ? 'SOFT: record it larger' : share > TOO_MANY ? 'larger than any screen shows: record it smaller' : 'fits';
		console.log(`   ${item.padEnd(22)} ${String(pixels).padStart(4)} px for ${String(shown).padStart(4)} px  ${megabytes(item).toFixed(2).padStart(5)} MB  ${verdict}`);
		if (share < TOO_FEW) wrong.push(`${item} is soft`);
	});
	console.log(`   ${[...sizes.keys()].reduce((sum, item) => sum + megabytes(item), 0).toFixed(1)} MB in all`);
	console.log(`pictures in ${outDir}`);
	process.exit(wrong.length ? 1 : 0);
})().catch((error) => {
	console.error(error);
	process.exit(1);
});

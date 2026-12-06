// Records short silent loops of a running web page, for a case study's device frames: a cursor moves through the real UI and
// every frame is the page at an exact moment, so the video is as sharp as the page and as smooth as its frame
// rate, however fast this machine draws.
//
// How: Playwright's clock stands in for the page's timers, animation frames and performance.now. The page moves
// only when a frame is taken (1/fps at a time). CSS transitions and Web Animations follow the browser's real
// clock, so settle() holds each one still and sets its time itself.
//
//   const { record } = require('./capture.cjs');
//   await record({ name, url, out, viewport, scale, play: async (scene) => { ... } });
// In play(): scene.hold(seconds), scene.move(target, seconds), scene.click(target), scene.scroll(y, seconds),
// scene.wait(pageFunction), scene.page. A target is a selector, a locator or { x, y }.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require('playwright');

// An ffmpeg with H.264: FFMPEG names one; otherwise the static build the explainer-video skill installs
// (its setup.sh), whose path it keeps in ~/.cache/explainer-video/ffmpeg-path.
const FFMPEG_PATH_FILE = path.join(os.homedir(), '.cache/explainer-video/ffmpeg-path');
function ffmpegPath() {
	if (process.env.FFMPEG) return process.env.FFMPEG;
	if (!fs.existsSync(FFMPEG_PATH_FILE)) throw new Error(`no ffmpeg: set FFMPEG to one with libx264, or run the explainer-video skill's setup.sh (${FFMPEG_PATH_FILE} is missing)`);
	return fs.readFileSync(FFMPEG_PATH_FILE, 'utf8').trim();
}
const FPS = 30;
// Passes settle() may take in one frame before it reports that the page never settles.
const FRAME_BUDGET = 8;
// The cursor's travel and click, in seconds.
const MOVE_SECONDS = 0.7;
const CLICK_SECONDS = 0.35;

/**
 * Runs in the page after the clock has moved to `now` (ms). Holds every animation at its moment and finishes the
 * ones that have run their length; repeats while that starts new ones in the same instant. A real frame passes
 * between rounds, which is when the browser sends the finish events.
 */
async function settle({ now, budget }) {
	const known = (window.__animations ??= new WeakMap());
	const realFrame = () => new Promise((resolve) => window.__realFrame(() => resolve()));
	for (let round = 0; round < budget; round++) {
		let changed = false;
		for (const animation of document.getAnimations()) {
			if (!animation.effect) continue;
			let record = known.get(animation);
			if (!record) {
				record = { born: now, finished: false };
				known.set(animation, record);
				animation.pause();
				changed = true;
			}
			if (record.finished) continue;
			const age = now - record.born;
			if (age >= animation.effect.getComputedTiming().endTime) {
				record.finished = true;
				animation.finish();
				changed = true;
			} else {
				animation.currentTime = age;
			}
		}
		await realFrame();
		if (!changed) return;
	}
	throw new Error(`the page's animations did not settle in ${budget} rounds at ${now}ms`);
}

// The drawn cursor and its click ring: above the page, never in the way of the real pointer.
const CURSOR = `
	<svg id="__cursor" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"
		style="position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;display:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))">
		<path d="M5 3l16 9.2-6.9 1.9-2.6 6.9z" fill="#fff" stroke="#1d1d1f" stroke-width="1.6" stroke-linejoin="round"/>
	</svg>
	<div id="__ring" style="position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;
		border:3px solid rgb(var(--capture-accent, 64 37 95) / .75);z-index:2147483646;pointer-events:none;display:none"></div>`;

// The same two elements for a phone: a fingertip dot, and the ring of its tap.
const FINGERTIP = `
	<div id="__cursor" aria-hidden="true" style="position:fixed;left:0;top:0;width:34px;height:34px;margin:-12px 0 0 -12px;border-radius:50%;
		background:rgb(var(--capture-accent, 64 37 95) / .28);border:2px solid rgba(255,255,255,.9);box-shadow:0 1px 6px rgba(0,0,0,.25);z-index:2147483647;pointer-events:none;display:none"></div>
	<div id="__ring" style="position:fixed;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;
		border:3px solid rgb(var(--capture-accent, 64 37 95) / .6);z-index:2147483646;pointer-events:none;display:none"></div>`;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// How much quality a recording keeps (x264's CRF: lower keeps more and weighs more). 16 is for scenes where
// little of the picture changes at a time, such as a cursor working a chart; a scene that scrolls a whole page
// changes every pixel and takes 20 to stay light.
const CRF = 16;

/**
 * frames → MP4 and a poster of its first frame. H.264 with 4:2:0 colour, which every browser plays, tagged
 * BT.709 so the brand colours show as the page does. The whole loop hangs off one keyframe: a keyframe of a
 * page full of text is the costly part of such a video, and a loop always starts from its first frame.
 * Returns the files and the encode's SSIM against the frames (1 is identical).
 */
function encode(frames, out, { fps, crf, count }) {
	const run = (args, options) => execFileSync(ffmpegPath(), ['-hide_banner', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', ...options });
	const input = ['-framerate', String(fps), '-i', path.join(frames, '%05d.png')];
	const picture = 'scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p';
	const mp4 = `${out}.mp4`;
	const poster = `${out}.jpg`;
	run([
		'-loglevel', 'error', ...input, '-vf', picture,
		'-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', String(crf), '-profile:v', 'high',
		'-x264-params', `keyint=${count}:min-keyint=${count}:scenecut=0`,
		'-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1',
		'-movflags', '+faststart', '-an', mp4
	]);
	run(['-loglevel', 'error', '-i', path.join(frames, '00000.png'), '-frames:v', '1', '-q:v', '3', poster]);
	// ffmpeg writes the measurement to its log, which arrives on stderr.
	const measured = spawnSync(ffmpegPath(), ['-hide_banner', '-i', mp4, ...input, '-lavfi', `[1:v]${picture}[frames];[0:v][frames]ssim`, '-f', 'null', '-'], { encoding: 'utf8' });
	const ssim = Number(measured.stderr.match(/SSIM .*All:([\d.]+)/)?.[1]);
	return { mp4, poster, ssim };
}

/**
 * Records one scene.
 *   name, url         the scene's file name and the page it opens
 *   out               folder for <name>.mp4 and <name>.jpg
 *   viewport, scale   the window in CSS px and its pixel density: the video is viewport × scale
 *   pointer           'mouse' (an arrow) or 'touch' (a fingertip dot, for phone scenes)
 *   accent            the click ring's colour as "R G B", e.g. the product's brand colour (default: a dark purple)
 *   crf               how much quality the video keeps (default 16; 20 for a scene that scrolls a whole page)
 *   allowHosts        other hosts the page may load from (its own host always may); the rest is blocked, which
 *                     keeps analytics, cookie dialogs and feedback widgets out of the picture
 *   prepare(context)  before the page opens: storage, cookies, routes
 *   ready(page)       until the page is ready to film (data in, fonts in)
 *   play(scene)       the scene itself
 */
async function record({ name, url, out, viewport = { width: 1280, height: 720 }, scale = 1.5, fps = FPS, pointer = 'mouse', accent, crf = CRF, allowHosts = [], prepare, ready, play }) {
	const frames = fs.mkdtempSync(path.join(os.tmpdir(), `capture-${name}-`));
	const browser = await chromium.launch();
	const context = await browser.newContext({ viewport, deviceScaleFactor: scale });
	const allowed = [new URL(url).hostname, ...allowHosts];
	await context.route((address) => !allowed.includes(address.hostname), (route) => route.abort());
	// The browser's real animation frame, kept before the clock replaces it: settle() waits on real frames.
	await context.addInitScript(() => (window.__realFrame = window.requestAnimationFrame.bind(window)));
	if (prepare) await prepare(context);
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.clock.install();
	await page.goto(url, { waitUntil: 'networkidle' });
	await page.evaluate(() => document.fonts.ready);
	if (ready) await ready(page);
	await page.evaluate((markup) => document.body.insertAdjacentHTML('beforeend', markup), pointer === 'touch' ? FINGERTIP : CURSOR);
	if (accent) await page.evaluate((colour) => document.documentElement.style.setProperty('--capture-accent', colour), accent);

	// From here the page's time moves only in frame(). `now` is the page's time in whole ms; the fraction of a
	// frame is carried over, so 30 frames are exactly one second.
	let now = (await page.evaluate(() => Date.now())) + 100;
	await page.clock.pauseAt(now);
	let owed = 0;
	let count = 0;
	let cursor = null;
	const frame = async () => {
		owed += 1000 / fps;
		const whole = Math.floor(owed);
		owed -= whole;
		now += whole;
		await page.clock.runFor(whole);
		await page.evaluate(settle, { now, budget: FRAME_BUDGET });
		await page.screenshot({ path: path.join(frames, `${String(count).padStart(5, '0')}.png`), type: 'png' });
		count += 1;
	};
	const framesFor = (seconds) => Math.max(1, Math.round(seconds * fps));
	// The smallest scroll, in CSS px, that moves the video by a whole pixel: 3 at a scale of 4/3, 1 at 1 or 2.
	const WHOLE_PIXEL_STEP = [1, 2, 3, 4, 5, 6, 7, 8].find((cssPx) => Math.abs(cssPx * scale - Math.round(cssPx * scale)) < 1e-6) ?? 1;
	const centreOf = async (target) => {
		if (typeof target === 'object' && 'x' in target) return target;
		const locator = typeof target === 'string' ? page.locator(target).first() : target;
		const box = await locator.boundingBox();
		if (!box) throw new Error(`${name}: nothing on screen for ${target}`);
		return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
	};
	const drawCursor = ({ x, y }, ring = null) =>
		page.evaluate(
			({ x, y, ring }) => {
				const arrow = document.getElementById('__cursor');
				arrow.style.display = 'block';
				arrow.style.transform = `translate(${x - 5}px, ${y - 3}px)`;
				const circle = document.getElementById('__ring');
				circle.style.display = ring === null ? 'none' : 'block';
				circle.style.transform = `translate(${x}px, ${y}px) scale(${0.4 + 0.8 * (ring ?? 0)})`;
				circle.style.opacity = String(1 - (ring ?? 0));
			},
			{ x, y, ring }
		);

	const scene = {
		page,
		/** Lets the page run for `seconds`. */
		hold: async (seconds) => {
			for (let index = 0; index < framesFor(seconds); index++) await frame();
		},
		/** Glides the cursor to the target; the real pointer goes with it, so hover states and tooltips show. */
		move: async (target, seconds = MOVE_SECONDS) => {
			const to = await centreOf(target);
			const from = cursor ?? { x: viewport.width * 0.55, y: viewport.height * 0.6 };
			const steps = framesFor(seconds);
			for (let step = 1; step <= steps; step++) {
				const t = easeInOut(step / steps);
				cursor = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
				await page.mouse.move(cursor.x, cursor.y);
				await drawCursor(cursor);
				await frame();
			}
		},
		/** Glides to the target and clicks it with the real pointer; a ring marks the click. */
		click: async (target, seconds = MOVE_SECONDS) => {
			await scene.move(target, seconds);
			const steps = framesFor(CLICK_SECONDS);
			for (let step = 0; step < steps; step++) {
				if (step === 1) {
					await page.mouse.down();
					await page.mouse.up();
				}
				await drawCursor(cursor, step / (steps - 1));
				await frame();
			}
			await drawCursor(cursor);
		},
		/**
		 * Scrolls the window to `top` px, eased. Each frame lands on a whole pixel of the video, so the page moves as
		 * one block between frames. Measured on a page scroll at a scale of 4/3: 10% smaller than landing between
		 * pixels (1.52 against 1.69 MB), with no loss; at a whole scale the browser lands on pixels by itself.
		 */
		scroll: async (top, seconds = 1.2) => {
			const from = await page.evaluate(() => window.scrollY);
			const steps = framesFor(seconds);
			for (let step = 1; step <= steps; step++) {
				const exact = from + (top - from) * easeInOut(step / steps);
				const landing = Math.round(exact / WHOLE_PIXEL_STEP) * WHOLE_PIXEL_STEP;
				await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), landing);
				await frame();
			}
		},
		/** Waits in real time, off camera, until pageFunction(arg) is true in the page: a page change, data arriving. */
		wait: async (pageFunction, arg) => {
			const started = Date.now();
			while (!(await page.evaluate(pageFunction, arg))) {
				if (Date.now() - started > 20000) throw new Error(`${name}: timed out waiting for ${pageFunction}`);
				await new Promise((resolve) => setTimeout(resolve, 100));
			}
		},
		/** Takes the cursor out of the picture. */
		hideCursor: () => page.evaluate(() => (document.getElementById('__cursor').style.display = 'none'))
	};

	await play(scene);
	await browser.close();
	if (errors.length) throw new Error(`${name}: the page reported errors: ${errors.join('; ')}`);
	fs.mkdirSync(out, { recursive: true });
	const files = encode(frames, path.join(out, name), { fps, crf, count });
	if (!process.env.KEEP_FRAMES) fs.rmSync(frames, { recursive: true, force: true });
	const megabytes = (file) => `${(fs.statSync(file).size / 1e6).toFixed(2)} MB`;
	console.log(`${name}: ${count} frames, ${(count / fps).toFixed(1)} s, ${Math.round(viewport.width * scale)}x${Math.round(viewport.height * scale)}, ${megabytes(files.mp4)}, SSIM ${files.ssim.toFixed(4)}${process.env.KEEP_FRAMES ? `, frames in ${frames}` : ''}`);
	return { ...files, frames: count, seconds: count / fps };
}

module.exports = { record };

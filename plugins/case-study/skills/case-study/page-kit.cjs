// The parts every case study preview shares: a laptop and a phone that play a recording on their screens, plain
// looping recordings, the motion as the page scrolls, and the page around them in the site's own shell
// (site-shell.cjs saves that shell). A project's build-page.cjs holds the words and the order of the sections.
//
//   const kit = require('<skill>/page-kit.cjs');
//   fs.writeFileSync('preview/index.html', kit.page({ title, shellDir, css, main }));
// Everything the kit draws sits under the class "cs", so it never restyles the site's own header or footer.
const fs = require('fs');
const path = require('path');

/** Text made safe to put inside HTML. */
const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A looping recording: silent, with a poster, played while it is on screen (MOTION_SCRIPT).
 * name: the file in media/ without its extension; label: what it shows, for screen readers.
 */
const loop = (name, label) =>
	`<video data-loop muted loop playsinline preload="metadata" poster="media/${name}.jpg" aria-label="${escape(label)}"><source src="media/${name}.mp4" type="video/mp4"></video>`;

/** A laptop with a recording on its screen. The screen is 16:10: record at 1440 x 900. */
const laptop = (name, label) => `
	<div class="device laptop">
		<div class="laptop-lid"><div class="laptop-screen">${loop(name, label)}<i class="laptop-notch"></i></div></div>
		<div class="laptop-base"></div>
	</div>`;

/** A phone with a recording under its status bar. The recording is 390 x 800: the status bar takes the 50 above. */
const phone = (name, label) => `
	<div class="device phone">
		<div class="phone-body"><div class="phone-screen">
			<div class="phone-status"><span>9:41</span><span class="phone-icons"><i></i><i></i><i></i></span></div>
			<i class="phone-island"></i>
			${loop(name, label)}
			<i class="phone-home"></i>
		</div></div>
	</div>`;

/**
 * A browser window with a recording in it: a flat frame, for a section that should not show a device. `address`
 * is shown in the address bar as the visitor would see it. The recording is 16:10, as for a laptop.
 */
const browser = (name, label, address) => `
	<div class="device browser">
		<div class="browser-bar"><span class="browser-dots"><i></i><i></i><i></i></span><span class="browser-address">${escape(address)}</span></div>
		<div class="browser-screen">${loop(name, label)}</div>
	</div>`;

/**
 * Part of a recording, cut out as its own panel: the region x, y, w, h of a recording `full` wide and high (CSS
 * pixels of the recording's viewport, 1440 x 900 for a laptop scene). Two crops of one recording stay in step: the
 * second carries data-follow and the page keeps it on the first one's time (POSE_SCRIPT).
 */
const crop = (name, label, { x, y, w, h, full = [1440, 900], follow = false }) => `
	<div class="crop" style="aspect-ratio: ${w} / ${h}">
		<div class="crop-inner" style="width: ${(full[0] / w) * 100}%; left: ${(-x / w) * 100}%; top: ${(-y / h) * 100}%">${loop(name, label).replace('<video', follow ? '<video data-follow' : '<video')}</div>
	</div>`;

/** A gap that waits for someone's own words (a quote, a name): drawn as a gap, never filled in for them. */
const gap = (what) => `<p class="cs-gap">${escape(what)}</p>`;

// The devices are drawn in units of their own width (cqw), so one drawing fits every size.
const DEVICE_CSS = `
	.cs .device { container-type: inline-size; position: relative; }
	.cs .device video { display: block; width: 100%; height: 100%; object-fit: cover; background: #fff; }
	.cs .laptop-lid { width: 86%; margin: 0 auto; padding: 1.3cqw 1.3cqw 1.5cqw; background: #0c0c0e; border-radius: 2cqw 2cqw 0 0; box-shadow: inset 0 0 0 .16cqw #3a3a3f, 0 3cqw 7cqw rgba(0, 0, 0, .28); }
	.cs .laptop-screen { position: relative; aspect-ratio: 16 / 10; overflow: hidden; border-radius: .5cqw; background: #000; }
	.cs .laptop-notch { position: absolute; top: 0; left: 50%; width: 9cqw; height: 1.25cqw; transform: translateX(-50%); background: #0c0c0e; border-radius: 0 0 .7cqw .7cqw; }
	.cs .laptop-base { position: relative; height: 1.7cqw; background: linear-gradient(#e7e8eb, #c3c5ca 45%, #8d8f95); border-radius: .3cqw .3cqw 1.5cqw 1.5cqw; box-shadow: 0 2cqw 3cqw rgba(0, 0, 0, .22); }
	.cs .laptop-base::before { content: ''; position: absolute; top: 0; left: 50%; width: 13cqw; height: .6cqw; transform: translateX(-50%); background: #a4a6ac; border-radius: 0 0 1cqw 1cqw; }
	.cs .phone-body { padding: 2.6cqw; background: #0c0c0e; border-radius: 15cqw; box-shadow: 0 0 0 .8cqw #8b8d93, 0 0 0 1.1cqw #5d5f64, 0 5cqw 10cqw rgba(0, 0, 0, .32); }
	.cs .phone-screen { position: relative; display: flex; flex-direction: column; aspect-ratio: 390 / 850; overflow: hidden; border-radius: 12.4cqw; background: #fff; }
	.cs .phone-status { display: flex; flex: 0 0 5.9%; align-items: center; justify-content: space-between; padding: 0 9cqw 0 10cqw; color: #111; background: var(--phone-status, #fff); font: 600 4.1cqw/1 system-ui, -apple-system, sans-serif; }
	.cs .phone-icons { display: flex; gap: 1.4cqw; align-items: center; }
	.cs .phone-icons i { display: block; height: 2.7cqw; background: #111; border-radius: .7cqw; }
	.cs .phone-icons i:nth-child(1) { width: 4.2cqw; clip-path: polygon(0 100%, 0 70%, 22% 70%, 22% 100%, 28% 100%, 28% 45%, 50% 45%, 50% 100%, 56% 100%, 56% 22%, 78% 22%, 78% 100%, 84% 100%, 84% 0, 100% 0, 100% 100%); border-radius: 0; }
	.cs .phone-icons i:nth-child(2) { width: 3.6cqw; border-radius: 50% 50% 0 0 / 100% 100% 0 0; clip-path: polygon(50% 100%, 0 30%, 12% 0, 88% 0, 100% 30%); }
	.cs .phone-icons i:nth-child(3) { width: 6cqw; }
	.cs .phone-island { position: absolute; top: 2.4cqw; left: 50%; z-index: 2; width: 29cqw; height: 8.2cqw; transform: translateX(-50%); background: #0c0c0e; border-radius: 5cqw; }
	.cs .phone-screen video { flex: 1 1 0; min-height: 0; }
	.cs .phone-home { position: absolute; bottom: 1.9cqw; left: 50%; width: 35cqw; height: 1.2cqw; transform: translateX(-50%); background: rgba(12, 12, 14, .8); border-radius: 1cqw; }
	.cs .plain-loop { overflow: hidden; background: #fff; border-radius: 1.5rem; box-shadow: 0 1.5rem 3.5rem rgba(0, 0, 0, .12); }
	.cs .plain-loop video { display: block; width: 100%; height: auto; }
	.cs .cs-gap { margin: 0; padding: 1rem 1.25rem; border: 2px dashed currentColor; border-radius: 1rem; font-size: 1.125rem; opacity: .7; }
	.cs .browser { overflow: hidden; background: #fff; border-radius: 1.4cqw; box-shadow: 0 0 0 .1cqw rgba(0, 0, 0, .08), 0 3cqw 7cqw rgba(0, 0, 0, .18); }
	.cs .browser-bar { display: flex; align-items: center; gap: 2cqw; height: 3.6cqw; padding: 0 1.6cqw; background: #f1f1f2; border-bottom: .1cqw solid #e2e2e4; }
	.cs .browser-dots { display: flex; gap: .7cqw; }
	.cs .browser-dots i { display: block; width: 1cqw; height: 1cqw; border-radius: 50%; background: #d0d0d4; }
	.cs .browser-address { flex: 1; max-width: 60%; margin: 0 auto; padding: .45cqw 1.4cqw; background: #fff; border-radius: 1cqw; color: #555; font: 1.25cqw/1.2 system-ui, -apple-system, sans-serif; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.cs .browser-screen { aspect-ratio: 16 / 10; overflow: hidden; }
	.cs .crop { position: relative; overflow: hidden; background: #fff; }
	.cs .crop-inner { position: absolute; }
	.cs .crop-inner video { display: block; width: 100%; height: auto; }`;

// Parts marked data-reveal rise into place as they scroll into view (data-reveal="scale" also grows a little;
// --delay staggers neighbours). Without scripts the page shows everything, and visitors who ask for less motion
// get it still.
const MOTION_CSS = `
	.js .cs [data-reveal] { opacity: 0; transform: translateY(32px); transition: opacity .8s ease var(--delay, 0ms), transform .8s cubic-bezier(.2, .7, .2, 1) var(--delay, 0ms); }
	.js .cs [data-reveal].is-in { opacity: 1; transform: none; }
	.js .cs [data-reveal='scale'] { transform: translateY(40px) scale(.96); }
	.cs .float { animation: cs-float 7s ease-in-out infinite; }
	@keyframes cs-float { 50% { translate: 0 -2.2%; } }
	@media (prefers-reduced-motion: reduce) {
		.js .cs [data-reveal] { opacity: 1; transform: none; transition: none; }
		.cs .float { animation: none; }
	}`;

// The page's motion: recordings play while they are on screen, parts rise in once, a figure marked data-count
// counts up to its value. Visitors who ask for less motion get none of it and press play themselves.
const MOTION_SCRIPT = `
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const loops = [...document.querySelectorAll('video[data-loop]')];
	const watch = (elements, options, seen) => {
		const observer = new IntersectionObserver((entries) => entries.filter((entry) => seen(entry, observer)), options);
		for (const element of elements) observer.observe(element);
	};

	// A recording plays while a third of it is on screen and rests when it leaves. A crop shows only part of its
	// video, so the crop's own box is what counts.
	const shownBy = (video) => video.closest('.crop') ?? video;
	// A pause that lands before play() has started rejects it with an AbortError: expected when scrolling fast.
	const play = (video) => video.play().catch((error) => { if (error.name !== 'AbortError') throw error; });
	const videoIn = (box) => (box.matches('video') ? box : box.querySelector('video'));
	if (calm) for (const video of loops) video.controls = true;
	else watch(loops.map(shownBy), { threshold: 0.35 }, ({ target, isIntersecting }) => (isIntersecting ? play(videoIn(target)) : videoIn(target).pause()));

	// Parts rise into place the first time they come into view.
	watch(document.querySelectorAll('[data-reveal]'), { threshold: 0.15 }, ({ target, isIntersecting }, observer) => {
		if (!isIntersecting) return;
		target.classList.add('is-in');
		observer.unobserve(target);
	});

	// A figure counts up to its value, once, with the decimals it was written with.
	const COUNT_MS = 1400;
	if (!calm)
		watch(document.querySelectorAll('[data-count]'), { threshold: 0.6 }, ({ target, isIntersecting }, observer) => {
			if (!isIntersecting) return;
			observer.unobserve(target);
			const end = Number(target.dataset.count);
			const decimals = (target.dataset.count.split('.')[1] ?? '').length;
			const started = performance.now();
			const step = (now) => {
				const share = Math.min(1, (now - started) / COUNT_MS);
				target.textContent = (end * (1 - Math.pow(1 - share, 3))).toFixed(decimals);
				if (share < 1) requestAnimationFrame(step);
			};
			requestAnimationFrame(step);
		});`;

// Poses: a part marked data-pose="<name>" is moved by the case study's window.casePoses[name](element, t, length),
// where t is the time in seconds of the recording that sets its clock (data-pose-clock on that video, or the first
// one inside the part) and length the recording's length. A pose computed from time alone looks the same in the
// page and in section-video.cjs, which calls the same function for each frame it renders. A video marked
// data-follow is kept on its part's clock, so two crops of one recording show the same moment.
const POSE_SCRIPT = `
	window.casePose = (element, t, length) => window.casePoses?.[element.dataset.pose]?.(element, t, length);
	const posed = [...document.querySelectorAll('[data-pose]')];
	const clockOf = (element) => element.querySelector('video[data-pose-clock]') ?? element.querySelector('video:not([data-follow])');
	if (!calm && posed.length) {
		const tick = () => {
			for (const element of posed) {
				const clock = clockOf(element);
				if (!clock || !clock.duration) continue;
				window.casePose(element, clock.currentTime, clock.duration);
				for (const follower of element.querySelectorAll('video[data-follow]')) {
					if (Math.abs(follower.currentTime - clock.currentTime) > 0.08) follower.currentTime = clock.currentTime;
					if (clock.paused !== follower.paused) clock.paused ? follower.pause() : play(follower);
				}
			}
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}`;

/**
 * The whole page: the site's saved stylesheet, header and footer around the case study.
 *   title      the browser tab's title
 *   shellDir   where site-shell.cjs saved header.html, footer.html and shell.json
 *   css        the case study's own CSS (its colours, its hero, its bands), written against ".cs"
 *   main       the case study's sections, as HTML
 *   mainClass, articleClass   the classes the site's template gives <main> and <article>
 *   script     the case study's own script, run after the kit's: where it defines window.casePoses
 * The page is marked noindex and carries none of the site's scripts.
 */
function page({ title, shellDir, css = '', main, mainClass = '', articleClass = '', script = '' }) {
	const shell = (name) => fs.readFileSync(path.join(shellDir, name), 'utf8');
	const saved = JSON.parse(shell('shell.json'));
	return `<!doctype html>
<html ${saved.html}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escape(title)} (local preview)</title>
<link rel="stylesheet" href="assets/site.css">
<script>document.documentElement.classList.add('js');</script>
<style>${DEVICE_CSS}
${MOTION_CSS}
${css}
</style>
</head>
<body ${saved.body}>
${shell('header.html')}
<main id="main" class="cs ${mainClass}">
<article class="${articleClass}">
${main}
</article>
</main>
${shell('footer.html')}
<script>${script}
${MOTION_SCRIPT}
${POSE_SCRIPT}
</script>
</body>
</html>
`;
}

module.exports = { escape, loop, laptop, phone, browser, crop, gap, page };

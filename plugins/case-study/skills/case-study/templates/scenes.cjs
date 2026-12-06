// A project's scenes for its case study: copy into the case study folder's tools/, set SITE and the selectors,
// then one entry per recording. Each becomes preview/media/<name>.mp4 and <name>.jpg.
// Before running: serve the project's production build, on a port of its own.
//   CASE_STUDY_SKILL=<skill folder> NODE_PATH="$(npm root -g)" node tools/scenes.cjs [filter]
//   SITE   the product's address (default below)      KEEP_FRAMES=1 keeps the PNG frames
const path = require('path');

// The case-study skill: CASE_STUDY_SKILL, or the copy installed in this project.
const SKILL = process.env.CASE_STUDY_SKILL ?? path.resolve(__dirname, '../../../.claude/skills/case-study');
const { record } = require(path.join(SKILL, 'capture.cjs'));

const SITE = process.env.SITE ?? 'http://localhost:4173';
const OUT = path.resolve(__dirname, '../preview/media');
// The screens of the page's two device frames (page-kit.cjs). A laptop screen is 16:10: the desktop layout at
// 1440 x 900. The phone's screen is 390 x 800 under its status bar, with a fingertip for a pointer.
// Film each recording at the size the page shows it on a high-density screen, no larger: check.cjs prints that
// size beside each recording's own and says which ones to record larger or smaller. These four fit the template
// page: a device in a band is shown about twice as large as the same device in the hero.
const LAPTOP = { viewport: { width: 1440, height: 900 }, scale: 4 / 3 }; // 1920 x 1200
const LAPTOP_HERO = { ...LAPTOP, scale: 1 }; // 1440 x 900
const PHONE = { viewport: { width: 390, height: 800 }, scale: 1.5, pointer: 'touch' }; // 585 x 1200
const PHONE_HERO = { ...PHONE, scale: 1 }; // 390 x 800
// A scene that scrolls a whole page changes every pixel, so it keeps a little less quality to stay light.
const SCROLLING = { crf: 20 };
// The product's brand colour as "R G B", for the ring that marks a click.
const ACCENT = '64 37 95';

// Before each page opens: whatever makes the product look as a returning visitor sees it (a dismissed welcome
// panel, a demo session). Never film a real account or real people's data.
const prepare = async (context) => {
	// await context.addInitScript(() => localStorage.setItem('welcome-seen', 'true'));
};

/** How far down the page a piece of its text sits, less the room to leave above it. */
const topOf = async (page, text, room = 110) => {
	const box = await page.getByText(text, { exact: true }).first().boundingBox();
	return Math.max(0, box.y + (await page.evaluate(() => window.scrollY)) - room);
};

const SCENES = {
	// The home page on a laptop, top to bottom. Hold longest where the page itself moves.
	'home-scroll': {
		...LAPTOP_HERO,
		...SCROLLING,
		url: `${SITE}/`,
		play: async (scene) => {
			const { page } = scene;
			await scene.hold(3);
			await scene.scroll(await topOf(page, 'A heading further down'), 1.5);
			await scene.hold(2);
			await scene.scroll(0, 1.8);
			await scene.hold(0.6);
		}
	},
	// One screen doing its job: the cursor changes something and the page answers.
	'feature': {
		...LAPTOP,
		url: `${SITE}/a-page`,
		ready: (page) => page.waitForSelector('main'),
		play: async (scene) => {
			const { page } = scene;
			await scene.hold(0.8);
			await scene.click(page.getByRole('button', { name: 'An option' }));
			await scene.hold(2);
		}
	},
	// The same screen on a phone, for a phone that stands in a band: filmed larger than the hero's phone.
	'phone-feature': {
		...PHONE,
		url: `${SITE}/a-page`,
		ready: (page) => page.waitForSelector('main'),
		play: async (scene) => {
			const { page } = scene;
			await scene.hold(1);
			await scene.click(page.getByRole('button', { name: 'An option' }));
			await scene.hold(2);
		}
	},
	// The home page on the hero's phone. After a tap that changes the page, wait off camera for the new page.
	'phone-home': {
		...PHONE_HERO,
		...SCROLLING,
		url: `${SITE}/`,
		play: async (scene) => {
			const { page } = scene;
			await scene.hold(2.5);
			await scene.scroll(await topOf(page, 'A heading further down'), 1.6);
			await scene.hold(2);
			// await scene.click(page.getByRole('link', { name: 'Next' }));
			// await scene.wait((ending) => location.pathname.endsWith(ending), '/next-page');
			await scene.scroll(0, 1.8);
			await scene.hold(0.6);
		}
	}
};

(async () => {
	const filter = process.argv[2] ?? '';
	const chosen = Object.entries(SCENES).filter(([name]) => name.includes(filter));
	if (!chosen.length) throw new Error(`no scene matches "${filter}"`);
	for (const [name, scene] of chosen) await record({ name, out: OUT, prepare, accent: ACCENT, ...scene });
})().catch((error) => {
	console.error(error);
	process.exit(1);
});

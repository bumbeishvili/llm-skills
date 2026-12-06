// Reads every case study the site already has, in full, so the new one can match them: how many words each
// runs to, which sections they share, how each section is written. One example shows a skeleton; the set shows
// the house style.
//   NODE_PATH="$(npm root -g)" node read-all.cjs <the "our work" page's address> <folder for the texts>
// Writes one <slug>.md per case study (each section's classes, background, headings, all its text, media and
// links) and prints the word counts. Only the site's own host is loaded, which keeps the visits out of its
// analytics.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [index, outDir] = process.argv.slice(2);
if (!index || !outDir) throw new Error('usage: node read-all.cjs <the "our work" page\'s address> <folder for the texts>');

// Runs in the index page: the pages one level below it, which are its case studies.
function caseStudies() {
	const base = location.pathname.replace(/\/?$/, '/');
	const below = (link) => link.origin === location.origin && link.pathname.startsWith(base) && link.pathname.slice(base.length).split('/').filter(Boolean).length === 1;
	return [...new Set([...document.querySelectorAll('a[href]')].filter(below).map((link) => link.origin + link.pathname))];
}

// Runs in a case study: one entry per section of its main part.
function sections() {
	const words = (text) => text.replace(/\s+/g, ' ').trim();
	const main = document.querySelector('main article') ?? document.querySelector('main') ?? document.body;
	return [...main.querySelectorAll('section')]
		.filter((section) => !section.parentElement.closest('section'))
		.map((section) => ({
			classes: section.className.trim(),
			background: getComputedStyle(section).backgroundColor,
			headings: [...section.querySelectorAll('h1, h2, h3, h4')].map((heading) => `${heading.localName}: ${words(heading.textContent)}`),
			// A paragraph inside a quote would otherwise be read twice.
			text: [...section.querySelectorAll('p, li, figcaption')].filter((item) => !item.querySelector('p, li')).map((item) => words(item.textContent)).filter(Boolean),
			media: [...section.querySelectorAll('img, video, iframe')].map((item) => `${item.localName} ${item.naturalWidth || item.videoWidth || item.width}x${item.naturalHeight || item.videoHeight || item.height}`),
			links: [...section.querySelectorAll('a[href]')].map((link) => `${words(link.textContent)} -> ${link.href}`).filter((line) => !line.startsWith(' ->'))
		}));
}

const count = (texts) => texts.join(' ').split(' ').filter(Boolean).length;

(async () => {
	fs.mkdirSync(outDir, { recursive: true });
	const browser = await chromium.launch();
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const host = new URL(index).hostname;
	await context.route((url) => url.hostname !== host, (route) => route.abort());
	const page = await context.newPage();
	await page.goto(index, { waitUntil: 'networkidle', timeout: 60000 });
	const links = await page.evaluate(caseStudies);
	if (!links.length) throw new Error(`${index} links no page one level below itself`);

	for (const link of links) {
		await page.goto(link, { waitUntil: 'networkidle', timeout: 60000 });
		const slug = new URL(link).pathname.split('/').filter(Boolean).at(-1);
		const found = await page.evaluate(sections);
		const total = found.reduce((sum, section) => sum + count(section.text), 0);
		const lines = found.flatMap((section, number) => [
			`## ${String(number + 1).padStart(2, '0')} <${section.classes}>${section.background === 'rgba(0, 0, 0, 0)' ? '' : ` ${section.background}`}`,
			...section.headings,
			...section.text.map((text) => `  ${text}`),
			...(section.media.length ? [`[media: ${section.media.join(', ')}]`] : []),
			...(section.links.length ? [`[links: ${section.links.join(' ; ')}]`] : []),
			''
		]);
		fs.writeFileSync(path.join(outDir, `${slug}.md`), [`# ${slug} (${total} words, ${found.length} sections)`, link, '', ...lines].join('\n'));
		console.log(`${String(total).padStart(5)} words, ${String(found.length).padStart(2)} sections  ${slug}`);
	}
	console.log(`${links.length} case studies read into ${outDir}`);
	await browser.close();
})().catch((error) => {
	console.error(error);
	process.exit(1);
});

// Read-only: the draft's state as its edit screen holds it. Layouts in order with every field's value, then the
// title, address, featured image and Yoast keyphrase. Changes nothing.
//   NODE_PATH="$(npm root -g)" node inspect.cjs <case study>/wordpress/site.json [post id] [out.json]
const fs = require('fs');
const { load, openTab, useAcf } = require('./settings.cjs');

const settings = load(process.argv[2]);
const post = process.argv[3] ?? settings.draft;
(async () => {
	const { browser, page } = await openTab(settings);
	await page.goto(`${settings.admin}post.php?post=${post}&action=edit`, { waitUntil: 'domcontentloaded' });
	await page.waitForFunction(() => window.acf && window.tinymce, null, { timeout: 30000 });
	await page.waitForTimeout(2000);
	await useAcf(settings, page);
	const state = await page.evaluate(() => {
		const cs = window.__caseStudy;
		return {
			post: document.querySelector('#post_ID')?.value,
			status: document.querySelector('#original_post_status')?.value,
			title: document.querySelector('#title')?.value,
			slug: document.querySelector('#post_name')?.value,
			featuredImage: document.querySelector('#_thumbnail_id')?.value,
			keyphrase: document.querySelector('#yoast_wpseo_focuskw')?.value,
			synonyms: document.querySelector('#yoast_wpseo_keywordsynonyms')?.value,
			layouts: cs.layouts().map((layout, index) => ({ index, type: layout.dataset.layout, fields: cs.read(layout) }))
		};
	});
	console.log(`post ${state.post} (${state.status}) "${state.title}" slug ${state.slug} | featured ${state.featuredImage} | keyphrase "${state.keyphrase}" synonyms ${state.synonyms}`);
	state.layouts.map((layout) => console.log(`${String(layout.index).padStart(2)} ${layout.type}\n${Object.entries(layout.fields).filter(([, value]) => value !== '' && value !== null).map(([name, value]) => `     ${name}: ${(typeof value === 'string' ? value : JSON.stringify(value)).replace(/\s+/g, ' ').slice(0, 220)}`).join('\n')}`));
	if (process.argv[4]) fs.writeFileSync(process.argv[4], `${JSON.stringify(state, null, 1)}\n`);
	await page.close({ runBeforeUnload: false });
	await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });

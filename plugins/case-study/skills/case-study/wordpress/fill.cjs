// Fills the case study's draft from a plan: field values by layout, layouts to remove and add, the title, address,
// featured image, and the Yoast keyphrase left over from the copied case study. Checks the draft's layouts are the
// ones the plan was written against before changing anything, and saves with "Save Draft" only.
//   NODE_PATH="$(npm root -g)" node fill.cjs <case study>/wordpress/site.json <plan.json>
// plan.json:
//   {
//     "expectLayouts": ["hero", "large_text_block", …],      the draft's layouts, as inspect.cjs printed them
//     "title": "Client | Product", "slug": "client-product", "featuredImage": 24402, "clearYoastKeyphrase": true,
//     "fields": [{ "layout": 0, "name": "section_h1", "kind": "text", "value": "…" }, …],
//                kind: text | wysiwyg | image | color | link ({ "title", "url", "target" }); layout: an index into expectLayouts
//     "removeLayouts": [8],                                  indexes into expectLayouts
//     "addLayouts": [{ "type": "responsive_image", "before": 9, "fields": [{ "name": "image", "kind": "image", "value": 24404 }] }],
//     "expectAfter": ["hero", …]                             the layouts the result must have
//   }
const fs = require('fs');
const { load, openTab, openDraft, saveDraft, useAcf } = require('./settings.cjs');

const settings = load(process.argv[2]);
const plan = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
let tab = null;
(async () => {
	const { browser, page } = await openTab(settings);
	tab = page;
	await openDraft(settings, page);
	await useAcf(settings, page);
	const layouts = await page.evaluate(() => window.__caseStudy.layouts().map((layout) => layout.dataset.layout));
	if (JSON.stringify(layouts) !== JSON.stringify(plan.expectLayouts)) throw new Error(`the draft's layouts are not the plan's: ${layouts.join(', ')}`);

	const result = await page.evaluate((plan) => {
		const cs = window.__caseStudy;
		const fc = cs.content();
		// Taken before anything moves, so every index means what it meant in expectLayouts.
		const original = cs.layouts();
		(plan.fields ?? []).map((item) => cs.write(original[item.layout], item));
		for (const add of plan.addLayouts ?? []) {
			const added = fc.add({ layout: add.type, before: window.jQuery(original[add.before]) });
			(add.fields ?? []).map((item) => cs.write(added[0] ?? added, item));
		}
		(plan.removeLayouts ?? []).map((index) => fc.removeLayout(window.jQuery(original[index])));
		if (plan.title) document.querySelector('#title').value = plan.title;
		if (plan.slug && document.querySelector('#post_name')) document.querySelector('#post_name').value = plan.slug;
		if (plan.featuredImage) document.querySelector('#_thumbnail_id').value = String(plan.featuredImage);
		return { fields: (plan.fields ?? []).length, added: (plan.addLayouts ?? []).length, removed: (plan.removeLayouts ?? []).length };
	}, plan);
	await page.waitForTimeout(1500);
	if (plan.clearYoastKeyphrase) {
		for (const input of ['#focus-keyword-input-metabox', '#synonyms-input-metabox']) {
			if (await page.locator(input).count()) await page.fill(input, '');
		}
	}
	const after = await page.evaluate(() => window.__caseStudy.layouts().map((layout) => layout.dataset.layout));
	if (plan.expectAfter && JSON.stringify(after) !== JSON.stringify(plan.expectAfter)) throw new Error(`layouts not as planned, nothing saved: ${after.join(', ')}`);
	const saved = await saveDraft(page);
	tab = null;
	console.log(`${result.fields} fields, ${result.added} layouts added, ${result.removed} removed; ${saved.message}\npreview: ${saved.preview}`);
	await page.close();
	await browser.close();
})().catch(async (error) => {
	console.error('STOPPED, nothing saved:', error.message);
	if (tab) await tab.close({ runBeforeUnload: false }).catch(() => {});
	process.exit(1);
});

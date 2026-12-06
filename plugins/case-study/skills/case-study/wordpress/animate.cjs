// Replaces still pictures on the case study's draft with animated ones. The template's image layout hands most
// screens smaller copies of a picture, and WordPress makes those copies still, so each animation goes into a
// content block as a plain <img> of the original file, which no copy replaces. Checks each picture it replaces
// is the one named, and saves with "Save Draft" only.
//   NODE_PATH="$(npm root -g)" node animate.cjs <case study>/wordpress/site.json <animations.json>
// animations.json: [{ "stillId": 24406, "src": "https://…/<prefix>…-animated.webp", "alt": "…", "width": 2560, "height": 1494 }]
const fs = require('fs');
const { load, openTab, openDraft, saveDraft, useAcf } = require('./settings.cjs');

const settings = load(process.argv[2]);
const swaps = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
for (const swap of swaps) {
	if (!new URL(swap.src).pathname.split('/').pop().startsWith(settings.mediaPrefix)) throw new Error(`${swap.src} is not one of this case study's files ("${settings.mediaPrefix}")`);
}
let tab = null;
(async () => {
	const { browser, page } = await openTab(settings);
	tab = page;
	await openDraft(settings, page);
	await useAcf(settings, page);
	const done = await page.evaluate((swaps) => {
		const cs = window.__caseStudy;
		const fc = cs.content();
		return swaps.map((swap) => {
			const still = cs.layouts().find((layout) => layout.dataset.layout === 'responsive_image' && String(cs.field(layout, 'image').val()) === String(swap.stillId));
			if (!still) throw new Error('no image layout holds attachment ' + swap.stillId);
			const added = fc.add({ layout: 'content_block', before: window.jQuery(still) });
			const alt = swap.alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
			cs.write(added[0] ?? added, { name: 'body', kind: 'wysiwyg', value: '<img src="' + swap.src + '" alt="' + alt + '" width="' + swap.width + '" height="' + swap.height + '" style="display: block; width: 100%; height: auto;">' });
			fc.removeLayout(window.jQuery(still));
			return swap.stillId;
		});
	}, swaps);
	await page.waitForTimeout(1500);
	const after = await saveDraft(page);
	tab = null;
	console.log(`replaced the stills ${done.join(', ')}; ${after.message}`);
	await page.close();
	await browser.close();
})().catch(async (error) => {
	console.error('STOPPED, nothing saved:', error.message);
	if (tab) await tab.close({ runBeforeUnload: false }).catch(() => {});
	process.exit(1);
});

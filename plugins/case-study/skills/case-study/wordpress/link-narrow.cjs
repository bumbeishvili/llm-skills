// Gives an image a narrow alternative for the infogr8 Image Video plugin (plugin/, 1.2.0 and later): sets the
// image's "On narrow screens" field to another image's address on its Edit Media screen and saves with Update.
// Screens under 768 px wide then show the other image's video instead. Both images must be the case study's own
// uploads and each already linked to its video (link-video.cjs).
//   NODE_PATH="$(npm root -g)" node link-narrow.cjs <case study>/wordpress/site.json <image id> <narrow image id>
const { load, openTab } = require('./settings.cjs');

const FIELD = 'infogr8_narrow_image';
const settings = load(process.argv[2]);
const [imageId, narrowId] = process.argv.slice(3, 5).map(Number);
if (!imageId || !narrowId) throw new Error('give the image id and the narrow image id');

/** An image as its Edit Media screen shows it, after checking it is one of this case study's uploads. */
const openImage = async (page, id) => {
	await page.goto(`${settings.admin}post.php?post=${id}&action=edit`, { waitUntil: 'domcontentloaded' });
	const found = await page.evaluate(() => ({
		type: document.querySelector('#post_type')?.value,
		address: document.querySelector('#attachment_url')?.value ?? ''
	}));
	const name = found.address.split('/').pop();
	if (found.type !== 'attachment') throw new Error(`#${id} is not an attachment: ${JSON.stringify(found)}`);
	if (!name.startsWith(settings.mediaPrefix)) throw new Error(`#${id} (${name}) is not one of this case study's uploads`);
	return { ...found, name };
};

(async () => {
	const { browser, page } = await openTab(settings);
	const narrow = await openImage(page, narrowId);
	await openImage(page, imageId);
	const input = page.locator(`[name="attachments[${imageId}][${FIELD}]"]`);
	if ((await input.count()) !== 1) throw new Error(`#${imageId} has no "On narrow screens" field: is plugin 1.2.0 or later active, and is it an image?`);
	const earlier = await input.inputValue();
	if (earlier && earlier !== narrow.address) throw new Error(`#${imageId} already names ${earlier}; empty it first if it should change`);
	await input.fill(narrow.address);
	await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }), page.click('#publish')]);

	const status = await page.locator(`.compat-field-${FIELD} .help`).innerText();
	console.log(`#${imageId}: ${status}`);
	await page.close();
	await browser.close();
	if (!status.includes(`show ${narrow.name}`)) process.exit(1);
})().catch((error) => { console.error('STOPPED:', error.message); process.exit(1); });

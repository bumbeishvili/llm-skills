// Links an image to a video for the infogr8 Image Video plugin (plugin/): sets the image's "Play as video" field on
// its Edit Media screen and saves with Update, then reads back the status the plugin prints under the field.
// Both must be the case study's own uploads (their file names start with the media prefix) and the video an MP4.
// With alt text, it also sets the image's Alternative Text, which the plugin gives the video as its label; without,
// the video is hidden from screen readers, as a decorative hero should be.
//   NODE_PATH="$(npm root -g)" node link-video.cjs <case study>/wordpress/site.json <image id> <video id> ["alt text"]
const { load, openTab } = require('./settings.cjs');

const FIELD = 'infogr8_play_as_video';
const settings = load(process.argv[2]);
const [imageId, videoId] = process.argv.slice(3, 5).map(Number);
const alt = process.argv[5];
if (!imageId || !videoId) throw new Error('give the image id and the video id');

/** An attachment as its Edit Media screen shows it, after checking it is one of this case study's uploads. */
const openAttachment = async (page, id) => {
	await page.goto(`${settings.admin}post.php?post=${id}&action=edit`, { waitUntil: 'domcontentloaded' });
	const found = await page.evaluate(() => ({
		type: document.querySelector('#post_type')?.value,
		address: document.querySelector('#attachment_url')?.value ?? '',
		fileType: document.querySelector('.misc-pub-filetype strong')?.textContent.trim() ?? ''
	}));
	const name = found.address.split('/').pop();
	if (found.type !== 'attachment') throw new Error(`#${id} is not an attachment: ${JSON.stringify(found)}`);
	if (!name.startsWith(settings.mediaPrefix)) throw new Error(`#${id} (${name}) is not one of this case study's uploads`);
	return { ...found, name };
};

(async () => {
	const { browser, page } = await openTab(settings);
	const video = await openAttachment(page, videoId);
	if (!/MP4|video\/mp4/i.test(video.fileType) && !video.name.endsWith('.mp4')) throw new Error(`#${videoId} is not an MP4: ${video.fileType}`);
	await openAttachment(page, imageId);

	const input = page.locator(`[name="attachments[${imageId}][${FIELD}]"]`);
	if ((await input.count()) !== 1) throw new Error(`#${imageId} has no "Play as video" field: is the plugin active, and is it an image?`);
	const earlier = await input.inputValue();
	if (earlier && earlier !== video.address) throw new Error(`#${imageId} already plays ${earlier}; empty it first if it should change`);
	await input.fill(video.address);
	if (alt !== undefined) await page.fill('#attachment_alt', alt);
	await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }), page.click('#publish')]);

	const status = await page.locator(`.compat-field-${FIELD} .help`).innerText();
	const savedAlt = await page.inputValue('#attachment_alt');
	console.log(`#${imageId}: ${status}${savedAlt ? ` Alt: "${savedAlt}"` : ''}`);
	await page.close();
	await browser.close();
	if (!status.includes(`Plays ${video.name}`) || (alt !== undefined && savedAlt !== alt)) process.exit(1);
})().catch((error) => { console.error('STOPPED:', error.message); process.exit(1); });

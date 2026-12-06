// One case study's WordPress settings, read from <case study folder>/wordpress/site.json. Every script takes that
// file's path, so two case studies never share a draft, a media prefix or an output file.
//   {
//     "admin": "https://example.com/wp-admin/",   the site's admin address
//     "port": 9333,                              the debugging port of the signed-in browser window
//     "postType": "case-study",                  the post type case studies are stored as
//     "mediaPrefix": "product-case-study-",      every uploaded file's name starts with this
//     "contentField": "case_study_content",      the ACF flexible content field the page is built from
//     "draft": 24401                             the draft this case study fills; written by duplicate.cjs
//   }
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

function load(file) {
	if (!file) throw new Error('give the case study\'s wordpress/site.json as the first argument');
	const settings = JSON.parse(fs.readFileSync(file, 'utf8'));
	for (const key of ['admin', 'port', 'postType', 'mediaPrefix', 'contentField']) {
		if (!settings[key]) throw new Error(`${file} has no "${key}"`);
	}
	return { ...settings, file, dir: path.dirname(path.resolve(file)), admin: settings.admin.replace(/\/?$/, '/') };
}

/** Saves a value into the settings file, keeping the rest. */
function save(settings, changes) {
	const { file, dir, ...stored } = settings;
	fs.writeFileSync(file, `${JSON.stringify({ ...stored, ...changes }, null, 2)}\n`);
}

/** A new tab in the signed-in window. A tab left with unsaved changes after an error is closed unsaved. */
async function openTab(settings) {
	const browser = await chromium.connectOverCDP(`http://localhost:${settings.port}`);
	const page = await browser.contexts()[0].newPage();
	page.on('dialog', (dialog) => dialog.dismiss());
	return { browser, page };
}

/** The draft's edit screen, after checking it is the case study's own draft and still a draft. */
async function openDraft(settings, page, post = settings.draft) {
	if (!post) throw new Error(`${settings.file} names no draft; run duplicate.cjs first`);
	await page.goto(`${settings.admin}post.php?post=${post}&action=edit`, { waitUntil: 'domcontentloaded' });
	await page.waitForFunction(() => window.acf && window.tinymce && document.querySelector('#save-post'), null, { timeout: 30000 });
	await page.waitForTimeout(2000);
	const state = await page.evaluate(() => ({
		id: document.querySelector('#post_ID')?.value,
		type: document.querySelector('#post_type')?.value,
		status: document.querySelector('#original_post_status')?.value
	}));
	if (state.id !== String(post) || state.type !== settings.postType || state.status !== 'draft') {
		throw new Error(`post ${post} is not a ${settings.postType} draft: ${JSON.stringify(state)}`);
	}
}

/** Saves the open edit screen with "Save Draft", never Publish, and returns WordPress's message. */
async function saveDraft(page) {
	await page.evaluate(() => window.tinymce?.triggerSave());
	if ((await page.inputValue('#save-post')) !== 'Save Draft') throw new Error('the save button is not "Save Draft"; nothing saved');
	await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }), page.click('#save-post')]);
	await page.waitForTimeout(1500);
	const after = await page.evaluate(() => ({
		message: document.querySelector('#message')?.textContent.replace(/\s+/g, ' ').trim(),
		status: document.querySelector('#original_post_status')?.value,
		preview: document.querySelector('#post-preview')?.href
	}));
	if (after.status !== 'draft') throw new Error(`after saving, the post is "${after.status}"`);
	return after;
}

/** Loads the in-page ACF helpers (acf.cjs) into the open edit screen. */
async function useAcf(settings, page) {
	const { ACF_IN_PAGE } = require('./acf.cjs');
	await page.evaluate((name) => { window.__caseStudyField = name; }, settings.contentField);
	await page.addScriptTag({ content: ACF_IN_PAGE });
}

module.exports = { load, save, openTab, openDraft, saveDraft, useAcf };

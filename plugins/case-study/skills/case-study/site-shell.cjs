// Saves what a local preview needs to look like the real site: the site's own stylesheet with its fonts, and
// the header and footer of one of its pages. The preview then opens from a file, with no scripts of the site
// running (so nothing is reported to the site's analytics) and its fonts loaded from beside the page.
//   node site-shell.cjs <page address> <preview folder> [<shell folder>]
// Writes <preview folder>/assets/site.css and assets/fonts/*, and <shell folder>/header.html, footer.html and
// shell.json (the page's <html> and <body> attributes and what was saved). The shell folder defaults to
// site-shell beside this script.
const fs = require('fs');
const path = require('path');

const [address, previewDir, shellDir = path.join(__dirname, 'site-shell')] = process.argv.slice(2);
if (!address || !previewDir) throw new Error('usage: node site-shell.cjs <page address> <preview folder> [<shell folder>]');

const site = new URL(address);
// A plain browser name: some hosts turn away clients that give none.
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; site-shell)' };
const FONT_FILE = /\.(woff2?|ttf|otf)$/;
// Plugin stylesheets every WordPress page links but a case study does not draw with.
const NOT_THE_THEME = /wp-includes|\/plugins\/|mailchimp/;

const get = async (url) => {
	const response = await fetch(url, { headers: HEADERS });
	if (!response.ok) throw new Error(`${response.status} for ${url}`);
	return response;
};

/** The page's own stylesheets: on the site's host, and not a plugin's. */
const themeStylesheets = (html) =>
	[...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/g)]
		.map(([tag]) => tag.match(/href=["']([^"']+)["']/)?.[1])
		.filter(Boolean)
		.map((href) => new URL(href, site))
		.filter((url) => url.hostname === site.hostname && !NOT_THE_THEME.test(url.pathname));

/** A stylesheet with its fonts saved beside it; every other address in it points back at the live site. */
async function localStylesheet(url, fontsDir) {
	const css = await (await get(url)).text();
	const addresses = [...new Set([...css.matchAll(/url\((['"]?)([^)'"]+)\1\)/g)].map((match) => match[2]))].filter((item) => !item.startsWith('data:'));
	const saved = await Promise.all(
		addresses.map(async (item) => {
			const absolute = new URL(item, url);
			if (!FONT_FILE.test(absolute.pathname)) return [item, absolute.href];
			const name = path.basename(absolute.pathname);
			fs.writeFileSync(path.join(fontsDir, name), Buffer.from(await (await get(absolute)).arrayBuffer()));
			return [item, `fonts/${name}`];
		})
	);
	const rewritten = saved.reduce((text, [from, to]) => text.split(`(${from})`).join(`(${to})`).split(`("${from}")`).join(`("${to}")`).split(`('${from}')`).join(`('${to}')`), css);
	return { css: rewritten, fonts: saved.filter(([, to]) => to.startsWith('fonts/')).length };
}

/** A part of the page without its scripts, its addresses made absolute so it works from a file. */
const standalone = (html) =>
	html
		.replace(/<script[\s\S]*?<\/script>/g, '')
		.replace(/(href|src|action)=(["'])\/\//g, '$1=$2https://')
		.replace(/(href|src|action)=(["'])\/(?!\/)/g, `$1=$2${site.origin}/`)
		.trim();

(async () => {
	const html = await (await get(site)).text();
	const assets = path.join(previewDir, 'assets');
	const fontsDir = path.join(assets, 'fonts');
	fs.mkdirSync(fontsDir, { recursive: true });
	fs.mkdirSync(shellDir, { recursive: true });

	const stylesheets = themeStylesheets(html);
	if (!stylesheets.length) throw new Error(`${site.href} links no stylesheet of its own`);
	const sheets = await Promise.all(stylesheets.map((url) => localStylesheet(url, fontsDir)));
	fs.writeFileSync(path.join(assets, 'site.css'), sheets.map((sheet) => sheet.css).join('\n'));

	const part = (tag) => {
		const found = html.match(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`));
		if (!found) throw new Error(`${site.href} has no <${tag}>`);
		return standalone(found[0]);
	};
	fs.writeFileSync(path.join(shellDir, 'header.html'), `${part('header')}\n`);
	fs.writeFileSync(path.join(shellDir, 'footer.html'), `${part('footer')}\n`);
	const attributes = (tag) => html.match(new RegExp(`<${tag}([^>]*)>`))?.[1].trim() ?? '';
	// The body's classes name the kind of page, which the stylesheet styles by; the two that name this one page
	// (its id and its own address) are left out.
	const slug = site.pathname.split('/').filter(Boolean).at(-1);
	const body = attributes('body').replace(/class="([^"]*)"/, (whole, classes) => `class="${classes.split(/\s+/).filter((name) => !/^postid-\d+$/.test(name) && name !== slug).join(' ')}"`);
	const shell = { from: site.href, html: attributes('html'), body, stylesheets: stylesheets.map((url) => url.href), fonts: sheets.reduce((sum, sheet) => sum + sheet.fonts, 0) };
	fs.writeFileSync(path.join(shellDir, 'shell.json'), `${JSON.stringify(shell, null, 2)}\n`);
	console.log(`${shell.stylesheets.length} stylesheet(s), ${shell.fonts} font file(s), header and footer saved from ${site.href}`);
})().catch((error) => {
	console.error(error);
	process.exit(1);
});

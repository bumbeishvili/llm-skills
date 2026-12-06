// Runs in the edit screen: reads and writes fields of the case study's ACF flexible content, through ACF's own API.
// Passed to page.evaluate as a string, so every function here stays self-contained.
const ACF_IN_PAGE = String.raw`
window.__caseStudy = (() => {
	const $ = window.jQuery;
	// The flexible content field the case study is built from; its name comes from site.json ("contentField").
	const content = () => {
		const field = window.acf.getFields({ name: window.__caseStudyField })[0];
		if (!field) throw new Error('no field "' + window.__caseStudyField + '" on this screen');
		return field;
	};
	const layouts = () => content().$layouts().toArray();
	// A field directly in a layout (not in a layout nested inside it).
	const field = (layout, name) => {
		const found = window.acf.getFields({ name, parent: $(layout) }).find((item) => item.$el.closest('.layout')[0] === layout);
		if (!found) throw new Error('no field "' + name + '" in layout ' + layout.dataset.layout);
		return found;
	};
	const write = (layout, { name, kind, value }) => {
		const item = field(layout, name);
		if (kind === 'text' || kind === 'image') return item.val(value === '' || value === null ? '' : String(value));
		if (kind === 'color') return item.$el.find('input').val(value).trigger('change');
		if (kind === 'link') return ['title', 'url', 'target'].map((part) => item.$el.find('input[type=hidden][name$="[' + part + ']"]').val(value[part] ?? '').trigger('change'));
		if (kind === 'wysiwyg') {
			item.$input().val(value);
			const editor = window.tinymce.get(item.$input().attr('id'));
			if (editor) { editor.setContent(value); editor.save(); }
			return;
		}
		throw new Error('unknown kind "' + kind + '"');
	};
	const read = (layout) => {
		const out = {};
		window.acf.getFields({ parent: $(layout) }).filter((item) => item.$el.closest('.layout')[0] === layout).map((item) => {
			const type = item.get('type');
			const name = item.get('name');
			if (type === 'wysiwyg') { const editor = window.tinymce.get(item.$input().attr('id')); out[name] = editor ? editor.getContent() : item.$input().val(); }
			else if (type === 'link') out[name] = Object.fromEntries(['title', 'url', 'target'].map((part) => [part, item.$el.find('input[type=hidden][name$="[' + part + ']"]').val()]));
			else if (['text', 'image', 'color_picker', 'select', 'true_false', 'number'].includes(type)) out[name] = item.val();
		});
		return out;
	};
	return { content, layouts, field, write, read };
})();
`;
module.exports = { ACF_IN_PAGE };

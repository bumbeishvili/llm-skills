<?php
/**
 * Plugin Name:       infogr8 Image Video
 * Description:       Plays a video in place of an image. Give an image a "Play as video" address in the media library, and wherever the site shows that image, visitors see the video instead: muted, looping, with the image as its poster. An image can also name another image to show on narrow screens, with its own video.
 * Version:           1.2.0
 * Requires at least: 5.7
 * Requires PHP:      7.4
 * Author:            infogr8
 * License:           GPL-2.0-or-later
 * Text Domain:       infogr8-image-video
 *
 * Templates show images through wp_get_attachment_image(), which this plugin filters, so no template changes.
 * Images without a video are left exactly as they were. Deactivating the plugin brings every image back.
 */

namespace Infogr8\ImageVideo;

if (!defined('ABSPATH')) {
	exit;
}

/**
 * The fields an image gets in the media library. Each keeps an address in the image's own meta; the underscore
 * keeps it out of the Custom Fields box.
 *   video:  an MP4 to play in place of the image.
 *   narrow: another image, with a video of its own, to show instead on narrow screens.
 */
const FIELDS = [
	'video' => ['name' => 'infogr8_play_as_video', 'meta' => '_infogr8_play_as_video'],
	'narrow' => ['name' => 'infogr8_narrow_image', 'meta' => '_infogr8_narrow_image'],
];
/** The only kind of video a browser plays everywhere. */
const VIDEO_TYPE = 'video/mp4';
/** Screens narrower than this, in CSS pixels, show an image's narrow alternative: Bootstrap's md breakpoint. */
const NARROW_BELOW_PX = 768;
/** Marks the videos this plugin writes, for the footer script. */
const VIDEO_ATTRIBUTE = 'data-infogr8-image-video';
/** Held by a video below the window until it first comes into view, when it rises into place. */
const WAITING_CLASS = 'infogr8-image-video-waiting';
/** The two videos of an image with a narrow alternative: a style shows the one that fits the screen. */
const WIDE_CLASS = 'infogr8-image-video-wide';
const NARROW_CLASS = 'infogr8-image-video-narrow';
/** Fired each time a page shows a video in place of an image; the footer script is printed only after one. */
const SHOWN_ACTION = 'infogr8_image_video_shown';

/** The address an image keeps in one of its fields, or '' when the field is empty. */
function address(int $image_id, string $field): string {
	return (string) get_post_meta($image_id, FIELDS[$field]['meta'], true);
}

/**
 * The video linked to an image, as an attachment ID, or 0 when it has none or its address is not an MP4 in the
 * media library.
 */
function linked_video_id(int $image_id): int {
	$address = address($image_id, 'video');
	if ($address === '') {
		return 0;
	}
	$video_id = attachment_url_to_postid($address);
	return $video_id && get_post_mime_type($video_id) === VIDEO_TYPE ? $video_id : 0;
}

/** The image an image names for narrow screens, or 0 when it names none or the address is not an image. */
function narrow_image_id(int $image_id): int {
	$address = address($image_id, 'narrow');
	if ($address === '') {
		return 0;
	}
	$narrow_id = attachment_url_to_postid($address);
	return $narrow_id && $narrow_id !== $image_id && wp_attachment_is_image($narrow_id) ? $narrow_id : 0;
}

/** The file name of an attachment, for the status lines. */
function file_name(int $attachment_id): string {
	return basename(get_attached_file($attachment_id));
}

/** What each field says under itself: what it does when empty, what it found, or why it found nothing. */
function field_status(int $image_id, string $field): string {
	$address = address($image_id, $field);
	if ($field === 'video') {
		$video_id = linked_video_id($image_id);
		if ($address === '') {
			return __('Paste the address of an MP4 from the media library to show it in place of this image, muted and looping. Leave empty to show the image.', 'infogr8-image-video');
		}
		return $video_id
			? sprintf(__('Plays %s in place of this image.', 'infogr8-image-video'), file_name($video_id))
			: __('No MP4 in the media library has this address, so the image shows.', 'infogr8-image-video');
	}
	$narrow_id = narrow_image_id($image_id);
	if ($address === '') {
		return sprintf(__('For a video composed for phones: paste the address of another image from the media library that has its own video. Screens under %d px wide then show it instead. Leave empty to use this image on every screen.', 'infogr8-image-video'), NARROW_BELOW_PX);
	}
	if (!$narrow_id) {
		return __('No other image in the media library has this address, so this image shows on every screen.', 'infogr8-image-video');
	}
	if (!linked_video_id($narrow_id) || !linked_video_id($image_id)) {
		return sprintf(__('%s and this image each need a video of their own; until then this image shows on every screen.', 'infogr8-image-video'), file_name($narrow_id));
	}
	return sprintf(__('Screens under %1$d px wide show %2$s and its video instead.', 'infogr8-image-video'), NARROW_BELOW_PX, file_name($narrow_id));
}

/** The fields under an image's details, each with its status beneath. */
function add_fields(array $fields, \WP_Post $attachment): array {
	if (!wp_attachment_is_image($attachment->ID)) {
		return $fields;
	}
	$labels = ['video' => __('Play as video', 'infogr8-image-video'), 'narrow' => __('On narrow screens', 'infogr8-image-video')];
	foreach (FIELDS as $field => $names) {
		$fields[$names['name']] = [
			'label' => $labels[$field],
			'input' => 'text',
			'value' => address($attachment->ID, $field),
			// WordPress prints help text as it is given.
			'helps' => esc_html(field_status($attachment->ID, $field)),
		];
	}
	return $fields;
}
add_filter('attachment_fields_to_edit', __NAMESPACE__ . '\add_fields', 10, 2);

/**
 * The media library draws an image's extra fields once, when its details open, and leaves them as they were after
 * a save. This shows each field's new status from the details WordPress sends back, so a wrong address is flagged
 * straight away.
 */
function refresh_status_after_save(): void {
	$script = <<<'JS'
(function (compatView, statusSelectors) {
	if (!compatView) return;
	const postSave = compatView.prototype.postSave;
	compatView.prototype.postSave = function () {
		postSave.apply(this, arguments);
		const compat = this.model.get('compat');
		if (!compat) return;
		const sent = new DOMParser().parseFromString(compat.item, 'text/html');
		for (const selector of statusSelectors) {
			const fresh = sent.querySelector(selector);
			const shown = this.el.querySelector(selector);
			if (fresh && shown) shown.textContent = fresh.textContent;
		}
	};
})(window.wp && wp.media && wp.media.view && wp.media.view.AttachmentCompat, %s);
JS;
	$selectors = array_values(array_map(fn ($names) => '.compat-field-' . $names['name'] . ' .help', FIELDS));
	wp_add_inline_script('media-views', sprintf($script, wp_json_encode($selectors)));
}
add_action('admin_enqueue_scripts', __NAMESPACE__ . '\refresh_status_after_save');

/** Keeps each address as typed, so a mistake stays visible in its field with its status beneath. */
function save_fields(array $post, array $submitted): array {
	if (!wp_attachment_is_image($post['ID'])) {
		return $post;
	}
	foreach (FIELDS as $names) {
		if (!array_key_exists($names['name'], $submitted)) {
			continue;
		}
		$address = esc_url_raw(trim(wp_unslash($submitted[$names['name']])));
		if ($address === '') {
			delete_post_meta($post['ID'], $names['meta']);
		} else {
			update_post_meta($post['ID'], $names['meta'], $address);
		}
	}
	return $post;
}
add_filter('attachment_fields_to_save', __NAMESPACE__ . '\save_fields', 10, 2);

/**
 * One image's video: the template's classes and text alternative, the image's size, and the image as its poster.
 *
 * @param array  $attr   The template's attributes for the image, already escaped.
 * @param string $start  "autoplay", or preload="none" for a video the footer script starts when it is on screen.
 */
function video_tag(int $image_id, int $video_id, $size, array $attr, string $extra_class, string $start): string {
	[$poster, $width, $height] = wp_get_attachment_image_src($image_id, $size);
	$alt = $attr['alt'] ?? '';
	// A video that only decorates is hidden from screen readers, as an image with empty alt text is.
	$described = $alt === '' ? 'aria-hidden="true"' : sprintf('role="img" aria-label="%s"', $alt);
	$classes = trim(($attr['class'] ?? '') . ' ' . $extra_class);
	do_action(SHOWN_ACTION, $image_id, $video_id);
	return sprintf(
		'<video %s src="%s" poster="%s" width="%d" height="%d" class="%s" %s %s muted loop playsinline disablepictureinpicture></video>',
		VIDEO_ATTRIBUTE,
		esc_url(wp_get_attachment_url($video_id)),
		esc_url($poster),
		$width,
		$height,
		esc_attr($classes),
		$described,
		$start
	);
}

/** The style that shows one video of each wide and narrow pair, printed with the first pair on a page. */
function pair_style(): string {
	static $printed = false;
	if ($printed) {
		return '';
	}
	$printed = true;
	// !important, with the element in the selector, wins over Bootstrap's display utilities on the same video.
	return sprintf(
		'<style>video.%2$s { display: none !important; } @media (max-width: %1$.2fpx) { video.%3$s { display: none !important; } video.%2$s { display: block !important; } }</style>',
		NARROW_BELOW_PX - 0.02,
		NARROW_CLASS,
		WIDE_CLASS
	);
}

/**
 * An image with a linked video, shown as that video. An image the template loads at once (a hero) starts playing at
 * once; one it loads lazily downloads nothing until the footer script sees it on screen. An image with a narrow
 * alternative is shown as two videos, one for each kind of screen; both wait for the footer script, which plays only
 * the one on screen, so the hidden one downloads nothing.
 *
 * @param string $html  The <img> WordPress built.
 * @param array  $attr  Its attributes, already escaped.
 */
function swap_image(string $html, int $image_id, $size, $icon, array $attr): string {
	if (is_admin() && !wp_doing_ajax()) {
		return $html;
	}
	$video_id = linked_video_id($image_id);
	if (!$video_id) {
		return $html;
	}
	$narrow_id = narrow_image_id($image_id);
	$narrow_video_id = $narrow_id ? linked_video_id($narrow_id) : 0;
	if (!$narrow_video_id) {
		$start = ($attr['loading'] ?? '') === 'lazy' ? 'preload="none"' : 'autoplay';
		return video_tag($image_id, $video_id, $size, $attr, '', $start);
	}
	return pair_style()
		. video_tag($image_id, $video_id, $size, $attr, WIDE_CLASS, 'preload="none"')
		. video_tag($narrow_id, $narrow_video_id, $size, $attr, NARROW_CLASS, 'preload="none"');
}
add_filter('wp_get_attachment_image', __NAMESPACE__ . '\swap_image', 10, 5);

/**
 * Printed once on a page that shows a video. Each video plays while a quarter of it is on screen and pauses when it
 * leaves; one that starts below the window rises into place the first time it comes into view. A video hidden by
 * the wide and narrow style is never on screen, so it never plays or downloads. Visitors who ask for less motion
 * see the posters, still.
 */
function print_footer_script(): void {
	if (!did_action(SHOWN_ACTION)) {
		return;
	}
	$video = 'video[' . VIDEO_ATTRIBUTE . ']';
	printf(
		'<style>%1$s { transition: opacity .8s ease, transform .8s cubic-bezier(.2, .7, .2, 1); } %1$s.%2$s { opacity: 0; transform: translateY(32px); }</style>',
		$video,
		WAITING_CLASS
	);
	$script = <<<'JS'
(function (selector, waitingClass) {
	const videos = [...document.querySelectorAll(selector)];
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
		for (const video of videos) {
			video.pause();
			video.currentTime = 0;
		}
		return;
	}
	const play = (video) => video.play().catch((error) => console.warn(`infogr8 Image Video: the browser did not start ${video.currentSrc} (${error.name})`));
	for (const video of videos) {
		if (video.getBoundingClientRect().top > window.innerHeight) video.classList.add(waitingClass);
	}
	const observer = new IntersectionObserver((entries) => {
		for (const { target, isIntersecting } of entries) {
			if (!isIntersecting) {
				target.pause();
				continue;
			}
			target.classList.remove(waitingClass);
			play(target);
		}
	}, { threshold: 0.25 });
	for (const video of videos) observer.observe(video);
})(%s, %s);
JS;
	wp_print_inline_script_tag(sprintf($script, wp_json_encode($video), wp_json_encode(WAITING_CLASS)));
}
add_action('wp_footer', __NAMESPACE__ . '\print_footer_script');

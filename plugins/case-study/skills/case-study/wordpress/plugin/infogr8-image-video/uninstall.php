<?php
// Runs when the plugin is deleted from the Plugins screen: removes every image's links to videos and narrow images.
// Deactivating keeps the links, so turning the plugin back on restores the videos.
if (!defined('WP_UNINSTALL_PLUGIN')) {
	exit;
}
delete_post_meta_by_key('_infogr8_play_as_video');
delete_post_meta_by_key('_infogr8_narrow_image');

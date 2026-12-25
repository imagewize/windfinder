<?php
/**
 * Create WordPress pages from the active theme's page patterns, with the pattern references expanded, so
 * that the text can be edited on the page itself.
 *
 *   wp --path="/abs/site" --user=admin eval-file create-pages.php over-ons="Over ons" contact="Contact"
 *
 * Each argument is <slug>="<Title>" and uses the pattern <theme>/page-<slug>. A slug that exists in any
 * status is skipped, never overwritten. All patterns are checked before the first page is made.
 * When the theme has a custom template "page-sections", the pages use it.
 */

if ( ! defined( 'WP_CLI' ) ) {
	exit;
}
if ( ! current_user_can( 'unfiltered_html' ) ) {
	WP_CLI::error( 'Run with --user=<administrator>, or WordPress strips part of the block markup.' );
}
if ( ! $args ) {
	WP_CLI::error( 'Give at least one page as slug="Title".' );
}

// WordPress caches the theme's pattern list per theme version, so files added since then are unknown.
wp_get_theme()->delete_pattern_cache();
_register_theme_block_patterns();

$registry = WP_Block_Patterns_Registry::get_instance();
$expand   = static function ( $content ) use ( $registry ) {
	foreach ( parse_blocks( $content ) as $block ) {
		if ( 'core/pattern' === $block['blockName'] && ! $registry->is_registered( $block['attrs']['slug'] ?? '' ) ) {
			WP_CLI::error( sprintf( 'Pattern %s is not registered.', $block['attrs']['slug'] ?? '(no slug)' ) );
		}
	}
	return serialize_blocks( resolve_pattern_blocks( parse_blocks( $content ) ) );
};

$new_pages = array();
foreach ( $args as $arg ) {
	list( $page_slug, $page_title ) = array_pad( explode( '=', $arg, 2 ), 2, '' );
	if ( '' === $page_title || sanitize_title( $page_slug ) !== $page_slug ) {
		WP_CLI::error( sprintf( 'Not a valid slug="Title": %s', $arg ) );
	}
	$found = get_posts(
		array(
			'post_type'   => 'page',
			'name'        => $page_slug,
			'post_status' => array( 'publish', 'draft', 'pending', 'private', 'future' ),
			'numberposts' => 1,
		)
	);
	if ( $found ) {
		WP_CLI::log( sprintf( 'exists   %s (ID %d), left alone', $page_slug, $found[0]->ID ) );
		continue;
	}
	$pattern = $registry->get_registered( get_stylesheet() . '/page-' . $page_slug );
	if ( ! $pattern ) {
		WP_CLI::error( sprintf( 'Pattern %s/page-%s is not registered.', get_stylesheet(), $page_slug ) );
	}
	$new_pages[ $page_slug ] = array( $page_title, $expand( $pattern['content'] ) );
}

$template = isset( wp_get_theme()->get_page_templates( null, 'page' )['page-sections'] ) ? 'page-sections' : '';

foreach ( $new_pages as $page_slug => list( $page_title, $page_content ) ) {
	$page_id = wp_insert_post(
		wp_slash(
			array(
				'post_type'     => 'page',
				'post_status'   => 'publish',
				'post_name'     => $page_slug,
				'post_title'    => $page_title,
				'post_content'  => $page_content,
				'page_template' => $template,
			)
		),
		true
	);
	if ( is_wp_error( $page_id ) ) {
		WP_CLI::error( $page_id );
	}
	WP_CLI::log( sprintf( 'created  %s (ID %d) %s', $page_slug, $page_id, get_permalink( $page_id ) ) );
}

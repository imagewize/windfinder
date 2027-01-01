<?php
/**
 * Create WordPress pages from the active theme's page patterns, with the pattern references expanded, so
 * that the text can be edited on the page itself, and with their photos in the media library, so that
 * they can be replaced and cropped there.
 *
 *   wp --path="/abs/site" --user=admin eval-file create-pages.php front:home="Home" over-ons="Over ons"
 *
 * "front:" makes that page the homepage (Settings > Reading). The theme's front-page template must then
 * show the page's content (wp:post-content), or it would hide the page; the script stops if it does not.
 *
 * Photos: a theme file in an image, cover or media-text block is imported once and the block gets its
 * attachment ID. Files WordPress does not accept (SVG) and images in other blocks stay in the theme and
 * are listed.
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

// Imports a theme file once. Returns the attachment ID, or 0 when WordPress does not accept the file.
$import = static function ( $file, $alt ) {
	$source = get_stylesheet() . '/' . $file;
	$known  = get_posts(
		array(
			'post_type'   => 'attachment',
			'post_status' => 'inherit',
			'numberposts' => 1,
			'fields'      => 'ids',
			'meta_key'    => '_theme_photo_source', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
			'meta_value'  => $source, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
		)
	);
	if ( $known ) {
		return $known[0];
	}
	if ( ! wp_check_filetype( $file )['type'] ) {
		return 0;
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	$copy = wp_tempnam( basename( $file ) );
	copy( get_theme_file_path( $file ), $copy );
	$id = media_handle_sideload(
		array(
			'name'     => basename( $file ),
			'tmp_name' => $copy,
		)
	);
	if ( is_wp_error( $id ) ) {
		wp_delete_file( $copy );
		WP_CLI::error( sprintf( '%s: %s', $file, $id->get_error_message() ) );
	}
	update_post_meta( $id, '_theme_photo_source', $source );
	update_post_meta( $id, '_wp_attachment_image_alt', $alt );
	WP_CLI::log( sprintf( 'imported %s (ID %d)', $file, $id ) );
	return $id;
};

// Points image, cover and media-text blocks at the media library, in the form the editor saves.
$theme_path = (string) wp_parse_url( get_theme_file_uri( '' ), PHP_URL_PATH );
$to_library = static function ( $blocks ) use ( &$to_library, $import, $theme_path ) {
	$id_keys = array(
		'core/image'      => 'id',
		'core/cover'      => 'id',
		'core/media-text' => 'mediaId',
	);
	foreach ( $blocks as &$block ) {
		$block['innerBlocks'] = $to_library( $block['innerBlocks'] );
		$id_key               = $id_keys[ $block['blockName'] ] ?? '';
		// The block's own HTML, with its inner blocks left out.
		if ( ! $id_key || ! preg_match( '~(?:src="|url\(["\']?|url\(&quot;)([^"\')&]*' . preg_quote( $theme_path, '~' ) . '/?([^"\')&?]+))~', $block['innerHTML'], $match ) ) {
			continue;
		}
		list( , $url, $file ) = $match;
		if ( ! is_file( get_theme_file_path( $file ) ) ) {
			WP_CLI::error( sprintf( 'The theme has no file %s.', $file ) );
		}
		$tags = new WP_HTML_Tag_Processor( $block['innerHTML'] );
		$alt  = $tags->next_tag( 'img' ) ? (string) $tags->get_attribute( 'alt' ) : (string) ( $block['attrs']['alt'] ?? '' );
		$id   = $import( $file, $alt );
		if ( ! $id ) {
			continue;
		}
		$size    = $block['attrs']['sizeSlug'] ?? $block['attrs']['mediaSizeSlug'] ?? 'full';
		$new_url = wp_get_attachment_image_url( $id, $size );
		$classes = 'wp-image-' . $id . ( 'core/media-text' === $block['blockName'] ? ' size-' . $size : '' );

		$block['attrs'][ $id_key ] = $id;
		if ( 'core/cover' === $block['blockName'] ) {
			$block['attrs']['url'] = $new_url;
		}
		if ( 'core/media-text' === $block['blockName'] ) {
			$block['attrs']['mediaType'] = 'image';
			$block['attrs']['mediaLink'] = get_attachment_link( $id );
		}
		foreach ( $block['innerContent'] as &$html ) {
			if ( null === $html || false === strpos( $html, $url ) ) {
				continue;
			}
			$html = str_replace( $url, esc_url( $new_url ), $html );
			if ( 'core/cover' === $block['blockName'] ) {
				// On the img, or on the div of a fixed or repeated background.
				$html = preg_replace( '~class="wp-block-cover__image-background~', '$0 ' . $classes, $html, 1 );
				continue;
			}
			$html = preg_replace_callback(
				'~<img\b[^>]*>~',
				static function ( $img ) use ( $classes ) {
					return false !== strpos( $img[0], ' class="' )
						? preg_replace( '~ class="([^"]*)"~', ' class="$1 ' . $classes . '"', $img[0], 1 )
						: preg_replace( '~( alt="[^"]*")~', '$1 class="' . $classes . '"', $img[0], 1 );
				},
				$html,
				1
			);
		}
		unset( $html );
	}
	return $blocks;
};

$new_pages  = array();
$front_slug = '';
foreach ( $args as $arg ) {
	if ( 0 === strpos( $arg, 'front:' ) ) {
		if ( $front_slug ) {
			WP_CLI::error( 'Only one page can be the homepage.' );
		}
		$arg        = substr( $arg, 6 );
		$front_slug = strtok( $arg, '=' );
		$front      = get_block_template( get_stylesheet() . '//front-page' );
		if ( $front && false === strpos( $front->content, '<!-- wp:post-content' ) ) {
			WP_CLI::error( 'The front-page template has no wp:post-content block, so it would hide the homepage you are about to make. Replace its sections with wp:post-content first.' );
		}
	}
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
	$page_content = serialize_blocks( $to_library( parse_blocks( $page_content ) ) );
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
	preg_match_all( '~' . preg_quote( $theme_path, '~' ) . '/?([^"\')&?\s\\\\]+\.(?:jpe?g|png|webp|avif|gif|svg))~i', $page_content, $left );
	foreach ( array_unique( $left[1] ) as $file ) {
		WP_CLI::warning( sprintf( '%s still uses a file of the theme: %s', $page_slug, $file ) );
	}
}

if ( $front_slug ) {
	$front_page = get_page_by_path( $front_slug );
	if ( ! $front_page || 'publish' !== $front_page->post_status ) {
		WP_CLI::error( sprintf( 'The page %s is not published, so it was not made the homepage.', $front_slug ) );
	}
	update_option( 'show_on_front', 'page' );
	update_option( 'page_on_front', $front_page->ID );
	WP_CLI::log( sprintf( 'homepage %s (ID %d)', $front_slug, $front_page->ID ) );
}

<?php
/**
 * Responsive theme images.
 *
 * Photos that ship in assets/img/ are not in the media library, so WordPress builds no srcset for
 * them and a phone downloads the full file. This adds the copies that theme-image-sizes.sh writes
 * to assets/img/800/ and assets/img/1200/, with width, height and loading attributes. A photo that
 * an editor replaces with an upload is left to WordPress. CSS background images are not covered.
 *
 * Copy this file to inc/images.php, require it from functions.php and set @package to the
 * theme's name.
 *
 * @package ThemeName
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

add_filter(
	'render_block',
	static function ( $content, $block ) {
		static $photos = 0;

		// An excerpt renders blocks that are never shown, which would upset the count.
		if ( false === strpos( $content, '/assets/img/' ) || doing_filter( 'get_the_excerpt' ) ) {
			return $content;
		}

		$base      = get_theme_file_uri( 'assets/img/' );
		$base_path = (string) wp_parse_url( $base, PHP_URL_PATH );

		// Only a plain image or media block is known to be narrower than the screen. Anything
		// else counts as full width: a file that is too large is better than a blurred hero.
		$narrow = in_array( $block['blockName'], array( 'core/image', 'core/media-text' ), true )
			&& ! in_array( $block['attrs']['align'] ?? '', array( 'full', 'wide' ), true );

		$tags = new WP_HTML_Tag_Processor( $content );

		while ( $tags->next_tag( 'img' ) ) {
			// Inner blocks render first, so an outer block sees images that are already done.
			if ( null !== $tags->get_attribute( 'data-theme-photo' ) || null !== $tags->get_attribute( 'srcset' ) ) {
				continue;
			}

			// Compare paths, not URLs: saved content can carry another domain.
			$path = (string) wp_parse_url( (string) $tags->get_attribute( 'src' ), PHP_URL_PATH );
			$file = substr( $path, strlen( $base_path ) );

			if ( 0 !== strpos( $path, $base_path ) || false !== strpos( $file, '/' ) || ! preg_match( '/\.(jpe?g|png|webp)$/i', $file ) ) {
				continue;
			}

			$original = get_theme_file_path( 'assets/img/' . $file );
			$size     = is_file( $original ) ? wp_getimagesize( $original ) : false;

			if ( ! $size ) {
				continue;
			}

			$tags->set_attribute( 'data-theme-photo', true );
			++$photos;

			// As core does: the first photo is likely the largest paint, the next two are left
			// alone, and the rest load when they come near the screen.
			if ( null === $tags->get_attribute( 'loading' ) && null === $tags->get_attribute( 'fetchpriority' ) ) {
				if ( 1 === $photos ) {
					$tags->set_attribute( 'fetchpriority', 'high' );
				} elseif ( $photos > 3 ) {
					$tags->set_attribute( 'loading', 'lazy' );
				}
			}

			if ( null === $tags->get_attribute( 'width' ) && null === $tags->get_attribute( 'height' ) ) {
				$tags->set_attribute( 'width', (string) $size[0] );
				$tags->set_attribute( 'height', (string) $size[1] );
			}

			$sources = array();

			foreach ( array( 800, 1200 ) as $width ) {
				if ( is_file( get_theme_file_path( "assets/img/$width/$file" ) ) ) {
					$sources[] = "$base$width/$file {$width}w";
				}
			}

			if ( $sources ) {
				$sources[] = "$base$file {$size[0]}w";
				$sizes     = $narrow ? '(min-width: 782px) 50vw, 100vw' : '100vw';

				if ( 'lazy' === $tags->get_attribute( 'loading' ) ) {
					$sizes = "auto, $sizes";
				}

				$tags->set_attribute( 'srcset', implode( ', ', $sources ) );
				$tags->set_attribute( 'sizes', $sizes );
			}
		}

		return $tags->get_updated_html();
	},
	10,
	2
);

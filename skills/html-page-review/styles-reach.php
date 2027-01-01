<?php
/**
 * First half of the styles-reach check: prints, as JSON, the site's global stylesheet as it is and as it
 * would be after changes in Site Editor > Styles. The changes are made in memory. Nothing is saved.
 *
 *   wp --path="/abs/site" eval-file styles-reach.php > /tmp/styles.json
 *   node styles-reach.mjs https://site.test/ /tmp/styles.json
 */

if ( ! defined( 'WP_CLI' ) ) {
	exit;
}

$data     = array( 'theme' => get_stylesheet() );
$settings = wp_get_global_settings();
$styles   = wp_get_global_styles();

$stylesheet = static function ( $change ) {
	$filter = static function ( $user ) use ( $change ) {
		return $user->update_with( array_merge( array( 'version' => 3 ), $change ) );
	};
	add_filter( 'wp_theme_json_data_user', $filter, 99 );
	wp_clean_theme_json_cache();
	$css = wp_get_global_stylesheet();
	remove_filter( 'wp_theme_json_data_user', $filter, 99 );
	wp_clean_theme_json_cache();
	return $css;
};

// Presets: every colour another colour, every size a third larger, every font another font. The editor
// saves each list whole, so a slug that is left out would be gone.
$palette = array();
foreach ( $settings['color']['palette']['theme'] ?? array() as $i => $color ) {
	$color['color'] = sprintf( '#%02x%02x%02x', 3, 7 + $i, 11 );
	$palette[]      = $color;
}
$sizes = array();
foreach ( $settings['typography']['fontSizes']['theme'] ?? array() as $size ) {
	$value   = wp_get_typography_font_size_value( $size );
	$sizes[] = array(
		'slug'  => $size['slug'],
		'name'  => $size['name'] ?? $size['slug'],
		'size'  => "calc(1.37 * ($value))",
		'fluid' => false,
	);
}
$families = array();
foreach ( $settings['typography']['fontFamilies']['theme'] ?? array() as $family ) {
	$families[] = array(
		'slug'       => $family['slug'],
		'name'       => $family['name'] ?? $family['slug'],
		'fontFamily' => 'StylesReachProbe, monospace',
	);
}
$presets = array();
if ( $palette ) {
	$presets['color']['palette']['theme'] = $palette;
}
if ( $sizes ) {
	$presets['typography']['fontSizes']['theme'] = $sizes;
}
if ( $families ) {
	$presets['typography']['fontFamilies']['theme'] = $families;
}

// Elements: the Colors panel of Styles. A heading level with a colour of its own is changed as well.
$elements = array(
	'heading' => array( 'color' => array( 'text' => '#050109' ) ),
	'link'    => array( 'color' => array( 'text' => '#050209' ) ),
	'button'  => array(
		'color' => array(
			'text'       => '#050309',
			'background' => '#050409',
		),
	),
);
foreach ( array( 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' ) as $level ) {
	if ( isset( $styles['elements'][ $level ]['color']['text'] ) ) {
		$elements[ $level ] = $elements['heading'];
	}
}

$data['has']      = array(
	'palette'  => count( $palette ),
	'sizes'    => count( $sizes ),
	'families' => count( $families ),
);
$data['base']     = $stylesheet( array() );
$data['presets']  = $stylesheet( array( 'settings' => $presets ) );
$data['elements'] = $stylesheet(
	array(
		'styles' => array(
			'color'    => array(
				'text'       => '#050509',
				'background' => '#050609',
			),
			'elements' => $elements,
		),
	)
);

echo wp_json_encode( $data );

<?php
/**
 * Harbour functions.
 *
 * @package Harbour
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the theme's blocks.
 */
function harbour_register_blocks() {
	register_block_type( __DIR__ . '/blocks/notice' );
	register_block_type( __DIR__ . '/blocks/card' );
}
add_action( 'init', 'harbour_register_blocks' );

/**
 * Enqueues the site stylesheet.
 */
function harbour_enqueue_styles() {
	wp_enqueue_style( 'harbour-site', get_theme_file_uri( 'assets/css/site.8f3a1c.css' ), array(), null );
}
add_action( 'wp_enqueue_scripts', 'harbour_enqueue_styles' );

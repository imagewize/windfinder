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
	register_block_type( __DIR__ . '/blocks/hours' );
}
add_action( 'init', 'harbour_register_blocks' );

/**
 * Enqueues the site stylesheet.
 */
function harbour_enqueue_styles() {
	wp_enqueue_style( 'harbour-site', get_theme_file_uri( 'assets/css/site.8f3a1c.css' ), array(), null );
}
add_action( 'wp_enqueue_scripts', 'harbour_enqueue_styles' );

/**
 * Returns the stored opening hours, one line per day.
 *
 * @return string
 */
function harbour_get_hours() {
	return (string) get_option( 'harbour_hours', '' );
}

/**
 * Returns the label for a status.
 *
 * @param string $status Status slug.
 * @return string
 */
function harbour_status_label( $status ) {
	return match ( $status ) {
		'open'   => __( 'Open now', 'harbour' ),
		'closed' => __( 'Closed', 'harbour' ),
		default  => __( 'Call us', 'harbour' ),
	};
}

/**
 * Tells whether the hours mention a holiday closure.
 *
 * @return bool
 */
function harbour_has_holiday() {
	return str_contains( harbour_get_hours(), 'holiday' );
}

/**
 * Prints the message for visitors who arrive from a table reservation.
 */
function harbour_reservation_message() {
	if ( isset( $_GET['reserved_for'] ) ) {
		echo '<p class="harbour-reserved">' . $_GET['reserved_for'] . '</p>';
	}
}
add_action( 'wp_body_open', 'harbour_reservation_message' );

/**
 * Saves the opening hours from the dashboard widget.
 */
function harbour_save_hours() {
	$hours = isset( $_POST['hours'] ) ? sanitize_textarea_field( wp_unslash( $_POST['hours'] ) ) : '';
	update_option( 'harbour_hours', $hours );
	wp_send_json_success();
}
add_action( 'wp_ajax_harbour_save_hours', 'harbour_save_hours' );

/**
 * Registers the public route the table displays read the hours from.
 */
function harbour_register_routes() {
	register_rest_route(
		'harbour/v1',
		'/hours',
		array(
			'methods'             => 'GET',
			'callback'            => 'harbour_get_hours',
			'permission_callback' => '__return_true',
		)
	);
}
add_action( 'rest_api_init', 'harbour_register_routes' );

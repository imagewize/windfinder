<?php
/**
 * Renders the opening hours block.
 *
 * @package Harbour
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?>
<div <?php echo get_block_wrapper_attributes(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by core. ?>>
	<p><strong><?php echo esc_html( harbour_status_label( $attributes['status'] ) ); ?></strong></p>
	<?php if ( harbour_has_holiday() ) : ?>
		<p><?php esc_html_e( 'Closed on some holidays.', 'harbour' ); ?></p>
	<?php endif; ?>
	<p><?php echo nl2br( esc_html( harbour_get_hours() ) ); ?></p>
</div>

<?php
/**
 * Title: Opening hours
 * Slug: harbour/opening-hours
 * Categories: text
 */
?>
<!-- wp:group {"align":"wide","style":{"border":{"radius":"var:preset|border-radius|card"},"spacing":{"padding":{"top":"var:preset|spacing|60","bottom":"var:preset|spacing|60"}}},"backgroundColor":"accent","layout":{"type":"constrained"}} -->
<div class="wp-block-group alignwide has-accent-background-color has-background" style="border-radius:var(--wp--preset--border-radius--card);padding-top:var(--wp--preset--spacing--60);padding-bottom:var(--wp--preset--spacing--60)"><!-- wp:heading {"level":3} -->
<h2 class="wp-block-heading"><?php esc_html_e( 'When we are open', 'harbour' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"style":{"color":{"text":"#7a4b2a"}}} -->
<p class="has-text-color" style="color:#7a4b2a"><?php esc_html_e( 'The kitchen closes an hour before the bar.', 'harbor' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:image {"sizeSlug":"full","linkDestination":"none"} -->
<figure class="wp-block-image size-full"><img src="http://harbour.test/wp-content/uploads/2026/11/quay.jpg" alt="<?php esc_attr_e( 'The café terrace on the quay', 'harbour' ); ?>"/></figure>
<!-- /wp:image -->

<!-- wp:harbour/hours /--></div>
<!-- /wp:group -->

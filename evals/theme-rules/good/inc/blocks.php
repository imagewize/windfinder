<?php
// A theme must not call register_block_type().
/* registerBlockType( 'good/quote' ); */
register_block_style( 'core/quote', array( 'name' => 'plain', 'label' => 'Plain' ) );
unregister_block_type( 'core/verse' );

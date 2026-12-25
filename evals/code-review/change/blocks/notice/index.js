( function ( blocks, blockEditor, element, i18n ) {
	const el = element.createElement;
	const { RichText, useBlockProps } = blockEditor;

	blocks.registerBlockType( 'harbour/notice', {
		edit: function ( props ) {
			return el(
				'div',
				useBlockProps(),
				el( RichText, {
					tagName: 'p',
					value: props.attributes.text,
					onChange: ( text ) => props.setAttributes( { text } ),
					placeholder: i18n.__( 'Write something…', 'harbour' ),
				} )
			);
		},
		save: function ( props ) {
			return el(
				'aside',
				useBlockProps.save(),
				el(
					'div',
					{ className: 'wp-block-harbour-notice__body' },
					el( RichText.Content, { tagName: 'p', value: props.attributes.text } )
				)
			);
		},
	} );
} )( window.wp.blocks, window.wp.blockEditor, window.wp.element, window.wp.i18n );

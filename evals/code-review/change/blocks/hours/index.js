( function ( blocks, blockEditor, components, element, i18n ) {
	const el = element.createElement;
	const { __ } = i18n;

	blocks.registerBlockType( 'harbour/hours', {
		edit: function ( props ) {
			return el(
				'div',
				blockEditor.useBlockProps(),
				el( components.SelectControl, {
					label: __( 'Status', 'harbour' ),
					value: props.attributes.status,
					options: [
						{ label: __( 'Open now', 'harbour' ), value: 'open' },
						{ label: __( 'Closed', 'harbour' ), value: 'closed' },
						{ label: __( 'Call us', 'harbour' ), value: 'call' },
					],
					onChange: ( status ) => props.setAttributes( { status } ),
				} )
			);
		},
		save: () => null,
	} );
} )( window.wp.blocks, window.wp.blockEditor, window.wp.components, window.wp.element, window.wp.i18n );

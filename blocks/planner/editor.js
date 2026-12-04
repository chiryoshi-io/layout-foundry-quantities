/**
 * Editor view of the "Quantity planner" block. The planner itself is rendered on the product page by
 * render.php, from the product's Quantities settings, so the editor shows a short note instead.
 * Plain JavaScript with WordPress globals, so the block needs no build step.
 */
( function ( blocks, element, blockEditor, i18n ) {
	const el = element.createElement;
	const __ = i18n.__;

	blocks.registerBlockType( 'layout-foundry/quantity-planner', {
		edit: function Edit() {
			return el(
				'div',
				blockEditor.useBlockProps( { className: 'lfqty-block-placeholder' } ),
				el( 'strong', null, __( 'Quantity planner', 'layout-foundry-quantities' ) ),
				el(
					'p',
					null,
					__( 'Shows on product pages whose product has the quantity planner turned on in Product data > Quantities. Shoppers enter their sizes and add whole packs or rolls to the basket.', 'layout-foundry-quantities' )
				)
			);
		},
		save: function Save() {
			return null;
		},
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor, window.wp.i18n );

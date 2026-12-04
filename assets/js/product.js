/**
 * Layout Foundry Quantities: product page glue.
 *
 * <layout-foundry-quantities> works out whole packs or rolls in the browser and fires lf-quantity.
 * Every result goes into the product's quantity field. The planner's "Add N packs to basket" button
 * (confirmed: true) then submits the add-to-basket form with that quantity. When the planner block
 * is placed away from the form, a small form posts to the product page, as WooCommerce's own
 * add-to-basket form does. Nothing is sent anywhere else.
 */

function findCartForm( productId ) {
	for ( const form of document.querySelectorAll( 'form.cart' ) ) {
		const field = form.querySelector( '[name="add-to-cart"]' );
		if ( field && String( field.value ) === productId ) {
			return form;
		}
	}
	return null;
}

function postToBasket( url, productId, quantity ) {
	const form = document.createElement( 'form' );
	form.method = 'post';
	form.action = url;
	form.hidden = true;
	for ( const [ name, value ] of [ [ 'add-to-cart', productId ], [ 'quantity', String( quantity ) ] ] ) {
		const input = document.createElement( 'input' );
		input.type = 'hidden';
		input.name = name;
		input.value = value;
		form.append( input );
	}
	document.body.append( form );
	form.submit();
}

for ( const root of document.querySelectorAll( '[data-lfqty-root]' ) ) {
	const planner = root.querySelector( 'layout-foundry-quantities' );
	const productId = root.dataset.productId;

	planner.addEventListener( 'lf-quantity', ( event ) => {
		const { quantity, confirmed } = event.detail;
		const form = findCartForm( productId );
		const input = form ? form.querySelector( 'input[name="quantity"]' ) : null;
		if ( input ) {
			input.value = String( quantity );
			input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		}
		if ( ! confirmed ) {
			return;
		}
		if ( form && input ) {
			const button = form.querySelector( 'button[name="add-to-cart"], button[type="submit"]' );
			form.requestSubmit( button || undefined );
		} else {
			postToBasket( root.dataset.addUrl, productId, quantity );
		}
	} );
}

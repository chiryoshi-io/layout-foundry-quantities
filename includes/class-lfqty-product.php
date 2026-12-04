<?php
/**
 * Product side: the "Quantities" tab in Product data, and the planner on the product page, placed
 * above the add-to-basket form or wherever the "Quantity planner" block is used.
 *
 * @package LayoutFoundryQuantities
 */

defined( 'ABSPATH' ) || exit;

/**
 * Product fields and planner.
 */
final class LFQTY_Product {

	const MODULE_ELEMENT = 'layout-foundry-quantities';
	const MODULE_PAGE    = 'layout-foundry-quantities-product';

	/** Option: place the planner above the add-to-basket form automatically ("yes" or "no"). */
	const OPTION_AUTO = 'lfqty_auto_place';

	/**
	 * Hooks.
	 */
	public static function init() {
		add_filter( 'woocommerce_product_data_tabs', array( __CLASS__, 'tab' ) );
		add_action( 'woocommerce_product_data_panels', array( __CLASS__, 'panel' ) );
		add_action( 'woocommerce_admin_process_product_object', array( __CLASS__, 'save' ) );
		add_action( 'woocommerce_before_add_to_cart_form', array( __CLASS__, 'auto_place' ) );
		add_action( 'init', array( __CLASS__, 'register_block' ) );
	}

	/**
	 * Saved and validated values for a product.
	 *
	 * @param WC_Product $product Product.
	 * @return array<string,string>
	 */
	public static function values( $product ) {
		$raw = array();
		foreach ( array_keys( LFQTY_Fields::definitions() ) as $key ) {
			$raw[ $key ] = (string) $product->get_meta( LFQTY_Fields::META_PREFIX . $key );
		}
		return LFQTY_Fields::validate( $raw )['values'];
	}

	/**
	 * Whether the planner is on and complete for a product. Only simple products are counted in packs.
	 *
	 * @param mixed $product Product or id.
	 * @return bool
	 */
	public static function is_enabled( $product ) {
		$product = $product instanceof WC_Product ? $product : wc_get_product( $product );
		if ( ! $product instanceof WC_Product || ! $product->is_type( 'simple' ) ) {
			return false;
		}
		$raw = array();
		foreach ( array_keys( LFQTY_Fields::definitions() ) as $key ) {
			$raw[ $key ] = (string) $product->get_meta( LFQTY_Fields::META_PREFIX . $key );
		}
		$checked = LFQTY_Fields::validate( $raw );
		return 'yes' === $checked['values']['enabled'] && ! $checked['errors'];
	}

	/**
	 * Adds the Quantities tab.
	 *
	 * @param array $tabs Tabs.
	 * @return array
	 */
	public static function tab( $tabs ) {
		$tabs['lfqty'] = array(
			'label'    => __( 'Quantities', 'layout-foundry-quantities' ),
			'target'   => 'lfqty_product_data',
			'class'    => array( 'show_if_simple' ),
			'priority' => 75,
		);
		return $tabs;
	}

	/**
	 * Tab contents.
	 */
	public static function panel() {
		global $product_object;
		$values = $product_object instanceof WC_Product ? self::values( $product_object ) : LFQTY_Fields::validate( array() )['values'];
		$p      = LFQTY_Fields::META_PREFIX;

		echo '<div id="lfqty_product_data" class="panel woocommerce_options_panel hidden">';
		echo '<div class="options_group">';
		woocommerce_wp_checkbox(
			array(
				'id'          => $p . 'enabled',
				'value'       => $values['enabled'],
				'label'       => __( 'Quantity planner', 'layout-foundry-quantities' ),
				'description' => __( 'Shoppers enter their room or wall sizes and get whole packs or rolls.', 'layout-foundry-quantities' ),
			)
		);
		woocommerce_wp_select(
			array(
				'id'      => $p . 'product',
				'value'   => $values['product'],
				'label'   => __( 'Product type', 'layout-foundry-quantities' ),
				'options' => array(
					'tiles'     => __( 'Tiles', 'layout-foundry-quantities' ),
					'flooring'  => __( 'Flooring', 'layout-foundry-quantities' ),
					'paving'    => __( 'Paving', 'layout-foundry-quantities' ),
					'wallpaper' => __( 'Wallpaper', 'layout-foundry-quantities' ),
					'paint'     => __( 'Paint', 'layout-foundry-quantities' ),
					'decking'   => __( 'Decking', 'layout-foundry-quantities' ),
					'fencing'   => __( 'Fencing', 'layout-foundry-quantities' ),
					'gravel'    => __( 'Gravel and aggregates', 'layout-foundry-quantities' ),
					'turf'      => __( 'Turf', 'layout-foundry-quantities' ),
				),
			)
		);
		woocommerce_wp_select(
			array(
				'id'          => $p . 'units',
				'value'       => $values['units'],
				'label'       => __( 'Units', 'layout-foundry-quantities' ),
				'options'     => array(
					'cm' => __( 'Metric (cm, m, m²)', 'layout-foundry-quantities' ),
					'in' => __( 'Imperial (in, ft, sq ft)', 'layout-foundry-quantities' ),
				),
				'desc_tip'    => true,
				'description' => __( 'Sizes below use these units. Shoppers enter rooms in metres or feet.', 'layout-foundry-quantities' ),
			)
		);
		echo '</div><div class="options_group">';
		echo '<p class="form-field"><strong>' . esc_html__( 'Tiles, flooring, paving and decking', 'layout-foundry-quantities' ) . '</strong><br />' . esc_html__( 'Give a piece size with pieces per pack, or a coverage per pack. For decking, the piece size is the board\'s covered width x length and the joint is the gap between boards; leave pieces per pack blank for boards sold one at a time.', 'layout-foundry-quantities' ) . '</p>';
		self::text( 'tile_size', $values, __( 'Piece size (cm or in)', 'layout-foundry-quantities' ), __( 'Width x length, such as 30x60.', 'layout-foundry-quantities' ) );
		self::text( 'pieces_per_pack', $values, __( 'Pieces per pack', 'layout-foundry-quantities' ), '' );
		self::text( 'coverage', $values, __( 'Coverage per pack (m² or sq ft)', 'layout-foundry-quantities' ), __( 'Used when piece size and pieces per pack are not both set.', 'layout-foundry-quantities' ) );
		self::text( 'joint', $values, __( 'Joint (mm, or in for imperial)', 'layout-foundry-quantities' ), __( 'Grout or joint gap. Leave blank for 3 mm on tiles, 10 mm on paving, 5 mm on decking and none on flooring.', 'layout-foundry-quantities' ) );
		self::text( 'joist_spacing', $values, __( 'Decking joist spacing (cm or in)', 'layout-foundry-quantities' ), __( 'Optional. With it, the result also counts joists.', 'layout-foundry-quantities' ) );
		woocommerce_wp_select(
			array(
				'id'      => $p . 'pattern',
				'value'   => $values['pattern'],
				'label'   => __( 'Laying pattern', 'layout-foundry-quantities' ),
				'options' => array(
					'straight'  => __( 'Straight', 'layout-foundry-quantities' ),
					'half-bond' => __( 'Half bond', 'layout-foundry-quantities' ),
				),
			)
		);
		self::text( 'allowance', $values, __( 'Starting allowance (%)', 'layout-foundry-quantities' ), __( 'Extra for cuts and breakages (for gravel, spreading and settling). Shoppers can change it. Leave blank for 10%. Paint and fencing do not use it.', 'layout-foundry-quantities' ) );
		echo '</div><div class="options_group">';
		echo '<p class="form-field"><strong>' . esc_html__( 'Wallpaper and turf', 'layout-foundry-quantities' ) . '</strong><br />' . esc_html__( 'For turf, give the roll width and length, or a coverage per pack above as the area one roll covers.', 'layout-foundry-quantities' ) . '</p>';
		self::text( 'roll_width', $values, __( 'Roll width (cm or in)', 'layout-foundry-quantities' ), '' );
		self::text( 'roll_length', $values, __( 'Roll length (m or ft)', 'layout-foundry-quantities' ), '' );
		self::text( 'pattern_repeat', $values, __( 'Pattern repeat (cm or in)', 'layout-foundry-quantities' ), __( 'Leave blank for a plain paper.', 'layout-foundry-quantities' ) );
		woocommerce_wp_select(
			array(
				'id'      => $p . 'match',
				'value'   => $values['match'],
				'label'   => __( 'Pattern match', 'layout-foundry-quantities' ),
				'options' => array(
					'straight'  => __( 'Straight', 'layout-foundry-quantities' ),
					'half-drop' => __( 'Half drop', 'layout-foundry-quantities' ),
				),
			)
		);
		echo '</div><div class="options_group">';
		echo '<p class="form-field"><strong>' . esc_html__( 'Paint', 'layout-foundry-quantities' ) . '</strong><br />' . esc_html__( 'The planner takes doors and windows off the walls and rounds up to whole tins of this size.', 'layout-foundry-quantities' ) . '</p>';
		self::text( 'spread_rate', $values, __( 'Paint coverage (m² per litre, or sq ft per gallon)', 'layout-foundry-quantities' ), __( 'The area one litre (or one US gallon) covers for one coat.', 'layout-foundry-quantities' ) );
		self::text( 'coats', $values, __( 'Coats', 'layout-foundry-quantities' ), __( 'Shoppers can change it. Leave blank for 2.', 'layout-foundry-quantities' ) );
		self::text( 'tin_size', $values, __( 'Tin size (litres, or US gallons)', 'layout-foundry-quantities' ), '' );
		echo '</div><div class="options_group">';
		echo '<p class="form-field"><strong>' . esc_html__( 'Fencing', 'layout-foundry-quantities' ) . '</strong><br />' . esc_html__( 'The planner counts panels, posts and, if the shopper asks, gravel boards. The button adds panels.', 'layout-foundry-quantities' ) . '</p>';
		self::text( 'panel_width', $values, __( 'Panel width (cm or in)', 'layout-foundry-quantities' ), '' );
		self::text( 'post_width', $values, __( 'Post width (cm or in)', 'layout-foundry-quantities' ), __( 'Leave blank for 10 cm (4 in).', 'layout-foundry-quantities' ) );
		echo '</div><div class="options_group">';
		echo '<p class="form-field"><strong>' . esc_html__( 'Gravel and aggregates', 'layout-foundry-quantities' ) . '</strong></p>';
		self::text( 'density', $values, __( 'Density (tonnes per m³)', 'layout-foundry-quantities' ), __( 'Such as 1.6.', 'layout-foundry-quantities' ) );
		self::text( 'bag_size', $values, __( 'Bag weight (kg, or lb)', 'layout-foundry-quantities' ), __( 'Such as 20 or 850.', 'layout-foundry-quantities' ) );
		echo '</div></div>';
	}

	/**
	 * One text field.
	 *
	 * @param string $key         Field key.
	 * @param array  $values      Current values.
	 * @param string $label       Label.
	 * @param string $description Help text.
	 */
	private static function text( $key, array $values, $label, $description ) {
		woocommerce_wp_text_input(
			array(
				'id'          => LFQTY_Fields::META_PREFIX . $key,
				'value'       => $values[ $key ],
				'label'       => $label,
				'description' => $description,
				'desc_tip'    => '' !== $description,
			)
		);
	}

	/**
	 * Saves the tab. WooCommerce checks the nonce (woocommerce_meta_nonce) and edit_product before this
	 * action. Invalid values are not saved and are reported at the top of the screen.
	 *
	 * @param WC_Product $product Product being saved.
	 */
	public static function save( $product ) {
		if ( ! current_user_can( 'edit_product', $product->get_id() ) ) {
			return;
		}
		$raw = array();
		foreach ( array_keys( LFQTY_Fields::definitions() ) as $key ) {
			$name = LFQTY_Fields::META_PREFIX . $key;
			// phpcs:ignore WordPress.Security.NonceVerification.Missing -- verified by WooCommerce before this hook.
			$raw[ $key ] = isset( $_POST[ $name ] ) ? sanitize_text_field( wp_unslash( $_POST[ $name ] ) ) : '';
		}
		if ( '' === $raw['enabled'] ) {
			$raw['enabled'] = 'no'; // Unticked checkboxes are not posted.
		}
		$checked = LFQTY_Fields::validate( $raw );
		foreach ( $checked['errors'] as $message ) {
			WC_Admin_Meta_Boxes::add_error( esc_html( $message ) );
		}
		if ( $checked['errors'] && 'yes' === $checked['values']['enabled'] ) {
			// Keep the planner off until its settings are complete, so shoppers never see a broken planner.
			$checked['values']['enabled'] = 'no';
			WC_Admin_Meta_Boxes::add_error( esc_html__( 'The quantity planner stays off until these settings are fixed.', 'layout-foundry-quantities' ) );
		}
		self::store( $product, $checked['values'] );
	}

	/**
	 * Writes validated values to product meta. The caller saves the product.
	 *
	 * @param WC_Product $product Product.
	 * @param array      $values  Validated values.
	 */
	public static function store( $product, array $values ) {
		foreach ( array_keys( LFQTY_Fields::definitions() ) as $key ) {
			if ( '' === $values[ $key ] ) {
				$product->delete_meta_data( LFQTY_Fields::META_PREFIX . $key );
			} else {
				$product->update_meta_data( LFQTY_Fields::META_PREFIX . $key, $values[ $key ] );
			}
		}
	}

	/**
	 * Classic placement above the add-to-basket form, unless the shop turned it off.
	 */
	public static function auto_place() {
		global $product;
		if ( 'no' === get_option( self::OPTION_AUTO, 'yes' ) || ! $product instanceof WC_Product ) {
			return;
		}
		// A shop that placed the block in this product's description gets the planner there only.
		if ( has_block( 'layout-foundry/quantity-planner', $product->get_description() ) ) {
			return;
		}
		self::render_planner( $product );
	}

	/**
	 * Registers the "Quantity planner" block from block.json.
	 */
	public static function register_block() {
		register_block_type( LFQTY_DIR . 'blocks/planner' );
	}

	/**
	 * Prints the planner for one product, escaping each value as it is printed. Prints nothing when
	 * the product has no complete quantity settings.
	 *
	 * @param WC_Product $product Product.
	 */
	public static function render_planner( $product ) {
		if ( ! $product instanceof WC_Product || ! self::is_enabled( $product ) ) {
			return;
		}
		self::enqueue();

		$attributes = LFQTY_Fields::element_attributes( self::values( $product ), $product->get_name() );
		printf(
			'<div class="lfqty-planner" data-lfqty-root data-product-id="%1$s" data-add-url="%2$s">',
			esc_attr( (string) $product->get_id() ),
			esc_url( $product->get_permalink() )
		);
		echo '<layout-foundry-quantities';
		foreach ( $attributes as $name => $value ) {
			echo ' ' . esc_attr( $name ) . '="' . esc_attr( $value ) . '"';
		}
		echo '></layout-foundry-quantities>';
		echo '<noscript><p>' . esc_html__( 'The quantity planner needs JavaScript.', 'layout-foundry-quantities' ) . '</p></noscript>';
		echo '</div>';
	}

	/**
	 * Script modules for the planner. Called while the page renders; classic themes print modules in
	 * the footer, and block themes collect them before the page is sent.
	 */
	private static function enqueue() {
		wp_enqueue_script_module( self::MODULE_ELEMENT, plugins_url( 'assets/embed/lf-quantities.js', LFQTY_FILE ), array(), LFQTY_VERSION );
		wp_enqueue_script_module( self::MODULE_PAGE, plugins_url( 'assets/js/product.js', LFQTY_FILE ), array(), LFQTY_VERSION );
	}
}

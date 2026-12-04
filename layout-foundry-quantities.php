<?php
/**
 * Plugin Name:       Layout Foundry Quantities
 * Description:       A quantity planner for tiles, flooring, paving, wallpaper, paint, decking, fencing, gravel and turf on WooCommerce product pages. Shoppers enter their sizes and add whole packs, rolls, tins, boards, panels or bags to the basket.
 * Version:           0.1.1
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Requires Plugins:  woocommerce
 * Author:            Layout Foundry
 * Author URI:        https://layoutfoundry.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       layout-foundry-quantities
 * WC requires at least: 8.5
 * WC tested up to:   11.1
 *
 * @package LayoutFoundryQuantities
 */

defined( 'ABSPATH' ) || exit;

define( 'LFQTY_VERSION', '0.1.1' );
define( 'LFQTY_FILE', __FILE__ );
define( 'LFQTY_DIR', plugin_dir_path( __FILE__ ) );

// Pure helpers, unit-tested on their own.
require_once LFQTY_DIR . 'includes/class-lfqty-fields.php';
require_once LFQTY_DIR . 'includes/class-lfqty-csv.php';
// WordPress parts.
require_once LFQTY_DIR . 'includes/class-lfqty-product.php';
require_once LFQTY_DIR . 'includes/class-lfqty-import.php';

add_action(
	'before_woocommerce_init',
	static function () {
		if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', LFQTY_FILE, true );
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'cart_checkout_blocks', LFQTY_FILE, true );
		}
	}
);

add_action(
	'plugins_loaded',
	static function () {
		if ( ! class_exists( 'WooCommerce' ) ) {
			return;
		}
		LFQTY_Product::init();
		if ( is_admin() ) {
			LFQTY_Import::init();
		}
	}
);

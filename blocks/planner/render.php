<?php
/**
 * Front end of the "Quantity planner" block: the planner for the product in context, or nothing
 * when that product has no complete quantity settings.
 *
 * @package LayoutFoundryQuantities
 *
 * @var WP_Block $block Block instance.
 */

defined( 'ABSPATH' ) || exit;

$lfqty_product_id = isset( $block->context['postId'] ) ? absint( $block->context['postId'] ) : get_the_ID();
$lfqty_product    = $lfqty_product_id ? wc_get_product( $lfqty_product_id ) : null;

if ( $lfqty_product ) {
	LFQTY_Product::render_planner( $lfqty_product );
}

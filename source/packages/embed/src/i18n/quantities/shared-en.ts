// English messages that <layout-foundry-quantities> gets from code it shares (the attribute parser in
// src/config.ts and src/worker-client.ts), as templates. Their English must match that code word for
// word (test/quantities-i18n.test.ts runs the parser and checks): the element finds the key by
// matching the template, then shows the translation from de.ts or fr.ts.
//
// English pages never need these, so they are not in the element's own file: the build puts them in
// a chunk that loads with a translation.

export const shared = {
  // Start-up and messaging (src/worker-client.ts).
  "shared.cannotStart": "The layout tool could not start in this browser.",
  "shared.somethingWrong": "Something went wrong.",
  "shared.closed": "The layout tool was closed.",
  // The shop's settings (src/config.ts). The shop sees these; they name the element's attributes.
  "shared.coverage": "The coverage setting \"{value}\" must be an area such as \"1.44\" or \"1.44 m2\".",
  "shared.tileSize": "The tile-size setting \"{value}\" must look like \"30x60\".",
  "shared.spreadRateGallon": "The spread-rate setting \"{value}\" must be an area per gallon such as \"400 sq ft/gal\".",
  "shared.spreadRateLitre": "The spread-rate setting \"{value}\" must be an area per litre such as \"12\" or \"12 m2/l\".",
  "shared.tinSizes": "The tin-sizes setting \"{value}\" must list up to {max} tin sizes from 0.05 to 100 litres, such as \"1L, 2.5L, 5L\".",
  "shared.density": "The density setting \"{value}\" must be tonnes per m³ from 0.1 to 5, such as \"1.6\".",
  "shared.bagSize": "The bag-size setting \"{value}\" must be a weight from 0.1 kg to 5 tonnes, such as \"20kg\" or \"850kg\".",
  "shared.notLength": "The {name} setting \"{value}\" is not a length between {min} and {max} mm.",
  "shared.notWhole": "The {name} setting \"{value}\" must be a whole number from {min} to {max}.",
  "shared.notNumber": "The {name} setting \"{value}\" must be a number from {min} to {max}.",
  "shared.notOneOf": "The {name} setting \"{value}\" must be one of: {options}.",
  "shared.needsWallpaper": "Wallpaper needs roll-width and roll-length settings.",
  "shared.needsPaint": "Paint needs spread-rate and tin-sizes settings.",
  "shared.needsDecking": "Decking needs a tile-size setting: the board's covered width × length, such as 14.4x360.",
  "shared.needsFencing": "Fencing needs a panel-width setting.",
  "shared.needsGravel": "Gravel needs density and bag-size settings.",
  "shared.needsTurf": "Turf needs roll-width and roll-length settings, or coverage (area per roll).",
  "shared.needsPacks": "Set coverage (area per pack), or tile-size with pieces-per-pack.",
} as const;

export type QuantitiesSharedKey = keyof typeof shared;
export type QuantitiesSharedMessages = Readonly<Record<QuantitiesSharedKey, string>>;

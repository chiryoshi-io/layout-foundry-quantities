// Words of <layout-foundry-quantities> itself (src/quantities.ts), in English: the source every other
// language copies. The result's words come from the worker (core-en.ts), and the words around a result
// (the diagram's captions and labels, the unit in the button) from ui-result-en.ts, which loads with
// the result view. English output must stay exactly what the element showed before translations
// (test/quantities-i18n.test.ts and test/e2e/quantities-english-golden.spec.ts).
//
// Each other language keeps all of these words and those of ui-result-en.ts in one catalogue.
//
// The intro messages start with a small letter: the element puts the shop's product name in front
// ("Grey porcelain: each pack covers 1.44 m².") and then makes the first letter a capital.

import type { QuantitiesResultKey } from "./ui-result-en";

export const ui = {
  "title.packs": "Work out how many packs you need",
  "title.boards": "Work out how many boards you need",
  "title.wallpaper": "Work out how many rolls you need",
  "title.paint": "Work out how much paint you need",
  "title.fencing": "Work out how many panels and posts you need",
  "title.gravel": "Work out how many bags you need",
  "title.turf": "Work out how many rolls you need",

  "intro.named": "{name}: {intro}",
  "intro.privacy": "Your measurements stay in this browser.",
  "intro.wallpaper": "each roll is {width} wide and {length} long.",
  "intro.wallpaperRepeat": "each roll is {width} wide and {length} long, with a {repeat} {match} pattern repeat.",
  "intro.matchHalfDrop": "half-drop",
  "intro.matchStraight": "straight",
  "intro.pieces": "{pieces} of {width} × {length} per pack.",
  "intro.coverage": "each pack covers {area}.",
  "intro.paintLitre": "one litre covers {area} for one coat. Tins: {tins}.",
  "intro.paintGallon": "one gallon covers {area} for one coat. Tins: {tins}.",
  "intro.decking": "each board is {width} wide and {length} long.",
  "intro.deckingPack": "each board is {width} wide and {length} long, {boards} per pack.",
  "intro.fencing": "each panel is {panel} wide, with posts {post} wide.",
  "intro.gravel": "each bag holds {mass}.",
  "intro.turfSize": "each roll is {width} wide and {length} long.",
  "intro.turfCoverage": "each roll covers {area}.",
  "n.piece": { one: "{count} piece", other: "{count} pieces" },
  "n.board": { one: "{count} board", other: "{count} boards" },
  "mass.tonnes": { one: "{count} tonne", other: "{count} tonnes" },
  "config.error": "This planner is not set up correctly: {errors}",

  "button.addWall": "Add a wall",
  "button.removeWall": "Remove the last wall",
  "assumptions": "Assumptions",
  "field.wallHeight": "Wall height ({unit})",
  "field.wallWidth": "Wall {number} width ({unit})",
  "field.doors": "Doors",
  "field.windows": "Windows",
  "field.coats": "Coats",
  "field.run": "Fence run length ({unit})",
  "field.gravelBoards": "Count gravel boards, one under each panel",
  "field.deckWidth": "Deck width across the boards ({unit})",
  "field.deckLength": "Deck length along the boards ({unit})",
  "field.areaWidth": "Area width ({unit})",
  "field.areaLength": "Area length ({unit})",
  "field.surfaceWidth": "Surface width ({unit})",
  "field.surfaceLength": "Surface length ({unit})",
  "field.floorWidth": "Floor width ({unit})",
  "field.floorLength": "Floor length ({unit})",
  "field.lawnWidth": "Lawn width ({unit})",
  "field.lawnLength": "Lawn length ({unit})",
  "field.depth": "Depth ({unit})",
  "field.extraCuts": "Extra for cuts (%)",
  "field.extraBreakages": "Extra for cuts and breakages (%)",
  "field.extraSpreading": "Extra for spreading and settling (%)",
  "field.extraEdges": "Extra for cuts and edges (%)",

  "status.enter": "Enter your measurements to see the quantity.",
  "status.cannotStart": "The quantity tool could not start in this browser.",

  // The usual button label. A shop that sets exactly this English label (the WooCommerce plugin does
  // until WordPress has its translation) gets the planner's own words for it in another language.
  "action.default": "Add {quantity} {unit} to basket",
} as const satisfies Record<string, string | { one: string; other: string }>;

export type QuantitiesUiKey = keyof typeof ui;
/** A language's catalogue: the element's words and the result view's (ui-result-en.ts). */
export type QuantitiesUiMessages = Readonly<Record<QuantitiesUiKey | QuantitiesResultKey, string | { one: string; other: string }>>;

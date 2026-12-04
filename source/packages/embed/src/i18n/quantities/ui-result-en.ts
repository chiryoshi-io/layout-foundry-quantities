// Words around a result of <layout-foundry-quantities>, in English: the diagram's captions and its label
// for screen readers, and the unit word in the shop's button label. The result view
// (src/quantities-view.ts) brings them, so a page where nobody uses the planner never loads them. Other
// languages keep them in their own ui catalogue with the element's other words (de.ts, fr.ts).
// English output must stay exactly what the element showed before translations.

export const uiResult = {
  "caption.tiles": "Diagram of the layout. Shaded pieces are cut.",
  "caption.tilesPart": "Only part of the layout is drawn; the text covers all of it.",
  "caption.wallpaper": "Diagram of the drops on each wall, side by side.",
  "caption.fence": "Diagram of the fence run. A shaded panel is cut.",
  "caption.fencePart": "Only part of the run is drawn; the text covers all of it.",
  "svg.tiles": "Layout of {width} by {length}: {count} pieces drawn, {cut} of them cut. The text beside it gives the full result.",
  "svg.wallpaper": "{walls} with {drops} of wallpaper. The text beside it gives the full result.",
  "svg.fence": "Fence run of {panels} and {posts} drawn. The text beside it gives the full result.",
  "n.wall": { one: "{count} wall", other: "{count} walls" },
  "n.drop": { one: "{count} drop", other: "{count} drops" },
  "n.panel": { one: "{count} panel", other: "{count} panels" },
  "n.post": { one: "{count} post", other: "{count} posts" },

  // The word that replaces {unit} in the shop's button label ("Add {quantity} {unit} to basket").
  "unit.pack": { one: "pack", other: "packs" },
  "unit.roll": { one: "roll", other: "rolls" },
  "unit.tin": { one: "tin", other: "tins" },
  "unit.board": { one: "board", other: "boards" },
  "unit.panel": { one: "panel", other: "panels" },
  "unit.bag": { one: "bag", other: "bags" },
} as const satisfies Record<string, string | { one: string; other: string }>;

export type QuantitiesResultKey = keyof typeof uiResult;

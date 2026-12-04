// Words for <layout-foundry-gang-sheet>, in English: the source every other language copies.
// Keys stay the same in every language file (de.ts, fr.ts, and any added later); the tests fail on a
// missing or extra key, and on a placeholder that differs. English output must stay exactly what the
// element showed before translations (test/e2e/english-golden.spec.ts).
//
// A plural message has the forms Intl.PluralRules gives for the language ("one" and "other" for
// English, German and French), chosen by {count}.
//
// Messages that code shared with the site writes in English (the worker, the image checks and the
// attribute parser) are in shared-en.ts; translations carry those keys too.

import type { SharedKey } from "./shared-en";

export const messages = {
  // The element's fixed text.
  "heading": "Build your gang sheet",
  "add": "Add designs",
  "yourDesigns": "Your designs",
  "yourSheet": "Your sheet",
  "positions": "Position of every design",
  "assumptions": "Assumptions and rounding",
  "approve.label": "I have checked the preview, the sizes and any warnings, and I approve this sheet for printing.",
  "approve.button": "Use this sheet",

  // Introduction and file types.
  "intro.film": "Film {width} wide. Designs are spaced {spacing} apart, {margin} from each edge.",
  "intro.sticker": "This is a sticker sheet: each design gets a cut line {margin} mm outside its outline.",
  "intro.privacy": "Your files are read in this browser, and the shop receives the sheet only after you approve it.",
  "accept.note": "{kinds} files. Transparent PNGs at {dpi} DPI print best. You can also drop files here.",
  "config.error": "This builder is not set up correctly: {errors}",

  // Counts used inside other messages.
  "n.designs": { one: "{count} design", other: "{count} designs" },
  "n.files": { one: "{count} file", other: "{count} files" },
  "n.units": { one: "{count} unit", other: "{count} units" },
  "n.sheets": { one: "{count} sheet", other: "{count} sheets" },
  "n.copies": { one: "{count} copy", other: "{count} copies" },
  "n.stickers": { one: "{count} sticker", other: "{count} stickers" },

  // Adding files.
  "file.notAccepted": "{name} is not a {kinds} file.",
  "file.tooMany": "This builder takes up to {designs}, so {files} was left out.",
  "file.failed": "{name}: {message}",
  "status.reading": { one: "Reading {count} design…", other: "Reading {count} designs…" },
  "status.removed": "{name} removed.",
  "status.arranging": "Arranging your designs…",
  "status.making": "Making your print file…",
  "status.ready": "Your sheet is ready. Follow the shop's next step to add it to your basket.",

  // One design in the list.
  "design.size": "{width} × {height}, {dpi} DPI",
  "design.width": "Width ({unit})",
  "design.copies": "Copies",
  "design.remove": "Remove",
  "design.removeName": "Remove {name}",
  "warning.lowDpi":
    "Effective resolution is {dpi} DPI at this size, below the {suggested} DPI this shop suggests. The print may look soft or blocky. Use a larger original or print it smaller.",

  // Clean-up options for one design.
  "cleanUp.removeWhite": "Remove the white background",
  "cleanUp.removeBlack": "Remove the black background",
  "cleanUp.removePlain": "Remove the plain background",
  "cleanUp.ofDesign": "of {name}",
  "cleanUp.faint": "Make faint pixels solid or clear",
  "cleanUp.inDesign": "in {name}",
  "cleanUp.tolerance": "Tolerance",
  "cleanUp.solidFrom": "Solid from",
  "cleanUp.forDesign": "for {name}",
  "cleanUp.percent": "{value}%",
  "cleanUp.percentOpacity": "{value}% opacity",
  "cleanUp.default": "{option} (default)",
  "cleanUp.before": "Before",
  "cleanUp.after": "After",
  "cleanUp.faintWarning": "{percent}% of this design is faint: {count} partly see-through pixels, which can print speckled or weak on DTF.",
  "cleanUp.working": "Cleaning up on this device.",
  "cleanUp.check": "Check the after picture before you order.",
  "cleanUp.edgesOnly": "Only background joined to the edges goes, so the same colour inside the design stays.",
  "cleanUp.whiteRemoved": "White background removed",
  "cleanUp.blackRemoved": "Black background removed",
  "cleanUp.plainRemoved": "Plain background removed",
  "cleanUp.nothingRemoved": "No background joined to the edges, so nothing was removed",
  "cleanUp.faintFixed": { one: "{count} faint pixel made solid or clear", other: "{count} faint pixels made solid or clear" },
  "cleanUp.noFaint": "No faint pixels left to change",
  "cleanUp.assumption":
    "Clean-up on this device: {parts}. Sizes and film use are for what is left to print, and your original files are unchanged. Check each design's after picture before you order.",
  "cleanUp.partBackground": { one: "the plain background removed from {count} design", other: "the plain background removed from {count} designs" },
  "cleanUp.partFaint": { one: "{count} faint pixel made solid or clear in {designs}", other: "{count} faint pixels made solid or clear in {designs}" },
  // {designs} in cleanUp.partFaint ("in 2 designs"); a separate key because some languages change the word after "in".
  "cleanUp.designsIn": { one: "{count} design", other: "{count} designs" },
  "cleanUp.both": "{first}, and {second}",

  // The result.
  "pricing.per": "per {amount}",
  "note.prices": "Sheet sizes are chosen for the lowest total using the shop's prices.",
  "note.shortest": "Sheet sizes are chosen for the shortest total film.",
  "sheet.preview": "Sheet preview",
  "sheet.ofTotal": "Sheet {index} of {total}",
  "sheet.image": "{label}: {designs} on {width} by {length} of film. The text beside it lists every position.",
  "sheet.caption": "{label}, {width} × {length}",
  "sheet.captionVariant": "{label}, {width} × {length} ({variant})",
  "answer.length": "Your sheet is {length} long. That is {units} {per}.",
  "answer.sheets": "Your designs fit on {sheets}: {list}.",
  "sheets.item": "{count} × {id}",
  "fact.filmWidth": "Film width",
  "fact.lengthUsed": "Length used",
  "fact.minimumLength": "Minimum length",
  "fact.quantity": "Quantity",
  "fact.quantityValue": "{quantity} ({length})",
  "fact.sheets": "Sheets",
  "fact.totalFilm": "Total film",
  "fact.placed": "Designs placed",
  "fact.noInk": "Film without ink",
  "fact.percent": "{percent}%",
  "fact.layout": "Layout",
  "fact.shapes": "Shape-aware efficient layout",
  "fact.rectangles": "Efficient rectangle layout",
  "fact.cutLines": "Cut lines",
  "fact.cutLinesValue": "{stickers}, margin {margin} mm",
  "unplaced": {
    one: "{names} does not fit on the film, even turned sideways. Make it smaller to continue.",
    other: "{names} do not fit on the film, even turned sideways. Make them smaller to continue.",
  },
  "table.design": "Design",
  "table.across": "Across",
  "table.down": "Down",
  "table.size": "Size",
  "table.turned": "Turned",
  "table.yes": "Yes",
  "table.no": "No",
  "table.onSheet": "Sheet {index}: {name}",
  "table.copy": "{name} (copy {copy})",
  "size.pair": "{width} × {height}",
  "assume.rounding": "Sizes are rounded to the nearest whole millimetre. Designs keep {spacing} between them and {margin} from each edge.",
  "assume.trim": "Transparent edges are trimmed, so each size is the visible part of the design.",
  "assume.shapes":
    "The shape-aware layout nests designs by their visible outline, which gave a shorter sheet than rectangles here. It is an efficient layout, not a proven shortest one.",
  "assume.rectangles": "Designs are placed as rectangles. It is an efficient layout, not a proven shortest one.",
  "assume.length": "The length is rounded up to whole units {per}. Film without ink is film you pay for that carries no design.",
  "assume.lengthMinimum":
    "The length is rounded up to whole units {per}, with a minimum of {minimum}. Film without ink is film you pay for that carries no design.",
  "assume.sheets": "{note} Each sheet is billed at its full length. Film without ink is film you pay for that carries no design.",
  "assume.cutLines":
    "Cut lines run {margin} mm outside each design's printed outline, rounded outwards. Holes inside a design are not cut, and separate parts of one design are cut as one sticker. Designs are at least {spacing} apart, twice the margin plus 1 mm, so no two cut lines touch.",
  "assume.cutPdf": "The PDF holds the cut lines in the CutContour spot colour, which print-and-cut software reads.",
  "assume.cutSvg": "The cut lines come as a separate SVG file at the sheet's exact size.",
} as const satisfies Record<string, string | { one: string; other: string }>;

export type GangSheetKey = keyof typeof messages;
/** A translation: every key of this file and of shared-en.ts. */
export type GangSheetMessages = Readonly<Record<GangSheetKey | SharedKey, string | { one: string; other: string }>>;

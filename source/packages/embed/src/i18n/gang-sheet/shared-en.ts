// English messages that code shared with the site writes (the worker, the image checks and the
// attribute parser), as templates. Their English text must match that code word for word
// (test/i18n.test.ts runs the code and checks): the element finds the key by matching the template,
// then shows the translation from de.ts or fr.ts.
//
// English pages never need these, so they are not in the element's own file: the build puts them in
// a chunk that loads with a translation.

export const shared = {
  // Element start-up and messaging (src/worker-client.ts).
  "shared.cannotStart": "The layout tool could not start in this browser.",
  "shared.somethingWrong": "Something went wrong.",
  "shared.closed": "The layout tool was closed.",
  // Reading files (lib/gangsheet/worker-core.ts, measure.ts, png.ts; the element's worker).
  "shared.onlyPngJpg": "Only PNG and JPG files are supported.",
  "shared.transparent": "This image is fully transparent, so there is nothing to print.",
  "shared.jpgDamaged": "The JPG file is damaged or incomplete.",
  "shared.notPng": "This file is not a PNG.",
  "shared.pngIncomplete": "The PNG file is incomplete.",
  "shared.pngNoHeader": "The PNG file has no header.",
  "shared.cannotRead": "This browser cannot read the image.",
  "shared.fileTooLarge": "The file is larger than {mb} MB, so the builder cannot open it.",
  "shared.noSize": "The file does not state a usable image size.",
  "shared.imageTooLarge":
    "The image is {width} × {height} px ({megapixels} megapixels). The builder opens images up to {side} px on a side and {limit} megapixels.",
  "shared.widthTooSmall": "Width must be at least 1 mm.",
  // Warnings beside each design (lib/gangsheet/measure.ts). The low DPI warning is the element's own.
  "shared.jpgNoTransparency": "JPG files have no transparency, so the background will print as a solid block. Use a transparent PNG if you can.",
  "shared.pngNoTransparency": "This PNG has no transparent pixels, so its whole rectangle will print. Check that the background was removed.",
  "shared.assumedDpi": "The file does not state its resolution, so we assumed {dpi} DPI. Set the width you want in cm or inches.",
  "shared.largeFile": "This is a very large file ({mb} MB, {megapixels} megapixels). It may be slow on phones and older computers.",
  "shared.tooWideBoth":
    "At {width} × {height} mm this design is wider than the printable film ({film} mm) in both directions, so it cannot be placed. Make it smaller.",
  "shared.tooWide": "At {width} mm wide this design is wider than the printable film ({film} mm). It fits only if it is turned sideways.",
  // Clean-up and layout (lib/gangsheet/worker-core.ts, cut-rules.ts, export-png.ts, export-pdf.ts, panels.ts).
  "shared.keptBackground": "Removing the background would leave nothing to print, so we kept it.",
  "shared.keptFaint": "Making the faint pixels clear would leave nothing to print, so we kept them.",
  "shared.cleanUpInvalid": "The clean-up settings are not valid.",
  "shared.notImported": "Design \"{id}\" has not been imported.",
  "shared.missing": "Some designs are missing: {ids}.",
  "shared.cutMargin": "The cut line margin must be from {min} to {max} mm.",
  "shared.noImage": "No image was supplied for design \"{id}\".",
  "shared.notPngJpg": "Design \"{id}\" is not a PNG or JPG.",
  "shared.cannotDraw": "This browser cannot draw the sheet. Try PDF export instead.",
  "shared.tooWideSheet": "The sheet is {width} px wide, over the browser limit of {max} px. Export as PDF instead.",
  "shared.wholePixels": "Sheet size must be whole pixels, at least 1 × 1.",
  // The shop's settings (src/config.ts). The shop sees these; they name the element's attributes.
  "shared.notLength": "The {name} setting \"{value}\" is not a length between {min} and {max} mm.",
  "shared.notWhole": "The {name} setting \"{value}\" must be a whole number from {min} to {max}.",
  "shared.notNumber": "The {name} setting \"{value}\" must be a number from {min} to {max}.",
  "shared.notOneOf": "The {name} setting \"{value}\" must be one of: {options}.",
  "shared.cleanUpSetting": "The clean-up setting \"{value}\" can list background and faint only.",
  "shared.cutLinesSetting": "The cut-lines setting \"{value}\" must be a margin from 0 to {max} mm, such as 1.5.",
  "shared.noPrintableWidth": "The edge margins leave no printable width.",
  "shared.acceptSetting": "The accept setting \"{value}\" can list png and jpg only.",
  "shared.variantsSetting": "The sheet-variants setting \"{value}\" must look like \"small:50, large:100:1500\".",
  "shared.pricingSetting": "The pricing-unit setting \"{value}\" must look like \"per 10 cm\" or \"per 12 in\".",
} as const;

export type SharedKey = keyof typeof shared;

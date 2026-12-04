// Français : textes de <layout-foundry-gang-sheet>.
//
// RÉDIGÉ PAR MACHINE (machine-drafted). A native French speaker must check this file before it is
// promoted to shops. Register: "vous", plain and friendly, as COPY-STYLE.md asks in English.
// French spacing: a no-break space ( ) before ":" and "%" and inside « ».
//
// Glossary (what French DTF shops write, checked 11 October 2026):
//   gang sheet        la planche (planche DTF). brand-on-dtf.fr ("Planche DTF personnalisée", "gang sheet DTF
//                     (also called planche DTF)"), dtfaumetre.fr ("Créateur de planche DTF"), flocageelite.fr
//                     ("Votre planche DTF au mètre")
//   builder           le créateur de planche (dtfaumetre.fr)
//   sheet (fixed size) la planche
//   film              le film (dtfaumetre.fr: "notre film"); film width: largeur du film
//   design            le visuel (brand-on-dtf.fr and dtfaumetre.fr: "Importez vos visuels")
//   spacing           l'espacement (brand-on-dtf.fr: "Espacement minimum"); edge margin: la marge
//   approve           valider
//   faint pixels      pixels semi-transparents
//   cut line          la ligne de découpe; sticker: le sticker
//   basket            le panier (dtfaumetre.fr: "Voir le panier")
//   efficient layout  disposition efficace (never "optimale")
// Units stay as the shop set them: cm or in. Decimals use a comma (0,5 cm).

import type { GangSheetMessages } from "./en";

export const messages: GangSheetMessages = {
  "heading": "Créez votre planche",
  "add": "Ajouter des visuels",
  "yourDesigns": "Vos visuels",
  "yourSheet": "Votre planche",
  "positions": "Position de chaque visuel",
  "assumptions": "Hypothèses et arrondis",
  "approve.label": "J'ai vérifié l'aperçu, les tailles et les éventuels avertissements, et je valide cette planche pour l'impression.",
  "approve.button": "Utiliser cette planche",

  "intro.film": "Film de {width} de large. Les visuels sont espacés de {spacing}, à {margin} de chaque bord.",
  "intro.sticker": "C'est une planche de stickers : chaque visuel reçoit une ligne de découpe à {margin} mm de son contour.",
  "intro.privacy": "Vos fichiers sont lus dans ce navigateur, et la boutique ne reçoit la planche qu'après votre validation.",
  "accept.note": "Fichiers {kinds}. Les PNG transparents à {dpi} DPI donnent la meilleure impression. Vous pouvez aussi déposer vos fichiers ici.",
  "config.error": "Ce créateur de planche n'est pas bien configuré : {errors}",

  "n.designs": { one: "{count} visuel", other: "{count} visuels" },
  "n.files": { one: "{count} fichier", other: "{count} fichiers" },
  "n.units": { one: "{count} unité", other: "{count} unités" },
  "n.sheets": { one: "{count} planche", other: "{count} planches" },
  "n.copies": { one: "{count} copie", other: "{count} copies" },
  "n.stickers": { one: "{count} sticker", other: "{count} stickers" },

  "file.notAccepted": "{name} n'est pas un fichier {kinds}.",
  "file.tooMany": "Ce créateur accepte jusqu'à {designs}. Non ajoutés : {files}.",
  "file.failed": "{name} : {message}",
  "status.reading": { one: "Lecture de {count} visuel…", other: "Lecture de {count} visuels…" },
  "status.removed": "{name} retiré.",
  "status.arranging": "Disposition de vos visuels…",
  "status.making": "Création de votre fichier d'impression…",
  "status.ready": "Votre planche est prête. Suivez l'étape suivante de la boutique pour l'ajouter à votre panier.",

  "design.size": "{width} × {height}, {dpi} DPI",
  "design.width": "Largeur ({unit})",
  "design.copies": "Copies",
  "design.remove": "Retirer",
  "design.removeName": "Retirer {name}",
  "warning.lowDpi":
    "La résolution effective est de {dpi} DPI à cette taille, sous les {suggested} DPI conseillés par cette boutique. L'impression peut paraître floue ou pixelisée. Utilisez un original plus grand ou imprimez le visuel plus petit.",

  "cleanUp.removeWhite": "Supprimer le fond blanc",
  "cleanUp.removeBlack": "Supprimer le fond noir",
  "cleanUp.removePlain": "Supprimer le fond uni",
  "cleanUp.ofDesign": "de {name}",
  "cleanUp.faint": "Rendre les pixels semi-transparents opaques ou transparents",
  "cleanUp.inDesign": "dans {name}",
  "cleanUp.tolerance": "Tolérance",
  "cleanUp.solidFrom": "Opaque à partir de",
  "cleanUp.forDesign": "pour {name}",
  "cleanUp.percent": "{value} %",
  "cleanUp.percentOpacity": "{value} % d'opacité",
  "cleanUp.default": "{option} (par défaut)",
  "cleanUp.before": "Avant",
  "cleanUp.after": "Après",
  "cleanUp.faintWarning":
    "{percent} % de ce visuel est semi-transparent : {count} pixels en partie transparents, qui peuvent s'imprimer tachetés ou pâles en DTF.",
  "cleanUp.working": "Nettoyage sur cet appareil.",
  "cleanUp.check": "Vérifiez l'image « après » avant de commander.",
  "cleanUp.edgesOnly": "Seul le fond relié aux bords est supprimé, donc la même couleur à l'intérieur du visuel reste.",
  "cleanUp.whiteRemoved": "Fond blanc supprimé",
  "cleanUp.blackRemoved": "Fond noir supprimé",
  "cleanUp.plainRemoved": "Fond uni supprimé",
  "cleanUp.nothingRemoved": "Aucun fond relié aux bords, rien n'a donc été supprimé",
  "cleanUp.faintFixed": {
    one: "{count} pixel semi-transparent rendu opaque ou transparent",
    other: "{count} pixels semi-transparents rendus opaques ou transparents",
  },
  "cleanUp.noFaint": "Plus aucun pixel semi-transparent à modifier",
  "cleanUp.assumption":
    "Nettoyage sur cet appareil : {parts}. Les tailles et la consommation de film portent sur ce qui reste à imprimer, et vos fichiers d'origine ne changent pas. Vérifiez l'image « après » de chaque visuel avant de commander.",
  "cleanUp.partBackground": { one: "fond uni supprimé sur {count} visuel", other: "fond uni supprimé sur {count} visuels" },
  "cleanUp.partFaint": {
    one: "{count} pixel semi-transparent rendu opaque ou transparent dans {designs}",
    other: "{count} pixels semi-transparents rendus opaques ou transparents dans {designs}",
  },
  "cleanUp.designsIn": { one: "{count} visuel", other: "{count} visuels" },
  "cleanUp.both": "{first} et {second}",

  "pricing.per": "par {amount}",
  "note.prices": "Les tailles de planche sont choisies pour le total le plus bas, selon les prix de la boutique.",
  "note.shortest": "Les tailles de planche sont choisies pour utiliser le moins de film au total.",
  "sheet.preview": "Aperçu de la planche",
  "sheet.ofTotal": "Planche {index} sur {total}",
  "sheet.image": "{label} : {designs} sur {width} × {length} de film. Le texte à côté donne chaque position.",
  "sheet.caption": "{label}, {width} × {length}",
  "sheet.captionVariant": "{label}, {width} × {length} ({variant})",
  "answer.length": "Votre planche mesure {length} de long. Cela fait {units} {per}.",
  "answer.sheets": "Vos visuels tiennent sur {sheets} : {list}.",
  "sheets.item": "{count} × {id}",
  "fact.filmWidth": "Largeur du film",
  "fact.lengthUsed": "Longueur utilisée",
  "fact.minimumLength": "Longueur minimale",
  "fact.quantity": "Quantité",
  "fact.quantityValue": "{quantity} ({length})",
  "fact.sheets": "Planches",
  "fact.totalFilm": "Film au total",
  "fact.placed": "Visuels placés",
  "fact.noInk": "Film sans encre",
  "fact.percent": "{percent} %",
  "fact.layout": "Disposition",
  "fact.shapes": "Disposition efficace selon les contours",
  "fact.rectangles": "Disposition efficace en rectangles",
  "fact.cutLines": "Lignes de découpe",
  "fact.cutLinesValue": "{stickers}, marge de {margin} mm",
  "unplaced": {
    one: "{names} ne tient pas sur le film, même tourné. Réduisez sa taille pour continuer.",
    other: "{names} ne tiennent pas sur le film, même tournés. Réduisez leur taille pour continuer.",
  },
  "table.design": "Visuel",
  "table.across": "Depuis la gauche",
  "table.down": "Depuis le haut",
  "table.size": "Taille",
  "table.turned": "Tourné",
  "table.yes": "Oui",
  "table.no": "Non",
  "table.onSheet": "Planche {index} : {name}",
  "table.copy": "{name} (copie {copy})",
  "size.pair": "{width} × {height}",
  "assume.rounding": "Les tailles sont arrondies au millimètre près. Les visuels gardent {spacing} entre eux et {margin} par rapport à chaque bord.",
  "assume.trim": "Les bords transparents sont rognés : chaque taille correspond à la partie visible du visuel.",
  "assume.shapes":
    "La disposition selon les contours imbrique les visuels d'après leur contour visible, ce qui a donné ici une planche plus courte qu'avec des rectangles. C'est une disposition efficace, pas la plus courte prouvée.",
  "assume.rectangles": "Les visuels sont placés comme des rectangles. C'est une disposition efficace, pas la plus courte prouvée.",
  "assume.length": "La longueur est arrondie vers le haut en unités entières {per}. Le film sans encre est du film que vous payez mais qui ne porte aucun visuel.",
  "assume.lengthMinimum":
    "La longueur est arrondie vers le haut en unités entières {per}, avec un minimum de {minimum}. Le film sans encre est du film que vous payez mais qui ne porte aucun visuel.",
  "assume.sheets": "{note} Chaque planche est facturée sur toute sa longueur. Le film sans encre est du film que vous payez mais qui ne porte aucun visuel.",
  "assume.cutLines":
    "Les lignes de découpe passent à {margin} mm du contour imprimé de chaque visuel, arrondies vers l'extérieur. Les trous à l'intérieur d'un visuel ne sont pas découpés, et les parties séparées d'un même visuel sont découpées comme un seul sticker. Les visuels sont espacés d'au moins {spacing}, soit deux fois la marge plus 1 mm, pour que deux lignes de découpe ne se touchent jamais.",
  "assume.cutPdf": "Le PDF contient les lignes de découpe dans la couleur d'accompagnement CutContour, que lisent les logiciels d'impression-découpe.",
  "assume.cutSvg": "Les lignes de découpe sont fournies dans un fichier SVG à part, à la taille exacte de la planche.",

  "shared.cannotStart": "L'outil de mise en page n'a pas pu démarrer dans ce navigateur.",
  "shared.somethingWrong": "Un problème est survenu.",
  "shared.closed": "L'outil de mise en page a été fermé.",
  "shared.onlyPngJpg": "Seuls les fichiers PNG et JPG sont acceptés.",
  "shared.transparent": "Cette image est entièrement transparente : il n'y a rien à imprimer.",
  "shared.jpgDamaged": "Le fichier JPG est endommagé ou incomplet.",
  "shared.notPng": "Ce fichier n'est pas un PNG.",
  "shared.pngIncomplete": "Le fichier PNG est incomplet.",
  "shared.pngNoHeader": "Le fichier PNG n'a pas d'en-tête.",
  "shared.cannotRead": "Ce navigateur ne peut pas lire l'image.",
  "shared.fileTooLarge": "Le fichier dépasse {mb} Mo, le créateur ne peut donc pas l'ouvrir.",
  "shared.noSize": "Le fichier n'indique pas de taille d'image utilisable.",
  "shared.imageTooLarge":
    "L'image fait {width} × {height} px ({megapixels} mégapixels). Le créateur ouvre les images jusqu'à {side} px de côté et {limit} mégapixels.",
  "shared.widthTooSmall": "La largeur doit être d'au moins 1 mm.",
  "shared.jpgNoTransparency":
    "Les fichiers JPG n'ont pas de transparence : le fond sera imprimé comme un bloc plein. Utilisez un PNG transparent si possible.",
  "shared.pngNoTransparency": "Ce PNG n'a aucun pixel transparent : tout son rectangle sera imprimé. Vérifiez que le fond a bien été supprimé.",
  "shared.assumedDpi": "Le fichier n'indique pas sa résolution, nous avons donc supposé {dpi} DPI. Indiquez la largeur souhaitée en cm ou en pouces.",
  "shared.largeFile": "Ce fichier est très lourd ({mb} Mo, {megapixels} mégapixels). Il peut être lent sur les téléphones et les ordinateurs anciens.",
  "shared.tooWideBoth":
    "À {width} × {height} mm, ce visuel est plus large que le film imprimable ({film} mm) dans les deux sens : il ne peut pas être placé. Réduisez sa taille.",
  "shared.tooWide": "À {width} mm de large, ce visuel est plus large que le film imprimable ({film} mm). Il ne tient que tourné sur le côté.",
  "shared.keptBackground": "Supprimer le fond ne laisserait rien à imprimer, nous l'avons donc gardé.",
  "shared.keptFaint": "Rendre transparents les pixels semi-transparents ne laisserait rien à imprimer, nous les avons donc gardés.",
  "shared.cleanUpInvalid": "Les réglages de nettoyage ne sont pas valides.",
  "shared.notImported": "Le visuel « {id} » n'a pas été importé.",
  "shared.missing": "Certains visuels manquent : {ids}.",
  "shared.cutMargin": "La marge de la ligne de découpe doit être comprise entre {min} et {max} mm.",
  "shared.noImage": "Aucune image n'a été fournie pour le visuel « {id} ».",
  "shared.notPngJpg": "Le visuel « {id} » n'est ni un PNG ni un JPG.",
  "shared.cannotDraw": "Ce navigateur ne peut pas dessiner la planche. Essayez plutôt l'export PDF.",
  "shared.tooWideSheet": "La planche fait {width} px de large, au-delà de la limite du navigateur de {max} px. Exportez plutôt en PDF.",
  "shared.wholePixels": "La taille de la planche doit être en pixels entiers, au moins 1 × 1.",
  "shared.notLength": "Le réglage {name} « {value} » n'est pas une longueur comprise entre {min} et {max} mm.",
  "shared.notWhole": "Le réglage {name} « {value} » doit être un nombre entier de {min} à {max}.",
  "shared.notNumber": "Le réglage {name} « {value} » doit être un nombre de {min} à {max}.",
  "shared.notOneOf": "Le réglage {name} « {value} » doit être l'une de ces valeurs : {options}.",
  "shared.cleanUpSetting": "Le réglage clean-up « {value} » ne peut contenir que background et faint.",
  "shared.cutLinesSetting": "Le réglage cut-lines « {value} » doit être une marge de 0 à {max} mm, par exemple 1.5.",
  "shared.noPrintableWidth": "Les marges des bords ne laissent aucune largeur imprimable.",
  "shared.acceptSetting": "Le réglage accept « {value} » ne peut contenir que png et jpg.",
  "shared.variantsSetting": "Le réglage sheet-variants « {value} » doit ressembler à « small:50, large:100:1500 ».",
  "shared.pricingSetting": "Le réglage pricing-unit « {value} » doit ressembler à « per 10 cm » ou « per 12 in ».",
};

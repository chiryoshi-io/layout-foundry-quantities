// Deutsch: Texte für <layout-foundry-gang-sheet>.
//
// MASCHINELL ENTWORFEN (machine-drafted). A native German speaker must check this file before it is
// promoted to shops. Register: "Sie", plain and friendly, as COPY-STYLE.md asks in English.
//
// Glossary (what German DTF shops write, checked 11 October 2026):
//   gang sheet        das Gang Sheet, die Gang Sheets. dtf-profis.de ("Gangsheet", "Gangsheet-Builder"),
//                     zebratransfers.com ("DTF Gang Sheet", "ein Druckbogen ... auch Meterware genannt"),
//                     dtfprint.hr/de ("DTF Gangsheet"). "Druckbogen" appears only as an explanation, so the
//                     loanword stays, written as two words like the app's name.
//   builder           der Builder (dtf-profis.de: "Gangsheet-Builder")
//   sheet (fixed size) der Bogen, die Bögen
//   film              die Folie (dtf-profis.de, zebratransfers.com)
//   design            das Motiv, die Motive (dtf-profis.de: "Motiv hochladen"; zebratransfers.com)
//   transparent background  transparenter Hintergrund (zebratransfers.com)
//   resolution        die Auflösung, DPI (zebratransfers.com: "300 dpi")
//   approve           freigeben (Druckfreigabe)
//   faint pixels      halbtransparente Pixel
//   cut line          die Schnittlinie; sticker sheet: der Stickerbogen
//   basket            der Warenkorb
//   efficient layout  effizientes Layout (never "optimal")
// Units stay as the shop set them: cm or in. Decimals use a comma (0,5 cm).

import type { GangSheetMessages } from "./en";

export const messages: GangSheetMessages = {
  "heading": "Gang Sheet erstellen",
  "add": "Motive hinzufügen",
  "yourDesigns": "Ihre Motive",
  "yourSheet": "Ihr Gang Sheet",
  "positions": "Position jedes Motivs",
  "assumptions": "Annahmen und Rundung",
  "approve.label": "Ich habe die Vorschau, die Größen und alle Hinweise geprüft und gebe dieses Gang Sheet zum Druck frei.",
  "approve.button": "Dieses Gang Sheet verwenden",

  "intro.film": "Folie {width} breit. Die Motive haben {spacing} Abstand zueinander und {margin} zu jedem Rand.",
  "intro.sticker": "Dies ist ein Stickerbogen: Jedes Motiv bekommt eine Schnittlinie {margin} mm außerhalb seiner Kontur.",
  "intro.privacy": "Ihre Dateien werden in diesem Browser gelesen. Der Shop erhält das Gang Sheet erst, wenn Sie es freigeben.",
  "accept.note": "Dateitypen: {kinds}. Transparente PNGs mit {dpi} DPI drucken am besten. Sie können Dateien auch hierher ziehen.",
  "config.error": "Dieser Builder ist nicht richtig eingerichtet: {errors}",

  "n.designs": { one: "{count} Motiv", other: "{count} Motive" },
  "n.files": { one: "{count} Datei", other: "{count} Dateien" },
  "n.units": { one: "{count} Einheit", other: "{count} Einheiten" },
  "n.sheets": { one: "{count} Bogen", other: "{count} Bögen" },
  "n.copies": { one: "{count} Kopie", other: "{count} Kopien" },
  "n.stickers": { one: "{count} Sticker", other: "{count} Sticker" },

  "file.notAccepted": "{name} ist keine Datei vom Typ {kinds}.",
  "file.tooMany": "Hier passen bis zu {designs} hinein. Nicht übernommen: {files}.",
  "file.failed": "{name}: {message}",
  "status.reading": { one: "{count} Motiv wird gelesen…", other: "{count} Motive werden gelesen…" },
  "status.removed": "{name} entfernt.",
  "status.arranging": "Ihre Motive werden angeordnet…",
  "status.making": "Ihre Druckdatei wird erstellt…",
  "status.ready": "Ihr Gang Sheet ist fertig. Folgen Sie dem nächsten Schritt des Shops, um es in den Warenkorb zu legen.",

  "design.size": "{width} × {height}, {dpi} DPI",
  "design.width": "Breite ({unit})",
  "design.copies": "Anzahl",
  "design.remove": "Entfernen",
  "design.removeName": "{name} entfernen",
  "warning.lowDpi":
    "Die effektive Auflösung beträgt bei dieser Größe {dpi} DPI und liegt unter den {suggested} DPI, die dieser Shop empfiehlt. Der Druck kann unscharf oder pixelig wirken. Nehmen Sie ein größeres Original oder drucken Sie das Motiv kleiner.",

  "cleanUp.removeWhite": "Weißen Hintergrund entfernen",
  "cleanUp.removeBlack": "Schwarzen Hintergrund entfernen",
  "cleanUp.removePlain": "Einfarbigen Hintergrund entfernen",
  "cleanUp.ofDesign": "bei {name}",
  "cleanUp.faint": "Halbtransparente Pixel deckend oder durchsichtig machen",
  "cleanUp.inDesign": "bei {name}",
  "cleanUp.tolerance": "Toleranz",
  "cleanUp.solidFrom": "Deckend ab",
  "cleanUp.forDesign": "für {name}",
  "cleanUp.percent": "{value} %",
  "cleanUp.percentOpacity": "{value} % Deckkraft",
  "cleanUp.default": "{option} (Standard)",
  "cleanUp.before": "Vorher",
  "cleanUp.after": "Nachher",
  "cleanUp.faintWarning":
    "{percent} % dieses Motivs sind halbtransparent: {count} teilweise durchsichtige Pixel, die im DTF-Druck fleckig oder blass wirken können.",
  "cleanUp.working": "Wird auf diesem Gerät bereinigt.",
  "cleanUp.check": "Prüfen Sie das Nachher-Bild, bevor Sie bestellen.",
  "cleanUp.edgesOnly": "Entfernt wird nur Hintergrund, der mit den Rändern verbunden ist. Dieselbe Farbe innerhalb des Motivs bleibt.",
  "cleanUp.whiteRemoved": "Weißer Hintergrund entfernt",
  "cleanUp.blackRemoved": "Schwarzer Hintergrund entfernt",
  "cleanUp.plainRemoved": "Einfarbiger Hintergrund entfernt",
  "cleanUp.nothingRemoved": "Kein Hintergrund an den Rändern, daher wurde nichts entfernt",
  "cleanUp.faintFixed": {
    one: "{count} halbtransparentes Pixel deckend oder durchsichtig gemacht",
    other: "{count} halbtransparente Pixel deckend oder durchsichtig gemacht",
  },
  "cleanUp.noFaint": "Keine halbtransparenten Pixel mehr zu ändern",
  "cleanUp.assumption":
    "Bereinigung auf diesem Gerät: {parts}. Größen und Folienverbrauch gelten für das, was gedruckt wird. Ihre Originaldateien bleiben unverändert. Prüfen Sie vor der Bestellung bei jedem Motiv das Nachher-Bild.",
  "cleanUp.partBackground": { one: "einfarbiger Hintergrund bei {count} Motiv entfernt", other: "einfarbiger Hintergrund bei {count} Motiven entfernt" },
  "cleanUp.partFaint": {
    one: "{count} halbtransparentes Pixel in {designs} deckend oder durchsichtig gemacht",
    other: "{count} halbtransparente Pixel in {designs} deckend oder durchsichtig gemacht",
  },
  "cleanUp.designsIn": { one: "{count} Motiv", other: "{count} Motiven" },
  "cleanUp.both": "{first} und {second}",

  "pricing.per": "je {amount}",
  "note.prices": "Die Bogengrößen sind nach dem niedrigsten Gesamtpreis mit den Preisen des Shops gewählt.",
  "note.shortest": "Die Bogengrößen sind nach dem geringsten Folienverbrauch gewählt.",
  "sheet.preview": "Vorschau",
  "sheet.ofTotal": "Bogen {index} von {total}",
  "sheet.image": "{label}: {designs} auf {width} × {length} Folie. Der Text daneben nennt jede Position.",
  "sheet.caption": "{label}, {width} × {length}",
  "sheet.captionVariant": "{label}, {width} × {length} ({variant})",
  "answer.length": "Ihr Gang Sheet ist {length} lang. Das sind {units} {per}.",
  "answer.sheets": "Ihre Motive passen auf {sheets}: {list}.",
  "sheets.item": "{count} × {id}",
  "fact.filmWidth": "Folienbreite",
  "fact.lengthUsed": "Genutzte Länge",
  "fact.minimumLength": "Mindestlänge",
  "fact.quantity": "Menge",
  "fact.quantityValue": "{quantity} ({length})",
  "fact.sheets": "Bögen",
  "fact.totalFilm": "Folie gesamt",
  "fact.placed": "Platzierte Motive",
  "fact.noInk": "Folie ohne Druck",
  "fact.percent": "{percent} %",
  "fact.layout": "Layout",
  "fact.shapes": "Effizientes Layout nach Konturen",
  "fact.rectangles": "Effizientes Layout als Rechtecke",
  "fact.cutLines": "Schnittlinien",
  "fact.cutLinesValue": "{stickers}, Abstand {margin} mm",
  "unplaced": {
    one: "{names} passt nicht auf die Folie, auch nicht gedreht. Verkleinern Sie das Motiv, um fortzufahren.",
    other: "{names} passen nicht auf die Folie, auch nicht gedreht. Verkleinern Sie die Motive, um fortzufahren.",
  },
  "table.design": "Motiv",
  "table.across": "Von links",
  "table.down": "Von oben",
  "table.size": "Größe",
  "table.turned": "Gedreht",
  "table.yes": "Ja",
  "table.no": "Nein",
  "table.onSheet": "Bogen {index}: {name}",
  "table.copy": "{name} (Kopie {copy})",
  "size.pair": "{width} × {height}",
  "assume.rounding": "Größen sind auf ganze Millimeter gerundet. Die Motive haben {spacing} Abstand zueinander und {margin} zu jedem Rand.",
  "assume.trim": "Transparente Ränder werden abgeschnitten, daher ist jede Größe der sichtbare Teil des Motivs.",
  "assume.shapes":
    "Das Layout nach Konturen setzt die Motive nach ihrem sichtbaren Umriss ineinander. Das ergab hier ein kürzeres Gang Sheet als mit Rechtecken. Es ist ein effizientes Layout, kein nachweislich kürzestes.",
  "assume.rectangles": "Die Motive sind als Rechtecke angeordnet. Es ist ein effizientes Layout, kein nachweislich kürzestes.",
  "assume.length": "Die Länge wird auf ganze Einheiten {per} aufgerundet. Folie ohne Druck ist Folie, die Sie bezahlen, auf der aber kein Motiv ist.",
  "assume.lengthMinimum":
    "Die Länge wird auf ganze Einheiten {per} aufgerundet, mindestens auf {minimum}. Folie ohne Druck ist Folie, die Sie bezahlen, auf der aber kein Motiv ist.",
  "assume.sheets": "{note} Jeder Bogen wird mit seiner vollen Länge berechnet. Folie ohne Druck ist Folie, die Sie bezahlen, auf der aber kein Motiv ist.",
  "assume.cutLines":
    "Die Schnittlinien verlaufen {margin} mm außerhalb der gedruckten Kontur jedes Motivs, nach außen gerundet. Löcher im Motiv werden nicht geschnitten, und getrennte Teile eines Motivs werden als ein Sticker geschnitten. Die Motive haben mindestens {spacing} Abstand, das Doppelte des Schnittabstands plus 1 mm, damit sich keine zwei Schnittlinien berühren.",
  "assume.cutPdf": "Das PDF enthält die Schnittlinien in der Sonderfarbe CutContour, die Print-and-Cut-Software liest.",
  "assume.cutSvg": "Die Schnittlinien kommen als eigene SVG-Datei in der genauen Größe des Bogens.",

  "shared.cannotStart": "Das Layout-Werkzeug konnte in diesem Browser nicht starten.",
  "shared.somethingWrong": "Etwas ist schiefgelaufen.",
  "shared.closed": "Das Layout-Werkzeug wurde geschlossen.",
  "shared.onlyPngJpg": "Nur PNG- und JPG-Dateien sind möglich.",
  "shared.transparent": "Dieses Bild ist vollständig transparent, es gibt also nichts zu drucken.",
  "shared.jpgDamaged": "Die JPG-Datei ist beschädigt oder unvollständig.",
  "shared.notPng": "Diese Datei ist kein PNG.",
  "shared.pngIncomplete": "Die PNG-Datei ist unvollständig.",
  "shared.pngNoHeader": "Die PNG-Datei hat keinen Dateikopf.",
  "shared.cannotRead": "Dieser Browser kann das Bild nicht lesen.",
  "shared.fileTooLarge": "Die Datei ist größer als {mb} MB, daher kann der Builder sie nicht öffnen.",
  "shared.noSize": "Die Datei nennt keine verwendbare Bildgröße.",
  "shared.imageTooLarge":
    "Das Bild hat {width} × {height} px ({megapixels} Megapixel). Der Builder öffnet Bilder bis {side} px pro Seite und {limit} Megapixel.",
  "shared.widthTooSmall": "Die Breite muss mindestens 1 mm betragen.",
  "shared.jpgNoTransparency":
    "JPG-Dateien haben keine Transparenz, daher wird der Hintergrund als volle Fläche gedruckt. Nehmen Sie wenn möglich ein transparentes PNG.",
  "shared.pngNoTransparency": "Dieses PNG hat keine transparenten Pixel, daher wird das ganze Rechteck gedruckt. Prüfen Sie, ob der Hintergrund entfernt wurde.",
  "shared.assumedDpi": "Die Datei nennt keine Auflösung, daher haben wir {dpi} DPI angenommen. Geben Sie die gewünschte Breite in cm oder Zoll ein.",
  "shared.largeFile": "Dies ist eine sehr große Datei ({mb} MB, {megapixels} Megapixel). Auf Smartphones und älteren Computern kann sie langsam sein.",
  "shared.tooWideBoth":
    "Mit {width} × {height} mm ist dieses Motiv in beiden Richtungen breiter als die bedruckbare Folie ({film} mm) und kann nicht platziert werden. Verkleinern Sie es.",
  "shared.tooWide": "Mit {width} mm Breite ist dieses Motiv breiter als die bedruckbare Folie ({film} mm). Es passt nur gedreht.",
  "shared.keptBackground": "Ohne den Hintergrund bliebe nichts zu drucken, daher haben wir ihn behalten.",
  "shared.keptFaint": "Wenn die halbtransparenten Pixel durchsichtig würden, bliebe nichts zu drucken, daher haben wir sie behalten.",
  "shared.cleanUpInvalid": "Die Einstellungen zur Bereinigung sind ungültig.",
  "shared.notImported": "Motiv „{id}“ wurde nicht geladen.",
  "shared.missing": "Einige Motive fehlen: {ids}.",
  "shared.cutMargin": "Der Abstand der Schnittlinie muss zwischen {min} und {max} mm liegen.",
  "shared.noImage": "Für Motiv „{id}“ fehlt das Bild.",
  "shared.notPngJpg": "Motiv „{id}“ ist kein PNG und kein JPG.",
  "shared.cannotDraw": "Dieser Browser kann den Bogen nicht zeichnen. Versuchen Sie stattdessen den PDF-Export.",
  "shared.tooWideSheet": "Der Bogen ist {width} px breit und damit über der Browsergrenze von {max} px. Exportieren Sie stattdessen als PDF.",
  "shared.wholePixels": "Die Bogengröße muss aus ganzen Pixeln bestehen, mindestens 1 × 1.",
  "shared.notLength": "Die Einstellung {name} „{value}“ ist keine Länge zwischen {min} und {max} mm.",
  "shared.notWhole": "Die Einstellung {name} „{value}“ muss eine ganze Zahl von {min} bis {max} sein.",
  "shared.notNumber": "Die Einstellung {name} „{value}“ muss eine Zahl von {min} bis {max} sein.",
  "shared.notOneOf": "Die Einstellung {name} „{value}“ muss einer dieser Werte sein: {options}.",
  "shared.cleanUpSetting": "Die Einstellung clean-up „{value}“ kann nur background und faint enthalten.",
  "shared.cutLinesSetting": "Die Einstellung cut-lines „{value}“ muss ein Abstand von 0 bis {max} mm sein, zum Beispiel 1.5.",
  "shared.noPrintableWidth": "Die Randabstände lassen keine bedruckbare Breite übrig.",
  "shared.acceptSetting": "Die Einstellung accept „{value}“ kann nur png und jpg enthalten.",
  "shared.variantsSetting": "Die Einstellung sheet-variants „{value}“ muss so aussehen: „small:50, large:100:1500“.",
  "shared.pricingSetting": "Die Einstellung pricing-unit „{value}“ muss so aussehen: „per 10 cm“ oder „per 12 in“.",
};

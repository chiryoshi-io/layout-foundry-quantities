// Nederlands: teksten van <layout-foundry-gang-sheet>.
//
// MACHINAAL OPGESTELD (machine-drafted). A native Dutch speaker must check this file before it is
// promoted to shops or a listing names Dutch. Register: "je", as Shopify's Dutch admin and Dutch web
// shops write; plain and friendly, as COPY-STYLE.md asks in English. Dutch quotes: ‘ ’. Percentages
// take no space (10%), as Dutch writes them.
//
// Glossary (checked 12 October 2026):
//   gang sheet        de gangsheet, de gangsheets (transferpersshop.nl: "Bouw je eigen gangsheet online",
//                     "Gangsheet Builder", ordering "strekkende meters")
//   builder           de builder (transferpersshop.nl: "Gangsheet Builder")
//   sheet (fixed size) het vel, de vellen
//   film              de film (transferpersshop.nl: "DTF Film")
//   design            het ontwerp, de ontwerpen; spacing de tussenruimte; edge margin de rand
//   layout            de indeling (transferpersshop.nl: "Automatische nesting voor een geoptimaliseerde
//                     indeling"); efficient layout: efficiënte indeling (never "optimaal")
//   approve           goedkeuren
//   faint pixels      halfdoorzichtige pixels
//   cut line          de snijlijn; sticker de sticker
//   basket            de winkelwagen (transferpersshop.nl: "Open winkelwagen")
// Units stay as the shop set them: cm or in. Decimals use a comma (0,5 cm).

import type { GangSheetMessages } from "./en";

export const messages: GangSheetMessages = {
  "heading": "Maak je gangsheet",
  "add": "Ontwerpen toevoegen",
  "yourDesigns": "Je ontwerpen",
  "yourSheet": "Je gangsheet",
  "positions": "Positie van elk ontwerp",
  "assumptions": "Aannames en afronding",
  "approve.label": "Ik heb het voorbeeld, de maten en eventuele waarschuwingen gecontroleerd, en ik keur deze gangsheet goed voor druk.",
  "approve.button": "Deze gangsheet gebruiken",

  "intro.film": "Film van {width} breed. Ontwerpen krijgen {spacing} tussenruimte en {margin} afstand tot elke rand.",
  "intro.sticker": "Dit is een stickervel: elk ontwerp krijgt een snijlijn op {margin} mm buiten de omtrek.",
  "intro.privacy": "Je bestanden worden in deze browser gelezen, en de winkel krijgt de gangsheet pas als je hem goedkeurt.",
  "accept.note": "Bestanden: {kinds}. Transparante PNG's van {dpi} DPI geven de beste afdruk. Je kunt bestanden ook hierheen slepen.",
  "config.error": "Deze builder is niet goed ingesteld: {errors}",

  "n.designs": { one: "{count} ontwerp", other: "{count} ontwerpen" },
  "n.files": { one: "{count} bestand", other: "{count} bestanden" },
  "n.units": { one: "{count} eenheid", other: "{count} eenheden" },
  "n.sheets": { one: "{count} vel", other: "{count} vellen" },
  "n.copies": { one: "{count} exemplaar", other: "{count} exemplaren" },
  "n.stickers": { one: "{count} sticker", other: "{count} stickers" },

  "file.notAccepted": "{name} is geen bestand van het type {kinds}.",
  "file.tooMany": "Deze builder neemt maximaal {designs}. Niet toegevoegd: {files}.",
  "file.failed": "{name}: {message}",
  "status.reading": { one: "{count} ontwerp wordt gelezen…", other: "{count} ontwerpen worden gelezen…" },
  "status.removed": "{name} verwijderd.",
  "status.arranging": "Je ontwerpen worden ingedeeld…",
  "status.making": "Je drukbestand wordt gemaakt…",
  "status.ready": "Je gangsheet is klaar. Volg de volgende stap van de winkel om hem aan je winkelwagen toe te voegen.",

  "design.size": "{width} × {height}, {dpi} DPI",
  "design.width": "Breedte ({unit})",
  "design.copies": "Aantal",
  "design.remove": "Verwijderen",
  "design.removeName": "{name} verwijderen",
  "warning.lowDpi":
    "De effectieve resolutie is {dpi} DPI op dit formaat, onder de {suggested} DPI die deze winkel aanraadt. De afdruk kan wazig of blokkerig worden. Gebruik een groter origineel of druk het kleiner af.",

  "cleanUp.removeWhite": "Witte achtergrond verwijderen",
  "cleanUp.removeBlack": "Zwarte achtergrond verwijderen",
  "cleanUp.removePlain": "Effen achtergrond verwijderen",
  "cleanUp.ofDesign": "van {name}",
  "cleanUp.faint": "Halfdoorzichtige pixels dekkend of doorzichtig maken",
  "cleanUp.inDesign": "in ontwerp {name}",
  "cleanUp.tolerance": "Tolerantie",
  "cleanUp.solidFrom": "Dekkend vanaf",
  "cleanUp.forDesign": "voor {name}",
  "cleanUp.percent": "{value}%",
  "cleanUp.percentOpacity": "{value}% dekking",
  "cleanUp.default": "{option} (standaard)",
  "cleanUp.before": "Voor",
  "cleanUp.after": "Na",
  "cleanUp.faintWarning":
    "{percent}% van dit ontwerp is vaag: {count} deels doorzichtige pixels, die bij DTF vlekkerig of flets kunnen afdrukken.",
  "cleanUp.working": "Opschonen op dit apparaat.",
  "cleanUp.check": "Bekijk de afbeelding ‘na’ voordat je bestelt.",
  "cleanUp.edgesOnly": "Alleen achtergrond die aan de randen grenst verdwijnt, dus dezelfde kleur binnen het ontwerp blijft staan.",
  "cleanUp.whiteRemoved": "Witte achtergrond verwijderd",
  "cleanUp.blackRemoved": "Zwarte achtergrond verwijderd",
  "cleanUp.plainRemoved": "Effen achtergrond verwijderd",
  "cleanUp.nothingRemoved": "Geen achtergrond aan de randen, dus er is niets verwijderd",
  "cleanUp.faintFixed": {
    one: "{count} halfdoorzichtige pixel dekkend of doorzichtig gemaakt",
    other: "{count} halfdoorzichtige pixels dekkend of doorzichtig gemaakt",
  },
  "cleanUp.noFaint": "Geen halfdoorzichtige pixels meer om aan te passen",
  "cleanUp.assumption":
    "Opgeschoond op dit apparaat: {parts}. Maten en filmverbruik gelden voor wat er te drukken overblijft, en je originele bestanden veranderen niet. Bekijk van elk ontwerp de afbeelding ‘na’ voordat je bestelt.",
  "cleanUp.partBackground": { one: "effen achtergrond verwijderd uit {count} ontwerp", other: "effen achtergrond verwijderd uit {count} ontwerpen" },
  "cleanUp.partFaint": {
    one: "{count} halfdoorzichtige pixel dekkend of doorzichtig gemaakt in {designs}",
    other: "{count} halfdoorzichtige pixels dekkend of doorzichtig gemaakt in {designs}",
  },
  "cleanUp.designsIn": { one: "{count} ontwerp", other: "{count} ontwerpen" },
  "cleanUp.both": "{first} en {second}",

  "pricing.per": "per {amount}",
  "note.prices": "Velformaten worden gekozen voor het laagste totaal met de prijzen van de winkel.",
  "note.shortest": "Velformaten worden gekozen voor de kortste totale filmlengte.",
  "sheet.preview": "Voorbeeld van de gangsheet",
  "sheet.ofTotal": "Vel {index} van {total}",
  "sheet.image": "{label}: {designs} op {width} bij {length} film. De tekst ernaast geeft elke positie.",
  "sheet.caption": "{label}, {width} × {length}",
  "sheet.captionVariant": "{label}, {width} × {length} ({variant})",
  "answer.length": "Je gangsheet is {length} lang. Dat is {units} {per}.",
  "answer.sheets": "Je ontwerpen passen op {sheets}: {list}.",
  "sheets.item": "{count} × {id}",
  "fact.filmWidth": "Filmbreedte",
  "fact.lengthUsed": "Gebruikte lengte",
  "fact.minimumLength": "Minimale lengte",
  "fact.quantity": "Aantal",
  "fact.quantityValue": "{quantity} ({length})",
  "fact.sheets": "Vellen",
  "fact.totalFilm": "Totale film",
  "fact.placed": "Geplaatste ontwerpen",
  "fact.noInk": "Film zonder inkt",
  "fact.percent": "{percent}%",
  "fact.layout": "Indeling",
  "fact.shapes": "Efficiënte indeling op vorm",
  "fact.rectangles": "Efficiënte indeling in rechthoeken",
  "fact.cutLines": "Snijlijnen",
  "fact.cutLinesValue": "{stickers}, marge {margin} mm",
  "unplaced": {
    one: "Ontwerp {names} past niet op de film, ook niet gedraaid. Maak het kleiner om verder te gaan.",
    other: "Ontwerpen {names} passen niet op de film, ook niet gedraaid. Maak ze kleiner om verder te gaan.",
  },
  "table.design": "Ontwerp",
  "table.across": "Vanaf links",
  "table.down": "Vanaf boven",
  "table.size": "Formaat",
  "table.turned": "Gedraaid",
  "table.yes": "Ja",
  "table.no": "Nee",
  "table.onSheet": "Vel {index}: {name}",
  "table.copy": "{name} (exemplaar {copy})",
  "size.pair": "{width} × {height}",
  "assume.rounding": "Maten worden afgerond op hele millimeters. Ontwerpen houden {spacing} tussenruimte en {margin} afstand tot elke rand.",
  "assume.trim": "Doorzichtige randen worden bijgesneden, dus elke maat is het zichtbare deel van het ontwerp.",
  "assume.shapes":
    "De indeling op vorm schuift ontwerpen langs hun zichtbare omtrek in elkaar, wat hier een kortere gangsheet gaf dan met rechthoeken. Het is een efficiënte indeling, geen bewezen kortste.",
  "assume.rectangles": "Ontwerpen worden als rechthoeken geplaatst. Het is een efficiënte indeling, geen bewezen kortste.",
  "assume.length": "De lengte wordt naar boven afgerond op hele eenheden {per}. Film zonder inkt is film die je betaalt maar waar geen ontwerp op staat.",
  "assume.lengthMinimum":
    "De lengte wordt naar boven afgerond op hele eenheden {per}, met een minimum van {minimum}. Film zonder inkt is film die je betaalt maar waar geen ontwerp op staat.",
  "assume.sheets": "{note} Elk vel wordt over de volle lengte gerekend. Film zonder inkt is film die je betaalt maar waar geen ontwerp op staat.",
  "assume.cutLines":
    "Snijlijnen lopen {margin} mm buiten de gedrukte omtrek van elk ontwerp, naar buiten afgerond. Gaten binnen een ontwerp worden niet gesneden, en losse delen van één ontwerp worden als één sticker gesneden. Ontwerpen staan minstens {spacing} uit elkaar, twee keer de marge plus 1 mm, zodat geen twee snijlijnen elkaar raken.",
  "assume.cutPdf": "De pdf bevat de snijlijnen in de steunkleur CutContour, die print-and-cut-software leest.",
  "assume.cutSvg": "De snijlijnen komen in een apart SVG-bestand, op de exacte maat van het vel.",

  "shared.cannotStart": "De indelingstool kon niet starten in deze browser.",
  "shared.somethingWrong": "Er ging iets mis.",
  "shared.closed": "De indelingstool is gesloten.",
  "shared.onlyPngJpg": "Alleen PNG- en JPG-bestanden worden ondersteund.",
  "shared.transparent": "Deze afbeelding is volledig doorzichtig, dus er valt niets te drukken.",
  "shared.jpgDamaged": "Het JPG-bestand is beschadigd of onvolledig.",
  "shared.notPng": "Dit bestand is geen PNG.",
  "shared.pngIncomplete": "Het PNG-bestand is onvolledig.",
  "shared.pngNoHeader": "Het PNG-bestand heeft geen header.",
  "shared.cannotRead": "Deze browser kan de afbeelding niet lezen.",
  "shared.fileTooLarge": "Het bestand is groter dan {mb} MB, dus de builder kan het niet openen.",
  "shared.noSize": "Het bestand geeft geen bruikbare afbeeldingsgrootte.",
  "shared.imageTooLarge":
    "De afbeelding is {width} × {height} px ({megapixels} megapixel). De builder opent afbeeldingen tot {side} px per zijde en {limit} megapixel.",
  "shared.widthTooSmall": "De breedte moet minstens 1 mm zijn.",
  "shared.jpgNoTransparency":
    "JPG-bestanden hebben geen transparantie, dus de achtergrond wordt als een vol vlak gedrukt. Gebruik als het kan een transparante PNG.",
  "shared.pngNoTransparency": "Deze PNG heeft geen doorzichtige pixels, dus de hele rechthoek wordt gedrukt. Controleer of de achtergrond is verwijderd.",
  "shared.assumedDpi": "Het bestand vermeldt geen resolutie, dus we zijn uitgegaan van {dpi} DPI. Stel de gewenste breedte in cm of inch in.",
  "shared.largeFile": "Dit is een heel groot bestand ({mb} MB, {megapixels} megapixel). Het kan traag zijn op telefoons en oudere computers.",
  "shared.tooWideBoth":
    "Met {width} × {height} mm is dit ontwerp in beide richtingen breder dan de bedrukbare film ({film} mm), dus het kan niet worden geplaatst. Maak het kleiner.",
  "shared.tooWide": "Met {width} mm breedte is dit ontwerp breder dan de bedrukbare film ({film} mm). Het past alleen gedraaid.",
  "shared.keptBackground": "Zonder achtergrond bleef er niets te drukken over, dus we hebben hem laten staan.",
  "shared.keptFaint": "Met doorzichtige pixels in plaats van halfdoorzichtige bleef er niets te drukken over, dus we hebben ze laten staan.",
  "shared.cleanUpInvalid": "De instellingen voor opschonen zijn ongeldig.",
  "shared.notImported": "Ontwerp ‘{id}’ is niet geïmporteerd.",
  "shared.missing": "Er ontbreken ontwerpen: {ids}.",
  "shared.cutMargin": "De marge van de snijlijn moet tussen {min} en {max} mm liggen.",
  "shared.noImage": "Er is geen afbeelding meegegeven voor ontwerp ‘{id}’.",
  "shared.notPngJpg": "Ontwerp ‘{id}’ is geen PNG of JPG.",
  "shared.cannotDraw": "Deze browser kan de gangsheet niet tekenen. Probeer in plaats daarvan pdf-export.",
  "shared.tooWideSheet": "Het vel is {width} px breed, meer dan de browserlimiet van {max} px. Exporteer in plaats daarvan als pdf.",
  "shared.wholePixels": "De velgrootte moet in hele pixels zijn, minstens 1 × 1.",
  "shared.notLength": "De instelling {name} ‘{value}’ is geen lengte tussen {min} en {max} mm.",
  "shared.notWhole": "De instelling {name} ‘{value}’ moet een geheel getal van {min} tot {max} zijn.",
  "shared.notNumber": "De instelling {name} ‘{value}’ moet een getal van {min} tot {max} zijn.",
  "shared.notOneOf": "De instelling {name} ‘{value}’ moet een van deze zijn: {options}.",
  "shared.cleanUpSetting": "De instelling clean-up ‘{value}’ mag alleen background en faint bevatten.",
  "shared.cutLinesSetting": "De instelling cut-lines ‘{value}’ moet een marge van 0 tot {max} mm zijn, zoals 1.5.",
  "shared.noPrintableWidth": "De randmarges laten geen bedrukbare breedte over.",
  "shared.acceptSetting": "De instelling accept ‘{value}’ mag alleen png en jpg bevatten.",
  "shared.variantsSetting": "De instelling sheet-variants ‘{value}’ moet eruitzien als ‘small:50, large:100:1500’.",
  "shared.pricingSetting": "De instelling pricing-unit ‘{value}’ moet eruitzien als ‘per 10 cm’ of ‘per 12 in’.",
};

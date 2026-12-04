// Nederlands: teksten van <layout-foundry-quantities> (ui), van de resultaten (core, in core-nl.ts) en
// van de meldingen uit gedeelde code (shared).
//
// MACHINAAL OPGESTELD (machine-drafted). A native Dutch speaker must check this file and core-nl.ts
// before they are promoted to shops or a listing names Dutch. Register: "je", as Dutch DIY stores and
// Shopify's Dutch admin write; plain and friendly, as COPY-STYLE.md asks in English. Intro sentences
// after the product name stay lower case, as Dutch writes after a colon. Quotes are ‘ ’; percentages
// take no space (10%).
//
// Glossary (Dutch DIY and building-material wording, checked 12 October 2026):
//   pack              het pak ("per pak")
//   tile / plank / slab  de tegel / de plank / de terrastegel
//   wallpaper drop    de baan; pattern repeat het rapport; straight match rechte aanzet; half-drop match
//                     verspringende aanzet (rekenmachinepro.nl behang berekenen: "banen", "rapport";
//                     webwoordenboek.nl "Wat is rechte aanzet bij behang?"; gamma.nl "behangen met
//                     vliesbehang")
//   paint tin         het blik; spread rate het rendement (m²/l); coat de laag
//   deck board        de vlonderplank, de plank; joist de draagbalk; joist spacing de hart-op-hartafstand
//   fence panel       het (schutting)scherm; post de paal; gravel board de onderplaat (betonnen onderplaat)
//   gravel            het grind; density de dichtheid (t/m³); bag de zak; depth de laagdikte
//   turf              de graszoden (op rol); lawn het gazon
//   allowance         de extra marge; waste het restmateriaal; rounding de afronding; leftover de rest
//   basket            de winkelwagen
// Units stay as the shop set them (cm, m, m², L, kg, in, ft). Decimals take a comma (2,5 L).

import type { QuantitiesSharedMessages } from "./shared-en";
import type { QuantitiesUiMessages } from "./ui-en";

export const ui: QuantitiesUiMessages = {
  "title.packs": "Bereken hoeveel pakken je nodig hebt",
  "title.boards": "Bereken hoeveel planken je nodig hebt",
  "title.wallpaper": "Bereken hoeveel rollen je nodig hebt",
  "title.paint": "Bereken hoeveel verf je nodig hebt",
  "title.fencing": "Bereken hoeveel schermen en palen je nodig hebt",
  "title.gravel": "Bereken hoeveel zakken je nodig hebt",
  "title.turf": "Bereken hoeveel rollen je nodig hebt",

  "intro.named": "{name}: {intro}",
  "intro.privacy": "Je maten blijven in deze browser.",
  "intro.wallpaper": "elke rol is {width} breed en {length} lang.",
  "intro.wallpaperRepeat": "elke rol is {width} breed en {length} lang, met een rapport van {repeat} en {match} aanzet.",
  "intro.matchHalfDrop": "verspringende",
  "intro.matchStraight": "rechte",
  "intro.pieces": "{pieces} van {width} × {length} per pak.",
  "intro.coverage": "elk pak is genoeg voor {area}.",
  "intro.paintLitre": "een liter is genoeg voor {area} per laag. Blikken: {tins}.",
  "intro.paintGallon": "een gallon is genoeg voor {area} per laag. Blikken: {tins}.",
  "intro.decking": "elke plank is {width} breed en {length} lang.",
  "intro.deckingPack": "elke plank is {width} breed en {length} lang, {boards} per pak.",
  "intro.fencing": "elk scherm is {panel} breed, met palen van {post} breed.",
  "intro.gravel": "elke zak bevat {mass}.",
  "intro.turfSize": "elke rol is {width} breed en {length} lang.",
  "intro.turfCoverage": "elke rol is genoeg voor {area}.",
  "n.piece": { one: "{count} stuk", other: "{count} stuks" },
  "n.board": { one: "{count} plank", other: "{count} planken" },
  "mass.tonnes": { one: "{count} ton", other: "{count} ton" },
  "config.error": "Deze rekenhulp is niet goed ingesteld: {errors}",

  "button.addWall": "Muur toevoegen",
  "button.removeWall": "Laatste muur verwijderen",
  "assumptions": "Aannames",
  "field.wallHeight": "Muurhoogte ({unit})",
  "field.wallWidth": "Breedte muur {number} ({unit})",
  "field.doors": "Deuren",
  "field.windows": "Ramen",
  "field.coats": "Lagen",
  "field.run": "Lengte van de schutting ({unit})",
  "field.gravelBoards": "Onderplaten meetellen, één onder elk scherm",
  "field.deckWidth": "Breedte van het vlonder, dwars op de planken ({unit})",
  "field.deckLength": "Lengte van het vlonder, in de richting van de planken ({unit})",
  "field.areaWidth": "Breedte van het terrein ({unit})",
  "field.areaLength": "Lengte van het terrein ({unit})",
  "field.surfaceWidth": "Breedte van het vlak ({unit})",
  "field.surfaceLength": "Lengte van het vlak ({unit})",
  "field.floorWidth": "Breedte van de vloer ({unit})",
  "field.floorLength": "Lengte van de vloer ({unit})",
  "field.lawnWidth": "Breedte van het gazon ({unit})",
  "field.lawnLength": "Lengte van het gazon ({unit})",
  "field.depth": "Laagdikte ({unit})",
  "field.extraCuts": "Extra voor zaagverlies (%)",
  "field.extraBreakages": "Extra voor zaagverlies en breuk (%)",
  "field.extraSpreading": "Extra voor uitspreiden en inklinken (%)",
  "field.extraEdges": "Extra voor snijverlies en randen (%)",

  "status.enter": "Vul je maten in om de hoeveelheid te zien.",
  "status.cannotStart": "De rekenhulp kon niet starten in deze browser.",

  "caption.tiles": "Schets van het legpatroon. Gearceerde stukken worden op maat gezaagd.",
  "caption.tilesPart": "Alleen een deel van het legpatroon is getekend. De tekst beschrijft het geheel.",
  "caption.wallpaper": "Schets van de banen op elke muur, naast elkaar.",
  "caption.fence": "Schets van de schutting. Een gearceerd scherm wordt ingekort.",
  "caption.fencePart": "Alleen een deel van de schutting is getekend. De tekst beschrijft het geheel.",
  "svg.tiles": "Legpatroon van {width} bij {length}: {count} stukken getekend, waarvan {cut} op maat gezaagd. De tekst ernaast geeft het volledige resultaat.",
  "svg.wallpaper": "{walls} met {drops} behang. De tekst ernaast geeft het volledige resultaat.",
  "svg.fence": "Schutting getekend met {panels} en {posts}. De tekst ernaast geeft het volledige resultaat.",
  "n.wall": { one: "{count} muur", other: "{count} muren" },
  "n.drop": { one: "{count} baan", other: "{count} banen" },
  "n.panel": { one: "{count} scherm", other: "{count} schermen" },
  "n.post": { one: "{count} paal", other: "{count} palen" },

  "action.default": "{quantity} {unit} in winkelwagen",
  "unit.pack": { one: "pak", other: "pakken" },
  "unit.roll": { one: "rol", other: "rollen" },
  "unit.tin": { one: "blik", other: "blikken" },
  "unit.board": { one: "plank", other: "planken" },
  "unit.panel": { one: "scherm", other: "schermen" },
  "unit.bag": { one: "zak", other: "zakken" },
};

export const shared: QuantitiesSharedMessages = {
  "shared.cannotStart": "De rekenhulp kon niet starten in deze browser.",
  "shared.somethingWrong": "Er ging iets mis.",
  "shared.closed": "De rekenhulp is gesloten.",
  "shared.coverage": "De instelling coverage ‘{value}’ moet een oppervlakte zijn, zoals ‘1.44’ of ‘1.44 m2’.",
  "shared.tileSize": "De instelling tile-size ‘{value}’ moet eruitzien als ‘30x60’.",
  "shared.spreadRateGallon": "De instelling spread-rate ‘{value}’ moet een oppervlakte per gallon zijn, zoals ‘400 sq ft/gal’.",
  "shared.spreadRateLitre": "De instelling spread-rate ‘{value}’ moet een oppervlakte per liter zijn, zoals ‘12’ of ‘12 m2/l’.",
  "shared.tinSizes": "De instelling tin-sizes ‘{value}’ moet tot {max} blikmaten van 0,05 tot 100 liter noemen, zoals ‘1L, 2.5L, 5L’.",
  "shared.density": "De instelling density ‘{value}’ moet in ton per m³ zijn, van 0,1 tot 5, zoals ‘1.6’.",
  "shared.bagSize": "De instelling bag-size ‘{value}’ moet een gewicht van 0,1 kg tot 5 ton zijn, zoals ‘20kg’ of ‘850kg’.",
  "shared.notLength": "De instelling {name} ‘{value}’ is geen lengte tussen {min} en {max} mm.",
  "shared.notWhole": "De instelling {name} ‘{value}’ moet een geheel getal van {min} tot {max} zijn.",
  "shared.notNumber": "De instelling {name} ‘{value}’ moet een getal van {min} tot {max} zijn.",
  "shared.notOneOf": "De instelling {name} ‘{value}’ moet een van deze zijn: {options}.",
  "shared.needsWallpaper": "Behang heeft de instellingen roll-width en roll-length nodig.",
  "shared.needsPaint": "Verf heeft de instellingen spread-rate en tin-sizes nodig.",
  "shared.needsDecking": "Vlonderplanken hebben de instelling tile-size nodig: de dekkende breedte × de lengte van de plank, zoals 14.4x360.",
  "shared.needsFencing": "Een schutting heeft de instelling panel-width nodig.",
  "shared.needsGravel": "Grind heeft de instellingen density en bag-size nodig.",
  "shared.needsTurf": "Graszoden hebben de instellingen roll-width en roll-length nodig, of coverage (oppervlakte per rol).",
  "shared.needsPacks": "Stel coverage in (oppervlakte per pak), of tile-size met pieces-per-pack.",
};

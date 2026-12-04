// Deutsch: Texte von <layout-foundry-quantities> (ui), seiner Ergebnisse (core, in core-de.ts) und der
// Meldungen aus gemeinsamem Code (shared).
//
// MASCHINELL ENTWORFEN (machine-drafted). A native German speaker must check this file and core-de.ts
// before they are promoted to shops. Register: "Sie", plain and friendly, as COPY-STYLE.md asks in English.
// Intro sentences start with a capital letter: in German a full sentence after a colon does.
//
// Glossary (what German DIY and building-material sites write, checked 12 October 2026):
//   pack              das Paket ("1 Paket reicht für 2,22 m²")
//   tile / plank / slab  die Fliese / die Diele / die Platte
//   wallpaper drop    die Bahn; pattern repeat der Rapport; half-drop match versetzter Ansatz;
//                     straight match gerader Ansatz (sanier.de "Was bedeutet Rapport beim Tapezieren",
//                     deutschland-rechner.de Tapetenrechner: "Bahnen", "Rapport", "versetzter Ansatz")
//   paint tin         der Eimer (sanier.de "Farbmenge berechnen": "12,5-l-Eimer", "Angabe auf dem Eimer");
//                     spread rate die Ergiebigkeit (m²/l); coat der Anstrich
//   deck board        die Diele (Terrassendiele); joist der Balken der Unterkonstruktion; joist spacing
//                     Balkenabstand (baustoffshop.de "Unterkonstruktionen für Terrassendielen",
//                     recanorm.de Terrassentechnik: "Unterkonstruktion", "Achsabstand")
//   fence panel       das Zaunelement; post der Pfosten; gravel board die Sockelplatte (not confirmed by
//                     the search: check with a native speaker)
//   gravel            der Kies; density die Schüttdichte (t/m³); bag der Sack (deutschland-rechner.de and
//                     rechner-portal.de Kies- und Schotter-Rechner: "Schüttdichte", "Sackgrößen")
//   turf              der Rollrasen; lawn die Rasenfläche
//   allowance         der Zuschlag; waste der Verschnitt; rounding die Rundung; leftover der Rest
//   basket            der Warenkorb
// Units stay as the shop set them (cm, m, m², L, kg, in, ft). Decimals take a comma (2,5 L).

import type { QuantitiesSharedMessages } from "./shared-en";
import type { QuantitiesUiMessages } from "./ui-en";

export const ui: QuantitiesUiMessages = {
  "title.packs": "Berechnen Sie, wie viele Pakete Sie brauchen",
  "title.boards": "Berechnen Sie, wie viele Dielen Sie brauchen",
  "title.wallpaper": "Berechnen Sie, wie viele Rollen Sie brauchen",
  "title.paint": "Berechnen Sie, wie viel Farbe Sie brauchen",
  "title.fencing": "Berechnen Sie, wie viele Zaunelemente und Pfosten Sie brauchen",
  "title.gravel": "Berechnen Sie, wie viele Säcke Sie brauchen",
  "title.turf": "Berechnen Sie, wie viele Rollen Sie brauchen",

  "intro.named": "{name}: {intro}",
  "intro.privacy": "Ihre Maße bleiben in diesem Browser.",
  "intro.wallpaper": "Jede Rolle ist {width} breit und {length} lang.",
  "intro.wallpaperRepeat": "Jede Rolle ist {width} breit und {length} lang, mit {repeat} Rapport und {match}.",
  "intro.matchHalfDrop": "versetztem Ansatz",
  "intro.matchStraight": "geradem Ansatz",
  "intro.pieces": "{pieces} zu {width} × {length} pro Paket.",
  "intro.coverage": "Ein Paket reicht für {area}.",
  "intro.paintLitre": "Ein Liter reicht für {area} bei einem Anstrich. Eimergrößen: {tins}.",
  "intro.paintGallon": "Eine Gallone reicht für {area} bei einem Anstrich. Eimergrößen: {tins}.",
  "intro.decking": "Jede Diele ist {width} breit und {length} lang.",
  "intro.deckingPack": "Jede Diele ist {width} breit und {length} lang, {boards} pro Paket.",
  "intro.fencing": "Jedes Zaunelement ist {panel} breit, die Pfosten sind {post} breit.",
  "intro.gravel": "Jeder Sack enthält {mass}.",
  "intro.turfSize": "Jede Rolle ist {width} breit und {length} lang.",
  "intro.turfCoverage": "Jede Rolle reicht für {area}.",
  "n.piece": { one: "{count} Stück", other: "{count} Stück" },
  "n.board": { one: "{count} Diele", other: "{count} Dielen" },
  "mass.tonnes": { one: "{count} Tonne", other: "{count} Tonnen" },
  "config.error": "Dieser Rechner ist nicht richtig eingerichtet: {errors}",

  "button.addWall": "Wand hinzufügen",
  "button.removeWall": "Letzte Wand entfernen",
  "assumptions": "Annahmen",
  "field.wallHeight": "Wandhöhe ({unit})",
  "field.wallWidth": "Breite von Wand {number} ({unit})",
  "field.doors": "Türen",
  "field.windows": "Fenster",
  "field.coats": "Anstriche",
  "field.run": "Zaunlänge ({unit})",
  "field.gravelBoards": "Sockelplatten mitzählen, eine unter jedem Zaunelement",
  "field.deckWidth": "Terrassenbreite quer zu den Dielen ({unit})",
  "field.deckLength": "Terrassenlänge entlang der Dielen ({unit})",
  "field.areaWidth": "Breite der Fläche ({unit})",
  "field.areaLength": "Länge der Fläche ({unit})",
  "field.surfaceWidth": "Breite der Fläche ({unit})",
  "field.surfaceLength": "Länge der Fläche ({unit})",
  "field.floorWidth": "Breite des Bodens ({unit})",
  "field.floorLength": "Länge des Bodens ({unit})",
  "field.lawnWidth": "Breite der Rasenfläche ({unit})",
  "field.lawnLength": "Länge der Rasenfläche ({unit})",
  "field.depth": "Tiefe ({unit})",
  "field.extraCuts": "Zuschlag für Zuschnitt (%)",
  "field.extraBreakages": "Zuschlag für Zuschnitt und Bruch (%)",
  "field.extraSpreading": "Zuschlag für Verteilen und Setzen (%)",
  "field.extraEdges": "Zuschlag für Zuschnitt und Ränder (%)",

  "status.enter": "Geben Sie Ihre Maße ein, um die Menge zu sehen.",
  "status.cannotStart": "Der Mengenrechner konnte in diesem Browser nicht starten.",

  "caption.tiles": "Skizze der Verlegung. Schattierte Stücke werden geschnitten.",
  "caption.tilesPart": "Nur ein Teil der Verlegung ist gezeichnet. Der Text nennt alles.",
  "caption.wallpaper": "Skizze der Bahnen auf jeder Wand, nebeneinander.",
  "caption.fence": "Skizze des Zauns. Ein schattiertes Zaunelement wird gekürzt.",
  "caption.fencePart": "Nur ein Teil des Zauns ist gezeichnet. Der Text nennt alles.",
  "svg.tiles": "Verlegung von {width} mal {length}: {count} Stück gezeichnet, davon {cut} geschnitten. Der Text daneben nennt das ganze Ergebnis.",
  "svg.wallpaper": "{walls} mit {drops} Tapete. Der Text daneben nennt das ganze Ergebnis.",
  "svg.fence": "Zaun mit {panels} und {posts}. Der Text daneben nennt das ganze Ergebnis.",
  "n.wall": { one: "{count} Wand", other: "{count} Wände" },
  "n.drop": { one: "{count} Bahn", other: "{count} Bahnen" },
  "n.panel": { one: "{count} Zaunelement", other: "{count} Zaunelemente" },
  "n.post": { one: "{count} Pfosten", other: "{count} Pfosten" },

  "action.default": "{quantity} {unit} in den Warenkorb",
  "unit.pack": { one: "Paket", other: "Pakete" },
  "unit.roll": { one: "Rolle", other: "Rollen" },
  "unit.tin": { one: "Eimer", other: "Eimer" },
  "unit.board": { one: "Diele", other: "Dielen" },
  "unit.panel": { one: "Zaunelement", other: "Zaunelemente" },
  "unit.bag": { one: "Sack", other: "Säcke" },
};

export const shared: QuantitiesSharedMessages = {
  "shared.cannotStart": "Der Mengenrechner konnte in diesem Browser nicht starten.",
  "shared.somethingWrong": "Etwas ist schiefgelaufen.",
  "shared.closed": "Der Mengenrechner wurde geschlossen.",
  "shared.coverage": "Die Einstellung coverage „{value}“ muss eine Fläche sein, etwa „1.44“ oder „1.44 m2“.",
  "shared.tileSize": "Die Einstellung tile-size „{value}“ muss wie „30x60“ aussehen.",
  "shared.spreadRateGallon": "Die Einstellung spread-rate „{value}“ muss eine Fläche pro Gallone sein, etwa „400 sq ft/gal“.",
  "shared.spreadRateLitre": "Die Einstellung spread-rate „{value}“ muss eine Fläche pro Liter sein, etwa „12“ oder „12 m2/l“.",
  "shared.tinSizes": "Die Einstellung tin-sizes „{value}“ muss bis zu {max} Eimergrößen von 0,05 bis 100 Litern nennen, etwa „1L, 2.5L, 5L“.",
  "shared.density": "Die Einstellung density „{value}“ muss Tonnen pro m³ von 0,1 bis 5 angeben, etwa „1.6“.",
  "shared.bagSize": "Die Einstellung bag-size „{value}“ muss ein Gewicht von 0,1 kg bis 5 Tonnen sein, etwa „20kg“ oder „850kg“.",
  "shared.notLength": "Die Einstellung {name} „{value}“ ist keine Länge zwischen {min} und {max} mm.",
  "shared.notWhole": "Die Einstellung {name} „{value}“ muss eine ganze Zahl von {min} bis {max} sein.",
  "shared.notNumber": "Die Einstellung {name} „{value}“ muss eine Zahl von {min} bis {max} sein.",
  "shared.notOneOf": "Die Einstellung {name} „{value}“ muss einer dieser Werte sein: {options}.",
  "shared.needsWallpaper": "Tapete braucht die Einstellungen roll-width und roll-length.",
  "shared.needsPaint": "Farbe braucht die Einstellungen spread-rate und tin-sizes.",
  "shared.needsDecking": "Terrassendielen brauchen die Einstellung tile-size: verlegte Breite × Länge der Diele, etwa 14.4x360.",
  "shared.needsFencing": "Zäune brauchen die Einstellung panel-width.",
  "shared.needsGravel": "Kies braucht die Einstellungen density und bag-size.",
  "shared.needsTurf": "Rollrasen braucht die Einstellungen roll-width und roll-length oder coverage (Fläche pro Rolle).",
  "shared.needsPacks": "Geben Sie coverage (Fläche pro Paket) an, oder tile-size mit pieces-per-pack.",
};

// Italiano: testi di <layout-foundry-quantities> (ui), dei suoi risultati (core, in core-it.ts) e dei
// messaggi del codice condiviso (shared).
//
// REDATTO A MACCHINA (machine-drafted). A native Italian speaker must check this file and core-it.ts
// before they are promoted to shops or a listing names Italian. Register: "tu", as Italian DIY stores
// and Shopify's Italian admin write; plain and friendly, as COPY-STYLE.md asks in English. Intro
// sentences after the product name stay lower case, as Italian writes after a colon. Quotes are « »;
// percentages take no space (10%).
//
// Glossary (Italian DIY and building-material wording, checked 12 October 2026):
//   pack              la confezione
//   tile / plank / slab  la piastrella / il listone / la lastra
//   wallpaper drop    il telo; pattern repeat il rapporto; match l'accoppiamento: straight accoppiamento
//                     diritto, half-drop accoppiamento sfalsato (leroymerlin.it product pages list the
//                     "rapporto" and the "accoppiamento", such as "accoppiamento libero"; "sfalsato" is not
//                     confirmed as the trade word: check with a native speaker)
//   paint tin         il barattolo; spread rate la resa (m²/L); coat la mano
//   deck board        la doga; joist il magatello; joist spacing l'interasse dei magatelli
//   fence panel       il pannello; post il palo; gravel board lo zoccolo in cemento (not confirmed)
//   gravel            la ghiaia; density la densità (t/m³); bag il sacco; depth lo spessore
//   turf              il prato a rotoli; lawn il prato
//   allowance         il margine; waste lo sfrido; rounding l'arrotondamento; leftover l'avanzo
//   basket            il carrello
// Units stay as the shop set them (cm, m, m², L, kg, in, ft). Decimals take a comma (2,5 L).

import type { QuantitiesSharedMessages } from "./shared-en";
import type { QuantitiesUiMessages } from "./ui-en";

export const ui: QuantitiesUiMessages = {
  "title.packs": "Calcola quante confezioni ti servono",
  "title.boards": "Calcola quante doghe ti servono",
  "title.wallpaper": "Calcola quanti rotoli ti servono",
  "title.paint": "Calcola quanta pittura ti serve",
  "title.fencing": "Calcola quanti pannelli e pali ti servono",
  "title.gravel": "Calcola quanti sacchi ti servono",
  "title.turf": "Calcola quanti rotoli ti servono",

  "intro.named": "{name}: {intro}",
  "intro.privacy": "Le tue misure restano in questo browser.",
  "intro.wallpaper": "ogni rotolo è largo {width} e lungo {length}.",
  "intro.wallpaperRepeat": "ogni rotolo è largo {width} e lungo {length}, con un rapporto di {repeat} e accoppiamento {match}.",
  "intro.matchHalfDrop": "sfalsato",
  "intro.matchStraight": "diritto",
  "intro.pieces": "{pieces} da {width} × {length} per confezione.",
  "intro.coverage": "ogni confezione copre {area}.",
  "intro.paintLitre": "un litro copre {area} per una mano. Barattoli: {tins}.",
  "intro.paintGallon": "un gallone copre {area} per una mano. Barattoli: {tins}.",
  "intro.decking": "ogni doga è larga {width} e lunga {length}.",
  "intro.deckingPack": "ogni doga è larga {width} e lunga {length}, {boards} per confezione.",
  "intro.fencing": "ogni pannello è largo {panel}, con pali larghi {post}.",
  "intro.gravel": "ogni sacco contiene {mass}.",
  "intro.turfSize": "ogni rotolo è largo {width} e lungo {length}.",
  "intro.turfCoverage": "ogni rotolo copre {area}.",
  "n.piece": { one: "{count} pezzo", other: "{count} pezzi" },
  "n.board": { one: "{count} doga", other: "{count} doghe" },
  "mass.tonnes": { one: "{count} tonnellata", other: "{count} tonnellate" },
  "config.error": "Questo calcolatore non è impostato correttamente: {errors}",

  "button.addWall": "Aggiungi una parete",
  "button.removeWall": "Rimuovi l'ultima parete",
  "assumptions": "Ipotesi",
  "field.wallHeight": "Altezza delle pareti ({unit})",
  "field.wallWidth": "Larghezza della parete {number} ({unit})",
  "field.doors": "Porte",
  "field.windows": "Finestre",
  "field.coats": "Mani",
  "field.run": "Lunghezza della recinzione ({unit})",
  "field.gravelBoards": "Conta gli zoccoli in cemento, uno sotto ogni pannello",
  "field.deckWidth": "Larghezza della pedana, di traverso alle doghe ({unit})",
  "field.deckLength": "Lunghezza della pedana, nel senso delle doghe ({unit})",
  "field.areaWidth": "Larghezza dell'area ({unit})",
  "field.areaLength": "Lunghezza dell'area ({unit})",
  "field.surfaceWidth": "Larghezza della superficie ({unit})",
  "field.surfaceLength": "Lunghezza della superficie ({unit})",
  "field.floorWidth": "Larghezza del pavimento ({unit})",
  "field.floorLength": "Lunghezza del pavimento ({unit})",
  "field.lawnWidth": "Larghezza del prato ({unit})",
  "field.lawnLength": "Lunghezza del prato ({unit})",
  "field.depth": "Spessore ({unit})",
  "field.extraCuts": "Margine per i tagli (%)",
  "field.extraBreakages": "Margine per tagli e rotture (%)",
  "field.extraSpreading": "Margine per stesura e assestamento (%)",
  "field.extraEdges": "Margine per tagli e bordi (%)",

  "status.enter": "Inserisci le tue misure per vedere la quantità.",
  "status.cannotStart": "Il calcolatore di quantità non è riuscito ad avviarsi in questo browser.",

  "caption.tiles": "Schema della posa. I pezzi ombreggiati vanno tagliati.",
  "caption.tilesPart": "È disegnata solo una parte della posa. Il testo la copre tutta.",
  "caption.wallpaper": "Schema dei teli su ogni parete, uno accanto all'altro.",
  "caption.fence": "Schema della recinzione. Un pannello ombreggiato va tagliato.",
  "caption.fencePart": "È disegnata solo una parte della recinzione. Il testo la copre tutta.",
  "svg.tiles": "Posa di {width} per {length}: {count} pezzi disegnati, di cui {cut} tagliati. Il testo accanto dà il risultato completo.",
  "svg.wallpaper": "{walls} con {drops} di carta da parati. Il testo accanto dà il risultato completo.",
  "svg.fence": "Recinzione disegnata con {panels} e {posts}. Il testo accanto dà il risultato completo.",
  "n.wall": { one: "{count} parete", other: "{count} pareti" },
  "n.drop": { one: "{count} telo", other: "{count} teli" },
  "n.panel": { one: "{count} pannello", other: "{count} pannelli" },
  "n.post": { one: "{count} palo", other: "{count} pali" },

  "action.default": "Aggiungi {quantity} {unit} al carrello",
  "unit.pack": { one: "confezione", other: "confezioni" },
  "unit.roll": { one: "rotolo", other: "rotoli" },
  "unit.tin": { one: "barattolo", other: "barattoli" },
  "unit.board": { one: "doga", other: "doghe" },
  "unit.panel": { one: "pannello", other: "pannelli" },
  "unit.bag": { one: "sacco", other: "sacchi" },
};

export const shared: QuantitiesSharedMessages = {
  "shared.cannotStart": "Il calcolatore di quantità non è riuscito ad avviarsi in questo browser.",
  "shared.somethingWrong": "Qualcosa è andato storto.",
  "shared.closed": "Il calcolatore di quantità è stato chiuso.",
  "shared.coverage": "L'impostazione coverage «{value}» deve essere una superficie, ad esempio «1.44» o «1.44 m2».",
  "shared.tileSize": "L'impostazione tile-size «{value}» deve avere la forma «30x60».",
  "shared.spreadRateGallon": "L'impostazione spread-rate «{value}» deve essere una superficie per gallone, ad esempio «400 sq ft/gal».",
  "shared.spreadRateLitre": "L'impostazione spread-rate «{value}» deve essere una superficie per litro, ad esempio «12» o «12 m2/l».",
  "shared.tinSizes": "L'impostazione tin-sizes «{value}» deve elencare fino a {max} misure di barattolo da 0,05 a 100 litri, ad esempio «1L, 2.5L, 5L».",
  "shared.density": "L'impostazione density «{value}» deve essere in tonnellate per m³, da 0,1 a 5, ad esempio «1.6».",
  "shared.bagSize": "L'impostazione bag-size «{value}» deve essere un peso da 0,1 kg a 5 tonnellate, ad esempio «20kg» o «850kg».",
  "shared.notLength": "L'impostazione {name} «{value}» non è una lunghezza tra {min} e {max} mm.",
  "shared.notWhole": "L'impostazione {name} «{value}» deve essere un numero intero da {min} a {max}.",
  "shared.notNumber": "L'impostazione {name} «{value}» deve essere un numero da {min} a {max}.",
  "shared.notOneOf": "L'impostazione {name} «{value}» deve essere una di queste: {options}.",
  "shared.needsWallpaper": "La carta da parati ha bisogno delle impostazioni roll-width e roll-length.",
  "shared.needsPaint": "La pittura ha bisogno delle impostazioni spread-rate e tin-sizes.",
  "shared.needsDecking": "Le doghe hanno bisogno dell'impostazione tile-size: larghezza coperta × lunghezza della doga, ad esempio 14.4x360.",
  "shared.needsFencing": "La recinzione ha bisogno dell'impostazione panel-width.",
  "shared.needsGravel": "La ghiaia ha bisogno delle impostazioni density e bag-size.",
  "shared.needsTurf": "Il prato a rotoli ha bisogno delle impostazioni roll-width e roll-length, oppure di coverage (superficie per rotolo).",
  "shared.needsPacks": "Imposta coverage (superficie per confezione), oppure tile-size con pieces-per-pack.",
};

// Français : textes de <layout-foundry-quantities> (ui), de ses résultats (core, dans core-fr.ts) et des
// messages du code partagé (shared).
//
// RÉDIGÉ PAR MACHINE (machine-drafted). A native French speaker must check this file and core-fr.ts
// before they are promoted to shops. Register: "vous", plain and friendly, as COPY-STYLE.md asks in English.
// French spacing: a no-break space before ":" and "%" and inside « ». Intro sentences after the
// product name stay lower case, as French writes after a colon.
//
// Glossary (what French DIY and building-material sites write, checked 12 October 2026):
//   pack              le paquet
//   tile / plank / slab  le carreau / la lame / la dalle
//   wallpaper drop    le lé; pattern repeat le raccord; half-drop match raccord sauté; straight match
//                     raccord droit (bricomarche.com "Comment calculer le nombre de rouleaux de papier
//                     peint", lamaisonsaintgobain.fr "Calculer quantité de papier peint")
//   paint tin         le pot; spread rate le rendement (m²/L); coat la couche (obat.fr "Combien de litres
//                     de peinture par m2", habitatpresto.com: "rendement", "pot de 2,5 L", "couches")
//   deck board        la lame (de terrasse); joist la lambourde; joist spacing l'entraxe des lambourdes
//                     (travail-industrie.com "Calculateur de terrasse bois ou composite : lames,
//                     lambourdes, plots et vis")
//   fence panel       le panneau; post le poteau; gravel board la plaque de soubassement
//                     (castorama.fr "Plaque de soubassement béton … pour clôture")
//   gravel            le gravier; density la densité (t/m³); bag le sac; depth l'épaisseur
//   turf              le gazon en rouleau; lawn la pelouse
//   allowance         la marge; waste les chutes; rounding l'arrondi; leftover le reste
//   basket            le panier
// Units stay as the shop set them (cm, m, m², L, kg, in, ft). Decimals take a comma (2,5 L).

import type { QuantitiesSharedMessages } from "./shared-en";
import type { QuantitiesUiMessages } from "./ui-en";

export const ui: QuantitiesUiMessages = {
  "title.packs": "Calculez le nombre de paquets nécessaires",
  "title.boards": "Calculez le nombre de lames nécessaires",
  "title.wallpaper": "Calculez le nombre de rouleaux nécessaires",
  "title.paint": "Calculez la quantité de peinture nécessaire",
  "title.fencing": "Calculez le nombre de panneaux et de poteaux nécessaires",
  "title.gravel": "Calculez le nombre de sacs nécessaires",
  "title.turf": "Calculez le nombre de rouleaux nécessaires",

  "intro.named": "{name} : {intro}",
  "intro.privacy": "Vos mesures restent dans ce navigateur.",
  "intro.wallpaper": "chaque rouleau fait {width} de large et {length} de long.",
  "intro.wallpaperRepeat": "chaque rouleau fait {width} de large et {length} de long, avec un raccord {match} de {repeat}.",
  "intro.matchHalfDrop": "sauté",
  "intro.matchStraight": "droit",
  "intro.pieces": "{pieces} de {width} × {length} par paquet.",
  "intro.coverage": "chaque paquet couvre {area}.",
  "intro.paintLitre": "un litre couvre {area} pour une couche. Pots : {tins}.",
  "intro.paintGallon": "un gallon couvre {area} pour une couche. Pots : {tins}.",
  "intro.decking": "chaque lame fait {width} de large et {length} de long.",
  "intro.deckingPack": "chaque lame fait {width} de large et {length} de long, {boards} par paquet.",
  "intro.fencing": "chaque panneau fait {panel} de large, avec des poteaux de {post} de large.",
  "intro.gravel": "chaque sac contient {mass}.",
  "intro.turfSize": "chaque rouleau fait {width} de large et {length} de long.",
  "intro.turfCoverage": "chaque rouleau couvre {area}.",
  "n.piece": { one: "{count} pièce", other: "{count} pièces" },
  "n.board": { one: "{count} lame", other: "{count} lames" },
  "mass.tonnes": { one: "{count} tonne", other: "{count} tonnes" },
  "config.error": "Ce calculateur n'est pas bien configuré : {errors}",

  "button.addWall": "Ajouter un mur",
  "button.removeWall": "Retirer le dernier mur",
  "assumptions": "Hypothèses",
  "field.wallHeight": "Hauteur des murs ({unit})",
  "field.wallWidth": "Largeur du mur {number} ({unit})",
  "field.doors": "Portes",
  "field.windows": "Fenêtres",
  "field.coats": "Couches",
  "field.run": "Longueur de la clôture ({unit})",
  "field.gravelBoards": "Compter les plaques de soubassement, une sous chaque panneau",
  "field.deckWidth": "Largeur de la terrasse, en travers des lames ({unit})",
  "field.deckLength": "Longueur de la terrasse, dans le sens des lames ({unit})",
  "field.areaWidth": "Largeur de la zone ({unit})",
  "field.areaLength": "Longueur de la zone ({unit})",
  "field.surfaceWidth": "Largeur de la surface ({unit})",
  "field.surfaceLength": "Longueur de la surface ({unit})",
  "field.floorWidth": "Largeur du sol ({unit})",
  "field.floorLength": "Longueur du sol ({unit})",
  "field.lawnWidth": "Largeur de la pelouse ({unit})",
  "field.lawnLength": "Longueur de la pelouse ({unit})",
  "field.depth": "Épaisseur ({unit})",
  "field.extraCuts": "Marge pour les coupes (%)",
  "field.extraBreakages": "Marge pour les coupes et la casse (%)",
  "field.extraSpreading": "Marge pour l'étalement et le tassement (%)",
  "field.extraEdges": "Marge pour les coupes et les bords (%)",

  "status.enter": "Saisissez vos mesures pour voir la quantité.",
  "status.cannotStart": "Le calculateur de quantités n'a pas pu démarrer dans ce navigateur.",

  "caption.tiles": "Schéma de la pose. Les pièces grisées sont coupées.",
  "caption.tilesPart": "Seule une partie de la pose est dessinée. Le texte couvre l'ensemble.",
  "caption.wallpaper": "Schéma des lés sur chaque mur, côte à côte.",
  "caption.fence": "Schéma de la clôture. Un panneau grisé est coupé.",
  "caption.fencePart": "Seule une partie de la clôture est dessinée. Le texte couvre l'ensemble.",
  "svg.tiles": "Pose de {width} sur {length} : {count} pièces dessinées, dont {cut} coupées. Le texte à côté donne le résultat complet.",
  "svg.wallpaper": "{walls} avec {drops} de papier peint. Le texte à côté donne le résultat complet.",
  "svg.fence": "Clôture dessinée avec {panels} et {posts}. Le texte à côté donne le résultat complet.",
  "n.wall": { one: "{count} mur", other: "{count} murs" },
  "n.drop": { one: "{count} lé", other: "{count} lés" },
  "n.panel": { one: "{count} panneau", other: "{count} panneaux" },
  "n.post": { one: "{count} poteau", other: "{count} poteaux" },

  "action.default": "Ajouter {quantity} {unit} au panier",
  "unit.pack": { one: "paquet", other: "paquets" },
  "unit.roll": { one: "rouleau", other: "rouleaux" },
  "unit.tin": { one: "pot", other: "pots" },
  "unit.board": { one: "lame", other: "lames" },
  "unit.panel": { one: "panneau", other: "panneaux" },
  "unit.bag": { one: "sac", other: "sacs" },
};

export const shared: QuantitiesSharedMessages = {
  "shared.cannotStart": "Le calculateur de quantités n'a pas pu démarrer dans ce navigateur.",
  "shared.somethingWrong": "Un problème est survenu.",
  "shared.closed": "Le calculateur de quantités a été fermé.",
  "shared.coverage": "Le réglage coverage « {value} » doit être une surface, comme « 1.44 » ou « 1.44 m2 ».",
  "shared.tileSize": "Le réglage tile-size « {value} » doit avoir la forme « 30x60 ».",
  "shared.spreadRateGallon": "Le réglage spread-rate « {value} » doit être une surface par gallon, comme « 400 sq ft/gal ».",
  "shared.spreadRateLitre": "Le réglage spread-rate « {value} » doit être une surface par litre, comme « 12 » ou « 12 m2/l ».",
  "shared.tinSizes": "Le réglage tin-sizes « {value} » doit lister jusqu'à {max} tailles de pot de 0,05 à 100 litres, comme « 1L, 2.5L, 5L ».",
  "shared.density": "Le réglage density « {value} » doit être en tonnes par m³, de 0,1 à 5, comme « 1.6 ».",
  "shared.bagSize": "Le réglage bag-size « {value} » doit être un poids de 0,1 kg à 5 tonnes, comme « 20kg » ou « 850kg ».",
  "shared.notLength": "Le réglage {name} « {value} » n'est pas une longueur comprise entre {min} et {max} mm.",
  "shared.notWhole": "Le réglage {name} « {value} » doit être un nombre entier de {min} à {max}.",
  "shared.notNumber": "Le réglage {name} « {value} » doit être un nombre de {min} à {max}.",
  "shared.notOneOf": "Le réglage {name} « {value} » doit être l'une de ces valeurs : {options}.",
  "shared.needsWallpaper": "Le papier peint a besoin des réglages roll-width et roll-length.",
  "shared.needsPaint": "La peinture a besoin des réglages spread-rate et tin-sizes.",
  "shared.needsDecking": "Les lames de terrasse ont besoin du réglage tile-size : largeur posée × longueur de la lame, comme 14.4x360.",
  "shared.needsFencing": "La clôture a besoin du réglage panel-width.",
  "shared.needsGravel": "Le gravier a besoin des réglages density et bag-size.",
  "shared.needsTurf": "Le gazon en rouleau a besoin des réglages roll-width et roll-length, ou coverage (surface par rouleau).",
  "shared.needsPacks": "Indiquez coverage (surface par paquet), ou tile-size avec pieces-per-pack.",
};
